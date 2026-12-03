#!/usr/bin/env python3
"""The float forms of chapter 2 (docs/floats.js) against Dagr's Python reference writer.

    python3 tools/check_floats.py [--dagr ~/dev/RethinkingDagr]      (needs node)
"""
import argparse
import ctypes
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
const Floats = new Function("Enc", fs.readFileSync(path.join(docs, "floats.js"), "utf8") + "; return Floats")(Enc);
const num = (s) => s == "nan" ? NaN : s == "inf" ? Infinity : s == "-inf" ? -Infinity : s == "-0" ? -0 : Number(s);
for (const pair of JSON.parse(fs.readFileSync(0, "utf8"))) {
  let body = [];
  pair.forEach((s, i) => {
    const f = Floats.packed(num(s), i ? 8 : 4);
    body.push(i << 1 | (f.raw ? 1 : 0));
    if (!f.raw) body.push(f.code);
    body = body.concat(f.payload);
  });
  console.log(Buffer.from([0, body.length].concat(body)).toString("hex"));
}
"""


def cases():
    rnd = random.Random(2)
    fixed = ["0", "-0", "nan", "inf", "-inf", "1", "-1", "21", "21.5", "21.37", "0.1", "0.5", "-0.25", "1048575", "1048576", "-1048576",
             "2097151", "2097152", "16777216", "65504", "65520", "65536.5", "6.103515625e-05", "5.960464477539063e-08", "3.4028234663852886e+38",
             "281474976710655", "281474976710656", "-281474976710655", "1e300", "1e-300", "3.141592653589793", "100000.5", "1e20"]
    for a in fixed:
        for b in fixed:
            yield [a, b]
    for _ in range(600):
        pick = lambda: repr(rnd.choice([float(rnd.randrange(-10 ** 7, 10 ** 7)), rnd.randrange(-9999, 9999) / 8, rnd.uniform(-1e6, 1e6),
                                        rnd.randrange(-2 ** 50, 2 ** 50) * 1.0, rnd.random(), rnd.randrange(1, 4000) / 1024]))
        yield [pick(), pick()]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    args = ap.parse_args()
    if os.path.isdir(args.dagr):
        sys.path.insert(0, args.dagr)
    sys.path.insert(0, HERE)
    from dagr.runtime.dagr_model import DagrNode
    from dagr.runtime.dagr_serialize import serialize
    import floats_schema

    num = lambda s: float(s)                                # float() reads "nan", "inf", "-0" too
    all_cases = list(cases())
    ours = subprocess.run(["node", "-e", NODE, DOCS], input=json.dumps(all_cases), capture_output=True, text=True)
    if ours.returncode:
        sys.exit(ours.stderr)
    bad = 0
    for case, line in zip(all_cases, ours.stdout.splitlines()):
        single = ctypes.c_float(num(case[0])).value        # rounded to 32 bits as the page rounds it (too large becomes infinity)
        want = serialize(floats_schema.FLOATS, DagrNode("Pair", {"single": single, "double": num(case[1])})).hex()
        if line != want:
            bad += 1
            if bad < 10:
                print(f"DIFFERS {case}\n  ours   {line}\n  theirs {want}")
    print(f"{bad} FAILED" if bad else f"all {len(all_cases)} checks pass")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
