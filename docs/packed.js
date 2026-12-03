// One message, written as a Dagr packed node and as Protocol Buffers, with
// every byte accounted for. Needs Enc and plural from guide.js.
//
// The message is { sensor: text, count: u32, delta: i32, temp: f32,
// samples: [u16] }. `Packed.dagr` is a port of the packed stores of Dagr's
// reference writer for exactly these field types; tools/check_packed.py
// compares its bytes with that writer, and `Packed.proto` with protoc.
var Packed = (function () {
  var FIELDS = ["sensor", "count", "delta", "temp", "samples"];
  function utf8(text) { return Array.from(new TextEncoder().encode(text)); }
  function le(value, width) { return Enc.fixed(BigInt(value), width); }
  function leb(value) { return Enc.leb(BigInt(value)); }
  function zigzag(value) { return Number(Enc.zigzag(BigInt(value))); }
  function floatBits(value) {
    var view = new DataView(new ArrayBuffer(4));
    view.setFloat32(0, value, true);
    return view.getUint32(0, true);
  }
  // The bits of the same number as a 16-bit float, if it is exactly one.
  function f16Exact(value) {
    var bits = floatBits(value), sign = bits >>> 31, exp = bits >>> 23 & 255, mant = bits & 0x7FFFFF;
    if (exp == 255 || exp == 0) return null;
    exp -= 112;
    if (exp < 1 || exp > 30 || mant & 0x1FFF) return null;
    return sign << 15 | exp << 10 | mant >> 13;
  }
  function assemble(pieces) {
    var bytes = [], regions = [];
    pieces.forEach(function (p) {
      if (!p[0].length) return;
      regions.push({ start: bytes.length, stop: bytes.length + p[0].length, kind: p[1], text: p[2], field: p[3], role: p[4] });
      Array.prototype.push.apply(bytes, p[0]);
    });
    return { bytes: bytes, regions: regions };
  }

  // ── Dagr, packed: [framing][length of the node] then, for each field in the
  // order of the schema, [tag = index * 2 + how it was written][value].
  function dagr(m) {
    var p = [];
    function tag(index, raw, how) {
      p.push([leb(index << 1 | raw), "shape", "tag: field " + index + " (" + FIELDS[index] + "), " + how, FIELDS[index], "tag"]);
    }
    function whole(index, value, width, signed) {
      var folded = signed ? zigzag(value) : value, name = FIELDS[index];
      if (leb(folded).length < width) {
        tag(index, 0, "a LEB128 number follows");
        p.push([leb(folded), "number", name + " = " + value + (signed ? ", folded by ZigZag to " + folded : "") + ", as LEB128", name, "leb"]);
      } else {
        tag(index, 1, "its " + width + " bytes follow as they are");
        p.push([le(value, width), "number", name + " = " + value + ", " + width + " bytes, lowest first", name, "fixed"]);
      }
    }
    var text = utf8(m.sensor);
    tag(0, 1, "a length and that many bytes follow");
    p.push([leb(text.length), "size", plural(text.length, "byte") + " of text follow", "sensor", "len"]);
    p.push([text, "text", "the text of sensor", "sensor", "fixed"]);
    whole(1, m.count, 4, false);
    whole(2, m.delta, 4, true);

    var t = Math.fround(m.temp), how = "tag", sub = function (code, says) {
      tag(3, 0, "a float in a short form follows");
      p.push([[code], "shape", "how the float is written: " + says, "temp", "sub"]);
    };
    if (t === 0) sub(Object.is(t, -0) ? 1 : 0, "it is " + (Object.is(t, -0) ? "minus " : "") + "zero, and nothing more is needed");
    else if (isNaN(t)) sub(4, "it is not a number, and nothing more is needed");
    else if (!isFinite(t)) sub(t < 0 ? 3 : 2, "it is " + (t < 0 ? "minus " : "") + "infinity, and nothing more is needed");
    else if (Number.isInteger(t) && Math.abs(t) < 1 << 21 && leb(zigzag(t)).length <= 3) {
      sub(5, "as a whole number, which it is");
      p.push([leb(zigzag(t)), "number", "temp = " + t + ", folded by ZigZag, as LEB128", "temp", "leb"]);
    } else if (f16Exact(t) !== null) {
      sub(6, "as a 16-bit float, which holds it exactly");
      p.push([le(f16Exact(t), 2), "number", "temp = " + t + ", as a 16-bit float", "temp", "fixed"]);
    } else {
      tag(3, 1, "its 4 bytes follow as they are");
      p.push([le(floatBits(t), 4), "number", "temp = " + t + ", as a 32-bit float", "temp", "fixed"]);
    }

    // A list of numbers: its length in bytes, its count, then the elements,
    // each the shorter way. Two bits beside the count say whether all are
    // LEB128 (0), all fixed (1), or mixed (2, with a bit per element).
    var items = [], mask = new Array(m.samples.length + 7 >> 3).fill(0), fixed = 0;
    m.samples.forEach(function (v, i) {
      if (leb(v).length < 2) items.push([leb(v), "number", "samples[" + i + "] = " + v + ", as LEB128", "samples", "fixed"]);
      else { items.push([le(v, 2), "number", "samples[" + i + "] = " + v + ", 2 bytes, lowest first", "samples", "fixed"]); mask[i >> 3] |= 1 << (i & 7); fixed++; }
    });
    var mode = fixed && fixed == m.samples.length ? 1 : fixed ? 2 : 0;
    var count = leb(m.samples.length << 2 | mode), bits = mode == 2 ? mask : [];
    var size = count.length + bits.length + items.reduce(function (n, x) { return n + x[0].length; }, 0);
    tag(4, 1, "a length and that many bytes follow");
    p.push([leb(size), "size", "the list is " + plural(size, "byte") + " long", "samples", "len"]);
    p.push([count, "size", plural(m.samples.length, "element") + ", " +
      ["each as LEB128", "each 2 bytes wide", "some LEB128 and some 2 bytes wide: the next " + plural(bits.length, "byte") + " say which"][mode], "samples", "fixed"]);
    p.push([bits, "shape", "a bit per element: set where the element is 2 bytes wide", "samples", "fixed"]);
    p = p.concat(items);

    var body = p.reduce(function (n, x) { return n + x[0].length; }, 0);
    return assemble([[[0], "frame", "framing: a graph, no header, the root follows at once", null, "frame"],
                     [leb(body), "size", "the node is " + plural(body, "byte") + " long", null, "node"]].concat(p));
  }

  // ── Protocol Buffers: for each field [label = number * 8 + wire type][value].
  // options: numbers { field: number }, order [fields], sint (delta as sint32).
  function proto(m, options) {
    options = options || {};
    var numbers = options.numbers || { sensor: 1, count: 2, delta: 3, temp: 4, samples: 5 }, p = [];
    var WIRE = ["a LEB128 number follows", "", "a length and that many bytes follow", "", "", "4 bytes follow"];
    function label(field, wire) {
      p.push([leb(numbers[field] * 8 + wire), "shape", "label: field number " + numbers[field] + " (" + field + "), " + WIRE[wire], field, "tag"]);
    }
    var write = {
      sensor: function () {
        var text = utf8(m.sensor);
        label("sensor", 2);
        p.push([leb(text.length), "size", plural(text.length, "byte") + " of text follow", "sensor", "len"]);
        p.push([text, "text", "the text of sensor", "sensor", "fixed"]);
      },
      count: function () { label("count", 0); p.push([leb(m.count), "number", "count = " + m.count + ", as LEB128", "count", "leb"]); },
      delta: function () {
        label("delta", 0);
        if (options.sint) p.push([leb(zigzag(m.delta)), "number", "delta = " + m.delta + ", folded by ZigZag, as LEB128", "delta", "leb"]);
        else p.push([Enc.leb(BigInt(m.delta)), "number", "delta = " + m.delta + ", as LEB128" +
                     (m.delta < 0 ? " of its 64-bit two's complement" : ""), "delta", "leb"]);
      },
      temp: function () { label("temp", 5); p.push([le(floatBits(Math.fround(m.temp)), 4), "number", "temp = " + Math.fround(m.temp) + ", as a 32-bit float", "temp", "fixed"]); },
      samples: function () {
        if (!m.samples.length) return;
        var items = m.samples.map(function (v, i) { return [leb(v), "number", "samples[" + i + "] = " + v + ", as LEB128", "samples", "fixed"]; });
        var size = items.reduce(function (n, x) { return n + x[0].length; }, 0);
        label("samples", 2);
        p.push([leb(size), "size", "the list is " + plural(size, "byte") + " long", "samples", "len"]);
        p = p.concat(items);
      }
    };
    (options.order || FIELDS.slice().sort(function (a, b) { return numbers[a] - numbers[b]; })).forEach(function (f) { write[f](); });
    return assemble(p);
  }

  // ── The bytes a reader looks at to get one field. Dagr's fields come in
  // schema order, so it stops at the field. Protocol Buffers' may come in any
  // order and may come twice, so it goes to the end.
  function touched(format, out, field) {
    var seen = [], done = false, last = out.regions.filter(function (r) { return r.field == field; }).pop();
    out.regions.forEach(function (r) {
      var take = !done && (r.field == field || r.role != "fixed");
      if (take) for (var i = r.start; i < r.stop; i++) seen[i] = true;
      if (format == "dagr" && r == last) done = true;
    });
    return seen;
  }

  return { FIELDS: FIELDS, dagr: dagr, proto: proto, touched: touched };
})();
