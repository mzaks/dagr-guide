"""The guide's sample graph: a team and its people.

One schema, written five ways. `FLAVOUR` (the environment variable
DAGR_GUIDE_FLAVOUR) picks the layout of the two node types; the fields are
the same in all of them, so the same data can be written in each.
"""
import os

from dagr.dsl import DataGraph, Node, t, required
from dagr.config import Library, Rust

# flavour -> (Team's layout, Person's layout)
FLAVOURS = {
    "regular":       ({}, {}),
    "frozen":        ({"frozen": True}, {"frozen": True}),
    "packed":        ({"packed": True}, {"packed": True}),
    "frozen_packed": ({"frozen": True, "packed": True}, {"frozen": True, "packed": True}),
    # The mix: a team that can grow new fields, holding small fixed people.
    "mixed":         ({}, {"frozen": True, "packed": True}),
}


def team_graph(flavour):
    team, person = FLAVOURS[flavour]
    return DataGraph("Roster", root_type=t.ref("Team"), node_types=[
        Node("Team", fields=[
            "name"    >> t.utf8 >> required,
            "founded" >> t.u16,
            "lead"    >> t.ref("Person"),
            "members" >> t.ref("Person").array,
        ], **team),
        Node("Person", fields=[
            "name"  >> t.utf8 >> required,
            "age"   >> t.u8,
            "score" >> t.u32,
        ], **person),
    ])


TEAM = team_graph(os.environ.get("DAGR_GUIDE_FLAVOUR", "regular"))
library = Library("team", schemas=[TEAM], targets=[Rust(out="rust")])
