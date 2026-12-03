"""Floats of every kind in a packed node. For the floats section of chapter 2."""
from dagr.dsl import DataGraph, Node, t, required, raw


def floats(plain=False):
    """`plain` marks the two lists `raw`: their elements are written as plain bytes."""
    mark = (lambda f: f >> raw) if plain else (lambda f: f)
    return DataGraph("Floats", root_type=t.ref("All"), node_types=[
        Node("All", packed=True, fields=[
            "single" >> t.f32 >> required, "double" >> t.f64 >> required,
            "half" >> t.f16 >> required, "brain" >> t.bf16 >> required,
            mark("singles" >> t.f32.array >> required), mark("doubles" >> t.f64.array >> required),
        ]),
    ])
