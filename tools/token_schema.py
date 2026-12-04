"""A signed token: claims in the body, the signature in a header. For chapter 9.

A small relative of https://codeberg.org/mzaks/dagr-signed-token (which adds free-form claims
and builds in ten languages); the signing rule is the same."""
from dagr.dsl import DataGraph, Node, t, required

TOKEN = DataGraph("Token", root_type=t.ref("Claims"), node_types=[
    Node("Claims", fields=[
        "subject"   >> t.utf8 >> required,
        "issuer"    >> t.utf8 >> required,
        "issuedAt"  >> t.u64 >> required,
        "expiresAt" >> t.u64 >> required,
        "scopes"    >> t.utf8.array >> required,
    ], packed=True),
], header=Node("Signature", fields=[
    "algorithm" >> t.utf8 >> required,
    "keyId"     >> t.utf8 >> required,
    "signature" >> t.data >> required,
]))
