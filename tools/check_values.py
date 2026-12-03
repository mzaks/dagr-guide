#!/usr/bin/env python3
"""The encoders of chapter 8 (docs/values.js) against the real things: cbor2 for CBOR and
Dagr's Python reference writer for the any-value graph (tools/value_schema.py).

    python3 tools/check_values.py [--dagr ~/dev/RethinkingDagr]      (needs node; cbor2 when importable)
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
const Values = new Function("Enc", "plural", fs.readFileSync(path.join(docs, "values.js"), "utf8") + "; return Values")(Enc, plural);
const hex = (b) => Buffer.from(b).toString("hex");
for (const text of JSON.parse(fs.readFileSync(0, "utf8"))) {
  const out = [Values.cbor(JSON.parse(text)), Values.dagr(JSON.parse(text))];
  for (const o of out) {
    const cover = new Array(o.bytes.length).fill(0);
    o.regions.forEach((r) => { for (let i = r.start; i < r.stop; i++) cover[i]++; });
    if (!cover.every((c) => c == 1)) throw new Error("a byte is not explained exactly once: " + text);
  }
  console.log(hex(out[0].bytes), hex(out[1].bytes));
}
"""
SAFE = 2 ** 53 - 1


def normal(v):
    """What the page's JSON.parse sees: a whole number is a whole number, however it was spelled."""
    if isinstance(v, float) and v.is_integer() and abs(v) <= SAFE:
        return int(v)
    if isinstance(v, list):
        return [normal(x) for x in v]
    if isinstance(v, dict):
        return {k: normal(x) for k, x in v.items()}
    return v


def cases():
    rnd = random.Random(8)
    fixed = [None, True, False, 0, 1, -1, 23, 24, 255, 256, 65535, 65536, -24, -25, -256, -257, 2 ** 32, 2 ** 48, 2 ** 49, SAFE, -SAFE,
             1.5, -0.25, 21.37, 0.1, 3.4e38, 1e300, 1e-7, 6e-8, 5.960464477539063e-08, 65504.0, 65520.5, 16777217.5, 2.0 ** 60, 1e20,
             "", "Ada", "ᛞ Dagr 🙂", "x" * 23, "x" * 24, "x" * 127, "x" * 128, "x" * 300,
             [], [1], [1, 2, 3], [1, "a", None], [[1], [2]], [300, 1.5], [None, None, True, False], list(range(200)),
             {}, {"a": 1}, {"a": 1, "b": "x"}, {"a": {"b": [True]}}, {"k" * 130: ["v" * 130]},
             {"name": "Ada", "age": 36, "tags": ["math", "engines"], "address": {"city": "London", "zip": None}, "ratio": 0.75},
             {"sensor": "kitchen", "count": 12, "delta": -3, "temp": 21.5, "samples": [18, 19, 21]}]
    yield from fixed

    def rand(depth):
        pick = rnd.randrange(9 if depth < 4 else 6)
        if pick == 0: return None
        if pick == 1: return rnd.random() < 0.5
        if pick == 2: return rnd.choice([rnd.randrange(-300, 300), rnd.randrange(-SAFE, SAFE)])
        if pick == 3: return rnd.choice([rnd.random(), rnd.randrange(1000) / 8, rnd.uniform(-1e9, 1e9), rnd.randrange(-9999, 9999) / 2])
        if pick in (4, 5): return "".join(rnd.choice("abc é") for _ in range(rnd.randrange(12)))
        if pick == 6: return [rand(depth + 1) for _ in range(rnd.randrange(5))]
        return {"k%s" % "x" * rnd.randrange(4) + chr(97 + i): rand(depth + 1) for i in range(rnd.randrange(5))}
    for _ in range(400):
        yield rand(0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    args = ap.parse_args()
    if os.path.isdir(args.dagr):
        sys.path.insert(0, args.dagr)
    sys.path.insert(0, HERE)
    from dagr.runtime.dagr_model import DagrNode, DagrUnion
    from dagr.runtime.dagr_serialize import serialize
    import value_schema
    try:
        import cbor2
    except ImportError:
        cbor2 = None
        print("cbor2 is not importable: CBOR is not checked")

    def val(v):
        if v is None: return DagrUnion("null", True)
        if isinstance(v, bool): return DagrUnion("boolean", v)
        if isinstance(v, int): return DagrUnion("integer", v)
        if isinstance(v, float): return DagrUnion("number", v)
        if isinstance(v, str): return DagrUnion("text", v)
        if isinstance(v, list): return DagrUnion("list", [val(x) for x in v])
        return DagrUnion("map", [DagrNode("Entry", {"key": k, "value": val(x)}) for k, x in v.items()])

    all_cases = [normal(c) for c in cases()]
    ours = subprocess.run(["node", "-e", NODE, DOCS], input=json.dumps([json.dumps(c) for c in all_cases]), capture_output=True, text=True)
    if ours.returncode:
        sys.exit(ours.stderr)
    bad = checks = 0
    for case, line in zip(all_cases, ours.stdout.splitlines()):
        cbor_js, dagr_js = line.split(" ")
        want = [("dagr", dagr_js, serialize(value_schema.VALUE, DagrNode("Document", {"value": val(case)})).hex())]
        if cbor2:
            want.append(("cbor", cbor_js, cbor2.dumps(case).hex()))
        for what, a, b in want:
            checks += 1
            if a != b:
                bad += 1
                if bad < 12:
                    print(f"DIFFERS {what} {json.dumps(case)[:90]}\n  ours   {a[:200]}\n  theirs {b[:200]}")
    print(f"{bad} FAILED" if bad else f"all {checks} checks pass")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
