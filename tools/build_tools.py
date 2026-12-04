#!/usr/bin/env python3
"""Write docs/data/tools.js and docs/demo/ for the chapter on tools, by running Dagr's own
tools on a small project (tools/tools_schema.py): build, verify, check, explain, the two
explorers, fuzz, and the generated diff and merge program. The page shows their real output.

Needs a Dagr checkout and a Rust toolchain (explain, fuzz and git-tools build a small Rust
program). The first run compiles for a minute or two.

    python3 tools/build_tools.py [--dagr ~/dev/RethinkingDagr] [--check]
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.join(os.path.dirname(HERE), "docs")
OUT = os.path.join(DOCS, "data", "tools.js")
DEMO = os.path.join(DOCS, "demo")
CACHE = os.path.join(tempfile.gettempdir(), "dagr-guide-tools")       # compiled crates are kept between runs


def build(dagr, write_demo):
    sys.path.insert(0, dagr)
    work = os.path.join(CACHE, "project")
    shutil.rmtree(work, ignore_errors=True)
    os.makedirs(work)
    shutil.copy(os.path.join(HERE, "tools_schema.py"), os.path.join(work, "schema.py"))
    env = dict(os.environ, PYTHONPATH=dagr)

    def run(*args, ok=(0,)):
        p = subprocess.run(args, cwd=work, env=env, capture_output=True, text=True)
        if p.returncode not in ok:
            sys.exit("%s\n%s%s" % (" ".join(args), p.stdout, p.stderr))
        return p

    def cli(*args, **kw):
        return run(sys.executable, "-m", "dagr.cli", *args, **kw)

    sys.path.insert(0, work)
    import schema
    from dagr.runtime.dagr_serialize import serialize
    from dagr.runtime.dagr_model import DagrNode
    from dagr.runtime import dagr_sink as ds

    def team(grace_age=45, alan_role=2, extra=False, name="Compilers"):
        ada = DagrNode("Person", {"name": "Ada", "age": 36, "role": 0})
        grace = DagrNode("Person", {"name": "Grace", "age": grace_age, "role": 0, "manager": ada})
        alan = DagrNode("Person", {"name": "Alan", "age": 41, "role": alan_role, "manager": ada})
        members = [ada, grace, alan]
        if extra:
            members.append(DagrNode("Person", {"name": "Edsger", "age": 39, "role": 1, "manager": grace}))
        return serialize(schema.org, DagrNode("Team", {"name": name, "lead": ada, "members": members}))

    versions = {"base": team(), "mine": team(grace_age=46, extra=True),
                "theirs": team(alan_role=0, name="Compilers and Tools"), "clash": team(grace_age=47)}
    for name, data in versions.items():
        open(os.path.join(work, name + ".team"), "wb").write(data)
    shutil.copy(os.path.join(work, "base.team"), os.path.join(work, "team.dagr"))
    records = [(0, DagrNode("Click", {"x": 10 * i, "y": 300 - 7 * i})) if i % 3 else
               (1, DagrNode("PageView", {"url": "/docs/chapter-%d" % (i // 3 + 1), "ms": 120 + i * 13})) for i in range(40)]
    open(os.path.join(work, "events.dagr"), "wb").write(ds.serialize_sink(schema.events, records))

    out = {"schema": open(os.path.join(HERE, "tools_schema.py")).read().split('"""', 2)[2].strip()}
    out["build"] = cli("build").stdout.strip()
    out["verify"] = cli("verify").stdout.strip()
    # A hand edit of a generated file, and what verify says about it.
    generated = sorted(f for f in os.listdir(os.path.join(work, "gen", "rust")) if f.endswith(".rs"))[0]
    path = os.path.join(work, "gen", "rust", generated)
    original = open(path).read()
    open(path, "w").write(original + "\n// a quick fix by hand\n")
    p = cli("verify", ok=(0, 1, 2))
    out["verifyEdited"] = (p.stdout + p.stderr).strip()
    open(path, "w").write(original)

    crates = os.path.join(CACHE, "crates")
    cli("explain", "team.dagr", "--graph", "Org", "--crate-dir", os.path.join(crates, "explain"), "-o", "team.jsonl")
    out["explain"] = {"hex": versions["base"].hex(),
                      "records": [json.loads(l) for l in open(os.path.join(work, "team.jsonl")) if l.strip()]}
    cli("explain", "team.dagr", "--graph", "Org", "--crate-dir", os.path.join(crates, "explain"), "--html")
    cli("graph-explorer", "--graph", "Org")
    cli("sink-explorer", "--sink", "Events")
    cli("fuzz", "--graph", "Org", "--size", "300", "--seed", "7", "--crate-dir", os.path.join(crates, "fuzz"), "-o", "random.team")
    cli("git-tools", "--graph", "Org", "--ext", ".team", "--crate-dir", os.path.join(crates, "git"))
    diff = os.path.join(crates, "git", "target", "release", "dagr-diff-org")

    out["dump"] = run(diff, "base.team").stdout.strip()
    out["fuzz"] = {"bytes": os.path.getsize(os.path.join(work, "random.team")),
                   "dump": run(diff, "random.team").stdout.strip().splitlines()[:14]}
    out["diff"] = {n: run(diff, "base.team", n + ".team", ok=(0, 1)).stdout.strip() for n in ("mine", "theirs", "clash")}
    out["merge"] = {}
    for other in ("theirs", "clash"):
        shutil.copy(os.path.join(work, "mine.team"), os.path.join(work, "ours.team"))
        p = run(diff, "merge", "base.team", "ours.team", other + ".team", "team", ok=(0, 1))
        out["merge"][other] = {"ok": p.returncode == 0, "says": (p.stdout + p.stderr).strip(),
                               "result": run(diff, "ours.team").stdout.strip() if p.returncode == 0 else None,
                               "bytes": os.path.getsize(os.path.join(work, "ours.team"))}
    out["sizes"] = {n: len(d) for n, d in versions.items()}

    if write_demo:
        os.makedirs(DEMO, exist_ok=True)
        for f in ("Org_explorer.html", "Events_explorer.html", "team.explain.html", "team.dagr", "events.dagr", "random.team"):
            shutil.copy(os.path.join(work, f), os.path.join(DEMO, f))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    text = "// Written by tools/build_tools.py: the real output of Dagr's tools. Do not edit.\nvar TOOLS = " + \
        json.dumps(build(args.dagr, not args.check), indent=1, sort_keys=True, ensure_ascii=False) + ";\n"
    if args.check:
        same = os.path.exists(OUT) and open(OUT, encoding="utf-8").read() == text
        print("docs/data/tools.js is what the tools say today" if same else "docs/data/tools.js is STALE: run tools/build_tools.py")
        sys.exit(0 if same else 1)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote", os.path.relpath(OUT), len(text), "bytes, and docs/demo/")


if __name__ == "__main__":
    main()
