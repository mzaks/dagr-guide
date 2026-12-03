// What every page of the guide shares: the list of chapters, colours for
// the code, the encodings themselves, and bytes drawn with their bits.
// No library, nothing fetched.

// The chapters, in order. A chapter without a file is planned, not written.
var CHAPTERS = [
  ["Why bytes", null],
  ["Numbers and text", "numbers.html"],
  ["Records: names, labels, tables", "records.html"],
  ["Graphs, not trees", null],
  ["One graph, four layouts", "flavours.html"],
  ["Packed, next to Protocol Buffers", null],
  ["Regular, next to FlatBuffers and Cap'n Proto", null],
  ["Data without a fixed shape", null],
  ["Headers, and a token", null],
  ["DataSink: data that keeps arriving", null],
  ["Alignment: SIMD and the GPU", null],
  ["SharedBuffer: memory two programs share", null]
];
(function () {
  var nav = document.querySelector("nav.chapters");
  if (!nav) return;
  var here = nav.dataset.here, written = CHAPTERS.filter(function (c) { return c[1]; }).length;
  var html = "<p>The guide. " + written + " of " + CHAPTERS.length +
             " chapters are written; the others are planned.</p><ol>";
  CHAPTERS.forEach(function (c, i) {
    var n = "<span>" + (i + 1) + "</span>";
    html += c[1] == here && here ? '<li class="here">' + n + c[0] + "</li>"
          : c[1] ? "<li>" + n + '<a href="' + c[1] + '">' + c[0] + "</a></li>"
          : "<li>" + n + c[0] + "</li>";
  });
  nav.innerHTML = html + "</ol>";
})();

// Colours for the code: comments, words of the language, numbers, texts,
// names of types.
(function () {
  var words = {};
  ("and as assert break class continue def del elif else except finally for from if import in is " +
   "lambda not or pass raise return try while with yield None True False").split(" ")
    .forEach(function (w) { words[w] = true; });
  function escape(text) { return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  document.querySelectorAll("pre code[data-lang=python]").forEach(function (code) {
    var parts = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*")|(\b\d+\b)|([A-Za-z_][A-Za-z0-9_]*)/g;
    var text = code.textContent, out = "", last = 0, m;
    while ((m = parts.exec(text))) {
      out += escape(text.slice(last, m.index));
      var kind = m[1] ? "c" : m[2] ? "s" : m[3] ? "n" : words[m[4]] ? "k" : /^[A-Z]/.test(m[4]) ? "t" : "";
      out += kind ? '<span class="hl-' + kind + '">' + escape(m[0]) + "</span>" : escape(m[0]);
      last = m.index + m[0].length;
    }
    code.innerHTML = out + escape(text.slice(last));
  });
})();

// ── The encodings. Every function takes a BigInt and gives bytes. ──────────
var Enc = {
  MAX64: (1n << 64n) - 1n,
  // A whole number from what somebody typed: decimal, 0x hex, or 2^40.
  parse: function (text) {
    text = text.trim().replace(/[_,\s]/g, "");
    var power = /^(-?)(\d+)\^(\d+)$/.exec(text);
    try {
      if (power) return (power[1] ? -1n : 1n) * BigInt(power[2]) ** BigInt(power[3]);
      if (/^-?(0x[0-9a-f]+|\d+)$/i.test(text)) return text[0] == "-" ? -BigInt(text.slice(1)) : BigInt(text);
    } catch (e) { /* too large to be worth a number */ }
    return null;
  },
  // `width` bytes, the lowest first (little-endian).
  fixed: function (value, width) {
    var out = [], v = BigInt.asUintN(width * 8, value);
    for (var i = 0; i < width; i++) { out.push(Number(v & 255n)); v >>= 8n; }
    return out;
  },
  // LEB128: seven bits a byte, the lowest first; the top bit says "more follow".
  leb: function (value) {
    var out = [], v = BigInt.asUintN(64, value);
    do { var b = Number(v & 127n); v >>= 7n; out.push(v ? b | 128 : b); } while (v);
    return out;
  },
  // ZigZag: 0, -1, 1, -2, 2 ... become 0, 1, 2, 3, 4 ...
  zigzag: function (value) { return value >= 0n ? value * 2n : -value * 2n - 1n; },
  // V62: the two lowest bits of the first byte say how wide (1, 2, 4, 8 bytes).
  v62: function (value) {
    if (value < 0n || value >= 1n << 62n) return null;
    var code = value < 1n << 6n ? 0 : value < 1n << 14n ? 1 : value < 1n << 30n ? 2 : 3;
    return Enc.fixed(value << 2n | BigInt(code), 1 << code);
  },
  // How many bits a number needs (0 needs 1).
  bits: function (value) { return Math.max(1, value.toString(2).length); }
};

// Bytes on the page: the hex of each, and its eight bits, highest first.
// `kind(byteIndex, bit)` names a bit's part: "ctl" (it steers the reader),
// "idle" (a zero that carries nothing), or nothing (it is part of the value).
function drawBytes(into, bytes, kind) {
  into.textContent = "";
  if (!bytes) { into.innerHTML = '<span class="byte none">does not fit</span>'; return; }
  bytes.forEach(function (byte, at) {
    var box = document.createElement("span"), bits = "";
    box.className = "byte";
    for (var bit = 7; bit >= 0; bit--) {
      var k = kind ? kind(at, bit, byte) : "";
      bits += "<i" + (k ? ' class="' + k + '"' : "") + ">" + (byte >> bit & 1) + "</i>";
    }
    box.innerHTML = '<span class="hx">' + (byte < 16 ? "0" : "") + byte.toString(16) +
                    '</span><span class="bits">' + bits + "</span>";
    into.appendChild(box);
  });
}
function plural(n, word) { return n + " " + word + (n == 1 ? "" : "s"); }
