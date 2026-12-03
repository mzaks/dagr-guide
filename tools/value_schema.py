"""Any JSON-shaped value, as a Dagr schema. For chapter 8."""
from dagr.dsl import DataGraph, Node, UnionType, t, required

VALUE = DataGraph("Anything", root_type=t.ref("Document"), node_types=[
    Node("Document", fields=["value" >> t.ref("Value") >> required], packed=True),
    UnionType("Value", types=[
        ("null", t.bool),
        ("boolean", t.bool),
        ("integer", t.i64),
        ("number", t.f64),
        ("text", t.utf8),
        ("list", t.ref("Value").array),
        ("map", t.ref("Entry").array),
    ]),
    Node("Entry", fields=[
        "key" >> t.utf8 >> required,
        "value" >> t.ref("Value") >> required,
    ], packed=True),
])
