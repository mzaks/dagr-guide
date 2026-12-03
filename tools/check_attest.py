#!/usr/bin/env python3
"""The signed log of chapter 13 (docs/attest.js) against the Python reference of Dagr's
audit-log example (examples/audit_log: schema.py, python/attest.py, python/main.py).

Checked: the writer's streams are identical, byte for byte, for many logs, checkpoint
spacings and overlaps, sealed and not; and the verifier decides as the reference does when
records are deleted, swapped, repeated or replaced, when the end is cut off at every byte,
and when single bytes are changed.

    python3 tools/check_attest.py [--dagr ~/dev/RethinkingDagr]      (needs node)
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
const Token = new Function("Enc", "plural", fs.readFileSync(path.join(docs, "token.js"), "utf8") + "; return Token")(Enc, plural);
const Attest = new Function("Enc", "plural", "Token", fs.readFileSync(path.join(docs, "attest.js"), "utf8") + "; return Attest")(Enc, plural, Token);
for (const c of JSON.parse(fs.readFileSync(0, "utf8"))) {
  if (c.build) {
    const out = Attest.build(c.build.events, c.build);
    for (const r of out.records) {                        // every byte of a record explained exactly once
      let at = 0;
      for (const g of r.regions) { if (g.start != at) throw new Error("gap"); at = g.stop; }
      if (at != r.stop - r.start) throw new Error("gap at the end");
    }
    console.log(Buffer.from(out.bytes).toString("hex"));
  } else {
    const v = Attest.verify(Array.from(Buffer.from(c.verify, "hex")), c);
    console.log(JSON.stringify({ ok: v.ok, checkpoints: v.checkpoints, sealed: v.sealed, unsigned: v.unsigned, signed: v.status.filter((s) => s == "signed").length }));
  }
}
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    args = ap.parse_args()
    example = os.path.join(args.dagr, "examples", "audit_log")
    sys.path[:0] = [args.dagr, example, os.path.join(example, "python")]
    import schema
    sys.modules["dagr_schema"] = schema                    # main.py expects `dagr build`'s copy under this name
    import attest
    import main as ref
    from dagr.runtime import dagr_sink as ds
    from dagr.runtime.dagr_model import DagrNode

    rnd = random.Random(13)
    KEY, KEY_ID = "a key for the guide", "k1"

    def events(n):
        return [{"ts": rnd.choice([1000 + i, 1_700_000_000_000 + i, 2 ** 50 + i]), "actor": rnd.choice(["ada", "grace", "", "ᛞ"]),
                 "action": rnd.randrange(7), "target": rnd.choice([None, "door 3", "x" * 140]),
                 "details": rnd.choice([None, None, "", "by hand"])} for i in range(n)]

    def reference(evs, every, overlap, seal, stream_id):
        """main.py's build(), with our events, an HMAC signer, and the seal optional."""
        ref.STREAM_ID = stream_id.encode()
        ref.HEADER = DagrNode("StreamHeader", {"producer": "guide", "stream_id": stream_id})
        signer = attest.HmacSigner(KEY.encode(), KEY_ID)
        records, p = [], attest.Producer(stream_id.encode(), 0, None, overlap, every)

        def offset_and_feed():
            seen, fed = [0], p.record_count
            def obs(r, b):
                if seen[0] >= fed:
                    p.observe(r, b)
                seen[0] += 1
            data = ds.serialize_sink(schema.AUDIT_LOG, records, observe=obs, header=ref.HEADER)
            return len(data) - ds.sink_records_start(data)

        for e in evs:
            records.append((0, DagrNode("Event", dict(e))))
            off = offset_and_feed()
            if p.note_payload():
                out = p.begin_checkpoint(off, signer)
                records.append((ref.CP, ref.cp_node(out.f, out.signature)))
                offset_and_feed()
        if seal:
            s = p.seal(offset_and_feed(), signer)
            records.append((ref.SEAL, ref.seal_node(s.f, s.signature)))
        return ds.serialize_sink(schema.AUDIT_LOG, records, header=ref.HEADER)

    def judge(data, stream_id, key_id, require_seal):
        """→ the reference verifier's verdict, or "malformed" when its reader refuses the bytes."""
        try:
            rep = ref.verify_stream(data, stream_id.encode(), require_seal, attest.HmacSigner(KEY.encode(), key_id))
            return {"ok": True, "checkpoints": rep.checkpoints_verified, "sealed": rep.sealed, "unsigned": rep.unverified_tail}
        except attest.VerifyError:
            return {"ok": False}
        except Exception:
            return "malformed"

    cases, wants = [], []
    streams = []
    for n in range(140):
        evs, every, overlap, seal = events(rnd.randrange(0, 14)), rnd.choice([1, 2, 3, 4]), rnd.choice([1, 2, 3]), rnd.random() < 0.6
        sid = rnd.choice(["door-log", "test/stream", ""])
        data = reference(evs, every, overlap, seal, sid)
        cases.append({"build": {"events": evs, "every": every, "overlap": overlap, "seal": seal, "streamId": sid, "key": KEY, "keyId": KEY_ID}})
        wants.append(data.hex())
        streams.append((data, sid))

    def ask(data, sid, key_id=KEY_ID, require_seal=False):
        cases.append({"verify": data.hex(), "streamId": sid, "key": KEY, "keyId": key_id, "requireSeal": require_seal})
        wants.append(judge(data, sid, key_id, require_seal))

    for data, sid in streams[:60]:
        rs = ds.sink_records_start(data)
        ranges = [(rs + r.start, rs + r.end) for r in ds.iter_sink_ranges(schema.AUDIT_LOG, data)]
        parts = [data[a:b] for a, b in ranges]
        join = lambda ps: data[:rs] + b"".join(ps)
        ask(data, sid); ask(data, sid, require_seal=True); ask(data, sid + "x"); ask(data, sid, key_id="k2")
        for cut in range(len(data) + 1):                                      # the end cut off at every byte
            ask(data[:cut], sid)
        for i in range(len(parts)):
            ask(join(parts[:i] + parts[i + 1:]), sid)                         # a record deleted
            ask(join(parts[:i] + [parts[i]] + parts[i:]), sid)                # a record repeated
            if i + 1 < len(parts):
                ask(join(parts[:i] + [parts[i + 1], parts[i]] + parts[i + 2:]), sid)   # two swapped
            ask(join(parts[:i]), sid); ask(join(parts[:i]), sid, require_seal=True)    # cut at a record boundary
        for _ in range(60):                                                   # single bytes changed
            if len(data) > rs:
                at = rnd.randrange(rs, len(data))
                ask(data[:at] + bytes([data[at] ^ rnd.choice([1, 2, 0x20, 0x80, 0xFF])]) + data[at + 1:], sid)

    ours = subprocess.run(["node", "-e", NODE, DOCS], input=json.dumps(cases), capture_output=True, text=True)
    if ours.returncode:
        sys.exit(ours.stderr)
    lines = ours.stdout.splitlines()
    assert len(lines) == len(cases), "the page's code stopped early"
    bad = soft = 0
    shown = {}
    for c, want, line in zip(cases, wants, lines):
        if "build" in c:
            good = line == want
        elif want == "malformed":
            # The reference reader refused to decode an event. The page does not decode events;
            # it must then at least not have accepted the stream as fully signed.
            got = json.loads(line); soft += 1
            good = (not got["ok"]) or got["unsigned"] > 0
        else:
            got = json.loads(line)
            good = got["ok"] == want["ok"] and (not want["ok"] or all(got[k] == want[k] for k in ("checkpoints", "sealed", "unsigned")))
        if not good:
            bad += 1
            kind = "build" if "build" in c else "verify"
            shown[kind] = shown.get(kind, 0) + 1
            if shown[kind] < 4:
                if kind == "build":
                    at = next((i for i in range(0, min(len(line), len(want)), 2) if line[i:i + 2] != want[i:i + 2]), -1)
                    print(f"DIFFERS build {json.dumps({k: v for k, v in c['build'].items() if k != 'events'})} first difference at byte {at // 2} of {len(want) // 2}/{len(line) // 2}\n  ours   {line[max(0, at - 40):at + 80]}\n  theirs {want[max(0, at - 40):at + 80]}")
                else:
                    print(f"DIFFERS verify {len(c['verify']) // 2} bytes, stream {c['streamId']!r} key {c['keyId']} seal {c['requireSeal']}\n  ours   {line}\n  theirs {want}")
    print(f"{bad} FAILED" if bad else f"all {len(cases)} checks pass ({soft} on bytes the reference reader refuses to decode)")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
