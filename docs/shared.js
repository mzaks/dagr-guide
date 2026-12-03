// A SharedBuffer region: every field at a fixed place, written and read where
// it lies. The places come from Dagr's own layout (data/shared.js, written by
// tools/build_shared.py). tools/check_shared.py reads these bytes back with
// Dagr's reference reader.
var Shared = (function () {
  var L = window.DAGR_SHARED;
  function field(name) { return L.fields.filter(function (f) { return f.name == name; })[0]; }
  function blank() { return new Array(L.size).fill(0); }
  // Write one field into the region, in place. Returns the bytes it touched.
  function set(region, name, value) {
    var f = field(name), touched = [], view = new DataView(new ArrayBuffer(8)), i;
    function put(at, byte) { region[at] = byte; touched.push(at); }
    if (f.kind == "bool") put(f.byte, value ? region[f.byte] | 1 << f.bit : region[f.byte] & ~(1 << f.bit));
    else if (f.kind == "u8") put(f.offset, value & 255);
    else if (f.kind == "f32") { view.setFloat32(0, value, true); for (i = 0; i < 4; i++) put(f.offset + i, view.getUint8(i)); }
    else if (f.kind == "u64") { view.setBigUint64(0, BigInt(value), true); for (i = 0; i < 8; i++) put(f.offset + i, view.getUint8(i)); }
    else {                                 // text with a capacity: room for the bytes, then a length byte
      var chars = Array.from(value), bytes;          // cut at a whole character, never inside one
      while ((bytes = Array.from(new TextEncoder().encode(chars.join("")))).length > f.size - 1) chars.pop();
      for (i = 0; i < f.size - 1; i++) put(f.offset + i, bytes[i] || 0);
      put(f.offset + f.size - 1, bytes.length);
      put(f.present.byte, region[f.present.byte] | 1 << f.present.bit);
    }
    return touched;
  }
  function get(region, name) {
    var f = field(name), view = new DataView(new Uint8Array(region).buffer);
    if (f.kind == "bool") return !!(region[f.byte] >> f.bit & 1);
    if (f.kind == "u8") return region[f.offset];
    if (f.kind == "f32") return view.getFloat32(f.offset, true);
    if (f.kind == "u64") return view.getBigUint64(f.offset, true);
    return new TextDecoder().decode(new Uint8Array(region.slice(f.offset, f.offset + region[f.offset + f.size - 1])));
  }
  // What each byte of the region is.
  function map() {
    var out = new Array(L.size).fill(null);
    L.fields.forEach(function (f) {
      if (f.kind == "bool") out[f.byte] = { kind: "shape", text: "a byte of single bits: bit " + f.bit + " is " + f.name, field: "bits" };
      else for (var i = 0; i < f.size; i++) {
        out[f.offset + i] = f.kind == "text"
          ? (i == f.size - 1 ? { kind: "size", text: "how many bytes of " + f.name + " are in use", field: f.name } : { kind: "text", text: "room for the text of " + f.name + ", byte " + i + " of " + (f.size - 1), field: f.name })
          : { kind: "number", text: f.name + ", byte " + i + " of " + f.size, field: f.name };
      }
      if (f.present) out[f.present.byte] = { kind: "shape", text: "a byte of single bits: bit " + f.present.bit + " says whether " + f.name + " is set, bit " + field("running").bit + " is running", field: "bits" };
    });
    for (var i = 0; i < 4; i++) out[L.counter + i] = { kind: "pointer", text: "the counter that a seqlock uses; unused otherwise", field: "counter" };
    return out.map(function (x) { return x || { kind: "frame", text: "padding: no field lives here", field: null }; });
  }
  return { layout: L, field: field, blank: blank, set: set, get: get, map: map };
})();
