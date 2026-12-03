"""A fixed region of memory that two programs share. For chapter 12."""
from dagr.dsl import SharedBuffer, Node, t, required, cap


def status(concurrency="none"):
    return SharedBuffer("Status", root_type="Machine", concurrency=concurrency, node_types=[
        Node("Machine", frozen=True, fields=[
            "temperature" >> t.f32 >> required,
            "rounds"      >> t.u64 >> required,
            "level"       >> t.u8 >> required,
            "running"     >> t.bool >> required,
            "name"        >> t.utf8 >> cap(12),
        ]),
    ])
