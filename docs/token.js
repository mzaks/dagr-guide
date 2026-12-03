// A signed token twice: as a JSON Web Token and as a Dagr graph whose
// signature sits in a header (tools/token_schema.py). Needs Enc and plural
// from guide.js.
//
// Claims are { subject, issuer, issuedAt, expiresAt, scopes: [text] }. The
// signature is HMAC-SHA256, computed here so the page needs nothing else.
// tools/check_token.py compares all of it with Python's hmac and with Dagr's
// reference writer.
var Token = (function () {
  function utf8(text) { return Array.from(new TextEncoder().encode(text)); }
  function leb(value) { return Enc.leb(BigInt(value)); }

  // ── SHA-256 and HMAC, over arrays of bytes.
  var K = [];
  (function () {
    for (var n = 2; K.length < 64; n++) {
      var prime = true;
      for (var d = 2; d * d <= n; d++) if (n % d == 0) { prime = false; break; }
      if (prime) K.push(Math.floor((Math.cbrt(n) % 1) * 4294967296) >>> 0);
    }
  })();
  function sha256(bytes) {
    var h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var m = bytes.slice(), bits = bytes.length * 8, w = new Array(64);
    m.push(0x80);
    while (m.length % 64 != 56) m.push(0);
    for (var s = 7; s >= 0; s--) m.push(s > 3 ? 0 : bits >>> s * 8 & 255);
    function rot(x, n) { return x >>> n | x << 32 - n; }
    for (var at = 0; at < m.length; at += 64) {
      for (var i = 0; i < 16; i++) w[i] = (m[at + 4 * i] << 24 | m[at + 4 * i + 1] << 16 | m[at + 4 * i + 2] << 8 | m[at + 4 * i + 3]) >>> 0;
      for (i = 16; i < 64; i++) {
        var s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ w[i - 15] >>> 3, s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ w[i - 2] >>> 10;
        w[i] = w[i - 16] + s0 + w[i - 7] + s1 >>> 0;
      }
      var v = h.slice();
      for (i = 0; i < 64; i++) {
        var t1 = v[7] + (rot(v[4], 6) ^ rot(v[4], 11) ^ rot(v[4], 25)) + (v[4] & v[5] ^ ~v[4] & v[6]) + K[i] + w[i] >>> 0;
        var t2 = (rot(v[0], 2) ^ rot(v[0], 13) ^ rot(v[0], 22)) + (v[0] & v[1] ^ v[0] & v[2] ^ v[1] & v[2]) >>> 0;
        v = [t1 + t2 >>> 0, v[0], v[1], v[2], v[3] + t1 >>> 0, v[4], v[5], v[6]];
      }
      for (i = 0; i < 8; i++) h[i] = h[i] + v[i] >>> 0;
    }
    var out = [];
    h.forEach(function (x) { out.push(x >>> 24, x >>> 16 & 255, x >>> 8 & 255, x & 255); });
    return out;
  }
  function hmac(key, bytes) {
    if (key.length > 64) key = sha256(key);
    var inner = [], outer = [];
    for (var i = 0; i < 64; i++) { inner.push((key[i] || 0) ^ 0x36); outer.push((key[i] || 0) ^ 0x5c); }
    return sha256(outer.concat(sha256(inner.concat(bytes))));
  }
  function base64url(bytes) {
    var A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", out = "";
    for (var i = 0; i < bytes.length; i += 3) {
      var n = bytes[i] << 16 | (bytes[i + 1] || 0) << 8 | (bytes[i + 2] || 0);
      out += A[n >> 18] + A[n >> 12 & 63] + (i + 1 < bytes.length ? A[n >> 6 & 63] : "") + (i + 2 < bytes.length ? A[n & 63] : "");
    }
    return out;
  }

  // ── A JSON Web Token: base64(header JSON) . base64(claims JSON) . base64(signature),
  // signed over the first two parts as text.
  function jwt(claims, key, keyId) {
    var header = JSON.stringify({ alg: "HS256", typ: "JWT", kid: keyId });
    var payload = JSON.stringify({ sub: claims.subject, iss: claims.issuer, iat: claims.issuedAt, exp: claims.expiresAt, scope: claims.scopes.join(" ") });
    var signed = base64url(utf8(header)) + "." + base64url(utf8(payload));
    var signature = base64url(hmac(utf8(key), utf8(signed)));
    return { header: header, payload: payload, parts: signed.split(".").concat([signature]), text: signed + "." + signature };
  }

  // ── The Dagr token: [framing][header: length, algorithm, key id, signature][body: the claims].
  function assemble(pieces) {
    var bytes = [], regions = [];
    pieces.forEach(function (p) {
      if (!p[0].length) return;
      regions.push({ start: bytes.length, stop: bytes.length + p[0].length, kind: p[1], text: p[2], part: p[3] });
      Array.prototype.push.apply(bytes, p[0]);
    });
    return { bytes: bytes, regions: regions };
  }
  function size(pieces) { return pieces.reduce(function (n, p) { return n + p[0].length; }, 0); }
  function flat(pieces) { return pieces.reduce(function (all, p) { return all.concat(p[0]); }, []); }
  function body(claims) {
    var p = [];
    function text(index, name, value) {
      var bytes = utf8(value);
      p.push([[index << 1 | 1], "shape", "tag: field " + index + " (" + name + "), a length and that many bytes follow", "body"]);
      p.push([leb(bytes.length), "size", plural(bytes.length, "byte") + " of text follow", "body"]);
      p.push([bytes, "text", "the text of " + name, "body"]);
    }
    function time(index, name, value) {
      if (leb(value).length < 8) {
        p.push([[index << 1], "shape", "tag: field " + index + " (" + name + "), a LEB128 number follows", "body"]);
        p.push([leb(value), "number", name + " = " + value + ", seconds since 1970, as LEB128", "body"]);
      } else {
        p.push([[index << 1 | 1], "shape", "tag: field " + index + " (" + name + "), its 8 bytes follow as they are", "body"]);
        p.push([Enc.fixed(BigInt(value), 8), "number", name + " = " + value + ", 8 bytes, lowest first", "body"]);
      }
    }
    text(0, "subject", claims.subject);
    text(1, "issuer", claims.issuer);
    time(2, "issuedAt", claims.issuedAt);
    time(3, "expiresAt", claims.expiresAt);
    var items = [];
    claims.scopes.forEach(function (s, i) {
      var bytes = utf8(s);
      items.push([leb(bytes.length), "size", "scope " + i + " is " + plural(bytes.length, "byte") + " long", "body"]);
      items.push([bytes, "text", "the text of scope " + i, "body"]);
    });
    var count = leb(claims.scopes.length);
    p.push([[9], "shape", "tag: field 4 (scopes), a length and that many bytes follow", "body"]);
    p.push([leb(count.length + size(items)), "size", "the list is " + plural(count.length + size(items), "byte") + " long", "body"]);
    p.push([count, "size", plural(claims.scopes.length, "scope"), "body"]);
    p = p.concat(items);
    return [[leb(size(p)), "size", "the claims are " + plural(size(p), "byte") + " long", "body"]].concat(p);
  }
  // What is signed: the place of the root within the body (eight bytes; zero
  // for a packed root) and then the body's bytes, exactly as they are.
  function preimage(bodyBytes) { return [0, 0, 0, 0, 0, 0, 0, 0].concat(bodyBytes); }
  function dagr(claims, key, keyId, algorithm) {
    var b = body(claims), h = [], alg = utf8(algorithm || "HS256"), kid = utf8(keyId);
    var signature = hmac(utf8(key), preimage(flat(b)));
    h.push([[1], "shape", "tag: field 0 (algorithm), a length and that many bytes follow", "header"]);
    h.push([leb(alg.length), "size", plural(alg.length, "byte") + " of text follow", "header"]);
    h.push([alg, "text", "the algorithm the signature was made with", "header"]);
    h.push([[3], "shape", "tag: field 1 (keyId), a length and that many bytes follow", "header"]);
    h.push([leb(kid.length), "size", plural(kid.length, "byte") + " of text follow", "header"]);
    h.push([kid, "text", "which key was used", "header"]);
    h.push([[5], "shape", "tag: field 2 (signature), a length and that many bytes follow", "header"]);
    h.push([leb(signature.length), "size", plural(signature.length, "byte") + " of signature follow", "header"]);
    h.push([signature, "pointer", "the signature: HMAC-SHA256 over the claims' bytes", "signature"]);
    var span = leb(size(h)).length + size(h);
    return assemble([[leb(span << 2 | 1), "frame", "framing: a graph WITH a header; the root is " + plural(span, "byte") + " further on, just past the header", "frame"],
                     [leb(size(h)), "size", "the header is " + plural(size(h), "byte") + " long", "header"]].concat(h, b));
  }

  // ── A verifier, written to give an answer for any bytes at all. It reads
  // the header, checks the signature over the body, and only then reads claims.
  function verify(bytes, key, now, keyId) {
    var steps = [], at = 0;
    function fail(text) { steps.push({ ok: false, text: text }); return { ok: false, steps: steps }; }
    function pass(text) { steps.push({ ok: true, text: text }); }
    function readLeb() {
      var value = 0, shift = 0;
      for (;;) {
        if (at >= bytes.length || shift > 49) throw new Error("cut short");
        var b = bytes[at++]; value += (b & 127) * Math.pow(2, shift); shift += 7;
        if (!(b & 128)) return value;
      }
    }
    function take(n) { if (n < 0 || at + n > bytes.length) throw new Error("cut short"); at += n; return bytes.slice(at - n, at); }
    function fields(end, wide) {           // a packed node; `wide` lists the fields that are 8 bytes when not LEB128
      var out = {};
      while (at < end) {
        var tag = readLeb();
        out[tag >> 1] = !(tag & 1) ? readLeb() : wide && wide.indexOf(tag >> 1) >= 0 ? take(8) : take(readLeb());
      }
      if (at != end) throw new Error("cut short");
      return out;
    }
    var text = function (b) { return new TextDecoder().decode(new Uint8Array(b)); }, header, bodyStart;
    try {
      var framing = readLeb();
      if ((framing & 3) != 1) return fail("The framing does not announce a graph with a header. Refused.");
      var length = readLeb();
      header = fields(at + length); bodyStart = at;
      if (!Array.isArray(header[0]) || !Array.isArray(header[1]) || !Array.isArray(header[2]) || framing >> 2 != bodyStart - leb(framing).length) throw new Error("no");
    } catch (e) { return fail("The header cannot be read. Refused, and nothing after it was looked at."); }
    pass("Read the header: algorithm \"" + text(header[0]) + "\", key \"" + text(header[1]) + "\", a signature of " + plural(header[2].length, "byte") + ".");
    if (text(header[0]) != "HS256") return fail("This verifier accepts only HS256, and the header says \"" + text(header[0]) + "\". Refused, and the claims were never read.");
    pass("The algorithm is the one this verifier accepts.");
    if (text(header[1]) != keyId) return fail("We hold the key \"" + keyId + "\" and the header names \"" + text(header[1]) + "\". We have no such key. Refused, and the claims were never read.");
    var want = hmac(utf8(key), preimage(bytes.slice(bodyStart))), same = want.length == header[2].length ? 0 : 1;
    want.forEach(function (b, i) { same |= b ^ header[2][i]; });
    if (same) return fail("Computed the signature of the " + plural(bytes.length - bodyStart, "byte") + " after the header with our key. It is not the one in the header. Refused, and the claims were never read.");
    pass("Computed the signature of the " + plural(bytes.length - bodyStart, "byte") + " after the header with our key. It matches.");
    var claims;
    try {
      var bodyLength = readLeb(), c = fields(at + bodyLength, [2, 3]), list = c[4], scopes = [];
      at = bytes.length - list.length;
      for (var n = readLeb(); n > 0; n--) scopes.push(text(take(readLeb())));
      var num = function (v) { return Array.isArray(v) ? Number(v.reduceRight(function (a, b) { return a * 256n + BigInt(b); }, 0n)) : v; };
      claims = { subject: text(c[0]), issuer: text(c[1]), issuedAt: num(c[2]), expiresAt: num(c[3]), scopes: scopes };
    } catch (e) { return fail("The signature is right but the claims cannot be read. Refused."); }
    pass("Only now read the claims: subject \"" + claims.subject + "\", scopes " + (claims.scopes.join(", ") || "none") + ".");
    if (now >= claims.expiresAt) return fail("The token is genuine, and it expired " + plural(now - claims.expiresAt, "second") + " ago. Refused.");
    pass("It has not expired. Accepted.");
    return { ok: true, steps: steps, claims: claims };
  }

  return { jwt: jwt, dagr: dagr, verify: verify, hmac: hmac, sha256: sha256, base64url: base64url, utf8: utf8 };
})();
