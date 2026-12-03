#!/usr/bin/env python3
"""The encoders of chapter 7 (docs/tables.js) against the real things: `capnp` for Cap'n Proto,
plain and packed, and Dagr's Python reference writer for the regular node.

    python3 tools/check_tables.py [--dagr ~/dev/RethinkingDagr]      (needs node and capnp)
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
const Tables = new Function("Enc", "plural", fs.readFileSync(path.join(docs, "tables.js"), "utf8") + "; return Tables")(Enc, plural);
const hex = (b) => Buffer.from(b).toString("hex");
for (const m of JSON.parse(fs.readFileSync(0, "utf8"))) {
  const fields = [["name", "text"], ["age", "u8"], ["score", "u32"]].map(([name, type]) => ({ name, type, present: name in m, value: m[name] }));
  const out = [Tables.capnp(fields), Tables.dagr(fields)];
  for (const o of out) {
    const cover = new Array(o.bytes.length).fill(0);
    o.regions.forEach((r) => { for (let i = r.start; i < r.stop; i++) cover[i]++; });
    if (!cover.every((c) => c == 1)) throw new Error("a byte is not explained exactly once: " + JSON.stringify(m));
  }
  console.log(hex(out[0].bytes), hex(Tables.capnpPacked(out[0].bytes)), hex(out[1].bytes));
}
"""


def cases():
    rnd = random.Random(7)
    names = ["Ada", "", "A", "Grace Hopper", "seven77", "eight888", "ᛞ Dagr 🙂", "x" * 70, "y" * 300]
    for name in names:
        for extra in ({}, {"age": 36}, {"score": 1815}, {"age": 36, "score": 1815}, {"age": 0, "score": 0},
                      {"age": 255, "score": 4294967295}):
            yield dict(name=name, **extra)
    for extra in ({}, {"age": 5}, {"age": 1, "score": 70000}):
        yield dict(extra)                                   # no name at all
    for _ in range(150):
        m = {"name": "n" * rnd.randrange(0, 40)}
        if rnd.random() < 0.7:
            m["age"] = rnd.randrange(256)
        if rnd.random() < 0.7:
            m["score"] = rnd.choice([rnd.randrange(300), rnd.randrange(1 << 32)])
        yield m


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    args = ap.parse_args()
    if os.path.isdir(args.dagr):
        sys.path.insert(0, args.dagr)
    sys.path.insert(0, HERE)
    from dagr.runtime.dagr_model import DagrNode
    from dagr.runtime.dagr_serialize import serialize
    import person_schema

    all_cases = list(cases())
    ours = subprocess.run(["node", "-e", NODE, DOCS], input=json.dumps(all_cases), capture_output=True, text=True)
    if ours.returncode:
        sys.exit(ours.stderr)
    bad = 0
    for case, line in zip(all_cases, ours.stdout.splitlines()):
        capnp_js, packed_js, dagr_js = line.split(" ")
        want = [subprocess.run(["capnp", "convert", "json:" + kind, os.path.join(HERE, "person.capnp"), "Person"],
                               input=json.dumps(case, ensure_ascii=False).encode(), capture_output=True, check=True).stdout.hex()
                for kind in ("binary", "packed")]
        want.append(serialize(person_schema.PERSON, DagrNode("Person", dict(case))).hex())
        for what, a, b in zip(("capnp", "capnp packed", "dagr regular"), (capnp_js, packed_js, dagr_js), want):
            if a != b:
                bad += 1
                if bad < 12:
                    print(f"DIFFERS {what} {case}\n  ours   {a}\n  theirs {b}")
    print(f"{bad} FAILED" if bad else f"all {3 * len(all_cases)} checks pass")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
