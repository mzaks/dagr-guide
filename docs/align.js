// A regular Dagr node with a list of 32-bit floats that can be asked to sit
// on a boundary (tools/sensor_schema.py). Needs Enc and plural from guide.js.
//
// Align.sensor({ label, readings, n, offset }) → bytes with every byte
// accounted for. `n` is the alignment asked for (0 for none), `offset` the
// number of bytes that will precede the buffer where it is used.
// tools/check_align.py compares the bytes with Dagr's reference writer.
var Align = (function () {
  function utf8(text) { return Array.from(new TextEncoder().encode(text)); }
  function leb(value) { return Enc.leb(BigInt(value)); }
  function floatBytes(value) {
    var view = new DataView(new ArrayBuffer(4)), out = [];
    view.setFloat32(0, value, true);
    for (var i = 0; i < 4; i++) out.push(view.getUint8(i));
    return out;
  }
  function sensor(m) {
    // Built back to front, as Dagr's writer builds it: what is placed first
    // ends up last. Positions are counted from the END of the buffer.
    var rev = [], regions = [], n = m.n || 0;
    function at() { return rev.length; }
    function place(bytes, kind, text, role, to) {
      for (var i = bytes.length - 1; i >= 0; i--) rev.push(bytes[i]);
      var r = { end: at(), len: bytes.length, kind: kind, text: text, role: role, to: to };
      if (bytes.length) regions.push(r);
      return r;
    }
    // The readings: padding first, so that the elements END a multiple of n from the end.
    if (n) place(new Array((n - (at() + m.readings.length * 4) % n) % n).fill(0), "frame",
                 "padding: it puts the first reading a multiple of " + n + " from the end of the buffer", "pad");
    for (var i = m.readings.length - 1; i >= 0; i--) {
      place(floatBytes(m.readings[i]), "number", "readings[" + i + "] = " + Math.fround(m.readings[i]) + ", a 32-bit float", i == 0 ? "base" : "element");
    }
    var base = at();
    place(leb(m.readings.length), "size", plural(m.readings.length, "reading"), "count");
    var readings = at(), text = utf8(m.label);
    place(text, "text", "the text of label", "label");
    place(leb(text.length), "size", plural(text.length, "byte") + " of text follow", "label");
    var label = at(), v;
    v = Enc.v62(BigInt(at() - readings));
    place(v, "pointer", "where the readings are", "slot", readings); var slot1 = at();
    v = Enc.v62(BigInt(at() - label));
    place(v, "pointer", "where the text of label is", "slot", label); var slot0 = at();
    var here = at(), link = place(leb(5), "pointer", "the record begins here; its table is the 3 bytes just before", "link");
    var node = at();
    place([here - slot1 + 1], "shape", "table entry 1 (readings): at", "entry", slot1);
    place([here - slot0 + 1], "shape", "table entry 0 (label): at", "entry", slot0);
    link.to = place([4], "shape", "a table of 2 entries, one byte each", "count2").end;
    // Finish padding: the whole buffer, with what precedes it, must come to a
    // multiple of n. The framing's own length depends on the padding, so search.
    var fin = 0;
    if (n) for (fin = 0; fin < 2 * n; fin++) if (((m.offset || 0) + at() + fin + leb((at() + fin - node) << 2).length) % n == 0) break;
    place(new Array(fin).fill(0), "frame", "padding: it makes the length of the whole buffer" + (m.offset ? ", with the " + plural(m.offset, "byte") + " in front of it," : "") + " a multiple of " + n, "finpad");
    place(leb((at() - node) << 2), "frame", "framing: a graph, no header; the root record is " + plural(at() - node, "byte") + " further on", "root", node);

    var total = rev.length, out = { bytes: rev.slice().reverse(), regions: [], base: total - base, count: m.readings.length };
    regions.forEach(function (r) {
      out.regions.push({ start: total - r.end, stop: total - r.end + r.len, kind: r.kind, role: r.role, text: r.text + (r.to ? " → byte " + (total - r.to) : "") });
    });
    out.regions.sort(function (a, b) { return a.start - b.start; });
    return out;
  }
  return { sensor: sensor };
})();
