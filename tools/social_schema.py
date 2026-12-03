"""The guide's second sample: people and their friends. A graph that may share and cycle.

DAGR_GUIDE_PACKED=1 declares Person packed, to show what a layout without pointers does.
"""
import os

from dagr.dsl import DataGraph, Node, t, required
from dagr.config import Library, Rust


def social_graph(packed=False):
    return DataGraph("Social", root_type=t.ref("Person"), node_types=[
        Node("Person", fields=[
            "name"    >> t.utf8 >> required,
            "friends" >> t.ref("Person").array,
        ], packed=packed),
    ])


SOCIAL = social_graph(os.environ.get("DAGR_GUIDE_PACKED") == "1")
library = Library("social", schemas=[SOCIAL], targets=[Rust(out="rust")])
