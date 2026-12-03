#!/usr/bin/env python3
"""Write docs/data/tables.js: how large a list of N people is in FlatBuffers (flatc),
Cap'n Proto (capnp, plain and packed) and Dagr's regular layout (the reference writer).

Sizes only: they are properties of the formats, the same on every machine.

    python3 tools/build_tables.py [--dagr ~/dev/RethinkingDagr]      (needs flatc and capnp)
"""
import argparse
import json
import os
import struct
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "docs", "data", "tables.js")
COUNTS = (1, 10, 100, 1000)


def people(n, sparse):
    """N people. `sparse`: every second one has no score."""
    out = []
    for i in range(n):
        p = {"name": f"Person {i + 1}", "age": 20 + i % 60}
        if not (sparse and i % 2):
            p["score"] = 1000 + 37 * i
        out.append(p)
    return out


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

    out = {}
    with tempfile.TemporaryDirectory() as tmp:
        for kind, sparse in (("full", False), ("sparse", True)):
            out[kind] = {}
            for n in COUNTS:
                crowd = {"people": people(n, sparse)}
                text = json.dumps(crowd)
                with open(os.path.join(tmp, "crowd.json"), "w") as f:
                    f.write(text)
                subprocess.run(["flatc", "-b", "-o", tmp, os.path.join(HERE, "person.fbs"), os.path.join(tmp, "crowd.json")], check=True)
                sizes = {"flat": os.path.getsize(os.path.join(tmp, "crowd.bin"))}
                # One segment: `capnp convert json:binary` splits a large message into segments joined by
                # far pointers (a word more per person), which a program writing one message need not do.
                schema = [os.path.join(HERE, "person.capnp"), "Crowd"]
                body = subprocess.run(["capnp", "convert", "json:canonical"] + schema, input=text.encode(), capture_output=True, check=True).stdout
                message = struct.pack("<II", 0, len(body) // 8) + body
                sizes["capnp"] = len(message)
                sizes["capnpPacked"] = len(subprocess.run(["capnp", "convert", "binary:packed"] + schema, input=message, capture_output=True, check=True).stdout)
                root = DagrNode("Crowd", {"people": [DagrNode("Person", dict(p)) for p in crowd["people"]]})
                sizes["dagr"] = len(serialize(person_schema.CROWD, root))
                sizes["data"] = sum(len(p["name"]) + 1 + (4 if "score" in p else 0) for p in crowd["people"])
                out[kind][n] = sizes
                print(kind, n, sizes)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as f:
        f.write("// Written by tools/build_tables.py. Do not edit.\nwindow.DAGR_TABLES = ")
        json.dump(out, f, separators=(",", ":"))
        f.write(";\n")
    print("written:", OUT)


if __name__ == "__main__":
    main()
