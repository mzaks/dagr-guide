// A log that carries proof of its own history: a DataSink whose stream holds,
// between the events, signed checkpoints over the bytes before them, and a
// seal at the end. This is the recipe of Dagr's spec/35, over the schema of
// its audit-log example (tools/audit_schema.py). Dagr supplies the records
// and their exact bytes; the hashing, the signing and every decision below
// belong to the application.
//
// Needs Enc and plural from guide.js and Token (sha256, hmac) from token.js.
// tools/check_attest.py compares the writer and the verifier with the Python
// reference of that example.
var Attest = (function () {
  function utf8(text) { return Array.from(new TextEncoder().encode(text)); }
  function leb(value) { return Enc.leb(BigInt(value)); }
  function hex(bytes) { return bytes.map(function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join(""); }
  function same(a, b) { return a == null || b == null ? a == b : a.length == b.length && a.every(function (x, i) { return x == b[i]; }); }

  var ACTIONS = ["login", "logout", "read", "write", "delete", "grant", "revoke"];
  var CHECKPOINT = 16384, SEAL = 16385;
  // [name, kind]; a value that is null or undefined is an absent field.
  var FIELDS = {
    0: [["ts", "u64"], ["actor", "text"], ["action", "enum"], ["target", "text"], ["details", "text"]],
    16384: [["segment_seq", "u64"], ["seq", "u64"], ["back_span", "u64"], ["entries_covered", "u64"], ["algorithm", "text"],
            ["key_id", "text"], ["prev_signature", "data"], ["timestamp", "u64"], ["signature", "data"]],
    16385: [["segment_seq", "u64"], ["total_records", "u64"], ["total_bytes", "u64"], ["checkpoint_count", "u64"],
            ["cumulative_digest", "data"], ["last_checkpoint_signature", "data"], ["prev_segment_seal_signature", "data"],
            ["algorithm", "text"], ["key_id", "text"], ["closed_at", "u64"], ["signature", "data"]]
  };
  var SAYS = { segment_seq: "which file of a rotated log this is", seq: "the number of this checkpoint",
    back_span: "how many bytes back its window begins", entries_covered: "how many records are in that window",
    algorithm: "the signing algorithm", key_id: "the name of the key", prev_signature: "the signature of the checkpoint before",
    signature: "the signature", total_records: "how many records came before the seal", total_bytes: "how many bytes came before the seal",
    checkpoint_count: "how many checkpoints there were", cumulative_digest: "a hash of every byte before the seal",
    last_checkpoint_signature: "the signature of the last checkpoint", ts: "when", actor: "who", action: "did what",
    target: "to what", details: "details" };

  // ── One record: [which kind][how long][its fields, packed][the length again, backwards].
  function record(typeId, values) {
    var p = [];
    FIELDS[typeId].forEach(function (f, i) {
      var name = f[0], v = values[name], says = SAYS[name] || name;
      if (v === null || v === undefined) return;
      if (f[1] == "u64") {
        var n = Enc.leb(BigInt(v));
        if (n.length < 8) p.push([[i << 1], "shape", "tag: " + name], [n, "number", says + ": " + v]);
        else p.push([[i << 1 | 1], "shape", "tag: " + name], [Enc.fixed(BigInt(v), 8), "number", says + ": " + v]);
      } else if (f[1] == "enum") p.push([[i << 1 | 1], "shape", "tag: " + name], [[v], "number", says + ": " + ACTIONS[v]]);
      else {
        var b = f[1] == "text" ? utf8(v) : v;
        p.push([[i << 1 | 1], "shape", "tag: " + name], [leb(b.length), "size", plural(b.length, "byte") + " follow"],
               [b, f[1] == "text" ? "text" : "pointer", says + (f[1] == "text" ? ": \"" + v + "\"" : "")]);
      }
    });
    var size = p.reduce(function (n, x) { return n + x[0].length; }, 0), id = leb(typeId);
    var all = [[id, "shape", "which kind of record: " + (typeId == 0 ? "an event" : typeId == CHECKPOINT ? "a checkpoint" : "the seal")],
               [leb(size), "size", "its fields are " + plural(size, "byte") + " long"]].concat(p);
    var span = id.length + leb(size).length + size;
    all.push([leb(span).reverse(), "frame", "the record's length again, for a reader coming from the end"]);
    var bytes = [], regions = [];
    all.forEach(function (x) {
      if (!x[0].length) return;
      regions.push({ start: bytes.length, stop: bytes.length + x[0].length, kind: x[1], text: x[2] });
      Array.prototype.push.apply(bytes, x[0]);
    });
    return { bytes: bytes, regions: regions };
  }
  function header(producer, streamId) {
    var a = utf8(producer), b = utf8(streamId), node = [1].concat(leb(a.length), a, [3], leb(b.length), b);
    return [3].concat(leb(node.length), node);
  }

  // ── What is signed. Every field of the record but the signature, each with
  // its length, behind a tag that says which kind of signature this is.
  function tagged(text) { return utf8(text).concat([0]); }
  function sized(bytes) { return leb(bytes.length).concat(bytes); }
  function maybe(bytes) { return bytes === null || bytes === undefined ? [0] : [1].concat(sized(bytes)); }
  function maybeNumber(v) { return v === null || v === undefined ? [0] : [1].concat(leb(v)); }
  function text(v) { return v === null || v === undefined ? null : utf8(v); }
  function checkpointPreimage(streamId, f, window) {
    return tagged("dagr.sink.checkpoint.v1").concat(sized(utf8(streamId)), leb(f.segment_seq), leb(f.seq), leb(f.back_span),
      leb(f.entries_covered), sized(utf8(f.algorithm)), maybe(text(f.key_id)), maybe(f.prev_signature), maybeNumber(f.timestamp), sized(window));
  }
  function sealPreimage(streamId, f) {
    return tagged("dagr.sink.seal.v1").concat(sized(utf8(streamId)), leb(f.segment_seq), leb(f.total_records), leb(f.total_bytes),
      leb(f.checkpoint_count), sized(f.cumulative_digest), maybe(f.last_checkpoint_signature), maybe(f.prev_segment_seal_signature),
      sized(utf8(f.algorithm)), maybe(text(f.key_id)), maybeNumber(f.closed_at));
  }

  // ── Writing. A checkpoint after every `every` events, each covering
  // everything since the checkpoint `overlap` before it; a seal if asked.
  // → { bytes, start: where the records begin, records: [{ start, stop, typeId, values, regions }] }
  function build(events, o) {
    var head = header(o.producer || "guide", o.streamId), body = [], records = [], ends = [], since = 0, seq = 0, last = null;
    var key = utf8(o.key);
    function put(typeId, values) {
      var r = record(typeId, values);
      records.push({ start: body.length, stop: body.length + r.bytes.length, typeId: typeId, values: values, regions: r.regions });
      Array.prototype.push.apply(body, r.bytes);
    }
    events.forEach(function (e) {
      put(0, e);
      if (++since < o.every) return;
      var from = seq < o.overlap ? 0 : ends[seq - o.overlap];
      var f = { segment_seq: 0, seq: seq, back_span: body.length - from,
                entries_covered: records.filter(function (r) { return r.start >= from; }).length,
                algorithm: "HS256", key_id: o.keyId, prev_signature: last };
      f.signature = Token.hmac(key, checkpointPreimage(o.streamId, f, Token.sha256(body.slice(from))));
      put(CHECKPOINT, f);
      ends.push(body.length); last = f.signature; seq++; since = 0;
    });
    if (o.seal) {
      var s = { segment_seq: 0, total_records: records.length, total_bytes: body.length, checkpoint_count: seq,
                cumulative_digest: Token.sha256(body), last_checkpoint_signature: last, algorithm: "HS256", key_id: o.keyId };
      s.signature = Token.hmac(key, sealPreimage(o.streamId, s));
      put(SEAL, s);
    }
    return { bytes: head.concat(body), start: head.length, records: records };
  }

  // ── Reading the framing: where each record is, without believing any of it.
  function readLeb(bytes, at, end) {
    var value = 0n, shift = 0n;
    for (;;) {
      if (at >= end || shift > 63n) return null;
      var b = bytes[at++]; value |= BigInt(b & 127) << shift; shift += 7n;
      if (!(b & 128)) return { value: value, next: at };
    }
  }
  function split(bytes) {
    if (bytes[0] != 3) return null;
    var h = readLeb(bytes, 1, bytes.length);
    if (!h || BigInt(h.next) + h.value > BigInt(bytes.length)) return null;
    var start = h.next + Number(h.value), at = start, out = [];
    while (at < bytes.length) {
      var id = readLeb(bytes, at, bytes.length), len = id && readLeb(bytes, id.next, bytes.length);
      if (!len || BigInt(len.next) + len.value > BigInt(bytes.length)) break;   // a cut-off tail ends the stream
      var body = len.next + Number(len.value), stop = body + leb(body - at).length;
      out.push({ start: at - start, stop: stop - start, typeId: Number(id.value), content: len.next, contentEnd: body,
                 raw: bytes.slice(at, stop) });
      at = stop;
    }
    return { start: start, records: out, trailing: Math.max(0, bytes.length - at) };
  }
  // The fields of a checkpoint or a seal. Refused unless writing them again
  // gives exactly these bytes: nothing may hide in a record that vouches for others.
  function decode(bytes, r) {
    var spec = FIELDS[r.typeId], out = {}, at = r.content, lastIndex = -1;
    while (at < r.contentEnd) {
      var tag = readLeb(bytes, at, r.contentEnd);
      if (!tag || tag.value >> 1n > 63n) return null;
      var index = Number(tag.value >> 1n), raw = tag.value & 1n, f = spec[index];
      if (!f || index <= lastIndex) return null;
      lastIndex = index; at = tag.next;
      if (f[1] == "u64") {
        if (raw) { if (at + 8 > r.contentEnd) return null; out[f[0]] = bytes.slice(at, at + 8).reduceRight(function (n, b) { return n * 256n + BigInt(b); }, 0n); at += 8; }
        else { var v = readLeb(bytes, at, r.contentEnd); if (!v) return null; out[f[0]] = v.value; at = v.next; }
      } else {
        var n = raw ? readLeb(bytes, at, r.contentEnd) : null;
        if (!n || BigInt(n.next) + n.value > BigInt(r.contentEnd)) return null;
        var piece = bytes.slice(n.next, n.next + Number(n.value));
        if (f[1] == "text") { try { piece = new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(piece)); } catch (e) { return null; } }
        out[f[0]] = piece; at = n.next + Number(n.value);
      }
    }
    var again;
    try { again = record(r.typeId, out).bytes; } catch (e) { return null; }
    return same(again, r.raw) ? out : null;
  }

  // ── Verifying, in one pass from the front. The verifier is told two things
  // from outside: which key (and its name), and which stream this should be.
  // → { ok, failedAt, steps: [{ ok, text, record }], status: per record
  //     "signed" | "unsigned" | "bad" | "unread", checkpoints, sealed, unsigned }
  function verify(bytes, o) {
    var steps = [], s = split(bytes), key = utf8(o.key);
    function say(ok, text, record) { steps.push({ ok: ok, text: text, record: record }); }
    if (!s) { say(false, "This is not a stream with a header.", -1); return { ok: false, failedAt: -1, steps: steps, status: [], checkpoints: 0, sealed: false, unsigned: 0 }; }
    var body = bytes.slice(s.start), live = [{ at: 0, index: 0 }], expect = 0, last = null, covered = 0, sealed = false, failed = -1;
    function signedBy(f, preimage) { return f.algorithm == "HS256" && f.key_id == o.keyId && same(Token.hmac(key, preimage), f.signature); }
    function fail(i, text) { say(false, text, i); failed = i; return false; }
    function feed(r, i) {
      if (sealed) return fail(i, "There is a record after the seal. A sealed log is finished.");
      var opened = false;
      if (r.typeId == CHECKPOINT) {
        var f = decode(bytes.slice(s.start), { typeId: r.typeId, content: r.content - s.start, contentEnd: r.contentEnd - s.start, raw: r.raw });
        if (!f) return fail(i, "Record " + (i + 1) + " claims to be a checkpoint and is not written the one way a checkpoint may be.");
        if (f.segment_seq != 0n) return fail(i, "This checkpoint belongs to another file of the log.");
        var from = BigInt(r.start) - f.back_span, at = -1;
        live.forEach(function (a, n) { if (at < 0 && BigInt(a.at) == from) at = n; });
        if (at < 0) return fail(i, "Checkpoint " + f.seq + " says its window begins " + f.back_span + " bytes back. No earlier checkpoint ends there.");
        if (f.entries_covered != BigInt(i - live[at].index)) return fail(i, "Checkpoint " + f.seq + " counts " + f.entries_covered + " records in its window. There are " + (i - live[at].index) + ".");
        if (f.seq != BigInt(expect)) return fail(i, "This should be checkpoint " + expect + " and says it is " + f.seq + ".");
        if (!same(f.prev_signature, last)) return fail(i, "Checkpoint " + f.seq + " does not carry the signature of the one before it.");
        var g = { segment_seq: 0, seq: Number(f.seq), back_span: Number(f.back_span), entries_covered: Number(f.entries_covered),
                  algorithm: f.algorithm, key_id: f.key_id, prev_signature: f.prev_signature, timestamp: f.timestamp, signature: f.signature };
        if (!signedBy(g, checkpointPreimage(o.streamId, g, Token.sha256(body.slice(live[at].at, r.start)))))
          return fail(i, "Checkpoint " + f.seq + ": the signature does not match the " + f.entries_covered + " records before it.");
        say(true, "Checkpoint " + f.seq + " vouches for the " + f.entries_covered + " records before it.", i);
        live = live.slice(at); expect++; last = f.signature; covered = i; opened = true;
      } else if (r.typeId == SEAL) {
        var z = decode(bytes.slice(s.start), { typeId: r.typeId, content: r.content - s.start, contentEnd: r.contentEnd - s.start, raw: r.raw });
        if (!z) return fail(i, "Record " + (i + 1) + " claims to be a seal and is not written the one way a seal may be.");
        if (z.segment_seq != 0n) return fail(i, "This seal belongs to another file of the log.");
        if (z.total_bytes != BigInt(r.start)) return fail(i, "The seal says " + z.total_bytes + " bytes came before it. There are " + r.start + ".");
        if (z.total_records != BigInt(i)) return fail(i, "The seal says " + z.total_records + " records came before it. There are " + i + ".");
        if (z.checkpoint_count != BigInt(expect)) return fail(i, "The seal counts " + z.checkpoint_count + " checkpoints. There were " + expect + ".");
        if (!same(z.last_checkpoint_signature, last)) return fail(i, "The seal does not carry the signature of the last checkpoint.");
        if (!same(z.cumulative_digest, Token.sha256(body.slice(0, r.start)))) return fail(i, "The seal's hash does not match the bytes before it.");
        var y = { segment_seq: 0, total_records: Number(z.total_records), total_bytes: Number(z.total_bytes), checkpoint_count: Number(z.checkpoint_count),
                  cumulative_digest: z.cumulative_digest, last_checkpoint_signature: z.last_checkpoint_signature,
                  prev_segment_seal_signature: z.prev_segment_seal_signature, algorithm: z.algorithm, key_id: z.key_id, closed_at: z.closed_at };
        if (!signedBy({ algorithm: z.algorithm, key_id: z.key_id, signature: z.signature }, sealPreimage(o.streamId, y)))
          return fail(i, "The seal's signature does not match.");
        say(true, "The seal vouches for all " + i + " records, and says the log ends here.", i);
        sealed = true; covered = i + 1;
      }
      if (opened) { live.push({ at: r.stop, index: i + 1 }); if (live.length > 17) return fail(i, "Too many windows are open at once."); }
      return true;
    }
    for (var i = 0; i < s.records.length; i++) if (!feed(s.records[i], i)) break;
    // `unsigned` counts as the reference does, the last checkpoint included. That checkpoint's own
    // signature covers every byte of it, so what is truly unvouched is what comes after it.
    var ok = failed < 0, unsigned = sealed ? 0 : s.records.length - covered, after = sealed ? 0 : unsigned - (expect ? 1 : 0);
    if (ok && sealed && s.trailing) { ok = false; say(false, "There are bytes after the seal.", -1); }
    if (ok && o.requireSeal && !sealed) { ok = false; say(false, "No seal. This verifier was told the log is finished, and a finished log has one.", -1); }
    if (ok && !sealed && after) say(true, (after == 1 ? "The last record" : "The last " + after + " records") + " came after the last checkpoint. Nothing vouches for " + (after == 1 ? "it" : "them") + " yet.", -1);
    if (ok && !sealed) say(true, "No seal: the log may still be open. Whether anything was cut off its end cannot be told from these bytes.", -1);
    var status = s.records.map(function (r, n) { return failed >= 0 && n == failed ? "bad" : failed >= 0 && n > failed ? "unread" : n < covered || (failed < 0 && expect && n == covered) ? "signed" : "unsigned"; });
    return { ok: ok, failedAt: failed, steps: steps, status: status, checkpoints: expect, sealed: sealed, unsigned: unsigned, after: after, trailing: s.trailing };
  }

  return { ACTIONS: ACTIONS, CHECKPOINT: CHECKPOINT, SEAL: SEAL, build: build, split: split, verify: verify, hex: hex };
})();
