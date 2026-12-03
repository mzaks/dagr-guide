#!/usr/bin/env python3
"""Write docs/data/flavours.js: the sample team in every layout, byte by byte.

For each flavour and each sample the bytes come from Dagr's Python reference
writer, and what each byte means from `dagr explain` (the Rust Explain walker
for that flavour's graph). Nothing on the page is drawn by hand.

    python3 tools/build_flavours.py [--dagr ~/dev/RethinkingDagr]

Needs the dagr package (a checkout or an install) and cargo.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "docs", "data", "flavours.js")


def show(node, seen=None, pad=""):
    """The sample as text, for the page. A node met a second time is named, not repeated."""
    seen = {} if seen is None else seen
    if id(node) in seen:
        return f"(the same {seen[id(node)]} again)"
    seen[id(node)] = node.fields.get("name", node.type_name)
    lines = []
    for key, value in node.fields.items():
        if isinstance(value, list):
            items = [pad + "    " + show(v, seen, pad + "    ") for v in value]
            lines.append(f"{pad}  {key}: [\n" + ",\n".join(items) + f"\n{pad}  ]")
        elif hasattr(value, "fields"):
            lines.append(f"{pad}  {key}: " + show(value, seen, pad + "  "))
        else:
            lines.append(f"{pad}  {key}: {json.dumps(value)}")
    return node.type_name + " {\n" + ",\n".join(lines) + f"\n{pad}}}"


def samples(N):
    """name -> (what it shows, the root node)."""
    ada = N("Person", {"name": "Ada", "age": 36, "score": 1815})
    bob = N("Person", {"name": "Bob", "age": 41})
    yield "shared", "Ada leads the team and is also its first member.", N("Team", {
        "name": "Engines", "founded": 1843, "lead": ada, "members": [ada, bob]})
    yield "sparse", "Most optional fields are left out.", N("Team", {
        "name": "Engines", "members": [N("Person", {"name": "Ada"}), N("Person", {"name": "Bob"})]})
    yield "big", "Large numbers and a longer list.", N("Team", {
        "name": "Engines", "founded": 65000, "members": [
            N("Person", {"name": n, "age": a, "score": s}) for n, a, s in (
                ("Ada", 36, 4000000000), ("Bob", 41, 70000), ("Cy", 29, 300), ("Di", 52, 5))]})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"),
                    help="a Dagr checkout to import from (ignored when dagr is installed)")
    ap.add_argument("--crates", default=os.path.join(tempfile.gettempdir(), "dagr-guide-explain"),
                    help="where the Explain crates are kept between runs")
    args = ap.parse_args()
    if os.path.isdir(args.dagr):
        sys.path.insert(0, args.dagr)
    sys.path.insert(0, HERE)
    from dagr.runtime.dagr_model import DagrNode
    from dagr.runtime.dagr_serialize import serialize
    import team_schema

    env = dict(os.environ, PYTHONPATH=os.pathsep.join(p for p in (args.dagr, os.environ.get("PYTHONPATH")) if p))
    out = {"samples": {}, "flavours": {}}
    with tempfile.TemporaryDirectory() as tmp:
        for flavour in team_schema.FLAVOURS:
            graph = team_schema.team_graph(flavour)
            out["flavours"][flavour] = {}
            for name, says, root in samples(DagrNode):
                out["samples"][name] = {"says": says, "text": show(root)}
                data = serialize(graph, root)
                buf = os.path.join(tmp, f"{flavour}_{name}.dagr")
                with open(buf, "wb") as f:
                    f.write(data)
                run = subprocess.run(
                    [sys.executable, "-m", "dagr.cli", "explain", "--schema", os.path.join(HERE, "team_schema.py"), buf,
                     "-o", "-", "--crate-dir", os.path.join(args.crates, flavour, "crate")],
                    env=dict(env, DAGR_GUIDE_FLAVOUR=flavour), capture_output=True, text=True)
                if run.returncode != 0:
                    sys.exit(f"explain failed for {flavour}/{name}:\n{run.stdout}\n{run.stderr}")
                records = [json.loads(line) for line in run.stdout.splitlines() if line.startswith("{")]
                out["flavours"][flavour][name] = {"hex": data.hex(), "records": records}
                print(f"{flavour:14} {name:7} {len(data):3} bytes, {len(records)} records")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as f:
        f.write("// Written by tools/build_flavours.py. Do not edit.\nwindow.DAGR_FLAVOURS = ")
        json.dump(out, f, separators=(",", ":"))
        f.write(";\n")
    print("written:", OUT)


if __name__ == "__main__":
    main()
