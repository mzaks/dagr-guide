#!/usr/bin/env python3
"""Write docs/data/shared.js: where Dagr places every field of the region of chapter 12
(tools/status_schema.py). The page writes values at these places; it computes none itself.

    python3 tools/build_shared.py [--dagr ~/dev/RethinkingDagr] [--check]
"""
import argparse
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "docs", "data", "shared.js")
KINDS = {"temperature": "f32", "rounds": "u64", "level": "u8", "running": "bool", "name": "text"}
ORDER = ["temperature", "rounds", "level", "running", "name"]            # as the schema declares them


def manifest():
    import status_schema
    from dagr.layout import compute_layout, BitSlot
    plain, locked = compute_layout(status_schema.status("none")), compute_layout(status_schema.status("seqlock"))
    node = locked.nodes["Machine"]
    assert plain.nodes["Machine"].fields == node.fields and plain.byte_size == locked.byte_size
    fields = []
    for name in ORDER:
        p = node.fields[name]
        f = {"name": name, "kind": KINDS[name]}
        if isinstance(p.value, BitSlot):
            f.update(byte=p.value.byte, bit=p.value.bit)
        else:
            f.update(offset=p.value.offset, size=p.value.size)
        if p.present is not None:
            f["present"] = {"byte": p.present.byte, "bit": p.present.bit}
        fields.append(f)
    return {"size": locked.byte_size, "fields": fields, "counter": node.reserved["counter"], "dataEnd": node.data_end}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    ap.add_argument("--check", action="store_true", help="fail if the committed file is not what Dagr computes now")
    args = ap.parse_args()
    if os.path.isdir(args.dagr):
        sys.path.insert(0, args.dagr)
    sys.path.insert(0, HERE)
    text = "// Written by tools/build_shared.py from Dagr's own layout. Do not edit.\nwindow.DAGR_SHARED = " + \
        json.dumps(manifest(), separators=(",", ":")) + ";\n"
    if args.check:
        sys.exit(0 if open(OUT).read() == text else "docs/data/shared.js is stale: run tools/build_shared.py")
    with open(OUT, "w") as f:
        f.write(text)
    print(text)


if __name__ == "__main__":
    main()
