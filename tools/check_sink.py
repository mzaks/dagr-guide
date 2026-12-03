#!/usr/bin/env python3
"""The DataSink of chapter 10 (docs/sink.js) against Dagr's Python reference implementation:
the stream's bytes, plain and doubly linked; what a reader that knows all three kinds of record
sees and what an older one sees; every way of cutting the stream short; reading from the end.

    python3 tools/check_sink.py [--dagr ~/dev/RethinkingDagr]      (needs node)
"""
import argparse
import json
import os
import random
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.join(os.path.dirname(HERE), "docs")
NODE = r"""
const fs = require("fs"), path = require("path"), docs = process.argv[process.argv.length - 1];
const guide = fs.readFileSync(path.join(docs, "guide.js"), "utf8");
const Enc = new Function(guide.slice(guide.indexOf("var Enc"), guide.indexOf("// Bytes on the page")) + "; return Enc")();
const plural = (n, w) => n + " " + w + (n == 1 ? "" : "s");
const Sink = new Function("Enc", "plural", fs.readFileSync(path.join(docs, "sink.js"), "utf8") + "; return Sink")(Enc, plural);
const hex = (b) => Buffer.from(b).toString("hex");
const seen = (r) => r.value ? r.value : { unknown: r.id };
for (const records of JSON.parse(fs.readFileSync(0, "utf8"))) {
  const line = {};
  for (const doubly of [false, true]) {
    const out = Sink.stream(records, doubly), cover = new Array(out.bytes.length).fill(0);
    out.regions.forEach((r) => { for (let i = r.start; i < r.stop; i++) cover[i]++; });
    if (!cover.every((n) => n == 1)) throw new Error("a byte is not explained exactly once");
    const k = doubly ? "linked" : "plain";
    line[k] = hex(out.bytes);
    line[k + "New"] = Sink.read(out.bytes, 3, doubly).records.map(seen);
    line[k + "Old"] = Sink.read(out.bytes, 2, doubly).records.map(seen);
    line[k + "Cuts"] = out.bytes.map((_, i) => Sink.read(out.bytes.slice(0, i + 1), 3, doubly).records.length);
    if (doubly) line.back = Sink.readBack(out.bytes, records.length).map(seen);
  }
  console.log(JSON.stringify(line));
}
"""


def cases():
    rnd = random.Random(10)
    yield []
    yield [dict(type="Click", x=10, y=-3), dict(type="PageView", url="/home", ms=1200), dict(type="Purchase", item="tea", cents=450),
           dict(type="Click", x=70000, y=2 ** 31 - 1)]
    yield [dict(type="PageView", url="u" * 200, ms=0), dict(type="Click", x=-2 ** 31, y=-1), dict(type="Purchase", item="ᛞ 🙂", cents=2 ** 32 - 1)]

    def one():
        pick = rnd.randrange(3)
        n = lambda signed: rnd.choice([rnd.randrange(200), rnd.randrange(2 ** 31)]) * (rnd.choice([1, -1]) if signed else 1)
        if pick == 0: return dict(type="Click", x=n(True), y=n(True))
        if pick == 1: return dict(type="PageView", url="/" + "p" * rnd.randrange(150), ms=n(False))
        return dict(type="Purchase", item="i" * rnd.randrange(20), cents=n(False))
    for _ in range(80):
        yield [one() for _ in range(rnd.randrange(1, 12))]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    args = ap.parse_args()
    if os.path.isdir(args.dagr):
        sys.path.insert(0, args.dagr)
    sys.path.insert(0, HERE)
    from dagr.runtime.dagr_model import DagrNode
    from dagr.runtime.dagr_sink import serialize_sink, restore_sink, iter_sink_records_reverse
    import events_schema as E

    names = ["Click", "PageView", "Purchase"]
    old_linked = E.events(True)
    old_linked.node_types = old_linked.node_types[:2]

    def seen(tid, value):
        if not isinstance(value, DagrNode):
            return {"unknown": tid}
        return dict(type=names[tid], **value.fields)

    all_cases = list(cases())
    ours = subprocess.run(["node", "-e", NODE, DOCS], input=json.dumps(all_cases), capture_output=True, text=True)
    if ours.returncode:
        sys.exit(ours.stderr)
    bad = checks = 0
    for case, line in zip(all_cases, ours.stdout.splitlines()):
        got = json.loads(line)
        records = [(names.index(r["type"]), DagrNode(r["type"], {k: v for k, v in r.items() if k != "type"})) for r in case]
        want = {}
        for key, doubly in (("plain", False), ("linked", True)):
            sink, old = E.events(doubly), (old_linked if doubly else E.OLD)
            data = serialize_sink(sink, records)
            want[key] = data.hex()
            want[key + "New"] = [seen(t, v) for t, v in restore_sink(sink, data)]
            want[key + "Old"] = [seen(t, v) for t, v in restore_sink(old, data)]
            want[key + "Cuts"] = [len(restore_sink(sink, data[:i + 1])) for i in range(len(data))]
            if doubly:
                want["back"] = [seen(t, v) for _, t, v in iter_sink_records_reverse(sink, data)]
        for key in want:
            checks += 1
            if got[key] != want[key]:
                bad += 1
                if bad < 8:
                    print(f"DIFFERS {key} {json.dumps(case)[:100]}\n  ours   {str(got[key])[:260]}\n  theirs {str(want[key])[:260]}")
    print(f"{bad} FAILED" if bad else f"all {checks} checks pass")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
