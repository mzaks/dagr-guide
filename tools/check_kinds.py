#!/usr/bin/env python3
"""The enums, unions and lists of chapters 8 and 9 (docs/kinds.js) against Dagr's reference writer.

    python3 tools/check_kinds.py [--dagr ~/dev/RethinkingDagr]      (needs node)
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
const Floats = new Function("Enc", "plural", fs.readFileSync(path.join(docs, "floats.js"), "utf8") + "; return Floats")(Enc, plural);
const Kinds = new Function("Enc", "plural", "Floats", fs.readFileSync(path.join(docs, "kinds.js"), "utf8") + "; return Kinds")(Enc, plural, Floats);
const real = (c) => c && "real" in c ? { real: Number(c.real) } : c;
function whole(part) {                                   // every byte explained exactly once
  let at = 0;
  for (const r of part.regions) { if (r.start != at) throw new Error("gap"); at = r.stop; }
  if (at != part.bytes.length) throw new Error("gap at the end");
  if (!part.bytes.every((b) => typeof b == "number")) throw new Error("a byte that is not a number");
  return part.bytes;
}
for (const c of JSON.parse(fs.readFileSync(0, "utf8"))) {
  if (c.source !== undefined) { console.log(JSON.stringify(Kinds.parse(c.source))); continue; }
  const drop = (xs) => xs.filter((x) => x !== null);
  const fields = [
    [1, Kinds.enumList(drop(c.history), 2, false)], [1, Kinds.enumList(c.history, 2, true)],
    [1, Kinds.enumList(c.coins, 1, false)], [1, Kinds.enumList(c.days, 4, false)], [1, Kinds.enumList(c.countries, 8, false)],
    [0, Kinds.expression(c.expr)],
    [1, Kinds.numbers(drop(c.numbers), false)], [1, Kinds.numbers(c.numbers, true)],
    [1, Kinds.bools(drop(c.bools), false)], [1, Kinds.bools(c.bools, true)],
    [1, Kinds.texts(drop(c.texts), false)], [1, Kinds.texts(c.texts, true)],
    [1, Kinds.cells(drop(c.cells).map(real), false)], [1, Kinds.cells(c.cells.map(real), true)],
  ];
  let body = [];
  fields.forEach((f, i) => { body.push(i << 1 | f[0]); body = body.concat(whole(f[1])); });
  body.push(14 << 1 | 1, c.labels);                       // flags: one byte, a bit for each
  console.log(Buffer.from([0].concat(Enc.leb(BigInt(body.length)), body)).toString("hex"));
}
"""
SOURCES = {"1": {"num": 1}, "x": {"name": "x"}, "-x": {"neg": {"name": "x"}}, "1 + x": {"sum": [{"num": 1}, {"name": "x"}]},
           "a - 2": {"sum": [{"name": "a"}, {"neg": {"num": 2}}]}, "--3": {"neg": {"neg": {"num": 3}}},
           "1 + -(x + 2) + y": {"sum": [{"num": 1}, {"neg": {"sum": [{"name": "x"}, {"num": 2}]}}, {"name": "y"}]},
           "(1)": {"num": 1}, "1 +": None, "(1": None, "1 2": None, "": None, "3 * 4": None, "9999999999": None}


