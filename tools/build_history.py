#!/usr/bin/env python3
"""Write docs/data/history.js for the chapter on how Dagr was built: figures read from the
commit history and the files of Dagr's repository, up to a pinned commit.

Nothing personal is taken: no author names or addresses, only dates, commit ids, subjects,
the model named in a commit's Co-Authored-By line, and counts of lines and files.

    python3 tools/build_history.py [--dagr ~/dev/RethinkingDagr] [--check]
"""
import argparse
import collections
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "docs", "data", "history.js")
PIN = "420db0d"
# target: (name, plan document, first commit of the port, the commit that completed its plan)
PORTS = [("go", "Go", "spec/37-go-codegen-plan.md", "0cd7857", "6a117b2"),
         ("cpp", "C++", "spec/41-cpp-codegen-plan.md", "2e526e9", "b4adf3f"),
         ("c", "C", "spec/44-c-codegen-plan.md", "0e63e2e", "f141a6d"),
         ("java", "Java", "spec/45-java-codegen-plan.md", "0a10e8d", "49ebb4e")]
RUNTIME = {"go": ("targets/go/dagr", (".go",)), "cpp": ("targets/cpp/include/dagr", (".hpp",)),
           "c": ("targets/c/include/dagr", (".h",)), "java": ("targets/java/runtime", (".java",))}


def build(repo):
    def git(*args):
        return subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True, check=True).stdout

    def lines_of(paths):
        return sum(git("show", PIN + ":" + p).count("\n") for p in paths)

    def files(prefix, endings=None):
        return [p for p in git("ls-tree", "-r", "--name-only", PIN, prefix).splitlines()
                if endings is None or p.endswith(endings)]

    log = [l.split("\t", 2) for l in git("log", "--reverse", "--format=%h%x09%aI%x09%s", PIN).splitlines()]
    months = collections.Counter(when[:7] for _, when, _ in log)
    trailers = re.findall(r"Co-Authored-By: (Claude [^<\n]*?)\s*<", git("log", "--format=%b", PIN))
    with_claude = sum(1 for body in git("log", "--format=%b%x00", PIN).split("\0") if "Co-Authored-By: Claude" in body)
    models = collections.Counter(re.sub(r"\s*\(.*\)", "", m) for m in trailers)
    by_id = {h: (when, subject) for h, when, subject in log}

    ports = []
    for key, name, plan, first, done in PORTS:
        ids = [h for h, _, _ in log]
        span = ids[ids.index(first):ids.index(done) + 1]
        touching = set(git("log", "--format=%h", PIN, "--", "dagr/codegen/" + key, "targets/" + key, plan).split())
        steps = [{"id": h, "when": by_id[h][0], "subject": by_id[h][1]} for h in span if h in touching]
        runtime_dir, endings = RUNTIME[key]
        ports.append({"key": key, "name": name, "plan": plan, "planLines": lines_of([plan]), "steps": steps,
                      "generator": lines_of(files("dagr/codegen/" + key, (".py",))),
                      "runtime": lines_of(files(runtime_dir, endings))})

    specs = [p for p in files("spec", (".md",)) if re.match(r"spec/\d\d-", p)]
    return {
        "pin": PIN, "commits": len(log), "first": log[0][1][:10], "firstSources": log[1][1][:10], "last": log[-1][1][:10],
        "months": sorted(months.items()), "withClaude": with_claude, "models": sorted(models.items(), key=lambda kv: -kv[1]),
        "ports": ports,
        "specs": len(specs), "specLines": lines_of(specs),
        "generatorLines": lines_of(files("dagr/codegen", (".py",))),
        "conformance": len(files("tests/fixtures/conformance", (".dagr",))),
        "testGenerators": len(files("tests/generators", (".py",))),
        "targets": sorted(d for d in {p.split("/")[2] for p in files("dagr/codegen") if p.count("/") > 2} if not d.startswith("_")),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    text = "// Written by tools/build_history.py from the history of Dagr's repository. Do not edit.\nvar HISTORY = " + \
        json.dumps(build(args.dagr), indent=1, sort_keys=True, ensure_ascii=False) + ";\n"
    if args.check:
        same = os.path.exists(OUT) and open(OUT, encoding="utf-8").read() == text
        print("docs/data/history.js is what the repository says" if same else "docs/data/history.js is STALE: run tools/build_history.py")
        sys.exit(0 if same else 1)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote", os.path.relpath(OUT), len(text), "bytes")


if __name__ == "__main__":
    main()
