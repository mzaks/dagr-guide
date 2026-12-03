"""The guide's third sample: one sensor reading, as a packed node. For chapter 6."""
from dagr.dsl import DataGraph, Node, t, required

READING = DataGraph("Readings", root_type=t.ref("Reading"), node_types=[
    Node("Reading", fields=[
        "sensor"  >> t.utf8 >> required,
        "count"   >> t.u32 >> required,
        "delta"   >> t.i32 >> required,
        "temp"    >> t.f32 >> required,
        "samples" >> t.u16.array >> required,
    ], packed=True),
])
