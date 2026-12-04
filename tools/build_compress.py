#!/usr/bin/env python3
"""Write docs/data/compress.js for the chapter on compression: real sizes of one real data
set, the commit log of Dagr's own repository, as JSON Lines and as a Dagr DataSink, under
several ways of compressing it. The page measures nothing itself.

The log is read up to a pinned commit, so the numbers do not move when Dagr gets new commits.
Sizes can differ by a few bytes with another version of zlib or zstd.

    python3 tools/build_compress.py [--dagr ~/dev/RethinkingDagr] [--check]    (Python 3.14+, for zstd)
"""
import argparse
import gzip
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "docs", "data", "compress.js")
PIN = "420db0d"                      # the last commit of Dagr that is counted
BLOCKS = [1, 2, 4, 8, 16, 32, 64, 128, 256]
WANTED = 10                          # "show me the latest ten"
TRAIN = 400                          # records a dictionary is trained on; the rest are measured


def commits(repo):
    out = subprocess.run(["git", "-C", repo, "log", "--reverse", "--format=%H%x09%at%x09%s", "--shortstat", PIN],
                         capture_output=True, text=True, check=True).stdout
    recs = []
    for line in out.splitlines():
        if re.match(r"^[0-9a-f]{40}\t", line):
            h, when, subject = line.split("\t", 2)
            recs.append({"id": h, "time": int(when), "subject": subject, "files": 0, "added": 0, "removed": 0})
        elif "changed" in line:
            for key, word in (("files", "file"), ("added", "insertion"), ("removed", "deletion")):
                m = re.search(r"(\d+) " + word, line)
                recs[-1][key] = int(m.group(1)) if m else 0
    return recs


def build(repo):
    from compression import zstd
    from dagr.dsl import DataSink, Node, t, required
    from dagr.runtime import dagr_sink as ds
    from dagr.runtime.dagr_model import DagrNode

    recs = commits(repo)
    sink = DataSink("History", node_types=[Node("Commit", fields=[
        "id" >> t.data >> required, "time" >> t.u64 >> required, "subject" >> t.utf8 >> required,
        "files" >> t.u32 >> required, "added" >> t.u32 >> required, "removed" >> t.u32 >> required])], doubly_linked=True)
    stream = ds.serialize_sink(sink, [(0, DagrNode("Commit", dict(r, id=bytes.fromhex(r["id"])))) for r in recs])
    back = [v.fields for _, _, v in ds.iter_sink_records(sink, stream)]
    assert [dict(b, id=b["id"].hex()) for b in back] == recs, "the sink does not read back as the log"
    start = ds.sink_records_start(stream)
    parts = [stream[start + r.start:start + r.end] for r in ds.iter_sink_ranges(sink, stream)]
    lines = [json.dumps(r, separators=(",", ":"), ensure_ascii=False).encode() + b"\n" for r in recs]
    jsonl, dagr = b"".join(lines), b"".join(parts)

    def z(b, d=None):
        out = zstd.compress(b, level=3, zstd_dict=d)
        assert zstd.decompress(out, zstd_dict=d) == b
        return len(out)

    def g(b):
        return len(gzip.compress(b, 6, mtime=0))

    def both(f):
        return {"json": f(lines, jsonl), "dagr": f(parts, dagr)}

    dicts = {"json": zstd.train_dict(lines[:TRAIN], 4096), "dagr": zstd.train_dict(parts[:TRAIN], 4096)}
    rest = {"json": lines[TRAIN:], "dagr": parts[TRAIN:]}

    def blocks(k):
        out = {"records": k}
        for name, items in (("json", lines), ("dagr", parts)):
            chunks = [b"".join(items[i:i + k]) for i in range(0, len(items), k)]
            sizes = [z(c) + 4 for c in chunks]                  # each block behind a 4-byte length
            need = -(-WANTED // k)                              # blocks that hold the latest ten
            out[name] = {"total": sum(sizes), "blocks": len(chunks),
                         "read": sum(sizes[-need:]), "unpacked": sum(len(c) for c in chunks[-need:])}
        return out

    return {
        "pin": PIN, "count": len(recs), "wanted": WANTED, "train": TRAIN,
        "sample": [l.decode().rstrip("\n") for l in lines[-3:]],
        "sampleDagr": [p.hex() for p in parts[-3:]],
        "text": sum(len(r["subject"].encode()) for r in recs), "ids": 20 * len(recs),
        "raw": both(lambda items, whole: len(whole)),
        "gzip": both(lambda items, whole: g(whole)),
        "zstd": both(lambda items, whole: z(whole)),
        "each": both(lambda items, whole: sum(z(i) for i in items)),
        "restRaw": {n: sum(map(len, rest[n])) for n in rest},
        "restEach": {n: sum(z(i) for i in rest[n]) for n in rest},
        "restDict": {n: sum(z(i, dicts[n]) for i in rest[n]) for n in rest},
        "dictSize": {n: len(dicts[n].dict_content) for n in dicts},
        "blocks": [blocks(k) for k in BLOCKS] + [dict(blocks(len(recs)), whole=True)],
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    sys.path.insert(0, args.dagr)
    text = "// Written by tools/build_compress.py: measured sizes of Dagr's commit log. Do not edit.\nvar COMPRESS = " + \
        json.dumps(build(args.dagr), indent=1, sort_keys=True, ensure_ascii=False) + ";\n"
    if args.check:
        same = os.path.exists(OUT) and open(OUT, encoding="utf-8").read() == text
        print("docs/data/compress.js is what the measurement gives today" if same else "docs/data/compress.js is STALE: run tools/build_compress.py")
        sys.exit(0 if same else 1)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote", os.path.relpath(OUT), len(text), "bytes")


if __name__ == "__main__":
    main()
