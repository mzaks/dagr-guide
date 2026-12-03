"""A stream of events: three kinds of record, appended forever. For chapter 10.

`OLD` is the same sink before `Purchase` existed: what an old reader knows."""
from dagr.dsl import DataSink, Node, t, required

_CLICK = lambda: Node("Click", fields=["x" >> t.i32 >> required, "y" >> t.i32 >> required])
_VIEW = lambda: Node("PageView", fields=["url" >> t.utf8 >> required, "ms" >> t.u32 >> required])
_BUY = lambda: Node("Purchase", fields=["item" >> t.utf8 >> required, "cents" >> t.u32 >> required])


def events(doubly_linked=False):
    return DataSink("Events", node_types=[_CLICK(), _VIEW(), _BUY()], doubly_linked=doubly_linked)


OLD = DataSink("Events", node_types=[_CLICK(), _VIEW()])
