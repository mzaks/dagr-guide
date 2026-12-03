// A DataSink: a stream of records, each [which kind][how long][its fields],
// written one after another (tools/events_schema.py). Needs Enc and plural
// from guide.js.
//
// A record is { type: "Click" | "PageView" | "Purchase", ...fields }.
// tools/check_sink.py compares the writer and the readers with Dagr's
// reference implementation.
var Sink = (function () {
  var TYPES = [
    { name: "Click", fields: [["x", "i32"], ["y", "i32"]] },
    { name: "PageView", fields: [["url", "text"], ["ms", "u32"]] },
    { name: "Purchase", fields: [["item", "text"], ["cents", "u32"]] }
  ];
  function utf8(text) { return Array.from(new TextEncoder().encode(text)); }
  function leb(value) { return Enc.leb(BigInt(value)); }
  function size(pieces) { return pieces.reduce(function (n, p) { return n + p[0].length; }, 0); }

  // ── Writing. `doubly` adds each record's length once more at its end,
  // written back to front, so the stream can be walked from the end.
  function stream(records, doubly) {
    var bytes = [], regions = [];
    function put(piece, record) {
      if (!piece[0].length) return;
      regions.push({ start: bytes.length, stop: bytes.length + piece[0].length, kind: piece[1], text: piece[2], record: record, role: piece[3] });
      Array.prototype.push.apply(bytes, piece[0]);
    }
    put([[2], "frame", "framing: a stream of records, no header", "frame"], null);
    records.forEach(function (r, at) {
      var id = TYPES.findIndex(function (t) { return t.name == r.type; }), p = [];
      TYPES[id].fields.forEach(function (f, i) {
        var name = f[0], v = r[name];
        if (f[1] == "text") {
          var text = utf8(v);
          p.push([[i << 1 | 1], "shape", "tag: field " + i + " (" + name + "), a length and that many bytes follow", "field"]);
          p.push([leb(text.length), "size", plural(text.length, "byte") + " of text follow", "field"]);
          p.push([text, "text", "the text of " + name, "field"]);
        } else {
          var folded = f[1] == "i32" ? Enc.zigzag(BigInt(v)) : BigInt(v);
          if (Enc.leb(folded).length < 4) {
            p.push([[i << 1], "shape", "tag: field " + i + " (" + name + "), a LEB128 number follows", "field"]);
            p.push([Enc.leb(folded), "number", name + " = " + v + (f[1] == "i32" ? ", folded by ZigZag" : "") + ", as LEB128", "field"]);
          } else {
            p.push([[i << 1 | 1], "shape", "tag: field " + i + " (" + name + "), its 4 bytes follow as they are", "field"]);
            p.push([Enc.fixed(BigInt.asUintN(32, BigInt(v)), 4), "number", name + " = " + v + ", 4 bytes, lowest first", "field"]);
          }
        }
      });
      var head = [[leb(id), "shape", "which kind of record: " + id + ", a " + r.type, "type"],
                  [leb(size(p)), "size", "its fields are " + plural(size(p), "byte") + " long", "length"]];
      var span = size(head) + size(p);
      head.concat(p).forEach(function (piece) { put(piece, at); });
      if (doubly) put([leb(span).reverse(), "pointer", "the record before this byte is " + plural(span, "byte") + " long: for a reader coming from the end", "back"], at);
    });
    return { bytes: bytes, regions: regions };
  }

  // ── Reading from the front. `known` is how many kinds of record this reader
  // was built to know. Whatever cannot be a whole record ends the stream.
  function readLeb(bytes, at) {
    var value = 0, shift = 0;
    for (;;) {
      if (at >= bytes.length || shift > 28) return null;
      var b = bytes[at++]; value += (b & 127) * Math.pow(2, shift); shift += 7;
      if (!(b & 128)) return { value: value, next: at };
    }
  }
  function decode(bytes, from, to, type) {
    var out = { type: type.name }, at = from;
    while (at < to) {
      var tag = readLeb(bytes, at), field = tag && type.fields[tag.value >> 1];
      if (!field) return null;
      at = tag.next;
      if (field[1] == "text") {
        var n = readLeb(bytes, at);
        if (!n || n.next + n.value > to) return null;
        out[field[0]] = new TextDecoder().decode(new Uint8Array(bytes.slice(n.next, n.next + n.value))); at = n.next + n.value;
      } else if (tag.value & 1) {
        if (at + 4 > to) return null;
        var raw = bytes[at] + bytes[at + 1] * 256 + bytes[at + 2] * 65536 + bytes[at + 3] * 16777216;
        out[field[0]] = field[1] == "i32" ? raw | 0 : raw; at += 4;
      } else {
        var v = readLeb(bytes, at);
        if (!v || v.next > to) return null;
        out[field[0]] = field[1] == "i32" ? (v.value % 2 ? -(v.value + 1) / 2 : v.value / 2) : v.value; at = v.next;
      }
    }
    return out;
  }
  function read(bytes, known, doubly) {
    var out = { records: [], end: 1 }, at = 1;
    if (bytes[0] != 2) return out;
    while (at < bytes.length) {
      var id = readLeb(bytes, at), len = id && readLeb(bytes, id.next);
      if (!len || len.next + len.value > bytes.length) break;
      var stop = len.next + len.value, back = 0;
      // Step over the trailing length without decoding it. A record whose
      // trailing length was cut off is still a whole record to this reader.
      if (doubly) back = Math.min(leb(stop - at).length, bytes.length - stop);
      var value = id.value < known ? decode(bytes, len.next, stop, TYPES[id.value]) : null;
      out.records.push({ start: at, stop: stop + back, id: id.value, content: len.next, value: value });
      at = stop + back;
    }
    out.end = at;
    return out;
  }
  // ── Reading the last `count` records of a doubly-linked stream, from its end.
  function readBack(bytes, count) {
    var out = [], end = bytes.length;
    while (out.length < count && end > 1) {
      var span = 0, shift = 0, at = end - 1;
      for (;;) {
        var b = bytes[at]; span += (b & 127) * Math.pow(2, shift); shift += 7;
        if (!(b & 128)) break;
        at--;
      }
      var start = at - span, id = readLeb(bytes, start), len = readLeb(bytes, id.next);
      out.push({ start: start, stop: end, id: id.value, content: len.next, value: decode(bytes, len.next, at, TYPES[id.value]) });
      end = start;
    }
    return out;
  }

  return { TYPES: TYPES, stream: stream, read: read, readBack: readBack };
})();
