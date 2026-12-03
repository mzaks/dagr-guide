"""A label and a list of 32-bit floats that can be asked to sit on a boundary. For chapter 11."""
from dagr.dsl import DataGraph, Node, t, aligned


def sensor(n=None):
    readings = "readings" >> t.f32.array
    if n:
        readings = readings >> aligned(n)
    return DataGraph("Sensors", root_type=t.ref("Sensor"), node_types=[
        Node("Sensor", fields=["label" >> t.utf8, readings]),
    ])
