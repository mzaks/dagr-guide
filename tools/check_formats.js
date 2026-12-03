#!/usr/bin/env node
// The encoders the pages run (docs/formats.js) against the real tools:
// flatc and protoc must be on the PATH; cbor2 is used when python3 has it
// (or PYTHON names an interpreter that does).
//
//   node tools/check_formats.js
const fs = require("fs"), os = require("os"), path = require("path"), { execFileSync } = require("child_process");
const docs = path.join(__dirname, "..", "docs");
const guide = fs.readFileSync(path.join(docs, "guide.js"), "utf8");
const Enc = new Function(guide.slice(guide.indexOf("var Enc"), guide.indexOf("// Bytes on the page")) + "; return Enc")();
const plural = (n, w) => n + " " + w + (n == 1 ? "" : "s");
const Formats = new Function("Enc", "plural", fs.readFileSync(path.join(docs, "formats.js"), "utf8") + "; return Formats")(Enc, plural);
const hex = (b) => Buffer.from(b).toString("hex");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "guide-formats-"));

const TYPES = { text: ["string", "string"], u8: ["ubyte = null", "uint32"], u32: ["uint = null", "uint32"] };
function schema(names) {
  const all = { name: "text", email: "text", age: "u8", score: "u32" }, number = { name: 1, age: 2, score: 3, email: 4 };
  return names.map((n) => ({ name: n, type: all[n], number: number[n], required: n == "name" }));
}
const records = [
  { name: "Ada", age: 36, score: 1815 }, { name: "Ada" }, { name: "Ada", score: 1815 }, { name: "Ada", age: 36 },
  { name: "Adam", age: 0, score: 70000 }, { name: "", age: 1 }, { name: "Grace Hopper ᛞ", age: 85, score: 4000000000 },
  { name: "Ada", age: 36, score: 1815, email: "ada@example.org" }, { name: "Ada", email: "a@b.c" },
];
let bad = 0, checks = 0;
function same(what, ours, theirs) {
  checks++;
  if (ours != theirs) { bad++; console.log("DIFFERS " + what + "\n  ours   " + ours + "\n  theirs " + theirs); }
}
for (const order of [["name", "age", "score"], ["name", "age", "score", "email"], ["name", "email", "age", "score"]]) {
  const fbs = path.join(tmp, "p.fbs"), pro = path.join(tmp, "p.proto");
  fs.writeFileSync(fbs, "table Person { " + order.map((n) => n + ":" + TYPES[schema([n])[0].type][0] + ";").join(" ") + " }\nroot_type Person;\n");
  fs.writeFileSync(pro, 'syntax = "proto3";\nmessage Person { ' +
    schema(order).map((f) => "optional " + TYPES[f.type][1] + " " + f.name + " = " + f.number + ";").join(" ") + " }\n");
  for (const record of records) {
    if (Object.keys(record).some((k) => !order.includes(k))) continue;
    const fields = schema(order).map((f) => Object.assign(f, { present: f.name in record, value: record[f.name] }));
    const what = order.join(",") + " " + JSON.stringify(record);
    fs.writeFileSync(path.join(tmp, "d.json"), JSON.stringify(record));
    execFileSync("flatc", ["-b", "-o", tmp, fbs, path.join(tmp, "d.json")]);
    same("flatbuffers " + what, hex(Formats.flat(fields).bytes), hex(fs.readFileSync(path.join(tmp, "d.bin"))));
    const textpb = Object.entries(record).map(([k, v]) => k + ": " + JSON.stringify(v)).join(" ");
    same("protobuf " + what, hex(Formats.proto(fields).bytes),
      hex(execFileSync("protoc", ["--encode=Person", "-I", tmp, pro], { input: textpb })));
    same("json " + what, Buffer.from(Formats.json(fields).bytes).toString(), JSON.stringify(record, order));
    try {
      const py = "import cbor2,json,sys;sys.stdout.write(cbor2.dumps(json.loads(sys.argv[1])).hex())";
      const ordered = JSON.stringify(record, order);
      same("cbor " + what, hex(Formats.cbor(fields).bytes), execFileSync(process.env.PYTHON || "python3", ["-c", py, ordered], { stdio: ["ignore", "pipe", "ignore"] }).toString());
    } catch (e) { if (!global.noCbor) { global.noCbor = true; console.log("(cbor2 not found: CBOR not checked)"); } }
    // Every writer accounts for every byte once, and every reader gets the record back.
    for (const f of ["json", "cbor", "proto", "struct", "flat"]) {
      const out = Formats[f](fields), cover = new Array(out.bytes.length).fill(0);
      out.regions.forEach((r) => { for (let i = r.start; i < r.stop; i++) cover[i]++; });
      same(f + " covers " + what, cover.every((c) => c == 1), true);
    }
    for (const [reader, writer] of [["readStruct", "struct"], ["readProto", "proto"], ["readFlat", "flat"]])
      same(reader + " " + what, JSON.stringify(Formats[reader](Formats[writer](fields).bytes, schema(order)).values, order), JSON.stringify(record, order));
  }
}
fs.rmSync(tmp, { recursive: true });
console.log(bad ? bad + " of " + checks + " checks FAILED" : "all " + checks + " checks pass");
process.exit(bad ? 1 : 0);
