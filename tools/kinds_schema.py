"""Enums, unions and lists of every kind chapters 8 and 9 show, in one packed node."""
from dagr.dsl import DataGraph, Node, Enum, UnionType, t, required

KINDS = DataGraph("Kinds", root_type=t.ref("All"), node_types=[
    Node("All", packed=True, fields=[
        "history" >> t.ref("Status").array >> required,
        "gappy" >> t.ref("Status").array_with_optionals >> required,
        "coins" >> t.ref("Coin").array >> required,
        "days" >> t.ref("Weekday").array >> required,
        "countries" >> t.ref("Country").array >> required,
        "expr" >> t.ref("Expr") >> required,
        "numbers" >> t.u32.array >> required,
        "numbers_gaps" >> t.u32.array_with_optionals >> required,
        "bools" >> t.bool.array >> required,
        "bools_gaps" >> t.bool.array_with_optionals >> required,
        "texts" >> t.utf8.array >> required,
        "texts_gaps" >> t.utf8.array_with_optionals >> required,
        "cells" >> t.ref("Cell").array >> required,
        "cells_gaps" >> t.ref("Cell").array_with_optionals >> required,
        "labels" >> t.ref("Label") >> required,
    ]),
    Enum("Status", ["ok", "notFound", "teapot"], values=[200, 404, 418]),          # 3 cases: 2 bits
    Enum("Coin", ["heads", "tails"]),                                              # 2 cases: 1 bit
    Enum("Weekday", ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]),            # 7 cases: 4 bits
    Enum("Label", ["family", "friend", "colleague", "vip"], as_bitset=True),       # flags: a bit each
    Enum("Country", ["c%d" % i for i in range(200)]),                              # 200 cases: a byte
    UnionType("Expr", types=[("num", t.i32), ("name", t.utf8), ("neg", t.ref("Expr")), ("sum", t.ref("Expr").array)]),
    UnionType("Cell", types=[("whole", t.i64), ("real", t.f64), ("text", t.utf8), ("flag", t.bool)]),
])