def cases():
    rnd = random.Random(8)
    def some(make, most=20, holes=0.3):
        return [None if rnd.random() < holes else make() for _ in range(rnd.randrange(0, most))]
    def expr(depth):
        k = rnd.randrange(4) if depth < 5 else rnd.randrange(2)
        if k == 0:
            return {"num": rnd.choice([0, 1, -1, 63, 64, -65, 1048575, 1048576, -1048577, 2147483647, -2147483648, rnd.randrange(-10 ** 6, 10 ** 6)])}
        if k == 1:
            return {"name": rnd.choice(["x", "y", "total", "ᛞ", "a_long_name_" * rnd.randrange(1, 14)])}
        if k == 2:
            return {"neg": expr(depth + 1)}
        return {"sum": [expr(depth + 1) for _ in range(rnd.randrange(0, 5))]}
    def cell():
        k = rnd.randrange(4)
        if k == 0:
            return {"whole": rnd.choice([0, 7, -1, 2 ** 48, -2 ** 48 - 1, 2 ** 49, 2 ** 62, -2 ** 63, rnd.randrange(-10 ** 9, 10 ** 9)])}
        if k == 1:
            return {"real": repr(rnd.choice([0.0, -0.0, 2.5, 0.1, 21.0, 1e300, 100000.5, float(rnd.randrange(-10 ** 6, 10 ** 6)), rnd.random()]))}
        if k == 2:
            return {"text": rnd.choice(["", "hi", "total", "ᛞagr", "x" * rnd.randrange(100, 200)])}
        return {"flag": rnd.random() < 0.5}
    for n in range(900):
        yield {"history": some(lambda: rnd.randrange(3), 40), "coins": [rnd.randrange(2) for _ in range(rnd.randrange(0, 40))],
               "days": [rnd.randrange(7) for _ in range(rnd.randrange(0, 20))], "labels": rnd.randrange(16), "countries": [rnd.randrange(200) for _ in range(rnd.randrange(0, 20))],
               "expr": expr(0),
               "numbers": some(lambda: rnd.choice([0, 5, 127, 128, 16383, 16384, 2097151, 2097152, 70000, 4294967295])
                               if n % 3 else rnd.choice([3, 70, 1000] if n % 2 else [2097152, 3000000]), 30),
               "bools": some(lambda: rnd.random() < 0.5, 40), "texts": some(lambda: rnd.choice(["", "a", "bc", "ᛞ", "y" * 130])),
               "cells": some(cell, 24)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    args = ap.parse_args()
    if os.path.isdir(args.dagr):
        sys.path.insert(0, args.dagr)
    sys.path.insert(0, HERE)
    from dagr.runtime.dagr_model import DagrNode, DagrUnion
    from dagr.runtime.dagr_serialize import serialize
    import kinds_schema

    def union(v):
        if v is None:
            return None
        (name, x), = v.items()
        if name == "neg":
            x = union(x)
        elif name == "sum":
            x = [union(y) for y in x]
        elif name == "real":
            x = float(x)
        return DagrUnion(name, x)

    drop = lambda xs: [x for x in xs if x is not None]
    all_cases = list(cases()) + [{"source": s} for s in SOURCES]
    ours = subprocess.run(["node", "-e", NODE, DOCS], input=json.dumps(all_cases), capture_output=True, text=True)
    if ours.returncode:
        sys.exit(ours.stderr)
    lines = ours.stdout.splitlines()
    assert len(lines) == len(all_cases), "the page's encoder stopped early"
    bad = 0
    for c, line in zip(all_cases, lines):
        if "source" in c:
            want = json.dumps(SOURCES[c["source"]], separators=(",", ":"))
        else:
            cells = [union(x) for x in c["cells"]]
            want = serialize(kinds_schema.KINDS, DagrNode("All", {
                "history": drop(c["history"]), "gappy": c["history"], "coins": c["coins"], "days": c["days"], "labels": c["labels"], "countries": c["countries"],
                "expr": union(c["expr"]),
                "numbers": drop(c["numbers"]), "numbers_gaps": c["numbers"], "bools": drop(c["bools"]), "bools_gaps": c["bools"],
                "texts": drop(c["texts"]), "texts_gaps": c["texts"], "cells": drop(cells), "cells_gaps": cells})).hex()
        if line != want:
            bad += 1
            if bad < 6:
                print(f"DIFFERS {json.dumps(c)[:400]}\n  ours   {line}\n  theirs {want}")
    print(f"{bad} FAILED" if bad else f"all {len(all_cases)} checks pass")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
