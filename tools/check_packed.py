#!/usr/bin/env python3
"""The packed writer the pages run (docs/packed.js) against the real things: Dagr's Python
reference writer for the Dagr bytes, protoc for the Protocol Buffers bytes.

    python3 tools/check_packed.py [--dagr ~/dev/RethinkingDagr]      (needs node and protoc)
"""
import argparse
import json
import os
import random
import struct
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.join(os.path.dirname(HERE), "docs")
NODE = r"""
const fs = require("fs"), path = require("path"), docs = process.argv[process.argv.length - 1];
const guide = fs.readFileSync(path.join(docs, "guide.js"), "utf8");
const Enc = new Function(guide.slice(guide.indexOf("var Enc"), guide.indexOf("// Bytes on the page")) + "; return Enc")();
const plural = (n, w) => n + " " + w + (n == 1 ? "" : "s");
const Packed = new Function("Enc", "plural", fs.readFileSync(path.join(docs, "packed.js"), "utf8") + "; return Packed")(Enc, plural);
const hex = (b) => Buffer.from(b).toString("hex");
const special = { nan: NaN, inf: Infinity, "-inf": -Infinity, "-0": -0 };
for (const m of JSON.parse(fs.readFileSync(0, "utf8"))) {
  if (typeof m.temp == "string") m.temp = special[m.temp];
  const out = [Packed.dagr(m), Packed.proto(m), Packed.proto(m, { sint: true })];
  for (const o of out) {
    const cover = new Array(o.bytes.length).fill(0);
    o.regions.forEach((r) => { for (let i = r.start; i < r.stop; i++) cover[i]++; });
    if (!cover.every((c) => c == 1)) throw new Error("a byte is not explained exactly once: " + JSON.stringify(m));
  }
  console.log(out.map((o) => hex(o.bytes)).join(" "));
}
"""
PROTO = 'syntax = "proto3";\nmessage Reading { optional string sensor = 1; optional uint32 count = 2; optional %s delta = 3; ' \
        'optional float temp = 4; repeated uint32 samples = 5; }\n'


def cases():
    rnd = random.Random(6)
    temps = [0.0, "-0", 1.0, -1.0, 21.5, 21.3, 0.1, 1048575.0, 2097151.0, 2097152.0, -2097151.0, 3.5e10, 65504.0, 65536.5,
             1e-5, 6.103515625e-05, "nan", "inf", "-inf", 100.25, 4096.0, -0.5]
    counts = [0, 1, 127, 128, 16383, 16384, 2097151, 2097152, 4294967295]
    deltas = [0, 1, -1, 63, -64, 64, -65, 1048575, -1048576, 1048576, 2147483647, -2147483648]
    lists = [[], [0], [127], [128], [1, 2, 3], [300, 400], [1, 300], [65535] * 9, list(range(120, 137)), [5] * 40]
    for i in range(max(len(temps), len(counts), len(deltas), len(lists))):
        yield {"sensor": ["", "a", "kitchen", "ᛞ north 🙂", "x" * 130][i % 5], "count": counts[i % len(counts)],
               "delta": deltas[i % len(deltas)], "temp": temps[i % len(temps)], "samples": lists[i % len(lists)]}
    for _ in range(200):
        yield {"sensor": "s" * rnd.randrange(0, 20), "count": rnd.choice([rnd.randrange(200), rnd.randrange(1 << 32)]),
               "delta": rnd.choice([rnd.randrange(-100, 100), rnd.randrange(-1 << 31, 1 << 31)]),
               "temp": rnd.choice([float(rnd.randrange(-5000, 5000)), rnd.randrange(-800, 800) / 8, rnd.uniform(-1e6, 1e6)]),
               "samples": [rnd.choice([rnd.randrange(128), rnd.randrange(65536)]) for _ in range(rnd.randrange(0, 12))]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    args = ap.parse_args()
    if os.path.isdir(args.dagr):
        sys.path.insert(0, args.dagr)
    sys.path.insert(0, HERE)
    from dagr.runtime.dagr_model import DagrNode
    from dagr.runtime.dagr_serialize import serialize
    import reading_schema

    all_cases = list(cases())
    ours = subprocess.run(["node", "-e", NODE, DOCS], input=json.dumps(all_cases), capture_output=True, text=True)
    if ours.returncode:
        sys.exit(ours.stderr)
    special = {"nan": float("nan"), "inf": float("inf"), "-inf": float("-inf"), "-0": -0.0}
    bad = 0
    with tempfile.TemporaryDirectory() as tmp:
        for kind in ("int32", "sint32"):
            with open(os.path.join(tmp, kind + ".proto"), "w") as f:
                f.write(PROTO % kind)
        for case, line in zip(all_cases, ours.stdout.splitlines()):
            dagr_js, proto_js, sint_js = line.split(" ") if line.strip() else ("", "", "")
            temp = special.get(case["temp"], case["temp"]) if isinstance(case["temp"], str) else case["temp"]
            temp = struct.unpack("<f", struct.pack("<f", temp))[0]
            want = [serialize(reading_schema.READING, DagrNode("Reading", dict(case, temp=temp))).hex()]
            text = 'sensor: %s count: %d delta: %d temp: %s %s' % (
                json.dumps(case["sensor"], ensure_ascii=False), case["count"], case["delta"],
                {"nan": "nan", "inf": "inf", "-inf": "-inf", "-0": "-0"}.get(case["temp"], repr(temp)) if isinstance(case["temp"], str) else repr(temp),
                " ".join("samples: %d" % s for s in case["samples"]))
            for kind in ("int32", "sint32"):
                want.append(subprocess.run(["protoc", "--encode=Reading", "-I", tmp, os.path.join(tmp, kind + ".proto")],
                                           input=text.encode(), capture_output=True, check=True).stdout.hex())
            for what, a, b in zip(("dagr", "protobuf", "protobuf sint32"), (dagr_js, proto_js, sint_js), want):
                if a != b:
                    bad += 1
                    print(f"DIFFERS {what} {case}\n  ours   {a}\n  theirs {b}")
    print(f"{bad} FAILED" if bad else f"all {3 * len(all_cases)} checks pass")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
