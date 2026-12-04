// What every page of the guide shares: the list of chapters, colours for
// the code, the encodings themselves, and bytes drawn with their bits.
// No library, nothing fetched.

// The chapters, in order. A chapter without a file is planned, not written.
var CHAPTERS = [
  ["Why bytes", "why.html"],
  ["Numbers and text", "numbers.html"],
  ["Records: names, labels, tables", "records.html"],
  ["Graphs, not trees", "graphs.html"],
  ["One graph, four layouts", "flavours.html"],
  ["Packed, next to Protocol Buffers", "packed.html"],
  ["Regular, next to FlatBuffers and Cap'n Proto", "tables.html"],
  ["Enums and unions: one of several", "kinds.html"],
  ["Lists: gaps, bits and mixed elements", "lists.html"],
  ["Data without a fixed shape, next to CBOR", "values.html"],
  ["Headers, and a token you can trust", "token.html"],
  ["DataSink: data that keeps arriving", "sink.html"],
  ["A log that proves its own history", "attest.html"],
  ["Alignment: where exactly the bytes sit", "align.html"],
  ["SharedBuffer: memory two programs share", "shared.html"],
  ["Change: when the schema has to grow", "evolve.html"],
  ["Compression: what it buys and what it takes", "compress.html"],
  ["Performance: where speed comes from", "perf.html"],
  ["How Dagr was built: a specification, golden bytes, and an AI", "built.html"],
  ["Tools: making binary as convenient as text", "tools.html"]
];
(function () {
  var nav = document.querySelector("nav.chapters");
  if (!nav) return;
  var here = nav.dataset.here, written = CHAPTERS.filter(function (c) { return c[1]; }).length;
  var html = "<p>The guide" + (written == CHAPTERS.length ? "." : ". " + written + " of " + CHAPTERS.length +
             " chapters are written; the others are planned.") + "</p><ol>";
  CHAPTERS.forEach(function (c, i) {
    var n = "<span>" + (i + 1) + "</span>";
    html += c[1] == here && here ? '<li class="here">' + n + c[0] + "</li>"
          : c[1] ? "<li>" + n + '<a href="' + c[1] + '">' + c[0] + "</a></li>"
          : "<li>" + n + c[0] + "</li>";
  });
  nav.innerHTML = html + "</ol>";
})();

// Colours for the code: comments, words of the language, numbers, texts,
// names of types. Two languages, no library.
(function () {
  var LANGS = {
    python: ["#[^\\n]*", "and as assert break class continue def del elif else except finally for from if import in is " +
             "lambda not or pass raise return try while with yield None True False"],
    swift: ["//[^\\n]*", "let var func class struct enum extension protocol return if else guard for in while do defer " +
            "true false nil self init public private static inout"]
  };
  function escape(text) { return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  document.querySelectorAll("pre code[data-lang]").forEach(function (code) {
    var lang = LANGS[code.dataset.lang], words = {};
    if (!lang) return;
    lang[1].split(" ").forEach(function (w) { words[w] = true; });
    var parts = new RegExp("(" + lang[0] + ')|("(?:[^"\\\\\\n]|\\\\.)*")|(\\b\\d+\\b)|([A-Za-z_][A-Za-z0-9_]*)', "g");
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

// ── A buffer explained by `dagr explain`: one cell a byte, coloured by what
// it is; pointing at a cell says what it means and outlines where it points.
var EXPLAIN_KINDS = [["number", "numbers"], ["text", "text"], ["size", "lengths and counts"],
                     ["pointer", "pointers"], ["shape", "tables, tags, presence bits"], ["frame", "framing"]];
function explainKind(record) {
  var d = record.description;
  return /^Framing/.test(d) ? "frame" : /^VTable|^Packed tag|bitset/.test(d) ? "shape"
       : /pointer|^Array entry/.test(d) ? "pointer" : /length|count|^Array header/.test(d) ? "size"
       : /^Field [^—]*\(utf8\)/.test(d) ? "text" : "number";
}
function explainCells(entry) {
  var n = entry.hex.length / 2, cells = [];
  for (var i = 0; i < n; i++) cells.push({ hex: entry.hex.substr(i * 2, 2), records: [] });
  entry.records.forEach(function (r) { for (var i = r.start; i < r.stop; i++) cells[i].records.push(r); });
  cells.forEach(function (c) { c.kind = c.records.length ? explainKind(c.records[0]) : "frame"; });
  return cells;
}
function drawExplained(hex, say, entry) {
  var cells = explainCells(entry);
  function pick(at) {
    var cell = cells[at], buttons = hex.children, own = cell.records[0];
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle("on", !!own && i >= own.start && i < own.stop);
      buttons[i].classList.remove("to");
    }
    var target = own && /pointer|Array entry|VTable reference/.test(own.description) && /abs pos (\d+)/.exec(own.value);
    if (target && buttons[+target[1]]) buttons[+target[1]].classList.add("to");
    var seen = {}, lines = cell.records.map(function (r) {
      return "<b>" + r.description.replace(/</g, "&lt;") + "</b>: " + r.value.replace(/</g, "&lt;");
    }).filter(function (l) { var s = l.replace(/@\d+/g, ""); return seen[s] ? false : (seen[s] = true); });
    say.innerHTML = "byte " + at + " = " + cell.hex + ". " + lines.join("<br>") +
      (cell.records.length > lines.length ? "<br>(used by " + cell.records.length + " nodes)" : "");
  }
  hex.textContent = "";
  cells.forEach(function (c, at) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "k-" + c.kind; b.textContent = c.hex;
    b.setAttribute("aria-label", "byte " + at + ", " + c.hex + (c.records[0] ? ", " + c.records[0].description : ""));
    ["mouseenter", "focus", "click"].forEach(function (e) { b.addEventListener(e, function () { pick(at); }); });
    hex.appendChild(b);
  });
  return cells;
}
