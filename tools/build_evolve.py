#!/usr/bin/env python3
"""Write docs/data/evolve.js for the chapter on change: for every change of
tools/evolve_schema.py and every layout, what each version writes, what each version reads
from the other's bytes, and what Dagr's compatibility check says. The page computes none of it.

Everything comes from Dagr: the bytes from its reference writer, the readings from its
reference reader, the verdicts from the code behind `dagr check`. The script adds one thing of
its own: it asserts that the readings and the verdicts tell the same story.

    python3 tools/build_evolve.py [--dagr ~/dev/RethinkingDagr] [--check]
"""
import argparse
import contextlib
import io
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "docs", "data", "evolve.js")


def build():
    import evolve_schema as es
    from dagr import __version__ as dagr_version
    from dagr.cli import _print_report
    from dagr.ir import library_to_ir
    from dagr.receipt import build_receipt, compare_libraries
    from dagr.runtime.dagr_model import DagrNode
    from dagr.runtime.dagr_restore import restore
    from dagr.runtime.dagr_serialize import serialize

    def fields_of(g, node="Product"):
        return next(n for n in g.node_types if n.name == node).fields

    def read(g, data):
        """What a program built from `g` gets from `data`: {"fields": [[name, value]]} or {"error"}."""
        try:
            got = restore(g, data).fields
        except Exception as e:
            return {"error": str(e) or type(e).__name__}
        return {"fields": [[f.name, got.get(f.name)] for f in fields_of(g)]}

    def shown_as(result, verdict):
        """For the page: a whole number too large for JavaScript goes as "#digits"."""
        out = dict(result, verdict=verdict)
        if "fields" in out:
            out["fields"] = [[n, "#%d" % v if isinstance(v, int) and not isinstance(v, bool) and abs(v) >= 2 ** 53 else v]
                             for n, v in out["fields"]]
        return out

    def expected(reader, writer, value):
        """What the reader should get, field by field (a field is its position): the value
        that was written, or what an absent field means to this reader."""
        out = []
        for i, f in enumerate(fields_of(reader)):
            w = fields_of(writer)
            v = value.get(w[i].name) if i < len(w) else None
            if v is None and f.options.is_required:
                if f.default is None:
                    return None
                v = f.default._payload
            out.append(v)
        return out

    def judge(result, reader, writer, value):
        want = expected(reader, writer, value)
        if "error" in result:
            return "error"
        return "ok" if want is not None and [v for _, v in result["fields"]] == want else "wrong"

    entries = {}
    for layout in es.LAYOUTS:
        old = es.product(layout)
        for cid, label, v2, old_value, new_value in es.CHANGES:
            new = es.graph(v2, layout)
            old_bytes = serialize(old, DagrNode("Product", dict(old_value)))
            new_bytes = serialize(new, DagrNode("Product", dict(new_value)))
            report = compare_libraries(library_to_ir("Shop", [old], wire_format_version=1),
                                       library_to_ir("Shop", [new], wire_format_version=1))
            shown = io.StringIO()
            with contextlib.redirect_stdout(shown):
                _print_report(report)
            wire = report["schemas"]["Shop"].get("wire")
            wire = wire if isinstance(wire, dict) else None
            backward, forward = read(new, old_bytes), read(old, new_bytes)
            b, f = judge(backward, new, old, old_value), judge(forward, old, new, new_value)
            # The check and the readings must tell one story.
            if not wire:
                assert b == f == "ok", (layout, cid, b, f, backward, forward)
            else:
                # Only a removal is refused although both readings are fine: the harm comes later,
                # when the freed position is given to another field. And a frozen node that is the
                # whole buffer can hide what would go wrong were it inside another node (spec/14 §9).
                assert (b, f) != ("ok", "ok") or cid in ("remove",) or layout == "frozen", (layout, cid, "a break that no reading shows")
            entries[layout + "/" + cid] = {
                "old": [s for s, _ in es.V1], "new": [s for s, _ in v2],
                "oldValue": old_value, "newValue": new_value,   # (5,000,000,000 is within JavaScript's whole numbers)
                "oldBytes": old_bytes.hex(), "newBytes": new_bytes.hex(),
                "backward": shown_as(backward, b), "forward": shown_as(forward, f),
                "wire": wire["error"] if wire else None, "quiet": bool(wire) and (b, f) == ("ok", "ok"), "bump": report["required_bump"],
                "check": shown.getvalue().rstrip("\n"),
            }

    # Defaults for whole nodes.
    art, before = es.paint(), es.paint_before()
    art.check_compatibility_with(before)
    paints = {}
    for cname, rgba in es.COLORS.items():
        for opacity in (1.0, 0.5):
            value = DagrNode("Paint", {"label": "sky", "color": DagrNode("Color", dict(zip("rgba", rgba))), "opacity": opacity})
            data = serialize(art, value)
            back = restore(art, data).fields
            assert back["opacity"] == opacity and tuple(back["color"].fields[k] for k in "rgba") == rgba
            paints["%s/%s" % (cname, opacity)] = data.hex()
    older = serialize(before, DagrNode("Paint", {"label": "sky"}))
    got = restore(art, older).fields
    assert got["opacity"] == 1.0 and got["label"] == "sky"
    black = dict(got["color"].fields)                       # nothing was stored: the reader built the prefab
    assert tuple(black[k] for k in "rgba") == es.COLORS["black"]

    receipt = build_receipt(library_to_ir("Shop", [es.product("packed")], wire_format_version=1),
                            tool_version="dagr " + dagr_version, generated_at="2026-12-04T09:00:00Z", command="dagr build")
    return {"layouts": list(es.LAYOUTS), "changes": [[c[0], c[1]] for c in es.CHANGES], "entries": entries,
            "paints": paints, "paintBefore": older.hex(),
            "black": black, "receipt": receipt}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    ap.add_argument("--check", action="store_true", help="compare with the committed file instead of writing it")
    args = ap.parse_args()
    sys.path[:0] = [args.dagr, HERE]
    text = "// Written by tools/build_evolve.py from Dagr's reference writer, reader and compatibility check. Do not edit.\nvar EVOLVE = " + \
        json.dumps(build(), indent=1, sort_keys=True) + ";\n"
    if args.check:
        same = os.path.exists(OUT) and open(OUT).read() == text
        print("docs/data/evolve.js is what Dagr gives today" if same else "docs/data/evolve.js is STALE: run tools/build_evolve.py")
        sys.exit(0 if same else 1)
    with open(OUT, "w") as f:
        f.write(text)
    print("wrote", os.path.relpath(OUT), len(text), "bytes")


if __name__ == "__main__":
    main()
