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
const num = (s) => s == "nan" ? NaN : s == "inf" ? Infinity : s == "-inf" ? -Infinity : s == "-0" ? -0 : Number(s);
const plural = (n, w) => n + " " + w + (n == 1 ? "" : "s");
const Floats = new Function("Enc", "plural", fs.readFileSync(path.join(docs, "floats.js"), "utf8") + "; return Floats")(Enc, plural);
for (const c of JSON.parse(fs.readFileSync(0, "utf8"))) {
  let body = [];
  [Floats.packed(num(c.pair[0]), 4), Floats.packed(num(c.pair[1]), 8), Floats.packed16(num(c.pair[0]), false), Floats.packed16(num(c.pair[1]), true)].forEach((f, i) => {
    body.push(i << 1 | (f.raw ? 1 : 0));
    if (!f.raw) body.push(f.code);
    body = body.concat(f.payload);
  });
  [4, 8].forEach((w, i) => {
    const list = Floats.array(c.list.map(num), w, c.plain);
    let at = 0;                                            // every byte explained exactly once
    for (const r of list.regions) { if (r.start != at) throw new Error("gap"); at = r.stop; }
    if (at != list.bytes.length) throw new Error("gap at the end");
    body.push(4 + i << 1 | 1); body = body.concat(list.bytes);
  });
  console.log(Buffer.from([0].concat(Enc.leb(BigInt(body.length)), body)).toString("hex"));
}
"""


def cases():
    rnd = random.Random(2)
    fixed = ["0", "-0", "nan", "inf", "-inf", "1", "-1", "21", "21.5", "21.37", "0.1", "0.5", "-0.25", "1048575", "1048576", "-1048576",
             "2097151", "2097152", "16777216", "65504", "65520", "65536.5", "6.103515625e-05", "5.960464477539063e-08", "3.4028234663852886e+38",
             "281474976710655", "281474976710656", "-281474976710655", "1e300", "1e-300", "3.141592653589793", "100000.5", "1e20"]
    n = 0
    for a in fixed:
        for b in fixed:
            n += 1
            yield {"pair": [a, b], "list": [fixed[(n * 7 + k) % len(fixed)] for k in range(n % 6)], "plain": n % 3 == 0}
    pick = lambda: repr(rnd.choice([float(rnd.randrange(-10 ** 7, 10 ** 7)), rnd.randrange(-9999, 9999) / 8, rnd.uniform(-1e6, 1e6),
                                    rnd.randrange(-2 ** 50, 2 ** 50) * 1.0, rnd.random(), rnd.randrange(1, 4000) / 1024,
                                    rnd.uniform(-1, 1) * 10.0 ** rnd.randrange(-45, 39)]))
    for _ in range(900):
        yield {"pair": [pick(), pick()], "list": [pick() for _ in range(rnd.randrange(0, 40))], "plain": rnd.random() < 0.4}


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

    all_cases = list(cases())
    ours = subprocess.run(["node", "-e", NODE, DOCS], input=json.dumps(all_cases), capture_output=True, text=True)
    if ours.returncode:
        sys.exit(ours.stderr)
    bad = 0
    single = lambda text: ctypes.c_float(float(text)).value      # rounded to 32 bits as the page rounds it
    lines = ours.stdout.splitlines()
    assert len(lines) == len(all_cases), "the page's encoder stopped early"
    for case, line in zip(all_cases, lines):
        a, b = case["pair"]
        value = DagrNode("All", {"single": single(a), "double": float(b), "half": single(a), "brain": single(b),
                                 "singles": [single(x) for x in case["list"]], "doubles": [float(x) for x in case["list"]]})
        want = serialize(floats_schema.floats(case["plain"]), value).hex()
        if line != want:
            bad += 1
            if bad < 10:
                print(f"DIFFERS {case}\n  ours   {line}\n  theirs {want}")
    print(f"{bad} FAILED" if bad else f"all {len(all_cases)} checks pass")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
