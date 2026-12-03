// One record as Cap'n Proto and as a Dagr regular node, with every byte
// accounted for (FlatBuffers is Formats.flat, in formats.js). Needs Enc and
// plural from guide.js.
//
// A record is the list of fields formats.js uses: { name, type: "text" |
// "u8" | "u32", value, present }. tools/check_tables.py compares the bytes
// with `capnp` and with Dagr's reference writer.
var Tables = (function () {
  function utf8(text) { return Array.from(new TextEncoder().encode(text)); }
  function le(value, width) { return Enc.fixed(BigInt(value), width); }
  function leb(value) { return Enc.leb(BigInt(value)); }
  function assemble(pieces) {
    var bytes = [], regions = [];
    pieces.forEach(function (p) {
      if (!p[0].length) return;
      regions.push({ start: bytes.length, stop: bytes.length + p[0].length, kind: p[1], text: p[2], field: p[3], role: p[4] });
      Array.prototype.push.apply(bytes, p[0]);
    });
    return { bytes: bytes, regions: regions };
  }

  // ── Cap'n Proto: no table. A struct is its numbers, in whole 8-byte words,
  // then its pointers, 8 bytes each. Which word holds what follows from the
  // schema: struct Person { name @0 :Text; age @1 :UInt8; score @2 :UInt32; }
  function capnp(fields) {
    var f = {}, p = [];
    fields.forEach(function (x) { f[x.name] = x; });
    var age = f.age.present ? f.age.value : 0, score = f.score.present ? f.score.value : 0;
    var text = f.name.present ? utf8(f.name.value) : null;
    var words = 3 + (text ? Math.ceil((text.length + 1) / 8) : 0);
    p.push([le(0, 4), "frame", "the message has one segment", null, "root"]);
    p.push([le(words, 4), "frame", "the segment is " + words + " words of 8 bytes", null, "root"]);
    p.push([le(0, 4), "pointer", "a struct, starting at the next word → byte 16", null, "root"]);
    p.push([le(1, 2).concat(le(1, 2)), "size", "it has 1 word of numbers and 1 pointer", null, "root"]);
    p.push([[age], "number", f.age.present ? "age = " + age : "age is not set: a zero stands in its place", "age", "slot"]);
    p.push([[0, 0, 0], "frame", "padding, so that score starts on a multiple of 4", null, "pad"]);
    p.push([le(score, 4), "number", f.score.present ? "score = " + score + ", four bytes, lowest first" : "score is not set: zeros stand in its place", "score", "slot"]);
    if (!text) p.push([le(0, 8), "pointer", "name is not set: an empty pointer", "name", "slot"]);
    else {
      p.push([le(1, 4), "pointer", "a list, starting at the next word → byte 32", "name", "slot"]);
      p.push([le((text.length + 1) << 3 | 2, 4), "size", plural(text.length + 1, "element") + " of one byte each", "name", "len"]);
      p.push([text, "text", "the text of name", "name", "bytes"]);
      p.push([[0], "frame", "a zero after the text, counted in the length", "name", "nul"]);
      p.push([new Array(words * 8 - 24 - text.length - 1).fill(0), "frame", "padding to a whole word", null, "pad"]);
    }
    return assemble(p);
  }
  // Cap'n Proto's own compression, "packed": for every word, a byte with a
  // bit per non-zero byte, then only those bytes. Returns the bytes.
  function capnpPacked(bytes) {
    var out = [], w = 0, n = bytes.length / 8;
    function word(i) { return bytes.slice(i * 8, i * 8 + 8); }
    while (w < n) {
      var b = word(w), tag = 0, kept = [];
      b.forEach(function (v, k) { if (v) { tag |= 1 << k; kept.push(v); } });
      out.push(tag); Array.prototype.push.apply(out, kept); w++;
      if (tag == 0) {                      // a run of zero words: how many more
        var run = 0;
        while (w < n && run < 255 && word(w).every(function (v) { return !v; })) { run++; w++; }
        out.push(run);
      } else if (tag == 255) {             // a run of words not worth packing: copy them
        var from = w;
        while (w < n && w - from < 255 && word(w).filter(function (v) { return !v; }).length < 2) w++;
        out.push(w - from); Array.prototype.push.apply(out, bytes.slice(from * 8, w * 8));
      }
    }
    return out;
  }

  // ── Dagr, regular: a table as in FlatBuffers, with every width as small as
  // the value allows. Built back to front, as Dagr's writer builds it.
  function dagr(fields) {
    var rev = [], regions = [];
    function at() { return rev.length; }
    function place(bytes, kind, text, field, role, to) {
      for (var i = bytes.length - 1; i >= 0; i--) rev.push(bytes[i]);
      var r = { end: at(), len: bytes.length, kind: kind, text: text, field: field, role: role, to: to };
      regions.push(r); return r;
    }
    var content = {}, slots = {};
    fields.slice().reverse().forEach(function (f) {
      if (!f.present || f.type != "text") return;
      var text = utf8(f.value);
      place(text, "text", "the text of " + f.name, f.name, "bytes");
      place(leb(text.length), "size", plural(text.length, "byte") + " of text follow", f.name, "len");
      content[f.name] = at();
    });
    fields.slice().reverse().forEach(function (f) {
      if (!f.present) return;
      if (f.type == "text") {
        var v62 = Enc.v62(BigInt(at() - content[f.name]));
        place(v62, "pointer", "where the text of " + f.name + " is, a V62 of " + plural(v62.length, "byte"), f.name, "slot", content[f.name]);
      } else {
        var width = f.type == "u8" ? 1 : 4;
        place(le(f.value, width), "number", f.name + " = " + f.value + (width == 4 ? ", four bytes, lowest first" : ""), f.name, "slot");
      }
      slots[f.name] = at();
    });
    var here = at(), entries = fields.map(function (f) { return slots[f.name] ? here - slots[f.name] + 1 : 0; });
    var count = leb(fields.length << 1), size = count.length + fields.length;
    var link = place(leb(size * 2 - 1), "pointer", "the record begins here; its table is the " + size + " bytes just before", null, "link");
    var node = at();
    for (var i = fields.length - 1; i >= 0; i--) {
      place([entries[i]], "shape", "table entry " + i + " (" + fields[i].name + "): " + (entries[i] ? "" : "absent"), fields[i].name, "entry", slots[fields[i].name]);
    }
    link.to = place(count, "shape", "a table of " + plural(fields.length, "entry").replace("entrys", "entries") + ", one byte each", null, "count").end;
    place(leb((at() - node) << 2), "frame", "framing: a graph, no header; the root record is " + plural(at() - node, "byte") + " further on", null, "root", node);

    var total = rev.length, out = { bytes: rev.slice().reverse(), regions: [] };
    regions.forEach(function (r) {
      out.regions.push({ start: total - r.end, stop: total - r.end + r.len, kind: r.kind, field: r.field, role: r.role,
                         text: r.text + (r.to ? (r.role == "entry" ? "at" : "") + " → byte " + (total - r.to) : "") });
    });
    out.regions.sort(function (a, b) { return a.start - b.start; });
    return out;
  }

  // ── The bytes a reader looks at to get one field: the way in, then the field.
  function touched(out, field) {
    var seen = [];
    out.regions.forEach(function (r) {
      var take = r.role == "root" || r.role == "link" || r.role == "count" || r.role == "soffset" || r.role == "vtsize" ||
                 (r.field == field && r.role != "nul" && r.role != "pad");
      if (take) for (var i = r.start; i < r.stop; i++) seen[i] = true;
    });
    return seen;
  }

  return { capnp: capnp, capnpPacked: capnpPacked, dagr: dagr, touched: touched };
})();
