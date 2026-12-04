"""The data the chapter on performance measures in the reader's browser: a list of people as
regular nodes. tools/build_perf.py copies this file to a scratch directory as schema.py and
runs `dagr build` there, so the page runs Dagr's own generated TypeScript."""
from dagr.dsl import DataGraph, Node, t, required
from dagr.config import Library, TypeScript

crowd = DataGraph("Crowd", root_type=t.ref("People"), node_types=[
    Node("People", fields=["people" >> t.ref("Person").array]),
    Node("Person", fields=["name" >> t.utf8 >> required, "city" >> t.utf8, "age" >> t.u8, "score" >> t.u32,
                           "active" >> t.bool]),
])
library = Library("Perf", schemas=[crowd], targets=[TypeScript(out="gen")], wire_format_version=1)
