#!/usr/bin/env python3
"""The region of chapter 12 (docs/shared.js): the page writes values into it, Dagr's reference
reader for SharedBuffers reads them back. Also checks that docs/data/shared.js is still the
layout Dagr computes.

    python3 tools/check_shared.py [--dagr ~/dev/RethinkingDagr]      (needs node)
"""
import argparse
import json
import os
import random
import struct
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.join(os.path.dirname(HERE), "docs")
NODE = r"""
const fs = require("fs"), path = require("path"), docs = process.argv[process.argv.length - 1];
const window = {};
new Function("window", fs.readFileSync(path.join(docs, "data", "shared.js"), "utf8"))(window);
const Shared = new Function("window", fs.readFileSync(path.join(docs, "shared.js"), "utf8") + "; return Shared")(window);
for (const steps of JSON.parse(fs.readFileSync(0, "utf8"))) {
  const region = Shared.blank();
  if (Shared.map().length != region.length) throw new Error("the map does not cover the region");
  for (const [name, value] of steps) {
    const before = region.slice(), touched = Shared.set(region, name, name == "rounds" ? BigInt(value) : value);
    region.forEach((b, i) => { if (b != before[i] && touched.indexOf(i) < 0) throw new Error("a write changed a byte it did not report"); });
    const back = Shared.get(region, name);
    if (String(back) != String(name == "temperature" ? Math.fround(value) : value)) throw new Error("read back " + back + " for " + name + " = " + value);
  }
  console.log(Buffer.from(region).toString("hex"));
}
"""


def cases():
    rnd = random.Random(12)
    one = {"temperature": lambda: rnd.choice([0.0, 21.5, -40.25, rnd.randrange(-9999, 9999) / 16]),
           "rounds": lambda: str(rnd.choice([0, 1, 2 ** 64 - 1, rnd.randrange(2 ** 64)])),   # as text: JSON numbers stop at 2^53
           "level": lambda: rnd.randrange(256), "running": lambda: rnd.random() < 0.5,
           "name": lambda: rnd.choice(["", "press 7", "twelve chars", "ᛞ é", "a" * rnd.randrange(13)])}
    yield []
    for _ in range(300):
        yield [[name, one[name]()] for name in (rnd.choice(list(one)) for _ in range(rnd.randrange(1, 12)))]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    args = ap.parse_args()
    if os.path.isdir(args.dagr):
        sys.path.insert(0, args.dagr)
    sys.path.insert(0, HERE)
    stale = subprocess.run([sys.executable, os.path.join(HERE, "build_shared.py"), "--dagr", args.dagr, "--check"], capture_output=True, text=True)
    if stale.returncode:
        sys.exit(stale.stderr)
    from dagr.runtime.dagr_sb_reader import read_region
    import status_schema

    all_cases = list(cases())
    ours = subprocess.run(["node", "-e", NODE, DOCS], input=json.dumps(all_cases), capture_output=True, text=True)
    if ours.returncode:
        sys.exit(ours.stderr)
    bad = 0
    sb = status_schema.status("seqlock")
    for steps, line in zip(all_cases, ours.stdout.splitlines()):
        want = {"temperature": 0.0, "rounds": 0, "level": 0, "running": False, "name": None}
        for name, value in steps:
            want[name] = struct.unpack("<f", struct.pack("<f", value))[0] if name == "temperature" else int(value) if name == "rounds" else value
        got = read_region(sb, bytes.fromhex(line))
        got = dict(got.fields) if hasattr(got, "fields") else dict(got)
        if got != want:
            bad += 1
            if bad < 8:
                print(f"DIFFERS {steps}\n  the page wrote {line}\n  Dagr reads     {got}\n  expected       {want}")
    print(f"{bad} FAILED" if bad else f"all {len(all_cases)} checks pass")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
