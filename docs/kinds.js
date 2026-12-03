// Enums, unions and lists as a packed Dagr node writes them
// (tools/kinds_schema.py). Needs Enc and plural from guide.js and Floats from
// floats.js. tools/check_kinds.py compares the bytes with Dagr's reference
// writer.
//
// Every function returns { bytes, regions } where a region is
// { start, stop, kind, text, owner }: `owner` says which element (or which
// part of an expression) the bytes belong to, for the panels' highlighting.
var Kinds = (function () {
  function utf8(text) { return Array.from(new TextEncoder().encode(text)); }
  function leb(value) { return Enc.leb(BigInt(value)); }
  function size(pieces) { return pieces.reduce(function (n, p) { return n + p[0].length; }, 0); }
  function assemble(pieces) {
    var bytes = [], regions = [];
    pieces.forEach(function (p) {
      if (!p[0].length) return;
      regions.push({ start: bytes.length, stop: bytes.length + p[0].length, kind: p[1], text: p[2], owner: p[3] });
      Array.prototype.push.apply(bytes, p[0]);
    });
    return { bytes: bytes, regions: regions };
  }
  // A list is [how many bytes follow][how many elements][the rest].
  function framed(count, rest, says) {
    var head = [count, "size", says, null];
    return assemble([[leb(count.length + size(rest)), "size", plural(count.length + size(rest), "byte") + " follow in this list", null], head].concat(rest));
  }
  // One bit per element: which positions are empty. Lowest bit first.
  function gaps(items) {
    var out = new Array(Math.ceil(items.length / 8)).fill(0);
    items.forEach(function (x, i) { if (x === null) out[i >> 3] |= 1 << (i & 7); });
    return out;
  }
  function gapPiece(items) {
    var n = items.filter(function (x) { return x === null; }).length;
    return [gaps(items), "frame", "one bit per position: which are empty (" + n + " of " + items.length + ")", null];
  }
  // Values of `bits` bits each, packed into bytes from the lowest bit up.
  function pack(values, bits) {
    var out = new Array(Math.ceil(values.length * bits / 8)).fill(0);
    values.forEach(function (v, i) { out[i * bits >> 3] |= v << (i * bits & 7); });
    return out;
  }

  // ── An enum of at most 2, 4 or 16 cases takes 1, 2 or 4 bits in a list.
  // `codes` are case numbers, or null for an empty position (optional lists).
  function enumList(codes, bits, optional, names) {
    var present = codes.filter(function (c) { return c !== null; });
    var rest = optional ? [gapPiece(codes)] : [];
    if (bits < 8) rest.push([pack(present, bits), "number", plural(present.length, "case") + ", " + plural(bits, "bit") + " each" +
      (names ? ": " + present.map(function (c) { return names[c]; }).join(", ") : ""), null]);
    else present.forEach(function (c, i) { rest.push([leb(c), "number", "case " + c + (names ? ", " + names[c] : ""), i]); });
    return framed(leb(codes.length), rest, plural(codes.length, "element"));
  }

  // ── Whole numbers (u32): each as LEB128 when that is shorter than 4 bytes.
  function numbers(items, optional) {
    var present = items.filter(function (x) { return x !== null; });
    var wide = items.map(function (x) { return x !== null && leb(x).length >= 4; });
    var some = wide.some(Boolean), all = present.length > 0 && present.every(function (x) { return leb(x).length >= 4; });
    var tag = all ? 1 : some ? 2 : 0, rest = optional ? [gapPiece(items)] : [];
    if (tag == 2) rest.push([pack(wide.map(Number), 1), "shape", "one bit per position: which elements are written as 4 plain bytes", null]);
    items.forEach(function (x, i) {
      if (x === null) return;
      rest.push(wide[i] ? [Enc.fixed(BigInt(x), 4), "number", x + ", 4 bytes, lowest first", i] : [leb(x), "number", x + ", as LEB128", i]);
    });
    return framed(leb(items.length * 4 + tag), rest, plural(items.length, "element") + ", and how they are written: " +
      ["all as LEB128", "all as 4 plain bytes", "some one way, some the other"][tag]);
  }
  // ── Yes / no: one bit each. In a list with gaps the empty ones take no bit.
  function bools(items, optional) {
    var present = items.filter(function (x) { return x !== null; });
    var rest = optional ? [gapPiece(items)] : [];
    rest.push([pack(present.map(Number), 1), "number", plural(present.length, "yes or no") + ", one bit each", null]);
    return framed(leb(items.length), rest, plural(items.length, "element"));
  }
  // ── Text: each with its length in front.
  function texts(items, optional) {
    var rest = optional ? [gapPiece(items)] : [];
    items.forEach(function (x, i) {
      if (x === null) return;
      var b = utf8(x);
      rest.push([leb(b.length), "size", plural(b.length, "byte") + " of text follow", i]);
      rest.push([b, "text", "the text \"" + x + "\"", i]);
    });
    return framed(leb(items.length), rest, plural(items.length, "element"));
  }

  // ── Unions. A value is [which variant, and how its value is written][the value].
  var HOW = ["as LEB128", "in 1 byte", "in 2 bytes", "in 4 bytes", "in 8 bytes", "as a float in a short form", "with its length in bytes"];
  function header(id, code, name, owner) {
    return [leb(id << 3 | code), "shape", "variant " + id + " (" + name + "), written " + HOW[code], owner];
  }
  function whole(value, width, owner) {       // a signed whole number of 4 or 8 bytes
    var folded = Enc.leb(Enc.zigzag(BigInt(value)));
    if (folded.length < width) return { code: 0, payload: [[folded, "number", value + ", folded by ZigZag, as LEB128", owner]] };
    return { code: width == 4 ? 3 : 4, payload: [[Enc.fixed(BigInt.asUintN(8 * width, BigInt(value)), width), "number", value + ", " + width + " bytes, lowest first", owner]] };
  }
  function text(value, owner) {
    var b = utf8(value);
    return { code: 6, payload: [[leb(b.length), "size", plural(b.length, "byte") + " of text follow", owner], [b, "text", "the text \"" + value + "\"", owner]] };
  }

  // A cell of a spreadsheet: { whole: n } | { real: x } | { text: s } | { flag: b }, or null.
  var CELL = ["whole", "real", "text", "flag"];
  function cell(c, owner) {
    var name = Object.keys(c)[0], v = c[name], out;
    if (name == "whole") out = whole(v, 8, owner);
    else if (name == "text") out = text(v, owner);
    else if (name == "flag") out = { code: 1, payload: [[[v ? 1 : 0], "number", v ? "yes" : "no", owner]] };
    else {
      var f = Floats.packed(v, 8);
      out = f.raw ? { code: 4, payload: [[f.payload, "number", v + ", its 8 bytes as they are", owner]] }
                  : { code: 5, payload: [[[f.code], "shape", "which short form of a float", owner]].concat(f.payload.length ? [[f.payload, "number", v + ": " + f.says, owner]] : []) };
    }
    out.head = header(CELL.indexOf(name), out.code, name, owner);
    return out;
  }
  // A list of cells: the count, then what every element is, then the values.
  function cells(items, optional) {
    var done = items.map(function (c, i) { return c === null ? null : cell(c, i); }).filter(Boolean);
    var heads = done.map(function (d) { return d.head; }), rest = [];
    if (optional) {
      rest.push(gapPiece(items));
      rest.push([leb(size(heads)), "size", "the headers that follow are " + plural(size(heads), "byte") + " long", null]);
    }
    rest = rest.concat(heads);
    done.forEach(function (d) { rest = rest.concat(d.payload); });
    return framed(leb(items.length), rest, plural(items.length, "element"));
  }

  // ── A union that contains itself. An expression is
  //   { num: n } | { name: s } | { neg: expression } | { sum: [expression, …] }
  // `owner` is the path of the part, such as "0.1": the panels highlight by it.
  var EXPR = ["num", "name", "neg", "sum"];
  function expr(e, owner) {
    var name = Object.keys(e)[0], v = e[name], out, inner;
    if (name == "num") out = whole(v, 4, owner);
    else if (name == "name") out = text(v, owner);
    else if (name == "neg") {
      inner = expr(v, owner + ".0");
      var all = [inner.head].concat(inner.payload);
      out = { code: 6, payload: [[leb(size(all)), "size", "what is negated is " + plural(size(all), "byte") + " long", owner]].concat(all) };
    } else {
      var parts = v.map(function (x, i) { return expr(x, owner + "." + i); }), body = [[leb(v.length), "size", plural(v.length, "term"), owner]];
      parts.forEach(function (p) { body.push(p.head); });
      parts.forEach(function (p) { body = body.concat(p.payload); });
      out = { code: 6, payload: [[leb(size(body)), "size", "the terms are " + plural(size(body), "byte") + " long in all", owner]].concat(body) };
    }
    out.head = header(EXPR.indexOf(name), out.code, name, owner);
    return out;
  }
  function expression(e) { var x = expr(e, "0"); return assemble([x.head].concat(x.payload)); }

  // "1 + -(x + 2)" → { sum: [{ num: 1 }, { neg: { sum: [{ name: "x" }, { num: 2 }] } }] }, or null.
  function parse(source) {
    var tokens = source.match(/\s*(\d+|[A-Za-z_]\w*|[-+()])/g), at = 0;
    if (!tokens || tokens.join("").length != source.replace(/\s+$/, "").length) return null;
    tokens = tokens.map(function (t) { return t.trim(); });
    function term() {
      var t = tokens[at++];
      if (t === undefined) throw 0;
      if (t == "-") return { neg: term() };
      if (t == "(") { var inner = sum(); if (tokens[at++] != ")") throw 0; return inner; }
      if (/^\d+$/.test(t)) { if (Number(t) > 2147483647) throw 0; return { num: Number(t) }; }
      if (/^[A-Za-z_]/.test(t)) return { name: t };
      throw 0;
    }
    function sum() {
      var terms = [term()];
      while (tokens[at] == "+" || tokens[at] == "-") terms.push(tokens[at++] == "-" ? { neg: term() } : term());
      return terms.length == 1 ? terms[0] : { sum: terms };
    }
    try { var out = sum(); return at == tokens.length ? out : null; } catch (e) { return null; }
  }

  return { enumList: enumList, numbers: numbers, bools: bools, texts: texts, cells: cells, CELL: CELL,
           expression: expression, parse: parse, EXPR: EXPR };
})();
