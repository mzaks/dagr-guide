// Written by tools/build_perf.py: Dagr's generated TypeScript and its runtime, bundled. Do not edit.
var PERF = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // entry.ts
  var entry_exports = {};
  __export(entry_exports, {
    make: () => make,
    people: () => people
  });

  // gen/dagr_reader.ts
  var DagrError = class extends Error {
    constructor(kind) {
      super(`DagrError: ${kind}`);
      this.name = "DagrError";
    }
  };
  var Buf = class {
    u8;
    _dv = null;
    constructor(bytes) {
      this.u8 = bytes;
    }
    /** A DataView of the same region (#1 footgun, plan §8.1: honoring byteOffset /
     *  byteLength), built on first use: the reads below take bytes from `u8`. */
    get dv() {
      return this._dv ??= new DataView(this.u8.buffer, this.u8.byteOffset, this.u8.byteLength);
    }
  };
  var _leb = [0, 0];
  function readLEB(buf, at) {
    if (at < 0) throw new DagrError("outsideOfBuffer");
    const u8 = buf.u8;
    if (at < u8.length && u8[at] < 128) {
      _leb[0] = u8[at];
      _leb[1] = 1;
      return _leb;
    }
    let pos = at;
    let result = 0;
    let shift = 0;
    for (; ; ) {
      if (pos >= buf.u8.length) throw new DagrError("outsideOfBuffer");
      const b = buf.u8[pos];
      result += (b & 127) * 2 ** shift;
      shift += 7;
      pos += 1;
      if (b >> 7 === 0) break;
    }
    _leb[0] = result;
    _leb[1] = pos - at;
    return _leb;
  }
  function zigzagDecode(n) {
    return Math.floor(n / 2) ^ -(n & 1);
  }
  function readV62(buf, at) {
    if (at < 0 || at >= buf.u8.length) throw new DagrError("outsideOfBuffer");
    const code = buf.u8[at] & 3;
    switch (code) {
      case 0:
        return [buf.u8[at] >>> 2, 1];
      case 1:
        return [readU16(buf, at) >>> 2, 2];
      case 2:
        return [Math.floor(readU32(buf, at) / 4), 4];
      default:
        return [Number(readU64(buf, at) >> 2n), 8];
    }
  }
  function restoreRTypeVTable(buf, start) {
    const [offsetValue, b1] = readLEB(buf, start);
    const adj = (offsetValue & 1) === 0 ? b1 : 0;
    const vtStart = start + zigzagDecode(offsetValue) + adj;
    const [vtSize, b2] = readLEB(buf, vtStart);
    const wide = vtSize % 2 === 1;
    let cursor = vtStart + b2;
    const count = wireCount(buf, cursor, Math.floor(vtSize / 2), wide ? 16 : 8);
    const result = [];
    for (let i = 0; i < count; i++) {
      const v = wide ? readU16(buf, cursor) : buf.u8[cursor];
      result.push(v === 0 ? null : v - 1 + b1);
      cursor += wide ? 2 : 1;
    }
    return result;
  }
  function bounds(buf, at, width) {
    if (!(at >= 0 && at + width <= buf.u8.length)) throw new DagrError("outsideOfBuffer");
  }
  function wireCount(buf, at, count, bitsPerElem) {
    if (!(count >= 0 && count * bitsPerElem <= (buf.u8.length - at) * 8)) throw new DagrError("outsideOfBuffer");
    return count;
  }
  var _s8u = new Uint8Array(8);
  var _s8v = new DataView(_s8u.buffer);
  function _s8(buf, at, n = 8) {
    const u = buf.u8;
    for (let i = 0; i < n; i++) _s8u[i] = u[at + i];
    return _s8v;
  }
  function readU8(buf, at) {
    bounds(buf, at, 1);
    return buf.u8[at];
  }
  function readU16(buf, at) {
    bounds(buf, at, 2);
    const u = buf.u8;
    return u[at] | u[at + 1] << 8;
  }
  function readU32(buf, at) {
    bounds(buf, at, 4);
    const u = buf.u8;
    return (u[at] | u[at + 1] << 8 | u[at + 2] << 16 | u[at + 3] << 24) >>> 0;
  }
  function readU64(buf, at) {
    bounds(buf, at, 8);
    return _s8(buf, at).getBigUint64(0, true);
  }
  function readI8(buf, at) {
    bounds(buf, at, 1);
    return buf.u8[at] << 24 >> 24;
  }
  function readI16(buf, at) {
    bounds(buf, at, 2);
    const u = buf.u8;
    return (u[at] | u[at + 1] << 8) << 16 >> 16;
  }
  function readI32(buf, at) {
    bounds(buf, at, 4);
    const u = buf.u8;
    return u[at] | u[at + 1] << 8 | u[at + 2] << 16 | u[at + 3] << 24;
  }
  function readI64(buf, at) {
    bounds(buf, at, 8);
    return _s8(buf, at).getBigInt64(0, true);
  }
  var _scratch = new DataView(new ArrayBuffer(8));
  var _bitScratch = new DataView(new ArrayBuffer(8));
  function _relOffsetU(buf, at, es) {
    if (es === 1) return readU8(buf, at);
    if (es === 2) return readU16(buf, at);
    if (es === 4) return readU32(buf, at);
    return Number(readU64(buf, at));
  }
  function _relOffsetS(buf, at, es) {
    if (es === 1) return readI8(buf, at);
    if (es === 2) return readI16(buf, at);
    if (es === 4) return readI32(buf, at);
    return Number(readI64(buf, at));
  }
  function readPtrTableArrayAt(buf, at, readElem, signed = false) {
    const [hdr, hB] = readLEB(buf, at);
    const es = [1, 2, 4, 8][hdr % 4];
    const tableBase = at + hB;
    const count = wireCount(buf, tableBase, Math.floor(hdr / 4), 8 * es);
    const base = tableBase + count * es;
    const rel = signed ? _relOffsetS : _relOffsetU;
    const out = [];
    for (let i = 0; i < count; i++) {
      const ro = rel(buf, tableBase + i * es, es);
      out.push(ro === 0 ? null : readElem(buf, base + ro - 1));
    }
    return out;
  }
  function ptrTableCount(buf, at) {
    const [hdr, hB] = readLEB(buf, at);
    return wireCount(buf, at + hB, Math.floor(hdr / 4), 8 * [1, 2, 4, 8][hdr % 4]);
  }
  function ptrTableElemPos(buf, at, i, signed = false) {
    const [hdr, hB] = readLEB(buf, at);
    const es = [1, 2, 4, 8][hdr % 4];
    const tableBase = at + hB;
    const count = wireCount(buf, tableBase, Math.floor(hdr / 4), 8 * es);
    if (!(Number.isInteger(i) && i >= 0 && i < count)) return -1;
    const ro = (signed ? _relOffsetS : _relOffsetU)(buf, tableBase + i * es, es);
    return ro === 0 ? -1 : tableBase + count * es + ro - 1;
  }
  var _utf8Decoder = new TextDecoder("utf-8", { fatal: true });
  function decodeUtf8(bytes) {
    try {
      return _utf8Decoder.decode(bytes);
    } catch {
      throw new DagrError("invalidUtf8");
    }
  }
  function readUtf8At(buf, at) {
    const [len, lenB] = readLEB(buf, at);
    const start = at + lenB;
    const u8 = buf.u8;
    if (start + len > u8.length) throw new DagrError("outsideOfBuffer");
    if (len <= 32) {
      let s = "";
      let i = start;
      const end = start + len;
      for (; i < end; i++) {
        const c = u8[i];
        if (c >= 128) break;
        s += String.fromCharCode(c);
      }
      if (i === end) return [s, lenB + len];
    }
    return [decodeUtf8(u8.subarray(start, start + len)), lenB + len];
  }
  function rootOffset(buf) {
    const [framing, hdrBytes] = readLEB(buf, 0);
    if ((framing & 1) !== 0) throw new DagrError("missingHeader");
    return hdrBytes + (framing >> 2);
  }

  // gen/Crowd.ts
  var PeopleAccessor = class _PeopleAccessor {
    buf;
    _start;
    // node position, for eager-restore dedup
    _p0;
    // people
    constructor(buf, start) {
      this.buf = buf;
      this._start = start;
      const vt = restoreRTypeVTable(buf, start);
      this._p0 = vt.length > 0 && vt[0] !== null ? start + vt[0] : null;
    }
    get people() {
      if (this._p0 === null) return null;
      const [fwd, fwdB] = readV62(this.buf, this._p0);
      return readPtrTableArrayAt(this.buf, this._p0 + fwdB + fwd, (b, p) => new PersonAccessor(b, p), true);
    }
    get peopleCount() {
      if (this._p0 === null) {
        return 0;
      }
      const [fwd, fwdB] = readV62(this.buf, this._p0);
      return ptrTableCount(this.buf, this._p0 + fwdB + fwd);
    }
    peopleAt(i) {
      if (this._p0 === null) {
        return null;
      }
      const [fwd, fwdB] = readV62(this.buf, this._p0);
      const p = ptrTableElemPos(this.buf, this._p0 + fwdB + fwd, i, true);
      return p < 0 ? null : new PersonAccessor(this.buf, p);
    }
    static lazyRoot(bytes) {
      const buf = new Buf(bytes);
      return new _PeopleAccessor(buf, rootOffset(buf));
    }
  };
  var PersonAccessor = class _PersonAccessor {
    buf;
    _start;
    // node position, for eager-restore dedup
    _p0;
    // name
    _p1;
    // city
    _p2;
    // age
    _p3;
    // score
    _p4;
    // active
    constructor(buf, start) {
      this.buf = buf;
      this._start = start;
      const vt = restoreRTypeVTable(buf, start);
      this._p0 = vt.length > 0 && vt[0] !== null ? start + vt[0] : null;
      this._p1 = vt.length > 1 && vt[1] !== null ? start + vt[1] : null;
      this._p2 = vt.length > 2 && vt[2] !== null ? start + vt[2] : null;
      this._p3 = vt.length > 3 && vt[3] !== null ? start + vt[3] : null;
      this._p4 = vt.length > 4 && vt[4] !== null ? start + vt[4] : null;
    }
    get name() {
      if (this._p0 === null) throw new DagrError("outsideOfBuffer");
      const [fwd, fwdB] = readV62(this.buf, this._p0);
      const [v] = readUtf8At(this.buf, this._p0 + fwdB + fwd);
      return v;
    }
    get city() {
      if (this._p1 === null) return null;
      const [fwd, fwdB] = readV62(this.buf, this._p1);
      const [v] = readUtf8At(this.buf, this._p1 + fwdB + fwd);
      return v;
    }
    get age() {
      if (this._p2 === null) return null;
      return readU8(this.buf, this._p2);
    }
    get score() {
      if (this._p3 === null) return null;
      return readU32(this.buf, this._p3);
    }
    get active() {
      if (this._p4 === null) return null;
      return readU8(this.buf, this._p4) !== 0;
    }
    static lazyRoot(bytes) {
      const buf = new Buf(bytes);
      return new _PersonAccessor(buf, rootOffset(buf));
    }
  };
  var DAGR_MAX_DEPTH = 128;
  function dagrTooDeep() {
    throw new DagrError("tooDeep");
  }

  // gen/Crowd_arena.ts
  var _depth = 0;
  var _pending = [];
  var _slotRef = false;
  function _drainPending() {
    while (_pending.length > 0) {
      const f = _pending.pop();
      const d = _depth;
      _depth = 0;
      f();
      _depth = d;
    }
  }
  function _pack(gen, idx) {
    return BigInt(gen) << 40n | BigInt(idx);
  }
  function _strHash(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = Math.imul(h, 33) + s.charCodeAt(i) | 0;
    return h;
  }
  function _hasMethod(v, k) {
    return typeof v === "object" && v !== null && typeof v[k] === "function";
  }
  function _isTagged(v) {
    return typeof v === "object" && v !== null && "type" in v && "value" in v;
  }
  function _dagrDescribe(v, seen) {
    if (v === null || v === void 0) return "null";
    if (_hasMethod(v, "_describe")) return v._describe(seen);
    if (Array.isArray(v)) return "[" + v.map((e) => _dagrDescribe(e, seen)).join(", ") + "]";
    if (v instanceof Uint8Array) return "[" + Array.from(v).join(", ") + "]";
    if (_isTagged(v)) return String(v.type) + "(" + _dagrDescribe(v.value, seen) + ")";
    if (typeof v === "string") return JSON.stringify(v);
    if (typeof v === "bigint") return v.toString();
    if (typeof v === "number" || typeof v === "boolean") return String(v);
    return "";
  }
  function _dagrHash(v, seen) {
    if (v === null || v === void 0) return 0;
    if (_hasMethod(v, "_hash")) return v._hash(seen);
    if (Array.isArray(v)) {
      let h = 7;
      for (const e of v) h = Math.imul(h, 31) + _dagrHash(e, seen) | 0;
      return h;
    }
    if (v instanceof Uint8Array) {
      let h = 7;
      for (const b of v) h = Math.imul(h, 31) + b | 0;
      return h;
    }
    if (_isTagged(v)) return Math.imul(_strHash(String(v.type)), 31) + _dagrHash(v.value, seen) | 0;
    if (typeof v === "string") return _strHash(v);
    if (typeof v === "bigint") return Number(BigInt.asUintN(32, v)) | 0;
    if (typeof v === "boolean") return v ? 1 : 0;
    return typeof v === "number" ? v | 0 : 0;
  }
  function _dagrEquals(a, b, seen) {
    if (a === null || a === void 0) return b === null || b === void 0;
    if (b === null || b === void 0) return false;
    if (_hasMethod(a, "_eq")) return _hasMethod(b, "_eq") && a._eq(b, seen);
    if (Array.isArray(a)) {
      if (!Array.isArray(b) || a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) if (!_dagrEquals(a[i], b[i], seen)) return false;
      return true;
    }
    if (a instanceof Uint8Array) {
      if (!(b instanceof Uint8Array) || a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
      return true;
    }
    if (_isTagged(a)) return _isTagged(b) && a.type === b.type && _dagrEquals(a.value, b.value, seen);
    return a === b;
  }
  var People = class {
    constructor(_packed, _arena) {
      this._packed = _packed;
      this._arena = _arena;
    }
    _packed;
    _arena;
    get _index() {
      return Number(this._packed);
    }
    get _values() {
      return this._arena._arrPeople[this._index];
    }
    get people() {
      const _s = this._arena._arrPeople[this._index].people;
      if (_s === null) return null;
      return _s.filter((_p) => _p !== null).map((_p) => new Person(_p, this._arena));
    }
    set people(value) {
      this._arena._arrPeople[this._index].people = value === null ? null : value.map((_h) => _h === null ? null : _h._packed);
    }
    _key() {
      return `People#${this._index}`;
    }
    toString() {
      return this._describe(/* @__PURE__ */ new Set());
    }
    _describe(_s) {
      const _k = this._key();
      if (_s.has(_k)) return `People@${this._index}`;
      _s.add(_k);
      return `People@${this._index} { people: ${_dagrDescribe(this.people, _s)} }`;
    }
    hash() {
      return this._hash(/* @__PURE__ */ new Set());
    }
    _hash(_s) {
      const _k = this._key();
      if (_s.has(_k)) return 0;
      _s.add(_k);
      let _h = _strHash("People");
      _h = Math.imul(_h, 31) + _dagrHash(this.people, _s) | 0;
      return _h;
    }
    equals(other) {
      return this._eq(other, /* @__PURE__ */ new Set());
    }
    _eq(other, _s) {
      const _pk = this._key() + "|" + other._key();
      if (_s.has(_pk)) return true;
      _s.add(_pk);
      if (!_dagrEquals(this.people, other.people, _s)) return false;
      return true;
    }
  };
  var Person = class {
    constructor(_packed, _arena) {
      this._packed = _packed;
      this._arena = _arena;
    }
    _packed;
    _arena;
    get _index() {
      return Number(this._packed);
    }
    get _values() {
      return this._arena._arrPerson[this._index];
    }
    get name() {
      return this._arena._arrPerson[this._index].name;
    }
    set name(value) {
      this._arena._arrPerson[this._index].name = value;
    }
    get city() {
      return this._arena._arrPerson[this._index].city;
    }
    set city(value) {
      this._arena._arrPerson[this._index].city = value;
    }
    get age() {
      return this._arena._arrPerson[this._index].age;
    }
    set age(value) {
      this._arena._arrPerson[this._index].age = value;
    }
    get score() {
      return this._arena._arrPerson[this._index].score;
    }
    set score(value) {
      this._arena._arrPerson[this._index].score = value;
    }
    get active() {
      return this._arena._arrPerson[this._index].active;
    }
    set active(value) {
      this._arena._arrPerson[this._index].active = value;
    }
    _key() {
      return `Person#${this._index}`;
    }
    toString() {
      return this._describe(/* @__PURE__ */ new Set());
    }
    _describe(_s) {
      const _k = this._key();
      if (_s.has(_k)) return `Person@${this._index}`;
      _s.add(_k);
      return `Person@${this._index} { name: ${_dagrDescribe(this.name, _s)}, city: ${_dagrDescribe(this.city, _s)}, age: ${_dagrDescribe(this.age, _s)}, score: ${_dagrDescribe(this.score, _s)}, active: ${_dagrDescribe(this.active, _s)} }`;
    }
    hash() {
      return this._hash(/* @__PURE__ */ new Set());
    }
    _hash(_s) {
      const _k = this._key();
      if (_s.has(_k)) return 0;
      _s.add(_k);
      let _h = _strHash("Person");
      _h = Math.imul(_h, 31) + _dagrHash(this.name, _s) | 0;
      _h = Math.imul(_h, 31) + _dagrHash(this.city, _s) | 0;
      _h = Math.imul(_h, 31) + _dagrHash(this.age, _s) | 0;
      _h = Math.imul(_h, 31) + _dagrHash(this.score, _s) | 0;
      _h = Math.imul(_h, 31) + _dagrHash(this.active, _s) | 0;
      return _h;
    }
    equals(other) {
      return this._eq(other, /* @__PURE__ */ new Set());
    }
    _eq(other, _s) {
      const _pk = this._key() + "|" + other._key();
      if (_s.has(_pk)) return true;
      _s.add(_pk);
      if (!_dagrEquals(this.name, other.name, _s)) return false;
      if (!_dagrEquals(this.city, other.city, _s)) return false;
      if (!_dagrEquals(this.age, other.age, _s)) return false;
      if (!_dagrEquals(this.score, other.score, _s)) return false;
      if (!_dagrEquals(this.active, other.active, _s)) return false;
      return true;
    }
  };
  var Arena = class {
    _arrPeople = [];
    _arrPerson = [];
    #root = null;
    newPeople(people2 = null) {
      const _i = this._arrPeople.length;
      this._arrPeople.push({ people: people2 === null ? null : people2.map((_h) => _h === null ? null : _h._packed) });
      return new People(_pack(0, _i), this);
    }
    newPerson(name = "", city = "", age = 0, score = 0, active = false) {
      const _i = this._arrPerson.length;
      this._arrPerson.push({ name, city, age, score, active });
      return new Person(_pack(0, _i), this);
    }
    get root() {
      if (this.#root === null) return null;
      return new People(this.#root, this);
    }
    set root(h) {
      this.#root = h === null ? null : h._packed;
    }
  };
  function _fromPeople(accU, a, seen) {
    const acc = accU;
    const _hit = seen.get(acc._start);
    if (_hit) return _hit;
    const _n = a.newPeople();
    seen.set(acc._start, _n);
    _pending.push(() => {
      _fillPeople(acc, a, seen, _n, true);
    });
    return _n;
  }
  function _fillPeople(acc, a, seen, _n, byRef) {
    if (++_depth > DAGR_MAX_DEPTH) dagrTooDeep();
    const _prevRef = _slotRef;
    _slotRef = byRef;
    _n.people = ((_v, _s) => _v === null ? null : _v.map((_e) => _e === null ? null : _fromPerson(_e, a, _s)))(acc.people, seen);
    _depth--;
    _slotRef = _prevRef;
  }
  function _fromPerson(accU, a, seen) {
    const acc = accU;
    const _hit = seen.get(acc._start);
    if (_hit) return _hit;
    const _n = a.newPerson();
    seen.set(acc._start, _n);
    _pending.push(() => {
      _fillPerson(acc, a, seen, _n, true);
    });
    return _n;
  }
  function _fillPerson(acc, a, seen, _n, byRef) {
    if (++_depth > DAGR_MAX_DEPTH) dagrTooDeep();
    const _prevRef = _slotRef;
    _slotRef = byRef;
    _n.name = acc.name;
    _n.city = acc.city;
    _n.age = acc.age;
    _n.score = acc.score;
    _n.active = acc.active;
    _depth--;
    _slotRef = _prevRef;
  }
  function restore(bytes) {
    const a = new Arena();
    _depth = 0;
    _pending = [];
    _slotRef = false;
    a.root = _fromPeople(PeopleAccessor.lazyRoot(bytes), a, /* @__PURE__ */ new Map());
    _drainPending();
    return a;
  }

  // gen/dagr_writer.ts
  var _f = new DataView(new ArrayBuffer(8));
  var _te = new TextEncoder();
  function lebLength(v) {
    if (typeof v === "number") {
      if (v < 128) return 1;
      if (v < 16384) return 2;
      if (v < 2097152) return 3;
      if (v < 268435456) return 4;
      let n2 = 0, x2 = v;
      while (x2 > 0) {
        n2++;
        x2 = Math.floor(x2 / 128);
      }
      return n2;
    }
    let x = v;
    if (x <= 0n) return 1;
    let n = 0;
    while (x > 0n) {
      n++;
      x >>= 7n;
    }
    return n;
  }
  function toZigZag(v) {
    const x = typeof v === "bigint" ? v : BigInt(v);
    return x >= 0n ? x << 1n : ~x << 1n | 1n;
  }
  function zigzag(v) {
    if (typeof v === "number") {
      if (v > -4503599627370496 && v < 4503599627370496) return v >= 0 ? v * 2 : -v * 2 - 1;
      return toZigZag(v);
    }
    if (v > -0x10000000000000n && v < 0x10000000000000n) {
      const n = Number(v);
      return n >= 0 ? n * 2 : -n * 2 - 1;
    }
    return toZigZag(v);
  }
  function toNegativZigZag(v) {
    const x = typeof v === "bigint" ? v : BigInt(v);
    return x === 0n ? 0n : x - 1n << 1n | 1n;
  }
  function _f32Bits(v) {
    _f.setFloat32(0, v, true);
    return _f.getUint32(0, true);
  }
  function f32ToBf16Bits(v) {
    const bits = _f32Bits(v);
    const lsb = bits >>> 16 & 1;
    return bits + 32767 + lsb >>> 16 & 65535;
  }
  function f32ToF16Bits(v) {
    if (Number.isNaN(v)) return 32256;
    const bits = _f32Bits(v);
    const sign = bits >>> 16 & 32768;
    const exp32 = bits >>> 23 & 255;
    const mant32 = bits & 8388607;
    if (exp32 === 255) return sign | 31744;
    if ((bits & 2147483647) === 0) return sign;
    const exp16 = exp32 - 127 + 15;
    if (exp16 >= 31) return sign | 31744;
    if (exp16 <= 0) {
      if (exp16 < -10) return sign;
      const m = mant32 | 8388608;
      const shift = 14 - exp16;
      const low = m & (1 << shift) - 1;
      const half = 1 << shift - 1;
      let r = m >>> shift;
      if (low > half || low === half && (r & 1) === 1) r += 1;
      return (sign | r) & 65535;
    }
    let half16 = exp16 << 10 | mant32 >>> 13;
    const round = mant32 >>> 12 & 1;
    const sticky = (mant32 & 4095) !== 0;
    if (round === 1 && (sticky || (half16 & 1) === 1)) half16 += 1;
    return (sign | half16) & 65535;
  }
  function f32ToF16BitsExact(v) {
    const bits = _f32Bits(v);
    const sign = bits >>> 31;
    const exp32 = bits >>> 23 & 255;
    const mant32 = bits & 8388607;
    if (exp32 === 255) return null;
    if (exp32 === 0) return mant32 === 0 ? sign << 15 : null;
    const exp16 = exp32 - 112;
    if (exp16 < 1 || exp16 > 30) return null;
    if ((mant32 & 8191) !== 0) return null;
    return (sign << 15 | exp16 << 10 | mant32 >>> 13) & 65535;
  }
  function _offsetWidthCode(v) {
    if (v <= 255) return 0;
    if (v <= 65535) return 1;
    if (v <= 4294967295) return 2;
    return 3;
  }
  function _signedWidthCode(d) {
    if (d >= -128 && d <= 127) return 0;
    if (d >= -32768 && d <= 32767) return 1;
    if (d >= -2147483648 && d <= 2147483647) return 2;
    return 3;
  }
  function nodeOffset(r) {
    if (!("off" in r)) throw new Error("cyclic reference in a context without late-binding support");
    return r.off;
  }
  var Builder = class {
    // Single BACKWARD-growing buffer: stores write from the top down, so the bytes stored
    // so far occupy `[buf.length - cursor, buf.length)` (the far end). Grows by doubling.
    // Replaces the old per-store `number[][]` chunk list — no micro-allocations per field,
    // no `makeData` concat pass. Late bindings record a CURSOR value (stable across grows),
    // patched at `buf.length - cursorAt`.
    buf;
    dv;
    // over `buf`, re-made on every grow (float stores)
    cursor = 0;
    /**
     * Alignment offset (spec 12 §14): the number of bytes that will PRECEDE the finished
     * buffer in whatever carries it (a frame header, a message prefix, a length word).
     * Finish padding then aligns `alignmentOffset + total length` instead of the total
     * length, so every `aligned(N)` array lands on its boundary in the ENVELOPE's frame.
     * 0 (the default) is the plain buffer-relative alignment, byte for byte. No wire
     * change — a reader neither knows nor needs it. Configuration, like the size bound:
     * it survives `reset()`. Not applied to a graph with a customizable header.
     */
    alignmentOffset = 0;
    // reserveFieldPointerSize is derived from maxSize EXACTLY like Rust/Swift (with_max_size):
    // bits = bitLength(maxSize)+3; width = nextPow2(ceil(bits/8)). 2 MiB -> 4 B, 1024 -> 2 B.
    constructor(maxSize = 2 * 1024 * 1024, initialCapacity = 64) {
      this.buf = new Uint8Array(Math.max(16, initialCapacity));
      this.dv = new DataView(this.buf.buffer);
      const bits = 32 - Math.clz32(maxSize) + 3;
      const nbytes = (bits >> 3) + (bits & 7 ? 1 : 0);
      this.reserveFieldPointerSize = 1 << 32 - Math.clz32(nbytes - 1);
    }
    vtLookup = /* @__PURE__ */ new Map();
    // norm-vector key → header offset (vtable dedup)
    stringLookup = /* @__PURE__ */ new Map();
    // string → content offset (utf8 dedup)
    structLookup = /* @__PURE__ */ new Map();
    // node → offset (shared/cyclic node dedup, = Rust node_cache)
    // ── Cycle late-binding (mirrors Rust DagrBuilder in_progress/late_bindings) ───
    // A node is "in progress" between beginStoring and finishStoring; a pointer to it
    // during that window is written as a fixed-width placeholder hole whose CURSOR position
    // is recorded here (stable across buffer grows), then patched in finishStoring at
    // `buf.length - cursorAt`.
    // rfps = reserved bidir-pointer width, derived from maxSize in the constructor (2MiB → 4 bytes).
    reserveFieldPointerSize;
    inProgress = /* @__PURE__ */ new Set();
    lateBindings = /* @__PURE__ */ new Map();
    _ensure(n) {
      if (this.buf.length - this.cursor >= n) return;
      let cap = this.buf.length * 2;
      while (cap - this.cursor < n) cap *= 2;
      const nb = new Uint8Array(cap);
      nb.set(this.buf.subarray(this.buf.length - this.cursor), cap - this.cursor);
      this.buf = nb;
      this.dv = new DataView(nb.buffer);
    }
    /** Reserve `n` bytes at the front of the stored region; returns their start position. */
    _wpos(n) {
      this._ensure(n);
      const p = this.buf.length - this.cursor - n;
      this.cursor += n;
      return p;
    }
    push(bytes) {
      const p = this._wpos(bytes.length);
      this.buf.set(bytes, p);
      return this.cursor;
    }
    storeU8(v) {
      const p = this._wpos(1);
      this.buf[p] = v & 255;
      return this.cursor;
    }
    storeU16(v) {
      const p = this._wpos(2);
      this.buf[p] = v & 255;
      this.buf[p + 1] = v >>> 8 & 255;
      return this.cursor;
    }
    storeU32(v) {
      const p = this._wpos(4);
      this.buf[p] = v & 255;
      this.buf[p + 1] = v >>> 8 & 255;
      this.buf[p + 2] = v >>> 16 & 255;
      this.buf[p + 3] = v >>> 24 & 255;
      return this.cursor;
    }
    storeU64(v) {
      const p = this._wpos(8);
      let x = v & 0xffffffffffffffffn;
      for (let i = 0; i < 8; i++) {
        this.buf[p + i] = Number(x & 0xffn);
        x >>= 8n;
      }
      return this.cursor;
    }
    // Signed integers share the little-endian two's-complement layout of the unsigned store.
    storeI8(v) {
      return this.storeU8(v & 255);
    }
    storeI16(v) {
      return this.storeU16(v & 65535);
    }
    storeI32(v) {
      return this.storeU32(v >>> 0);
    }
    storeI64(v) {
      return this.storeU64(v & 0xffffffffffffffffn);
    }
    storeF32(v) {
      const p = this._wpos(4);
      this.dv.setFloat32(p, v, true);
      return this.cursor;
    }
    storeF64(v) {
      const p = this._wpos(8);
      this.dv.setFloat64(p, v, true);
      return this.cursor;
    }
    /** Raw 2-byte f16/bf16 bits (frozen/vtable nodes). */
    storeF16(v) {
      return this.storeU16(f32ToF16Bits(v));
    }
    storeBf16(v) {
      return this.storeU16(f32ToBf16Bits(v));
    }
    // ── Packed self-describing floats (sub-tag scheme) ───────────────────────────
    // Returns true if the RAW fallback was used (for the packed-scalar field/enc
    // bit). `elem` = true for array elements: the raw fallback gets a 0x07/0x08 tag
    // so every element is self-describing (arrays are always mode 0). Mirrors
    // Float.storePacked / Double.storePacked.
    storePackedFloat32(v, elem) {
      if (Object.is(v, 0)) {
        this.storeU8(0);
        return false;
      }
      if (Object.is(v, -0)) {
        this.storeU8(1);
        return false;
      }
      if (Number.isNaN(v)) {
        this.storeU8(4);
        return false;
      }
      if (!Number.isFinite(v)) {
        this.storeU8(v < 0 ? 3 : 2);
        return false;
      }
      if (Number.isInteger(v) && Math.abs(v) < 1 << 21) {
        const zz = zigzag(v);
        if (lebLength(zz) <= 3) {
          this.storeLEB(zz);
          this.storeU8(5);
          return false;
        }
      }
      const f16 = f32ToF16BitsExact(v);
      if (f16 !== null) {
        this.storeU16(f16);
        this.storeU8(6);
        return false;
      }
      this.storeF32(v);
      if (elem) this.storeU8(7);
      return true;
    }
    storePackedFloat64(v, elem) {
      if (Object.is(v, 0)) {
        this.storeU8(0);
        return false;
      }
      if (Object.is(v, -0)) {
        this.storeU8(1);
        return false;
      }
      if (Number.isNaN(v)) {
        this.storeU8(4);
        return false;
      }
      if (!Number.isFinite(v)) {
        this.storeU8(v < 0 ? 3 : 2);
        return false;
      }
      if (Number.isInteger(v) && Math.abs(v) < 2 ** 48) {
        const zz = zigzag(v);
        if (lebLength(zz) <= 7) {
          this.storeLEB(zz);
          this.storeU8(5);
          return false;
        }
      }
      const f32 = Math.fround(v);
      if (f32 === v) {
        const f16 = f32ToF16BitsExact(f32);
        if (f16 !== null) {
          this.storeU16(f16);
          this.storeU8(6);
          return false;
        }
        this.storeF32(f32);
        this.storeU8(7);
        return false;
      }
      this.storeF64(v);
      if (elem) this.storeU8(8);
      return true;
    }
    /** Packed sub-byte enum array: [blockLen][count][bitset]. */
    storePackedEnumBitArray(elems, bits) {
      const before = this.cursor;
      const perByte = 8 / bits;
      const mask = (1 << bits) - 1;
      const bs = new Array(Math.ceil(elems.length * bits / 8)).fill(0);
      for (let i = 0; i < elems.length; i++) {
        bs[Math.floor(i / perByte)] |= (Number(elems[i]) & mask) << i % perByte * bits;
      }
      this.storeBytes(bs);
      this.storeLEB(elems.length);
      return this.storeLEB(this.cursor - before);
    }
    /** Packed byte-aligned enum array: [blockLen][count][LEB(rawValue) per element]. */
    storePackedEnumRawArray(elems) {
      const before = this.cursor;
      for (let i = elems.length - 1; i >= 0; i--) this.storeLEB(elems[i]);
      this.storeLEB(elems.length);
      return this.storeLEB(this.cursor - before);
    }
    /** Packed f16/bf16 scalar: special value → self-describing 1-byte tag (returns
     * false), else raw 2-byte bits (returns true = raw). Mirrors _storePackedF16. */
    storePackedF16Scalar(v, isBf16) {
      if (Object.is(v, 0)) {
        this.storeU8(0);
        return false;
      }
      if (Object.is(v, -0)) {
        this.storeU8(1);
        return false;
      }
      if (Number.isNaN(v)) {
        this.storeU8(4);
        return false;
      }
      if (!Number.isFinite(v)) {
        this.storeU8(v < 0 ? 3 : 2);
        return false;
      }
      this.storeU16(isBf16 ? f32ToBf16Bits(v) : f32ToF16Bits(v));
      return true;
    }
    /** Packed f16/bf16 array: [blockLen][count][enc bitset][elems]; enc bit 1 = raw
     * 2-byte, 0 = special-value tag. Plain count (not the count-tag). */
    storePackedF16Array(elems, isBf16) {
      const before = this.cursor;
      const enc = new Array(elems.length + 7 >> 3).fill(0);
      for (let i = elems.length - 1; i >= 0; i--) {
        if (this.storePackedF16Scalar(elems[i], isBf16)) enc[i >> 3] |= 1 << (i & 7);
      }
      this.storeBytes(enc);
      this.storeLEB(elems.length);
      return this.storeLEB(this.cursor - before);
    }
    /** Packed float array: [blockLen][(count<<2)|mode][elems] — mode 0 =
     * self-describing packed elems, mode 1 (`>> raw` fields) = raw native-LE. */
    storePackedFloatArray(elems, isF64, raw = false) {
      const before = this.cursor;
      if (raw) {
        const w = isF64 ? 8 : 4, n = elems.length, p = this._wpos(n * w), dv = this.dv;
        if (isF64) for (let i = 0; i < n; i++) dv.setFloat64(p + i * 8, elems[i], true);
        else for (let i = 0; i < n; i++) dv.setFloat32(p + i * 4, elems[i], true);
      } else {
        for (let i = elems.length - 1; i >= 0; i--) {
          if (isF64) this.storePackedFloat64(elems[i], true);
          else this.storePackedFloat32(elems[i], true);
        }
      }
      this.storeLEB(elems.length * 4 + (raw ? 1 : 0));
      return this.storeLEB(this.cursor - before);
    }
    /** Inline raw bytes, forward order (matches store(inline:) contiguous path). */
    storeBytes(bytes) {
      const p = this._wpos(bytes.length);
      this.buf.set(bytes, p);
      return this.cursor;
    }
    _storeUIntWc(v, wc) {
      return wc === 0 ? this.storeU8(v) : wc === 1 ? this.storeU16(v) : wc === 2 ? this.storeU32(v) : this.storeU64(BigInt(v));
    }
    _storeIntWc(v, wc) {
      return wc === 0 ? this.storeI8(v) : wc === 1 ? this.storeI16(v) : wc === 2 ? this.storeI32(v) : this.storeI64(BigInt(v));
    }
    _storeUIntWcBig(v, wc) {
      return wc === 0 ? this.storeU8(Number(v & 0xffn)) : wc === 1 ? this.storeU16(Number(v & 0xffffn)) : wc === 2 ? this.storeU32(Number(v & 0xffffffffn)) : this.storeU64(v);
    }
    /**
     * Regular/frozen union array (§4.9): content already stored (phase 1). `applied`
     * is in REVERSED element order; each is `{ kind:'v'|'p'|'b', val, tid }` or null
     * (nil element). Stores [slot table][nil bitset (opt)][typeId section][header].
     * Slot = value bit-pattern (v) / distance base→content (p) / distance<<1 (b node).
     * `bp` = typeId bits per element (sub-byte packed, or a byte each when bp===8).
     */
    storeUnionArray(count, applied, bp, opt) {
      const contentEnd = this.cursor;
      let wc = 0;
      const slots = applied.map((a) => {
        if (a === null) return 0n;
        let v;
        if (a.kind === "v") v = BigInt(a.val);
        else if (a.kind === "p") v = BigInt(contentEnd - Number(a.val));
        else v = BigInt(contentEnd - Number(a.val)) << 1n;
        wc = Math.max(wc, v <= 0xffn ? 0 : v <= 0xffffn ? 1 : v <= 0xffffffffn ? 2 : 3);
        return v;
      });
      for (const v of slots) this._storeUIntWcBig(v, wc);
      if (opt) {
        const nil = new Array(count + 7 >> 3).fill(0);
        for (let j = 0; j < count; j++) {
          const idx = count - 1 - j;
          if (applied[j] === null) nil[idx >> 3] |= 1 << (idx & 7);
        }
        this.storeBytes(nil);
      }
      if (bp < 8) {
        const perByte = 8 / bp, mask = (1 << bp) - 1;
        const bs = new Array(Math.ceil(count * bp / 8)).fill(0);
        for (let j = 0; j < count; j++) {
          const idx = count - 1 - j, tid = applied[j] ? applied[j].tid : 0;
          bs[Math.floor(idx / perByte)] |= (tid & mask) << idx % perByte * bp;
        }
        this.storeBytes(bs);
      } else {
        for (const a of applied) this.storeU8(a ? a.tid : 0);
      }
      return this.storeLEB(count * 4 + wc);
    }
    /**
     * Pointer-table array (utf8/data/node-ref elements): store each element's content
     * (reversed) via `storeElem`, then a `[count×es]` slot table (slot = distance
     * `cur - off + 1`, 0 = nil), then the header `(count<<2)|widthCode`. `signed` →
     * two's-complement slots (node refs); else unsigned (value refs). Returns the
     * header offset. Mirrors Array.store's reference-element path (§4.5).
     */
    storePtrTableArray(elems, storeElem, signed) {
      const offs = [];
      for (let i = elems.length - 1; i >= 0; i--) {
        offs.push(elems[i] === null ? null : storeElem(this, elems[i]));
      }
      const cur = this.cursor;
      let wc = 0;
      for (const off of offs) {
        if (off !== null) {
          const d = cur - off + 1;
          wc = Math.max(wc, signed ? _signedWidthCode(d) : _offsetWidthCode(d));
        }
      }
      for (const off of offs) {
        const d = off === null ? 0 : cur - off + 1;
        if (signed) this._storeIntWc(d, wc);
        else this._storeUIntWc(d, wc);
      }
      return this.storeLEB(elems.length * 4 + wc);
    }
    /**
     * Length-prefixed utf8 string content: [LEB byteCount][utf8 bytes] in the final
     * buffer. `dedup` mirrors String.store(with:)'s stringLookup (regular/frozen
     * out-of-line); packed inline (storePacked) does not dedup. Returns the content
     * offset (the count LEB position).
     */
    storeUtf8(s, dedup) {
      if (dedup) {
        const hit = this.stringLookup.get(s);
        if (hit !== void 0) return hit;
      }
      const off = this.storeLEB(this._storeUtf8Bytes(s));
      if (dedup) this.stringLookup.set(s, off);
      return off;
    }
    /** Store the UTF-8 bytes of `s` (no length prefix); returns the byte count. Short
     *  ASCII strings are copied char by char; anything else is `encodeInto` a reserved
     *  worst-case (3 B per UTF-16 unit) region, then moved flush against the stored bytes. */
    _storeUtf8Bytes(s) {
      const n = s.length;
      if (n <= 64) {
        let ascii = true;
        for (let i = 0; i < n; i++) if (s.charCodeAt(i) > 127) {
          ascii = false;
          break;
        }
        if (ascii) {
          const p = this._wpos(n), buf = this.buf;
          for (let i = 0; i < n; i++) buf[p + i] = s.charCodeAt(i);
          return n;
        }
      }
      const max = n * 3;
      this._ensure(max);
      const end = this.buf.length - this.cursor, start = end - max;
      const w = _te.encodeInto(s, this.buf.subarray(start, end)).written;
      if (w < max) this.buf.copyWithin(end - w, start, start + w);
      this.cursor += w;
      return w;
    }
    /** Length-prefixed data: [LEB count][bytes]. No dedup (Data has none). */
    storeData(bytes) {
      this.storeBytes(bytes);
      return this.storeLEB(bytes.length);
    }
    // ── Aligned array/blob fields (§11) ──────────────────────────────────────────
    // Pre-element padding forces the element base (cursor after the reversed elements)
    // onto an N boundary; the arena finish padding makes the whole buffer ≡ 0 mod
    // global_max_N so the base is buffer-relative N-aligned. Layout (makeData/forward):
    // [LEB count][N-aligned elements][pre-element pad] — identical to a plain numeric
    // array plus padding. Returns the count-LEB offset (the V62 forward-pointer target).
    /** Aligned fixed-width numeric array: pre-pad, reversed W-byte elements, LEB count. */
    storeAlignedArray(elems, width, N, each) {
      const pad = -(this.cursor + elems.length * width) & N - 1;
      if (pad) this.storeBytes(new Array(pad).fill(0));
      for (let i = elems.length - 1; i >= 0; i--) each(this, elems[i]);
      return this.storeLEB(elems.length);
    }
    /** Aligned byte blob (utf8/data, W=1): pre-pad, reversed bytes, LEB byte-count. */
    storeAlignedBytes(bytes, N) {
      const b = bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes);
      const pad = -(this.cursor + b.length) & N - 1;
      if (pad) this.storeBytes(new Array(pad).fill(0));
      for (let i = b.length - 1; i >= 0; i--) this.storeU8(b[i]);
      return this.storeLEB(b.length);
    }
    /** Aligned utf8: the UTF-8 bytes, N-aligned (no dedup — position-dependent). */
    storeAlignedUtf8(s, N) {
      return this.storeAlignedBytes(_te.encode(s), N);
    }
    /**
     * Arena finish padding (spec 12 §4, §14): insert zero bytes before the framing LEB so
     * that `alignmentOffset + total length` (total = afterPad + framingLen) is ≡ 0 mod
     * maxN, making every aligned element base aligned — in the buffer's own frame when
     * `alignmentOffset` is 0, in the frame of the envelope that carries it otherwise.
     *
     * The framing LEB's own length depends on the (padded) distance, hence the search. It
     * runs over `[0, 2·maxN)`: that range crosses at most one step of the framing length,
     * so one side of the step holds `maxN` consecutive candidates and a solution always
     * exists (the old bound, `maxN`, could straddle the step and find none, leaving the
     * buffer unpadded — spec 42 §1). The smallest pad wins, so every buffer that was
     * padded correctly before is byte-identical. Must be called after the root node is
     * stored, before the framing word.
     */
    storeFinishAlignmentPadding(rootOffset2, maxN) {
      if (maxN <= 1) return;
      const offset = this.alignmentOffset;
      if (!Number.isSafeInteger(offset) || offset < 0) {
        throw new RangeError(`alignmentOffset must be a non-negative integer, got ${offset}`);
      }
      const base = offset % maxN;
      for (let p = 0; p < 2 * maxN; p++) {
        const afterPad = this.cursor + p;
        const framingLen = lebLength((afterPad - rootOffset2) * 4);
        if ((base + afterPad + framingLen) % maxN === 0) {
          if (p) this.storeBytes(new Uint8Array(p));
          return;
        }
      }
      throw new Error("finish padding: no pad found");
    }
    /** Fixed-width numeric array: [LEB count][elem0..elemN-1] LE. Elements stored in
     * reverse (backward builder) via `each`; returns the count-LEB offset. */
    storeFixedArray(elems, each) {
      for (let i = elems.length - 1; i >= 0; i--) each(this, elems[i]);
      return this.storeLEB(elems.length);
    }
    // ── Packed-node array bodies: [blockLen][count-tag][elems] (self-sizing) ─────
    // Each returns the blockLen offset; the caller then stores the field's raw tag.
    /** Packed int array (width ≥ 2): count-tag = (count<<2)|tag, tag 0 all-LEB / 1
     * all-raw / 2 mixed (enc bitset). Per element: LEB if smaller than the raw width,
     * else raw fixed-width. `toLEB` yields the LEB value (zig-zag for signed).
     * `raw` (a `>> raw` field, spec/39): no probe, every element W bytes, tag 1. */
    storePackedIntArray(elems, width, toLEB, storeRaw, raw = false) {
      const before = this.cursor;
      if (raw) {
        for (let i = elems.length - 1; i >= 0; i--) storeRaw(this, elems[i]);
        this.storeLEB(elems.length * 4 + 1);
        return this.storeLEB(this.cursor - before);
      }
      const enc = new Array(elems.length + 7 >> 3).fill(0);
      let rawCount = 0;
      for (let i = elems.length - 1; i >= 0; i--) {
        const lv = toLEB(elems[i]);
        if (lebLength(lv) < width) this.storeLEB(lv);
        else {
          storeRaw(this, elems[i]);
          enc[i >> 3] |= 1 << (i & 7);
          rawCount++;
        }
      }
      let tag = 0;
      if (rawCount === elems.length && elems.length > 0) tag = 1;
      else if (rawCount > 0) {
        tag = 2;
        this.storeBytes(enc);
      }
      this.storeLEB(elems.length * 4 + tag);
      return this.storeLEB(this.cursor - before);
    }
    /** Packed u8/i8 array: plain [count][raw bytes] (single-path, no count-tag). */
    storePackedByteArray(elems, storeRaw) {
      const before = this.cursor;
      for (let i = elems.length - 1; i >= 0; i--) storeRaw(this, elems[i]);
      this.storeLEB(elems.length);
      return this.storeLEB(this.cursor - before);
    }
    // ── Packed arrayWithOptionals bodies: [blockLen][count/tag][nil bs][present…] ──
    // Compacted: only present elements occupy the payload; a leading nil bitset
    // (indexed by element i) marks absent slots. Each returns the blockLen offset.
    /** Packed int awo (width ≥ 2): [(count<<2)|tag][nil bs][enc bs if tag2][present].
     * tag 0 all-LEB / 1 all-raw / 2 mixed; enc bit indexed by i.
     * `raw` (spec/39): no probe, present elements W bytes each, tag 1. */
    storePackedIntOptArray(elems, width, toLEB, storeRaw, raw = false) {
      const before = this.cursor, count = elems.length;
      if (raw) {
        for (let i = count - 1; i >= 0; i--) if (elems[i] !== null) storeRaw(this, elems[i]);
        this.storeBytes(this._nilBits(elems));
        this.storeLEB(count * 4 + 1);
        return this.storeLEB(this.cursor - before);
      }
      const enc = new Array(count + 7 >> 3).fill(0);
      let rawCount = 0, present = 0;
      for (let i = count - 1; i >= 0; i--) {
        if (elems[i] === null) continue;
        present++;
        const lv = toLEB(elems[i]);
        if (lebLength(lv) < width) this.storeLEB(lv);
        else {
          storeRaw(this, elems[i]);
          enc[i >> 3] |= 1 << (i & 7);
          rawCount++;
        }
      }
      let tag = 0;
      if (rawCount === present && present > 0) tag = 1;
      else if (rawCount > 0) {
        tag = 2;
        this.storeBytes(enc);
      }
      this.storeBytes(this._nilBits(elems));
      this.storeLEB(count * 4 + tag);
      return this.storeLEB(this.cursor - before);
    }
    /** Packed u8/i8 awo: [count][nil bs][present raw bytes]. */
    storePackedByteOptArray(elems, storeRaw) {
      const before = this.cursor;
      for (let i = elems.length - 1; i >= 0; i--) if (elems[i] !== null) storeRaw(this, elems[i]);
      this.storeBytes(this._nilBits(elems));
      this.storeLEB(elems.length);
      return this.storeLEB(this.cursor - before);
    }
    /** Packed bool awo: [count][nil bs][present value bitset] (compacted, ci-indexed). */
    storePackedBoolOptArray(elems) {
      const before = this.cursor;
      let present = 0;
      for (const e of elems) if (e !== null) present++;
      const val = new Array(present + 7 >> 3).fill(0);
      let ci = 0;
      for (let i = 0; i < elems.length; i++) {
        if (elems[i] === null) continue;
        if (elems[i]) val[ci >> 3] |= 1 << (ci & 7);
        ci++;
      }
      this.storeBytes(val);
      this.storeBytes(this._nilBits(elems));
      this.storeLEB(elems.length);
      return this.storeLEB(this.cursor - before);
    }
    /** Packed f16/bf16 awo: [count][nil bs][present raw 2-byte]. */
    storePackedF16OptArray(elems, isBf16) {
      const before = this.cursor;
      for (let i = elems.length - 1; i >= 0; i--) if (elems[i] !== null) this.storeU16(isBf16 ? f32ToBf16Bits(elems[i]) : f32ToF16Bits(elems[i]));
      this.storeBytes(this._nilBits(elems));
      this.storeLEB(elems.length);
      return this.storeLEB(this.cursor - before);
    }
    /** Packed f32/f64 awo: [(count<<2)|mode][nil bs][present elems] — mode as in
     * storePackedFloatArray (1 = raw native-LE for `>> raw` fields). */
    storePackedFloatOptArray(elems, isF64, raw = false) {
      const before = this.cursor;
      for (let i = elems.length - 1; i >= 0; i--) {
        if (elems[i] === null) continue;
        if (raw) {
          if (isF64) this.storeF64(elems[i]);
          else this.storeF32(elems[i]);
        } else if (isF64) this.storePackedFloat64(elems[i], true);
        else this.storePackedFloat32(elems[i], true);
      }
      this.storeBytes(this._nilBits(elems));
      this.storeLEB(elems.length * 4 + (raw ? 1 : 0));
      return this.storeLEB(this.cursor - before);
    }
    /** Packed sub-byte enum awo: [count][nil bs][present value bitset] (compacted). */
    storePackedEnumBitOptArray(elems, bits) {
      const before = this.cursor;
      let present = 0;
      for (const e of elems) if (e !== null) present++;
      const perByte = 8 / bits, mask = (1 << bits) - 1;
      const val = new Array(Math.ceil(present * bits / 8)).fill(0);
      let ci = 0;
      for (let i = 0; i < elems.length; i++) {
        if (elems[i] === null) continue;
        val[Math.floor(ci / perByte)] |= (Number(elems[i]) & mask) << ci % perByte * bits;
        ci++;
      }
      this.storeBytes(val);
      this.storeBytes(this._nilBits(elems));
      this.storeLEB(elems.length);
      return this.storeLEB(this.cursor - before);
    }
    /** Packed byte-aligned enum awo: [count][nil bs][present LEB rawValues]. */
    storePackedEnumRawOptArray(elems) {
      const before = this.cursor;
      for (let i = elems.length - 1; i >= 0; i--) if (elems[i] !== null) this.storeLEB(BigInt(elems[i]));
      this.storeBytes(this._nilBits(elems));
      this.storeLEB(elems.length);
      return this.storeLEB(this.cursor - before);
    }
    /** Packed node-ref element array: [count][opt nil bs][(blockLen+child block) per
     * present]. Each child is stored via `storeChild` (its own inline packed block).
     * Mirrors readPackedNodeArrayAt. */
    storePackedNodeArray(elems, storeChild, opt) {
      const before = this.cursor;
      for (let i = elems.length - 1; i >= 0; i--) {
        if (opt && elems[i] === null) continue;
        storeChild(this, elems[i]);
      }
      if (opt) this.storeBytes(this._nilBits(elems));
      this.storeLEB(elems.length);
      return this.storeLEB(this.cursor - before);
    }
    /** Packed utf8/data element array: plain [count][(LEB len+bytes) per element];
     * awo [count][nil bs][present elems]. `storeElem` writes one inline element. */
    storePackedComplexArray(elems, storeElem, opt) {
      const before = this.cursor;
      for (let i = elems.length - 1; i >= 0; i--) {
        if (opt && elems[i] === null) continue;
        storeElem(this, elems[i]);
      }
      if (opt) this.storeBytes(this._nilBits(elems));
      this.storeLEB(elems.length);
      return this.storeLEB(this.cursor - before);
    }
    /** Nil bitset indexed by element i (bit set = absent). */
    _nilBits(elems) {
      const nil = new Array(elems.length + 7 >> 3).fill(0);
      for (let i = 0; i < elems.length; i++) if (elems[i] === null) nil[i >> 3] |= 1 << (i & 7);
      return nil;
    }
    /** Packed bool array: [count][bitset], wrapped in blockLen. */
    storePackedBoolArray(elems) {
      const before = this.cursor;
      const bs = new Array(elems.length + 7 >> 3).fill(0);
      for (let i = 0; i < elems.length; i++) if (elems[i]) bs[i >> 3] |= 1 << (i & 7);
      this.storeBytes(bs);
      this.storeLEB(elems.length);
      return this.storeLEB(this.cursor - before);
    }
    /** Numeric arrayWithOptionals (regular/frozen, uncompacted):
     * [LEB count][nil bitset][N fixed slots] — absent elements store `width` zero
     * bytes, nil bit set. Mirrors _storeOptionalGraphStorable. */
    storeOptFixedArray(elems, width, each) {
      for (let i = elems.length - 1; i >= 0; i--) {
        if (elems[i] === null) this.storeBytes(new Array(width).fill(0));
        else each(this, elems[i]);
      }
      const bs = new Array(elems.length + 7 >> 3).fill(0);
      for (let i = 0; i < elems.length; i++) if (elems[i] === null) bs[i >> 3] |= 1 << (i & 7);
      this.storeBytes(bs);
      return this.storeLEB(elems.length);
    }
    /** Bool arrayWithOptionals (regular/frozen, uncompacted):
     * [LEB count][nil bitset][value bitset], both indexed by i. */
    storeOptBoolArray(elems) {
      const nb = elems.length + 7 >> 3;
      const val = new Array(nb).fill(0);
      const nil = new Array(nb).fill(0);
      for (let i = 0; i < elems.length; i++) {
        if (elems[i] === null) nil[i >> 3] |= 1 << (i & 7);
        else if (elems[i]) val[i >> 3] |= 1 << (i & 7);
      }
      this.storeBytes(val);
      this.storeBytes(nil);
      return this.storeLEB(elems.length);
    }
    /** Sub-byte enum array: [LEB count][packed bits], `bits` (1/2/4) per element,
     * element i at bit (i%perByte)*bits of byte ⌊i/perByte⌋. Values may be bigint. */
    storeEnumBitArray(elems, bits) {
      const perByte = 8 / bits;
      const mask = (1 << bits) - 1;
      const bs = new Array(Math.ceil(elems.length * bits / 8)).fill(0);
      for (let i = 0; i < elems.length; i++) {
        bs[Math.floor(i / perByte)] |= (Number(elems[i]) & mask) << i % perByte * bits;
      }
      this.storeBytes(bs);
      return this.storeLEB(elems.length);
    }
    /** Sub-byte enum arrayWithOptionals (regular/frozen, uncompacted):
     * [LEB count][nil bitset][value bitset], both indexed by i. */
    storeOptEnumBitArray(elems, bits) {
      const perByte = 8 / bits;
      const mask = (1 << bits) - 1;
      const nil = new Array(elems.length + 7 >> 3).fill(0);
      const val = new Array(Math.ceil(elems.length * bits / 8)).fill(0);
      for (let i = 0; i < elems.length; i++) {
        if (elems[i] === null) nil[i >> 3] |= 1 << (i & 7);
        else val[Math.floor(i / perByte)] |= (Number(elems[i]) & mask) << i % perByte * bits;
      }
      this.storeBytes(val);
      this.storeBytes(nil);
      return this.storeLEB(elems.length);
    }
    /** Bool array: [LEB count][bitset ⌈count/8⌉], bit i = elem i. */
    storeBoolArray(elems) {
      const bs = new Array(elems.length + 7 >> 3).fill(0);
      for (let i = 0; i < elems.length; i++) if (elems[i]) bs[i >> 3] |= 1 << (i & 7);
      this.storeBytes(bs);
      return this.storeLEB(elems.length);
    }
    /** LEB128, low 7 bits first (mirrors _storeAsLEB; value 0 → single 0x00). */
    storeLEB(value) {
      if (typeof value === "number") {
        if (value < 128) {
          const p0 = this._wpos(1);
          this.buf[p0] = value > 0 ? value : 0;
          return this.cursor;
        }
        const n2 = lebLength(value);
        if (value < 2147483648) {
          const p3 = this._wpos(n2), buf = this.buf;
          let x3 = value;
          for (let i = 0; i < n2 - 1; i++) {
            buf[p3 + i] = x3 & 127 | 128;
            x3 >>>= 7;
          }
          buf[p3 + n2 - 1] = x3;
          return this.cursor;
        }
        const p2 = this._wpos(n2);
        let x2 = value;
        for (let i = 0; i < n2; i++) {
          const b = x2 % 128;
          x2 = Math.floor(x2 / 128);
          this.buf[p2 + i] = x2 > 0 ? b | 128 : b;
        }
        return this.cursor;
      }
      if (value <= 0n) {
        const p0 = this._wpos(1);
        this.buf[p0] = 0;
        return this.cursor;
      }
      const n = lebLength(value);
      const p = this._wpos(n);
      let x = value;
      for (let i = 0; i < n; i++) {
        const b = Number(x & 0x7fn);
        x >>= 7n;
        this.buf[p + i] = x > 0n ? b | 128 : b;
      }
      return this.cursor;
    }
    /** V62 fixed-width pointer: value<<2 | widthCode, width by magnitude (mirrors _storeV62). */
    storeV62(value, minCode = 0) {
      const x = typeof value === "bigint" ? value : BigInt(value);
      if (x < 1n << 6n && minCode === 0) return this.storeU8(Number(x << 2n | 0n));
      if (x < 1n << 14n && minCode <= 1) return this.storeU16(Number(x << 2n | BigInt(Math.max(1, minCode))));
      if (x < 1n << 30n && minCode <= 2) return this.storeU32(Number(x << 2n | BigInt(Math.max(2, minCode))));
      if (x < 1n << 62n) return this.storeU64(x << 2n | BigInt(Math.max(3, minCode)));
      throw new Error(`cantStoreValueAsV62(${x})`);
    }
    /**
     * Regular/frozen union field slot: run `a.emit` (store the inline value or the
     * forward/bidir pointer — content was already stored by the union's apply step),
     * then the tag LEB `(typeId<<2)|widthCode`, where widthCode reflects the emitted
     * payload's byte count (1→0, 2→1, 4→2, else 3). Mirrors _storeUnionSlot /
     * ArenaUnion.store(with:). Returns the tag offset (the slot start for the vtable).
     */
    storeUnionSlot(a) {
      const before = this.cursor;
      a.emit(this);
      const n = this.cursor - before;
      const wc = n === 1 ? 0 : n === 2 ? 1 : n === 4 ? 2 : 3;
      return this.storeLEB(a.id << 2 | wc);
    }
    /**
     * Nested-union value slot: like storeUnionSlot but the tag LEB is just `id<<2`
     * (width code fixed at 0). A nested union — one appearing as another union's
     * variant, or as a union-array element — needs no width code: the reader recovers
     * each variant's width from the schema (scalars) or self-describing pointers
     * (utf8/data/node/array). Keeping the low 2 bits zero makes the byte identical to
     * Rust/Swift. See spec "spec/05-union-types.md" (nested-union value form).
     */
    storeNestedUnionSlot(a) {
      a.emit(this);
      return this.storeLEB(a.id << 2);
    }
    /** Forward pointer to a previously stored offset: V62(cursor - offset). */
    storeForwardPointer(offset) {
      return this.storeV62(this.cursor - offset);
    }
    /**
     * Bidirectional (signed) pointer to a node ref. Resolved (`{ off }`) →
     * V62(zigzag(cursor - off)). Pending (`{ pending }`, a cycle back-edge) → reserve a
     * fixed 4-byte V62 placeholder (width code 2, matching Rust's min_code from
     * reserveFieldPointerSize) and record it so finishStoring can patch the distance.
     */
    storeBidirectionalPointer(ref) {
      if ("off" in ref) return this.storeV62(toZigZag(this.cursor - ref.off));
      const base = this.cursor;
      const es = this.reserveFieldPointerSize;
      const p = this._wpos(es);
      for (let i = 0; i < es; i++) this.buf[p + i] = 0;
      this._addLateBinding(ref.pending, { cursorAt: this.cursor, base, arrayEnd: -1, es });
      return this.cursor;
    }
    /**
     * Node-ref array (regular/frozen, signed two's-complement slots, §4.5): store each
     * element's node (reversed), then a `[count×es]` slot table (slot = distance
     * `cur - off + 1`, 0 = nil/absent). A pending (cyclic) element gets a zero placeholder
     * patched by finishStoring; any pending forces width code ≥ 2 so the patch fits 4
     * bytes. Byte-identical to storePtrTableArray(signed) when nothing is pending.
     */
    storeNodeRefArray(elems, storeRef) {
      const refs = [];
      for (let i = elems.length - 1; i >= 0; i--) refs.push(elems[i] === null ? null : storeRef(this, elems[i]));
      const cur = this.cursor;
      let wc = 0, hasPending = false;
      for (const r of refs) {
        if (r === null) continue;
        if ("off" in r) wc = Math.max(wc, _signedWidthCode(cur - r.off + 1));
        else hasPending = true;
      }
      const reserveWc = 31 - Math.clz32(this.reserveFieldPointerSize);
      if (hasPending && wc < reserveWc) wc = reserveWc;
      const es = [1, 2, 4, 8][wc];
      for (const r of refs) {
        if (r === null) {
          this._storeIntWc(0, wc);
        } else if ("off" in r) {
          this._storeIntWc(cur - r.off + 1, wc);
        } else {
          const p = this._wpos(es);
          for (let i = 0; i < es; i++) this.buf[p + i] = 0;
          this._addLateBinding(r.pending, { cursorAt: this.cursor, base: 0, arrayEnd: cur, es });
        }
      }
      return this.storeLEB(elems.length * 4 + wc);
    }
    _addLateBinding(id, bind) {
      let arr = this.lateBindings.get(id);
      if (!arr) {
        arr = [];
        this.lateBindings.set(id, arr);
      }
      arr.push(bind);
    }
    /**
     * Begin storing a node keyed on its shared `_values` record. Returns an
     * already-resolved ref (cached offset from a prior store, or a `{ pending }` marker
     * when the node is an in-flight ancestor — a cycle), or null to proceed storing
     * fresh. Mirrors Rust DagrBuilder::begin_storing.
     */
    beginStoring(id) {
      const off = this.structLookup.get(id);
      if (off !== void 0) return { off };
      if (this.inProgress.has(id)) return { pending: id };
      this.inProgress.add(id);
      return null;
    }
    /**
     * Finish storing a node: patch every placeholder recorded against it, then cache the
     * offset (for dedup + any later refs). Bidir placeholders get a 4-byte V62 (width
     * code 2); node-ref array slots get a raw fixed-width two's-complement distance (NOT
     * V62). Mirrors Rust DagrBuilder::finish_storing.
     */
    finishStoring(id, offset) {
      this.inProgress.delete(id);
      const binds = this.lateBindings.get(id);
      if (binds) {
        for (const bd of binds) {
          const pos = this.buf.length - bd.cursorAt;
          if (bd.arrayEnd >= 0) {
            let x = BigInt(bd.arrayEnd - offset + 1) & (1n << BigInt(bd.es * 8)) - 1n;
            for (let i = 0; i < bd.es; i++) {
              this.buf[pos + i] = Number(x & 0xffn);
              x >>= 8n;
            }
          } else {
            const encoded = toZigZag(bd.base - offset);
            const wc = BigInt(31 - Math.clz32(bd.es));
            let v = encoded << 2n | wc;
            for (let i = 0; i < bd.es; i++) {
              this.buf[pos + i] = Number(v & 0xffn);
              v >>= 8n;
            }
          }
        }
        this.lateBindings.delete(id);
      }
      this.structLookup.set(id, offset);
    }
    /**
     * Store a vtable for a regular node. `entries` are field value offsets in FORWARD
     * index order (null = absent field). Returns the node offset (the vtable-pointer
     * LEB). Dedups identical entry vectors. Mirrors DataArenaBuilder.store(vTable:).
     */
    storeVTable(entries) {
      const norm = entries.map((off) => off === null ? 0 : this.cursor - off + 1);
      const over = norm.find((n) => n > 65535);
      if (over !== void 0) throw new Error(
        `vtable entry overflow: field slot ${over} bytes before the node header exceeds the UInt16 wire limit (65535).`
      );
      const is16 = norm.some((n) => n > 255);
      const key = (is16 ? "w:" : "") + norm.join(",");
      const hit = this.vtLookup.get(key);
      if (hit !== void 0) {
        return this.storeLEB(this.cursor - hit << 1);
      }
      let result;
      if (is16) {
        const cnt = entries.length << 1 | 1;
        const sz = lebLength(cnt) + entries.length * 2;
        result = this.storeLEB(toNegativZigZag(sz));
        for (let i = norm.length - 1; i >= 0; i--) this.storeU16(norm[i]);
        this.vtLookup.set(key, this.storeLEB(cnt));
      } else {
        const cnt = entries.length << 1;
        const sz = cnt === 0 ? 0 : lebLength(cnt) + entries.length;
        result = this.storeLEB(sz === 0 ? 0n : toNegativZigZag(sz));
        for (let i = norm.length - 1; i >= 0; i--) this.storeU8(norm[i]);
        this.vtLookup.set(key, this.storeLEB(cnt));
      }
      return result;
    }
    /** Rewind for reuse on another independent record (a DataSink streaming
     *  writer): reset the cursor (reusing the buffer) and clear the dedup / cycle caches, so each record
     *  dedups only within itself — byte-identical to a fresh Builder. Avoids
     *  allocating a new Builder (object + 5 Map/Set) per record. */
    reset() {
      this.cursor = 0;
      this.vtLookup.clear();
      this.stringLookup.clear();
      this.structLookup.clear();
      this.inProgress.clear();
      this.lateBindings.clear();
    }
    /** The stored region as a VIEW (no copy) — valid until the next store / reset. */
    recordBytes() {
      return this.buf.subarray(this.buf.length - this.cursor);
    }
    /** The finished buffer: the stored region [buf.length - cursor, buf.length), copied out. */
    makeData() {
      return this.buf.slice(this.buf.length - this.cursor);
    }
  };

  // gen/Crowd_serde.ts
  function _storePeople(n, b) {
    const _r = b.beginStoring(n._values);
    if (_r) return _r;
    const _c0 = n.people === null ? null : b.storeNodeRefArray(n.people, (b2, v) => _storePerson(v, b2));
    const _off0 = _c0 === null ? null : b.storeForwardPointer(_c0);
    const _o = b.storeVTable([_off0]);
    b.finishStoring(n._values, _o);
    return { off: _o };
  }
  function _storePerson(n, b) {
    const _r = b.beginStoring(n._values);
    if (_r) return _r;
    const _c1 = n.city === null ? null : b.storeUtf8(n.city, true);
    const _c0 = b.storeUtf8(n.name, true);
    const _off4 = n.active === null ? null : b.storeU8(n.active ? 1 : 0);
    const _off3 = n.score === null ? null : b.storeU32(n.score);
    const _off2 = n.age === null ? null : b.storeU8(n.age);
    const _off1 = _c1 === null ? null : b.storeForwardPointer(_c1);
    const _off0 = b.storeForwardPointer(_c0);
    const _o = b.storeVTable([_off0, _off1, _off2, _off3, _off4]);
    b.finishStoring(n._values, _o);
    return { off: _o };
  }
  function writeInto(root, b) {
    const off = nodeOffset(_storePeople(root, b));
    return b.storeLEB(BigInt(b.cursor - off) << 2n);
  }
  function toBytes(root, maxSize = 2 * 1024 * 1024, alignmentOffset = 0) {
    const b = new Builder(maxSize);
    b.alignmentOffset = alignmentOffset;
    writeInto(root, b);
    return b.makeData();
  }

  // entry.ts
  var NAMES = [
    "Ada Lovelace",
    "Alan Turing",
    "Grace Hopper",
    "Edsger Dijkstra",
    "Barbara Liskov",
    "Donald Knuth",
    "Margaret Hamilton",
    "Tony Hoare"
  ];
  var CITIES = ["London", "Princeton", "New York", "Amsterdam", "Boston", "Stanford", "Cambridge", "Oxford"];
  function people(count) {
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push({
        name: NAMES[i % 8] + " " + i,
        city: CITIES[i * 7 % 8],
        age: 20 + i * 13 % 60,
        score: Math.imul(i, 2654435761) >>> 0,
        active: i % 3 == 0
      });
    }
    return out;
  }
  function write(values) {
    const arena = new Arena();
    arena.root = arena.newPeople(values.map((v) => arena.newPerson(v.name, v.city, v.age, v.score, v.active)));
    return toBytes(arena.root);
  }
  function make(count) {
    const values = people(count), bytes = write(values), text = JSON.stringify({ people: values });
    const k = Math.floor(count * 3 / 4);
    function all(p) {
      return p.name.length + (p.city ?? "").length + (p.age ?? 0) + (p.score ?? 0) % 1e3 + (p.active ? 1 : 0);
    }
    return {
      count,
      bytes,
      text,
      k,
      tasks: [
        { id: "one", runs: [
          ["json", () => JSON.parse(text).people[k].age],
          ["list", () => PeopleAccessor.lazyRoot(bytes).people[k].age],
          ["dagr", () => PeopleAccessor.lazyRoot(bytes).peopleAt(k).age]
        ] },
        { id: "ages", runs: [
          ["json", () => {
            let s = 0;
            for (const p of JSON.parse(text).people) s += p.age;
            return s;
          }],
          ["dagr", () => {
            let s = 0;
            for (const p of PeopleAccessor.lazyRoot(bytes).people) s += p.age;
            return s;
          }]
        ] },
        { id: "every", runs: [
          ["json", () => {
            let s = 0;
            for (const p of JSON.parse(text).people) s += all(p);
            return s;
          }],
          ["dagr", () => {
            let s = 0;
            for (const p of PeopleAccessor.lazyRoot(bytes).people) s += all(p);
            return s;
          }],
          ["arena", () => {
            let s = 0;
            for (const p of restore(bytes).root.people) s += all(p);
            return s;
          }]
        ] },
        { id: "write", runs: [
          ["json", () => JSON.stringify({ people: values }).length - text.length],
          ["dagr", () => write(values).length - bytes.length]
        ] }
      ]
    };
  }
  return __toCommonJS(entry_exports);
})();
