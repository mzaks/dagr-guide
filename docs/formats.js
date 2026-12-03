// One record written the way five formats write it, with every byte
// accounted for: JSON, CBOR, Protocol Buffers, FlatBuffers, and a bare
// struct that is no format in particular. Needs Enc from guide.js.
//
// A record is a list of fields: { name, type: "text" | "u8" | "u32", value,
// present, number (its Protocol Buffers field number) }. Each writer gives
// { bytes, regions }, a region being { start, stop, kind, text, field, role }.
// tools/check_formats.sh compares the bytes with flatc, protoc and cbor2.
var Formats = (function () {
  function utf8(text) { return Array.from(new TextEncoder().encode(text)); }
  function le(value, width) { return Enc.fixed(BigInt(value), width); }
  function be(value, width) { return le(value, width).reverse(); }

  function Out() { this.bytes = []; this.regions = []; }
  Out.prototype.put = function (bytes, kind, text, field, role) {
    if (!bytes.length) return;
    var start = this.bytes.length;
    Array.prototype.push.apply(this.bytes, bytes);
    this.regions.push({ start: start, stop: this.bytes.length, kind: kind, text: text, field: field, role: role });
  };
  function present(fields) { return fields.filter(function (f) { return f.present; }); }

  // ── JSON: text. Every field carries its name, every value its punctuation.
  function json(fields) {
    var out = new Out();
    out.put(utf8("{"), "shape", "the record begins", null, "open");
    present(fields).forEach(function (f, k) {
      if (k) out.put(utf8(","), "shape", "a comma: another field follows", null, "sep");
      out.put(utf8(JSON.stringify(f.name) + ":"), "shape", "the name of the field, spelled out", f.name, "key");
      if (f.type == "text") {
        var inner = JSON.stringify(f.value).slice(1, -1);
        out.put(utf8('"'), "shape", "a quote: text begins", f.name, "value");
        out.put(utf8(inner), "text", "the text of " + f.name, f.name, "value");
        out.put(utf8('"'), "shape", "a quote: text ends", f.name, "value");
      } else {
        out.put(utf8(String(f.value)), "number", f.name + " = " + f.value + ", as decimal digits", f.name, "value");
      }
    });
    out.put(utf8("}"), "shape", "the record ends", null, "close");
    return out;
  }

  // ── CBOR: JSON's shape in binary. Names are still there; punctuation
  // becomes a head byte in front of each thing, saying what it is and how long.
  function cborHead(major, n) {
    var m = major << 5;
    return n < 24 ? [m | n] : n < 256 ? [m | 24, n] : n < 65536 ? [m | 25].concat(be(n, 2))
         : n < 4294967296 ? [m | 26].concat(be(n, 4)) : [m | 27].concat(be(n, 8));
  }
  function cbor(fields) {
    var out = new Out(), some = present(fields);
    out.put(cborHead(5, some.length), "size", "a map of " + plural(some.length, "pair") + " follows", null, "map");
    some.forEach(function (f) {
      var key = utf8(f.name);
      out.put(cborHead(3, key.length), "size", "text of " + plural(key.length, "byte") + " follows: a name", f.name, "keyhead");
      out.put(key, "shape", "the name of the field, spelled out", f.name, "key");
      if (f.type == "text") {
        var text = utf8(f.value);
        out.put(cborHead(3, text.length), "size", "text of " + plural(text.length, "byte") + " follows", f.name, "head");
        out.put(text, "text", "the text of " + f.name, f.name, "more");
      } else {
        var head = cborHead(0, f.value);
        out.put(head.slice(0, 1), "number", head.length == 1 ? f.name + " = " + f.value + ", inside the head byte"
          : "a whole number in the next " + plural(head.length - 1, "byte"), f.name, "head");
        out.put(head.slice(1), "number", f.name + " = " + f.value + ", highest byte first", f.name, "more");
      }
    });
    return out;
  }

  // ── Protocol Buffers: a numbered label in front of each value.
  function proto(fields) {
    var out = new Out();
    present(fields).slice().sort(function (a, b) { return a.number - b.number; }).forEach(function (f) {
      var wire = f.type == "text" ? 2 : 0;
      out.put(Enc.leb(BigInt(f.number << 3 | wire)), "shape", "label: field number " + f.number + " (" + f.name + "), " +
        (wire ? "a length and that many bytes follow" : "a LEB128 number follows"), f.name, "tag");
      if (wire) {
        var text = utf8(f.value);
        out.put(Enc.leb(BigInt(text.length)), "size", plural(text.length, "byte") + " of text follow", f.name, "len");
        out.put(text, "text", "the text of " + f.name, f.name, "bytes");
      } else {
        out.put(Enc.leb(BigInt(f.value)), "number", f.name + " = " + f.value + ", as LEB128", f.name, "varint");
      }
    });
    return out;
  }

  // ── A bare struct: one byte of presence bits, then the values in the order
  // of the schema. No format in particular; the idea behind many.
  function struct(fields) {
    var out = new Out(), bits = 0, bit = 0, names = [];
    fields.forEach(function (f) {
      if (f.required) return;
      if (f.present) { bits |= 1 << bit; names.push(f.name); }
      bit++;
    });
    out.put([bits], "shape", "presence bits: " + (names.length ? names.join(", ") : "no optional field") + " present", null, "presence");
    present(fields).forEach(function (f) {
      if (f.type == "text") {
        var text = utf8(f.value);
        out.put(Enc.leb(BigInt(text.length)), "size", plural(text.length, "byte") + " of text follow", f.name, "len");
        out.put(text, "text", "the text of " + f.name, f.name, "bytes");
      } else {
        out.put(le(f.value, f.type == "u8" ? 1 : 4), "number", f.name + " = " + f.value +
          (f.type == "u8" ? "" : ", four bytes, lowest first"), f.name, "value");
      }
    });
    return out;
  }

  // ── FlatBuffers: a table of positions per record. Built back to front, as
  // FlatBuffers builders do, in the order flatc uses, so the bytes are flatc's.
  function flat(fields) {
    var rev = [], regions = [], minalign = 1;
    function at() { return rev.length; }
    function place(bytes, kind, text, field, role, to) {
      for (var i = bytes.length - 1; i >= 0; i--) rev.push(bytes[i]);
      var r = { end: at(), len: bytes.length, kind: kind, text: text, field: field, role: role, to: to };
      regions.push(r); return r;
    }
    function prep(size, extra) {
      if (size > minalign) minalign = size;
      var pad = (~(at() + extra) + 1) & (size - 1);
      if (pad) place(new Array(pad).fill(0), "frame", "padding, so that the next thing starts on a multiple of its size", null, "pad");
    }
    // Text first: it lives outside the table, which only points at it.
    var strings = {};
    fields.forEach(function (f) {
      if (!f.present || f.type != "text") return;
      var text = utf8(f.value);
      prep(4, text.length + 1);
      place([0], "frame", "a zero after the text, for programs that expect one", f.name, "nul");
      if (text.length) place(text, "text", "the text of " + f.name, f.name, "bytes");
      prep(4, 0);
      place(le(text.length, 4), "size", plural(text.length, "byte") + " of text follow", f.name, "len");
      strings[f.name] = at();
    });
    var start = at(), slots = fields.map(function () { return 0; });
    [4, 1].forEach(function (size) {
      for (var i = fields.length - 1; i >= 0; i--) {
        var f = fields[i];
        if (!f.present || (f.type == "u8" ? 1 : 4) != size) continue;
        prep(size, 0);
        if (f.type == "text") place(le(at() - strings[f.name] + 4, 4), "pointer", "where the text of " + f.name + " is", f.name, "slot", strings[f.name]);
        else place(le(f.value, size), "number", f.name + " = " + f.value + (size == 4 ? ", four bytes, lowest first" : ""), f.name, "slot");
        slots[i] = at();
      }
    });
    prep(4, 0);
    var link = place([0, 0, 0, 0], "pointer", "where this record's table is", null, "soffset");
    var table = at(), count = slots.length;
    while (count && !slots[count - 1]) count--;
    for (var i = count - 1; i >= 0; i--) {
      prep(2, 0);
      place(le(slots[i] ? table - slots[i] : 0, 2), "shape", "table entry " + i + " (" + fields[i].name + "): " +
        (slots[i] ? "" : "absent"), fields[i].name, "entry", slots[i] || undefined);
    }
    prep(2, 0);
    place(le(table - start, 2), "shape", "the record is " + plural(table - start, "byte") + " long", null, "size");
    prep(2, 0);
    place(le((count + 2) * 2, 2), "shape", "the table is " + plural((count + 2) * 2, "byte") + " long, so it has " +
      plural(count, "entry").replace("entrys", "entries"), null, "vtsize");
    var vtable = at();
    le(vtable - table, 4).forEach(function (b, k) { rev[link.end - 1 - k] = b; });
    link.to = vtable;
    prep(minalign, 4);
    place(le(at() - table + 4, 4), "pointer", "where the record is", null, "root", table);

    var total = rev.length, out = new Out();
    out.bytes = rev.slice().reverse();
    regions.forEach(function (r) {
      out.regions.push({ start: total - r.end, stop: total - r.end + r.len, kind: r.kind, field: r.field, role: r.role,
                         text: r.text + (r.to ? (r.role == "entry" ? "at" : "") + " → byte " + (total - r.to) : "") });
    });
    out.regions.sort(function (a, b) { return a.start - b.start; });
    return out;
  }

  // ── Which bytes a reader has to look at to get one field out.
  function touched(format, out, field) {
    var seen = [], stop = false;
    out.regions.forEach(function (r) {
      var mine = r.field == field, take = false;
      if (format == "json") { take = !stop; if (mine && r.role == "value") { var last = out.regions.filter(function (x) { return x.field == field; }).pop(); if (r == last) stop = true; } }
      else if (format == "cbor") { take = !stop && (r.role != "more" || mine); if (mine && r == out.regions.filter(function (x) { return x.field == field; }).pop()) stop = true; }
      else if (format == "proto") take = r.role != "bytes" || mine;
      else if (format == "struct") take = r.role == "presence" || (!stop && r.role == "len") || mine, stop = stop || (mine && r.role != "len");
      else if (format == "flat") take = r.role == "root" || r.role == "soffset" || r.role == "vtsize" || (mine && r.role != "nul");
      if (take) for (var i = r.start; i < r.stop; i++) seen[i] = true;
    });
    return seen;
  }

  // ── Readers that know a schema, for bytes that may have been written with
  // another one. Each gives { values: { name: value }, note }.
  function readLeb(bytes, p) {
    var value = 0, shift = 1;
    for (;;) {
      if (p.at >= bytes.length) throw "end";
      var b = bytes[p.at++]; value += (b & 127) * shift; shift *= 128;
      if (b < 128) return value;
    }
  }
  function text(bytes, from, n) {
    if (from < 0 || from + n > bytes.length) throw "end";
    return new TextDecoder().decode(new Uint8Array(bytes.slice(from, from + n)));
  }
  function readStruct(bytes, schema) {
    var p = { at: 1 }, bits = bytes[0], bit = 0, values = {};
    try {
      schema.forEach(function (f) {
        if (!f.required && !(bits >> bit++ & 1)) return;
        if (f.type == "text") { var n = readLeb(bytes, p); values[f.name] = text(bytes, p.at, n); p.at += n; }
        else {
          var width = f.type == "u8" ? 1 : 4, v = 0;
          if (p.at + width > bytes.length) throw "end";
          for (var i = width - 1; i >= 0; i--) v = v * 256 + bytes[p.at + i];
          values[f.name] = v; p.at += width;
        }
      });
    } catch (e) { return { values: values, note: "ran off the end of the bytes" }; }
    return { values: values, note: p.at < bytes.length ? plural(bytes.length - p.at, "byte") + " left over, not looked at" : "" };
  }
  function readProto(bytes, schema) {
    var p = { at: 0 }, values = {}, skipped = [];
    while (p.at < bytes.length) {
      var tag = readLeb(bytes, p), number = tag >> 3, wire = tag & 7;
      var f = schema.filter(function (x) { return x.number == number; })[0], value;
      if (wire == 0) value = readLeb(bytes, p);
      else { var n = readLeb(bytes, p); value = text(bytes, p.at, n); p.at += n; }
      if (f) values[f.name] = value; else skipped.push(number);
    }
    return { values: values, note: skipped.length ? "stepped over field number " + skipped.join(", ") + ", which it does not know" : "" };
  }
  function readFlat(bytes, schema) {
    function u(at, width) {
      if (at < 0 || at + width > bytes.length) throw "end";
      var v = 0; for (var i = width - 1; i >= 0; i--) v = v * 256 + bytes[at + i]; return v;
    }
    var values = {};
    try {
      var table = u(0, 4), vtable = table - u(table, 4), size = u(vtable, 2);
      schema.forEach(function (f, i) {
        if (4 + 2 * i >= size) return;
        var entry = u(vtable + 4 + 2 * i, 2);
        if (!entry) return;
        var at = table + entry;
        if (f.type == "text") { var s = at + u(at, 4); values[f.name] = text(bytes, s + 4, u(s, 4)); }
        else values[f.name] = u(at, f.type == "u8" ? 1 : 4);
      });
    } catch (e) { return { values: values, note: "ran off the end of the bytes" }; }
    return { values: values, note: size > 4 + 2 * schema.length ? "its table has more entries than this reader knows; it ignores them" : "" };
  }

  return { json: json, cbor: cbor, proto: proto, struct: struct, flat: flat, touched: touched,
           readStruct: readStruct, readProto: readProto, readFlat: readFlat };
})();
