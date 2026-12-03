#!/usr/bin/env python3
"""Write docs/data/graphs.js: three small graphs of friends, in Dagr's bytes.

A tree, a graph with a shared node, and a graph with a cycle, each written by
Dagr's Python reference writer in the regular layout (nodes behind pointers)
and, where it can be, in the packed layout (nodes inside their parent), and
explained byte by byte by `dagr explain`.

    python3 tools/build_graphs.py [--dagr ~/dev/RethinkingDagr]
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "docs", "data", "graphs.js")
PEOPLE = ("Alex", "Bob", "Cate", "Dan")
TREE = [("Alex", "Bob"), ("Alex", "Cate"), ("Bob", "Dan")]
GRAPHS = {
    "tree": TREE,
    "shared": TREE + [("Cate", "Dan")],
    "cycle": TREE + [("Cate", "Dan"), ("Dan", "Alex")],
}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    ap.add_argument("--crates", default=os.path.join(tempfile.gettempdir(), "dagr-guide-explain"))
    args = ap.parse_args()
    if os.path.isdir(args.dagr):
        sys.path.insert(0, args.dagr)
    sys.path.insert(0, HERE)
    from dagr.runtime.dagr_model import DagrNode
    from dagr.runtime.dagr_serialize import serialize
    import social_schema

    def build(edges):
        people = {n: DagrNode("Person", {"name": n, "friends": []}) for n in PEOPLE}
        for a, b in edges:
            people[a].fields["friends"].append(people[b])
        return people["Alex"]

    env = dict(os.environ, PYTHONPATH=os.pathsep.join(p for p in (args.dagr, os.environ.get("PYTHONPATH")) if p))
    out = {}
    with tempfile.TemporaryDirectory() as tmp:
        for name, edges in GRAPHS.items():
            out[name] = {"edges": edges}
            for layout in ("regular", "packed"):
                try:
                    data = serialize(social_schema.social_graph(layout == "packed"), build(edges))
                except RecursionError:
                    # A layout with no pointers has no way to write a cycle.
                    out[name][layout] = None
                    print(f"{name:7} {layout:8} cannot be written")
                    continue
                buf = os.path.join(tmp, f"{name}_{layout}.dagr")
                with open(buf, "wb") as f:
                    f.write(data)
                run = subprocess.run(
                    [sys.executable, "-m", "dagr.cli", "explain", "--schema", os.path.join(HERE, "social_schema.py"),
                     buf, "-o", "-", "--crate-dir", os.path.join(args.crates, "social_" + layout, "crate")],
                    env=dict(env, DAGR_GUIDE_PACKED="1" if layout == "packed" else "0"), capture_output=True, text=True)
                if run.returncode != 0:
                    sys.exit(f"explain failed for {name}/{layout}:\n{run.stdout}\n{run.stderr}")
                records = [json.loads(line) for line in run.stdout.splitlines() if line.startswith("{")]
                out[name][layout] = {"hex": data.hex(), "records": records}
                print(f"{name:7} {layout:8} {len(data):3} bytes, {len(records)} records")
    with open(OUT, "w") as f:
        f.write("// Written by tools/build_graphs.py. Do not edit.\nwindow.DAGR_GRAPHS = ")
        json.dump(out, f, separators=(",", ":"))
        f.write(";\n")
    print("written:", OUT)


if __name__ == "__main__":
    main()
