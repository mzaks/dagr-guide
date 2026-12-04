"""The schemas of the chapter on change (docs/evolve.html).

`product(layout)` is version 1 of a small shop's product. `CHANGES` lists what could be done
to it next: each entry gives version 2's fields, and one value written by each version that
shows the change at its worst. tools/build_evolve.py turns these into docs/data/evolve.js.
"""
from dagr.dsl import (DataGraph, Node, t, required, deprecated, int_val, string_val,
                      float_val, ref_val)

LAYOUTS = {"regular": {}, "packed": {"packed": True}, "frozen": {"frozen": True}}

# Each field: (source line shown on the page, the field itself).
NAME = ('"name"  >> t.utf8 >> required', lambda: "name" >> t.utf8 >> required)
PRICE = ('"price" >> t.u32 >> required', lambda: "price" >> t.u32 >> required)
UNIT = ('"unit"  >> t.utf8 >> required >> string_val("piece")', lambda: "unit" >> t.utf8 >> required >> string_val("piece"))
NOTE = ('"note"  >> t.utf8', lambda: "note" >> t.utf8)
V1 = [NAME, PRICE, UNIT, NOTE]
TEA = {"name": "tea", "price": 450, "unit": "box", "note": "loose"}


def graph(fields, layout):
    return DataGraph("Shop", root_type=t.ref("Product"),
                     node_types=[Node("Product", fields=[f[1]() for f in fields], **LAYOUTS[layout])])


def product(layout):
    return graph(V1, layout)


# id, label, version 2's fields, the value version 1 writes, the value version 2 writes.
CHANGES = [
    ("add-optional", "add an optional field",
     V1 + [('"stock" >> t.u32', lambda: "stock" >> t.u32)],
     TEA, dict(TEA, stock=12)),
    ("add-required-default", "add a required field with a default",
     V1 + [('"currency" >> t.utf8 >> required >> string_val("EUR")', lambda: "currency" >> t.utf8 >> required >> string_val("EUR"))],
     TEA, dict(TEA, currency="USD")),
    ("add-required", "add a required field without a default",
     V1 + [('"currency" >> t.utf8 >> required', lambda: "currency" >> t.utf8 >> required)],
     TEA, dict(TEA, currency="USD")),
    ("rename", "rename a field",
     [('"title" >> t.utf8 >> required', lambda: "title" >> t.utf8 >> required), PRICE, UNIT, NOTE],
     TEA, {"title": "tea", "price": 450, "unit": "box", "note": "loose"}),
    ("deprecate-optional", "deprecate an optional field",
     [NAME, PRICE, UNIT, ('"note"  >> t.utf8 >> deprecated', lambda: "note" >> t.utf8 >> deprecated)],
     TEA, {"name": "tea", "price": 450, "unit": "box"}),
    ("deprecate-required", "deprecate a required field",
     [NAME, ('"price" >> t.u32 >> required >> deprecated >> int_val(0)', lambda: "price" >> t.u32 >> required >> deprecated >> int_val(0)), UNIT, NOTE],
     TEA, {"name": "tea", "price": 0, "unit": "box", "note": "loose"}),
    ("remove", "remove a field",
     [NAME, PRICE, UNIT],
     TEA, {"name": "tea", "price": 450, "unit": "box"}),
    ("insert", "insert a field in the middle",
     [NAME, ('"sku"   >> t.utf8', lambda: "sku" >> t.utf8), PRICE, UNIT, NOTE],
     TEA, dict(TEA, sku="T-1")),
    ("change-type", "change a field's type",
     [NAME, ('"price" >> t.u64 >> required', lambda: "price" >> t.u64 >> required), UNIT, NOTE],
     TEA, dict(TEA, price=5_000_000_000)),
    ("optional-to-required", "make an optional field required",
     [NAME, PRICE, UNIT, ('"note"  >> t.utf8 >> required', lambda: "note" >> t.utf8 >> required)],
     {"name": "tea", "price": 450, "unit": "box"}, TEA),
    ("required-to-optional", "make a required field optional",
     [NAME, ('"price" >> t.u32', lambda: "price" >> t.u32), UNIT, NOTE],
     TEA, {"name": "tea", "unit": "box", "note": "loose"}),
    ("add-default", "give an existing required field a default",
     [NAME, ('"price" >> t.u32 >> required >> int_val(0)', lambda: "price" >> t.u32 >> required >> int_val(0)), UNIT, NOTE],
     TEA, {"name": "tea", "price": 0, "unit": "box", "note": "loose"}),
    ("change-default", "change a default",
     [NAME, PRICE, ('"unit"  >> t.utf8 >> required >> string_val("box")', lambda: "unit" >> t.utf8 >> required >> string_val("box")), NOTE],
     {"name": "tea", "price": 450, "unit": "piece", "note": "loose"}, TEA),
]


# ── Defaults for whole nodes: a paint whose colour defaults to a prefab.
def color():
    return Node("Color", fields=["r" >> t.u8 >> required, "g" >> t.u8 >> required,
                                 "b" >> t.u8 >> required, "a" >> t.u8 >> required], frozen=True) >> {
        "black": {"r": int_val(0), "g": int_val(0), "b": int_val(0), "a": int_val(255)},
        "white": {"r": int_val(255), "g": int_val(255), "b": int_val(255), "a": int_val(255)},
    }


COLORS = {"black": (0, 0, 0, 255), "white": (255, 255, 255, 255), "red": (200, 30, 30, 255)}


def paint_before():
    return DataGraph("Art", root_type=t.ref("Paint"),
                     node_types=[Node("Paint", fields=["label" >> t.utf8 >> required], packed=True)])


def paint():
    return DataGraph("Art", root_type=t.ref("Paint"), node_types=[
        Node("Paint", fields=["label" >> t.utf8 >> required,
                              "color" >> t.ref("Color") >> required >> ref_val("black"),
                              "opacity" >> t.f32 >> required >> float_val(1.0)], packed=True),
        color()])
