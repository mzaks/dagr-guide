// Any JSON-shaped value as CBOR and as a Dagr graph whose schema says only
// "a value is null, a boolean, a whole number, a number, a text, a list of
// values or a map" (tools/value_schema.py). Needs Enc and plural from guide.js.
//
// tools/check_values.py compares the bytes with cbor2 and with Dagr's
// reference writer.
var Values = (function () {
  function utf8(text) { return Array.from(new TextEncoder().encode(text)); }
  function leb(value) { return Enc.leb(BigInt(value)); }
  function be(value, width) { return Enc.fixed(BigInt.asUintN(64, BigInt(value)), width).reverse(); }
  function doubleBits(value, littleEndian) {
    var view = new DataView(new ArrayBuffer(8)), out = [];
    view.setFloat64(0, value, littleEndian);
    for (var i = 0; i < 8; i++) out.push(view.getUint8(i));
    return out;
  }
  function kindOf(v) {
    if (v === null) return "null";
    if (typeof v == "boolean") return "boolean";
    if (typeof v == "number") return Number.isSafeInteger(v) ? "integer" : "number";
    if (typeof v == "string") return "text";
    return Array.isArray(v) ? "list" : "map";
  }
  function size(pieces) { return pieces.reduce(function (n, p) { return n + p[0].length; }, 0); }
  function assemble(pieces) {
    var bytes = [], regions = [];
    pieces.forEach(function (p) {
      if (!p[0].length) return;
      regions.push({ start: bytes.length, stop: bytes.length + p[0].length, kind: p[1], text: p[2], top: p[3], role: p[4] });
      Array.prototype.push.apply(bytes, p[0]);
    });
    return { bytes: bytes, regions: regions };
  }
  function short(text) { return text.length > 12 ? text.slice(0, 11) + "…" : text; }

  // ── CBOR: one head byte in front of every item says what it is and how
  // long. `top` is the index of the outermost map's pair an item belongs to.
  function head(major, n) {
    var m = major << 5;
    return n < 24 ? [m | n] : n < 256 ? [m | 24, n] : n < 65536 ? [m | 25].concat(be(n, 2))
         : n < 4294967296 ? [m | 26].concat(be(n, 4)) : [m | 27].concat(be(n, 8));
  }
  function cborItem(v, p, top, depth) {
    var kind = kindOf(v);
    if (kind == "null") p.push([[0xf6], "shape", "null", top, "head"]);
    else if (kind == "boolean") p.push([[v ? 0xf5 : 0xf4], "number", String(v), top, "head"]);
    else if (kind == "integer") {
      var h = v < 0 ? head(1, -1 - v) : head(0, v);
      p.push([h.slice(0, 1), "number", h.length == 1 ? "the whole number " + v + ", inside the head byte"
        : "a whole number in the next " + plural(h.length - 1, "byte"), top, "head"]);
      p.push([h.slice(1), "number", v + (v < 0 ? ", stored as " + (-1 - v) : "") + ", highest byte first", top, "more"]);
    } else if (kind == "number") {
      p.push([[0xfb], "shape", "a 64-bit float follows", top, "head"]);
      p.push([doubleBits(v, false), "number", v + ", highest byte first", top, "more"]);
    } else if (kind == "text") {
      var text = utf8(v);
      p.push([head(3, text.length), "size", "text of " + plural(text.length, "byte") + " follows", top, "head"]);
      p.push([text, "text", "the text \"" + short(v) + "\"", top, "more"]);
    } else if (kind == "list") {
      p.push([head(4, v.length), "size", "a list of " + plural(v.length, "item") + " follows", top, "head"]);
      v.forEach(function (x) { cborItem(x, p, top, depth + 1); });
    } else {
      var keys = Object.keys(v);
      p.push([head(5, keys.length), "size", "a map of " + plural(keys.length, "pair") + " follows", top, "head"]);
      keys.forEach(function (k, i) {
        var key = utf8(k), mine = depth == 0 ? i : top;
        p.push([head(3, key.length), "size", "text of " + plural(key.length, "byte") + " follows: a name", mine, depth == 0 ? "keyhead" : "head"]);
        p.push([key, "shape", "the name \"" + short(k) + "\", spelled out", mine, depth == 0 ? "key" : "more"]);
        cborItem(v[k], p, mine, depth + 1);
      });
    }
  }
  function cbor(v) { var p = []; cborItem(v, p, null, 0); return assemble(p); }

  // ── Dagr. A value is [what it is and how it is written][the value]. Lists
  // and maps say how many BYTES they are, so a reader can step over one.
  var IDS = { "null": 0, "boolean": 1, "integer": 2, "number": 3, "text": 4, "list": 5, "map": 6 };
  var CODES = ["as LEB128", "in 1 byte", "in 2 bytes", "in 4 bytes", "in 8 bytes", "as a float in a short form", "with its length in bytes"];
  function f16Exact(value) {            // the bits of the same number as a 16-bit float, if it is exactly one
    if (Math.fround(value) !== value) return null;
    var view = new DataView(new ArrayBuffer(4));
    view.setFloat32(0, value, true);
    var bits = view.getUint32(0, true), sign = bits >>> 31, e = (bits >>> 23 & 255) - 127, full = 0x800000 | bits & 0x7FFFFF;
    // Dagr's writer does not use the 16-bit float's smallest (subnormal) values.
    if (e < -14 || e > 15 || full & 0x1FFF) return null;
    return sign << 15 | e + 15 << 10 | (full & 0x7FFFFF) >> 13;
  }
  // → { code, payload: pieces } for one value; the caller writes the header.
  function dagrValue(v, top, depth) {
    var kind = kindOf(v), p = [];
    if (kind == "null") return { kind: kind, code: 1, payload: [[[1], "frame", "nothing to say: null has no value", top, "more"]] };
    if (kind == "boolean") return { kind: kind, code: 1, payload: [[[v ? 1 : 0], "number", String(v), top, "more"]] };
    if (kind == "integer") {
      var folded = Enc.leb(Enc.zigzag(BigInt(v)));
      if (folded.length < 8) return { kind: kind, code: 0, payload: [[folded, "number", v + ", folded by ZigZag, as LEB128", top, "more"]] };
      return { kind: kind, code: 4, payload: [[Enc.fixed(BigInt.asUintN(64, BigInt(v)), 8), "number", v + ", 8 bytes, lowest first", top, "more"]] };
    }
    if (kind == "number") {
      var sub = function (code, says, bytes, how) {
        p.push([[code], "shape", "how the float is written: " + says, top, "head"]);
        if (bytes) p.push([bytes, "number", v + ", " + how, top, "more"]);
        return { kind: kind, code: 5, payload: p };
      };
      if (v === 0) return sub(Object.is(v, -0) ? 1 : 0, "it is zero, and nothing more is needed");
      if (Number.isInteger(v) && Math.abs(v) < 281474976710656) return sub(5, "as a whole number, which it is", Enc.leb(Enc.zigzag(BigInt(v))), "folded by ZigZag, as LEB128");
      var half = f16Exact(v);
      if (half !== null) return sub(6, "as a 16-bit float, which holds it exactly", Enc.fixed(BigInt(half), 2), "as a 16-bit float");
      if (Math.fround(v) === v) {
        var view = new DataView(new ArrayBuffer(4)); view.setFloat32(0, v, true);
        return sub(7, "as a 32-bit float, which holds it exactly", Enc.fixed(BigInt(view.getUint32(0, true)), 4), "as a 32-bit float");
      }
      return { kind: kind, code: 4, payload: [[doubleBits(v, true), "number", v + ", as a 64-bit float", top, "more"]] };
    }
    if (kind == "text") {
      var text = utf8(v);
      p.push([leb(text.length), "size", plural(text.length, "byte") + " of text follow", top, "head"]);
      p.push([text, "text", "the text \"" + short(v) + "\"", top, "more"]);
      return { kind: kind, code: 6, payload: p };
    }
    var body = [];
    if (kind == "list") {
      // A list of values: the count, then what every item is, then the items.
      var items = v.map(function (x) { return dagrValue(x, top, depth + 1); });
      body.push([leb(v.length), "size", plural(v.length, "item"), top, "head"]);
      items.forEach(function (it, i) { body.push(header(it, top, "item " + i + " is ")); });
      items.forEach(function (it) { body = body.concat(it.payload); });
    } else {
      var keys = Object.keys(v);
      body.push([leb(keys.length), "size", plural(keys.length, "pair"), top, "head"]);
      keys.forEach(function (k, i) {
        var mine = depth == 0 ? i : top, key = utf8(k), value = dagrValue(v[k], mine, depth + 1), outer = depth == 0;
        var pair = [[[1], "shape", "tag: field 0 of the pair, its name", mine, outer ? "keyhead" : "head"],
                    [leb(key.length), "size", plural(key.length, "byte") + " of text follow: a name", mine, outer ? "keyhead" : "head"],
                    [key, "shape", "the name \"" + short(k) + "\", spelled out", mine, outer ? "key" : "more"],
                    [[2], "shape", "tag: field 1 of the pair, its value", mine, "head"],
                    header(value, mine, "the value is ")].concat(value.payload);
        body.push([leb(size(pair)), "size", "this pair is " + plural(size(pair), "byte") + " long", mine, outer ? "pairlen" : "head"]);
        body = body.concat(pair);
      });
    }
    p.push([leb(size(body)), "size", "the " + kind + " is " + plural(size(body), "byte") + " long", top, "head"]);
    return { kind: kind, code: 6, payload: p.concat(body) };
  }
  function header(value, top, lead) {
    var article = { "null": "null", "boolean": "a boolean", "integer": "a whole number", "number": "a number", "text": "a text", "list": "a list", "map": "a map" };
    return [leb(IDS[value.kind] << 3 | value.code), "shape", lead + article[value.kind] + ", written " + CODES[value.code], top, "head"];
  }
  function dagr(v) {
    var value = dagrValue(v, null, 0);
    var p = [[[0], "shape", "tag: field 0 of the document, its value", null, "head"], header(value, null, "the document is ")].concat(value.payload);
    return assemble([[[0], "frame", "framing: a graph, no header, the root follows at once", null, "head"],
                     [leb(size(p)), "size", "the document is " + plural(size(p), "byte") + " long", null, "head"]].concat(p));
  }

  // ── The bytes a reader looks at to get the value of one name of the
  // outermost map. It compares the names up to that one. What lies between,
  // CBOR must walk head by head; Dagr steps over each pair by its length.
  function touched(format, out, want) {
    var seen = [];
    out.regions.forEach(function (r) {
      var take = r.top === null ? r.role == "head"
               : r.top == want ? true
               : r.top > want ? false
               : format == "dagr" ? r.role == "pairlen" || r.role == "keyhead" || r.role == "key"
               : r.role != "more";
      if (take) for (var i = r.start; i < r.stop; i++) seen[i] = true;
    });
    return seen;
  }

  return { cbor: cbor, dagr: dagr, touched: touched, kindOf: kindOf };
})();
