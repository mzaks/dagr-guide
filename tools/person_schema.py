"""One person, as a regular node, and a list of them. For chapter 7."""
from dagr.dsl import DataGraph, Node, t, required

_PERSON = dict(fields=[
    "name"  >> t.utf8,
    "age"   >> t.u8,
    "score" >> t.u32,
])
PERSON = DataGraph("People", root_type=t.ref("Person"), node_types=[Node("Person", **_PERSON)])
CROWD = DataGraph("Crowds", root_type=t.ref("Crowd"), node_types=[
    Node("Crowd", fields=["people" >> t.ref("Person").array]),
    Node("Person", **_PERSON),
])
