// How Dagr's packed layout writes one floating-point number: the shortest of
// several forms that give back exactly the same value. Needs Enc and plural
// from guide.js.
// tools/check_floats.py compares the bytes with Dagr's reference writer.
var Floats = (function () {
  function bits32(value) { var v = new DataView(new ArrayBuffer(4)); v.setFloat32(0, value, true); return v.getUint32(0, true); }
  // The IEEE 754 bytes of a number, lowest byte first. `width` is 4 or 8.
  function raw(value, width) {
    var view = new DataView(new ArrayBuffer(8)), out = [];
    if (width == 4) view.setFloat32(0, value, true); else view.setFloat64(0, value, true);
    for (var i = 0; i < width; i++) out.push(view.getUint8(i));
    return out;
  }
  // The bits of the same number as a 16-bit float, if it is exactly one.
  // Dagr's writer does not use the 16-bit float's smallest (subnormal) values.
  function half(value) {
    if (Math.fround(value) !== value) return null;
    var b = bits32(value), e = (b >>> 23 & 255) - 127, full = 0x800000 | b & 0x7FFFFF;
    if (e < -14 || e > 15 || full & 0x1FFF) return null;
    return (b >>> 31) << 15 | e + 15 << 10 | (full & 0x7FFFFF) >> 13;
  }
  // → { raw: whether the field's tag says "the plain bytes follow",
  //     code: the byte that says which short form (when not raw),
  //     payload: the bytes after it, form: a name, says: a sentence }
  function packed(value, width) {
    var v = width == 4 ? Math.fround(value) : value;
    function short(code, payload, form, says) { return { raw: false, code: code, payload: payload, form: form, says: says }; }
    if (v === 0) return Object.is(v, -0) ? short(1, [], "zero", "it is minus zero, and one byte says so")
                                         : short(0, [], "zero", "it is zero, and one byte says so");
    if (isNaN(v)) return short(4, [], "special", "it is not a number, and one byte says so");
    if (!isFinite(v)) return short(v > 0 ? 2 : 3, [], "special", "it is " + (v > 0 ? "" : "minus ") + "infinity, and one byte says so");
    if (Number.isInteger(v) && Math.abs(v) < (width == 4 ? 2097152 : 281474976710656)) {
      var whole = Enc.leb(Enc.zigzag(BigInt(v)));
      if (whole.length <= (width == 4 ? 3 : 7)) return short(5, whole, "whole", "it is a whole number, written as one: ZigZag, then LEB128");
    }
    var h = half(v);
    if (h !== null) return short(6, Enc.fixed(BigInt(h), 2), "half", "a 16-bit float holds it exactly");
    if (width == 8 && Math.fround(v) === v) return short(7, raw(v, 4), "single", "a 32-bit float holds it exactly");
    return { raw: true, payload: raw(v, width), form: "plain", says: "no shorter form gives back the same value, so its " + width + " bytes are written as they are" };
  }
  // ── The two 16-bit floats. Both round a 32-bit float to the nearest value
  // they have. f16 is IEEE 754's: 5 bits of exponent, 10 of fraction.
  function toHalf(value) {
    if (isNaN(value)) return 0x7E00;
    var b = bits32(value), sign = b >>> 16 & 0x8000, e32 = b >>> 23 & 255, m = b & 0x7FFFFF;
    if (e32 == 255) return sign | 0x7C00;
    if (!(b & 0x7FFFFFFF)) return sign;
    var e = e32 - 112;
    if (e >= 31) return sign | 0x7C00;                 // too large: infinity
    if (e <= 0) {                                      // too small for a full fraction
      if (e < -10) return sign;
      var full = m | 0x800000, shift = 14 - e, low = full & (1 << shift) - 1, mid = 1 << shift - 1, r = full >> shift;
      if (low > mid || low == mid && r & 1) r++;
      return (sign | r) & 0xFFFF;
    }
    var h = e << 10 | m >> 13;
    if (m >> 12 & 1 && (m & 0xFFF || h & 1)) h++;
    return (sign | h) & 0xFFFF;
  }
  // bf16 is the top half of a 32-bit float: 8 bits of exponent, 7 of fraction.
  function toBrain(value) {
    var b = bits32(value);
    return Math.floor((b + 0x7FFF + (b >>> 16 & 1)) / 65536) % 65536;
  }
  function fromHalf(h) {
    var sign = h & 0x8000 ? -1 : 1, e = h >> 10 & 31, m = h & 1023;
    if (e == 31) return m ? NaN : sign * Infinity;
    return sign * (e ? (1024 + m) * Math.pow(2, e - 25) : m * Math.pow(2, -24));
  }
  function fromBrain(h) { var v = new DataView(new ArrayBuffer(4)); v.setUint32(0, h * 65536, true); return v.getFloat32(0, true); }
  // A 16-bit float in a packed node: one byte for a special value, else its two bytes.
  function packed16(value, brain) {
    var v = Math.fround(value), p = packed(v, 4);
    if (v === 0 || !isFinite(v)) return p;
    return { raw: true, payload: Enc.fixed(BigInt(brain ? toBrain(v) : toHalf(v)), 2), form: "plain", says: "its 2 bytes are written as they are" };
  }
  // ── A list of floats in a packed node, after its tag: how long, how many
  // and in which mode, then the elements. → { bytes, regions }
  function array(values, width, plain) {
    var parts = [], at = 0, regions = [], bytes = [];
    values.forEach(function (value, i) {
      var v = width == 4 ? Math.fround(value) : value, p = packed(v, width);
      if (plain) parts.push([raw(v, width), "number", "element " + i + ": its " + width + " bytes as they are"]);
      else {
        parts.push([[p.raw ? width == 4 ? 7 : 8 : p.code], "shape", "element " + i + ": which form follows" + (p.payload.length ? "" : ", and here that is all")]);
        if (p.payload.length) parts.push([p.payload, "number", "element " + i + ": " + p.says]);
      }
    });
    var head = Enc.leb(BigInt(values.length * 4 + (plain ? 1 : 0)));
    var size = head.length + parts.reduce(function (n, x) { return n + x[0].length; }, 0);
    [[Enc.leb(BigInt(size)), "size", plural(size, "byte") + " follow in this list"],
     [head, "size", plural(values.length, "element") + ", and the mode: " + (plain ? "plain bytes" : "each element says its own form")]]
      .concat(parts).forEach(function (x) {
        regions.push({ start: at, stop: at + x[0].length, kind: x[1], text: x[2] }); at += x[0].length;
        Array.prototype.push.apply(bytes, x[0]);
      });
    return { bytes: bytes, regions: regions };
  }
  return { raw: raw, packed: packed, packed16: packed16, toHalf: toHalf, toBrain: toBrain, fromHalf: fromHalf, fromBrain: fromBrain, array: array };
})();
