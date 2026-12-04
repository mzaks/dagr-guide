"""The small project the chapter on tools runs Dagr's tools on: a team as a graph, and a
stream of events as a sink. tools/build_tools.py copies this file to a scratch directory as
schema.py and runs the real `dagr` commands there."""
from dagr.dsl import DataGraph, DataSink, Node, Enum, t, required
from dagr.config import Library, Rust

org = DataGraph("Org", root_type=t.ref("Team"), node_types=[
    Node("Team", fields=["name" >> t.utf8 >> required, "lead" >> t.ref("Person"), "members" >> t.ref("Person").array]),
    Node("Person", fields=["name" >> t.utf8 >> required, "age" >> t.u8, "role" >> t.ref("Role"), "manager" >> t.ref("Person")]),
    Enum("Role", ["engineer", "designer", "writer"]),
])
events = DataSink("Events", node_types=[
    Node("Click", fields=["x" >> t.i32 >> required, "y" >> t.i32 >> required]),
    Node("PageView", fields=["url" >> t.utf8 >> required, "ms" >> t.u32]),
], doubly_linked=True)
library = Library("Demo", schemas=[org, events], targets=[Rust(out="gen/rust", features=["lazy"])], wire_format_version=1)
