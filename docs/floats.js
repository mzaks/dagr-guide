// How Dagr's packed layout writes one floating-point number: the shortest of
// several forms that give back exactly the same value. Needs Enc from guide.js.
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
  return { raw: raw, packed: packed };
})();
