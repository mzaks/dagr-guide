#!/usr/bin/env python3
"""The aligned buffers of chapter 11 (docs/align.js) against Dagr's Python reference writer:
every alignment the page offers, with and without bytes in front of the buffer. Also checks
what the page claims: that the first reading lands on its boundary.

    python3 tools/check_align.py [--dagr ~/dev/RethinkingDagr]      (needs node)
"""
import argparse
import json
import os
import random
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.join(os.path.dirname(HERE), "docs")
NODE = r"""
const fs = require("fs"), path = require("path"), docs = process.argv[process.argv.length - 1];
const guide = fs.readFileSync(path.join(docs, "guide.js"), "utf8");
const Enc = new Function(guide.slice(guide.indexOf("var Enc"), guide.indexOf("// Bytes on the page")) + "; return Enc")();
const plural = (n, w) => n + " " + w + (n == 1 ? "" : "s");
const Align = new Function("Enc", "plural", fs.readFileSync(path.join(docs, "align.js"), "utf8") + "; return Align")(Enc, plural);
for (const m of JSON.parse(fs.readFileSync(0, "utf8"))) {
  const out = Align.sensor(m), cover = new Array(out.bytes.length).fill(0);
  out.regions.forEach((r) => { for (let i = r.start; i < r.stop; i++) cover[i]++; });
  if (!cover.every((n) => n == 1)) throw new Error("a byte is not explained exactly once: " + JSON.stringify(m));
  if (m.n && (m.offset + out.base) % m.n) throw new Error("the first reading is not on its boundary: " + JSON.stringify(m));
  console.log(Buffer.from(out.bytes).toString("hex"));
}
"""


def cases():
    rnd = random.Random(11)
    for n in (0, 8, 16, 32, 64, 128, 256):
        for offset in (0, 1, 5, 12, 31):
            for count in (0, 1, 2, 3, 4, 5, 8, 9, 17):
                yield dict(label="kitchen", readings=[1.0 + i / 4 for i in range(count)], n=n, offset=offset)
        for _ in range(60):
            yield dict(label="l" * rnd.randrange(0, 60), readings=[rnd.randrange(-999, 999) / 8 for _ in range(rnd.randrange(0, 40))],
                       n=n, offset=rnd.randrange(0, 300))
    for size in range(0, 80):                         # walk the framing word across its 1-to-2-byte step
        yield dict(label="x" * size, readings=[2.5] * 3, n=16, offset=0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    args = ap.parse_args()
    if os.path.isdir(args.dagr):
        sys.path.insert(0, args.dagr)
    sys.path.insert(0, HERE)
    from dagr.runtime.dagr_model import DagrNode
    from dagr.runtime.dagr_serialize import serialize
    import sensor_schema

    all_cases = list(cases())
    ours = subprocess.run(["node", "-e", NODE, DOCS], input=json.dumps(all_cases), capture_output=True, text=True)
    if ours.returncode:
        sys.exit(ours.stderr)
    graphs, bad = {}, 0
    for case, line in zip(all_cases, ours.stdout.splitlines()):
        graph = graphs.setdefault(case["n"], sensor_schema.sensor(case["n"] or None))
        want = serialize(graph, DagrNode("Sensor", {"label": case["label"], "readings": case["readings"]}),
                         alignment_offset=case["offset"]).hex()
        if line != want:
            bad += 1
            if bad < 8:
                print(f"DIFFERS {json.dumps(case)[:120]}\n  ours   {line[:240]}\n  theirs {want[:240]}")
    print(f"{bad} FAILED" if bad else f"all {len(all_cases)} checks pass")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
