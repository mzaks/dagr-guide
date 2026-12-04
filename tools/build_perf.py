#!/usr/bin/env python3
"""Write docs/data/perf.js for the chapter on performance: Dagr's own generated TypeScript for
tools/perf_schema.py, its TypeScript runtime and tools/perf_entry.ts, bundled into one script
the page can run. The page then measures, in the reader's browser, the same tasks done with
the browser's JSON and with that code.

Before writing, the bundle is run in node and checked: the bytes it writes are the bytes of
Dagr's Python reference writer for the same people, and every task returns the same number
whichever way it is done.

    python3 tools/build_perf.py [--dagr ~/dev/RethinkingDagr] [--check]
    (needs node, and esbuild from the Dagr checkout's targets/typescript/node_modules)
"""
import argparse
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "docs", "data", "perf.js")
COUNTS = [1, 7, 200, 2000]
NAMES = ["Ada Lovelace", "Alan Turing", "Grace Hopper", "Edsger Dijkstra", "Barbara Liskov", "Donald Knuth",
         "Margaret Hamilton", "Tony Hoare"]
CITIES = ["London", "Princeton", "New York", "Amsterdam", "Boston", "Stanford", "Cambridge", "Oxford"]
NODE = r"""
const fs = require("fs");
const PERF = new Function(fs.readFileSync(process.argv[2], "utf8") + "; return PERF")();
for (const count of JSON.parse(process.argv[3])) {
  const made = PERF.make(count);
  if (JSON.stringify(JSON.parse(made.text).people) != JSON.stringify(PERF.people(count))) throw new Error("the JSON is not the people");
  for (const task of made.tasks) {
    const got = task.runs.map((r) => r[1]());
    if (!got.every((g) => g === got[0] && Number.isFinite(g))) throw new Error(count + " " + task.id + ": " + got);
  }
  console.log(Buffer.from(made.bytes).toString("hex"));
}
"""


def people(count):
    return [{"name": "%s %d" % (NAMES[i % 8], i), "city": CITIES[(i * 7) % 8], "age": 20 + (i * 13) % 60,
             "score": (i * 2654435761) % 2 ** 32, "active": i % 3 == 0} for i in range(count)]


def build(dagr):
    work = tempfile.mkdtemp(prefix="dagr-guide-perf-")
    try:
        shutil.copy(os.path.join(HERE, "perf_schema.py"), os.path.join(work, "schema.py"))
        shutil.copy(os.path.join(HERE, "perf_entry.ts"), os.path.join(work, "entry.ts"))
        env = dict(os.environ, PYTHONPATH=dagr)

        def run(*args):
            p = subprocess.run(args, cwd=work, env=env, capture_output=True, text=True)
            if p.returncode:
                sys.exit("%s\n%s%s" % (" ".join(args), p.stdout, p.stderr))
            return p.stdout

        run(sys.executable, "-m", "dagr.cli", "build")
        esbuild = os.path.join(dagr, "targets", "typescript", "node_modules", ".bin", "esbuild")
        run(esbuild, "entry.ts", "--bundle", "--format=iife", "--global-name=PERF", "--target=es2022",
            "--outfile=bundle.js", "--log-level=warning")
        bundle = open(os.path.join(work, "bundle.js"), encoding="utf-8").read()
        with open(os.path.join(work, "check.js"), "w") as f:
            f.write(NODE)
        import json
        theirs = run("node", "check.js", "bundle.js", json.dumps(COUNTS)).split()

        sys.path.insert(0, dagr)
        sys.path.insert(0, work)
        import schema
        from dagr.runtime.dagr_serialize import serialize
        from dagr.runtime.dagr_model import DagrNode
        for count, hexed in zip(COUNTS, theirs):
            root = DagrNode("People", {"people": [DagrNode("Person", p) for p in people(count)]})
            ours = serialize(schema.crowd, root).hex()
            if ours != hexed:
                sys.exit("%d people: the TypeScript writer and the reference writer disagree" % count)
        return bundle, len(theirs)
    finally:
        shutil.rmtree(work, ignore_errors=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    bundle, checked = build(args.dagr)
    text = "// Written by tools/build_perf.py: Dagr's generated TypeScript and its runtime, bundled. Do not edit.\n" + bundle
    if args.check:
        same = os.path.exists(OUT) and open(OUT, encoding="utf-8").read() == text
        print("docs/data/perf.js is what Dagr generates today, %d sizes checked" % checked if same
              else "docs/data/perf.js is STALE: run tools/build_perf.py")
        sys.exit(0 if same else 1)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote", os.path.relpath(OUT), len(text), "bytes;", checked, "sizes checked against the reference writer")


if __name__ == "__main__":
    main()
