#!/usr/bin/env python3
"""The signed tokens of chapter 9 (docs/token.js) against the real things: Python's hmac and
json for the JSON Web Token, and Dagr's Python reference writer for the Dagr token and its header.
Then the page's verifier: it must accept every token it is given and refuse every damaged one.

    python3 tools/check_token.py [--dagr ~/dev/RethinkingDagr]      (needs node)
"""
import argparse
import base64
import hashlib
import hmac
import json
import os
import random
import struct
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
const hex = (b) => Buffer.from(b).toString("hex");
for (const c of JSON.parse(fs.readFileSync(0, "utf8"))) {
  const out = Token.dagr(c.claims, c.key, c.kid), cover = new Array(out.bytes.length).fill(0);
  out.regions.forEach((r) => { for (let i = r.start; i < r.stop; i++) cover[i]++; });
  if (!cover.every((n) => n == 1)) throw new Error("a byte is not explained exactly once");
  // The verifier: the token itself, then every byte damaged in turn, every truncation, a wrong key.
  let wrong = 0;
  const good = Token.verify(out.bytes, c.key, c.claims.expiresAt - 1, c.kid);
  if (!good.ok || JSON.stringify(good.claims) != JSON.stringify(c.claims)) wrong++;
  if (Token.verify(out.bytes, c.key, c.claims.expiresAt, c.kid).ok) wrong++;
  if (Token.verify(out.bytes, c.key + "x", 0, c.kid).ok) wrong++;
  for (let i = 0; i < out.bytes.length; i++) {
    for (const flip of [1, 128, 255]) {
      const damaged = out.bytes.slice(); damaged[i] ^= flip;
      if (Token.verify(damaged, c.key, 0, c.kid).ok) { wrong++; if (process.env.SHOW) console.error('accepted damage at', i, flip, hex(out.bytes.slice(0, 8))); }
    }
    if (Token.verify(out.bytes.slice(0, i), c.key, 0, c.kid).ok) wrong++;
  }
  console.log(Token.jwt(c.claims, c.key, c.kid).text, hex(out.bytes), wrong);
}
"""


def b64(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def cases():
    rnd = random.Random(9)
    yield dict(claims=dict(subject="user-42", issuer="dagr.one", issuedAt=1760000000, expiresAt=1760003600, scopes=["read", "write"]), key="secret", kid="k1")
    yield dict(claims=dict(subject="", issuer="", issuedAt=0, expiresAt=1, scopes=[]), key="", kid="")
    yield dict(claims=dict(subject="ᛞ 🙂", issuer="x" * 200, issuedAt=5, expiresAt=2 ** 52, scopes=["", "y" * 130]), key="k" * 100, kid="key ü")
    for _ in range(60):
        yield dict(claims=dict(subject="u" * rnd.randrange(30), issuer="i" * rnd.randrange(40), issuedAt=rnd.randrange(2 ** 31),
                               expiresAt=rnd.choice([rnd.randrange(1, 2 ** 31), rnd.randrange(2 ** 49, 2 ** 53)]),
                               scopes=["s" * rnd.randrange(1, 9) for _ in range(rnd.randrange(5))]),
                   key="p" * rnd.randrange(1, 80), kid="k%d" % rnd.randrange(100))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagr", default=os.path.expanduser("~/dev/RethinkingDagr"))
    args = ap.parse_args()
    if os.path.isdir(args.dagr):
        sys.path.insert(0, args.dagr)
    sys.path.insert(0, HERE)
    from dagr.runtime.dagr_model import DagrNode
    from dagr.runtime.dagr_serialize import serialize
    import token_schema

    all_cases = list(cases())
    ours = subprocess.run(["node", "-e", NODE, DOCS], input=json.dumps(all_cases), capture_output=True, text=True)
    if ours.returncode:
        sys.exit(ours.stderr)
    bad = checks = 0
    for case, line in zip(all_cases, ours.stdout.splitlines()):
        jwt_js, dagr_js, wrong = line.split(" ")
        c, key = case["claims"], case["key"].encode()
        compact = lambda o: json.dumps(o, separators=(",", ":"), ensure_ascii=False).encode()
        signed = b64(compact({"alg": "HS256", "typ": "JWT", "kid": case["kid"]})) + "." + b64(compact(
            {"sub": c["subject"], "iss": c["issuer"], "iat": c["issuedAt"], "exp": c["expiresAt"], "scope": " ".join(c["scopes"])}))
        jwt = signed + "." + b64(hmac.new(key, signed.encode(), hashlib.sha256).digest())

        def seal(offset, body):
            return {"algorithm": "HS256", "keyId": case["kid"],
                    "signature": hmac.new(key, struct.pack("<Q", offset) + bytes(body), hashlib.sha256).digest()}
        token = serialize(token_schema.TOKEN, DagrNode("Claims", dict(c)), header_fn=seal).hex()
        for what, a, b in (("jwt", jwt_js, jwt), ("dagr token", dagr_js, token), ("verifier mistakes", wrong, "0")):
            checks += 1
            if a != b:
                bad += 1
                if bad < 8:
                    print(f"DIFFERS {what} {json.dumps(case)[:100]}\n  ours   {a[:220]}\n  theirs {b[:220]}")
    print(f"{bad} FAILED" if bad else f"all {checks} checks pass")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
