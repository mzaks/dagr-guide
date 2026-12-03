"""One 32-bit and one 64-bit float in a packed node. For the floats section of chapter 2."""
from dagr.dsl import DataGraph, Node, t, required

FLOATS = DataGraph("Floats", root_type=t.ref("Pair"), node_types=[
    Node("Pair", fields=["single" >> t.f32 >> required, "double" >> t.f64 >> required], packed=True),
])
