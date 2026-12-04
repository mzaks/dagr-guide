// What the chapter on performance runs in the reader's browser. tools/build_perf.py bundles
// this file with the TypeScript that `dagr build` generates from perf_schema.py, and with
// Dagr's TypeScript runtime, into docs/data/perf.js.
//
// Every task is done twice from the same values: with the browser's own JSON, and with
// Dagr's generated code. A task returns a number, and build_perf.py checks that both ways
// return the same one.
import { PeopleAccessor } from "./gen/Crowd";
import { Arena, restore } from "./gen/Crowd_arena";
import { toBytes } from "./gen/Crowd_serde";

interface Value { name: string; city: string; age: number; score: number; active: boolean }

const NAMES = ["Ada Lovelace", "Alan Turing", "Grace Hopper", "Edsger Dijkstra", "Barbara Liskov", "Donald Knuth",
               "Margaret Hamilton", "Tony Hoare"];
const CITIES = ["London", "Princeton", "New York", "Amsterdam", "Boston", "Stanford", "Cambridge", "Oxford"];

// The same people tools/build_perf.py makes in Python.
export function people(count: number): Value[] {
  const out: Value[] = [];
  for (let i = 0; i < count; i++) {
    out.push({ name: NAMES[i % 8]! + " " + i, city: CITIES[(i * 7) % 8]!, age: 20 + (i * 13) % 60,
               score: Math.imul(i, 2654435761) >>> 0, active: i % 3 == 0 });
  }
  return out;
}

function write(values: Value[]): Uint8Array {
  const arena = new Arena();
  arena.root = arena.newPeople(values.map((v) => arena.newPerson(v.name, v.city, v.age, v.score, v.active)));
  return toBytes(arena.root!);
}

export function make(count: number) {
  const values = people(count), bytes = write(values), text = JSON.stringify({ people: values });
  const k = Math.floor(count * 3 / 4);
  function all(p: { name: string; city: string | null; age: number | null; score: number | null; active: boolean | null }) {
    return p.name.length + (p.city ?? "").length + (p.age ?? 0) + (p.score ?? 0) % 1000 + (p.active ? 1 : 0);
  }
  return {
    count, bytes, text, k,
    tasks: [
      { id: "one", runs: [
        ["json", () => JSON.parse(text).people[k].age as number],
        ["list", () => PeopleAccessor.lazyRoot(bytes).people![k]!.age!],
        ["dagr", () => PeopleAccessor.lazyRoot(bytes).peopleAt(k)!.age!]] },
      { id: "ages", runs: [
        ["json", () => { let s = 0; for (const p of JSON.parse(text).people) s += p.age; return s; }],
        ["dagr", () => { let s = 0; for (const p of PeopleAccessor.lazyRoot(bytes).people!) s += p!.age!; return s; }]] },
      { id: "every", runs: [
        ["json", () => { let s = 0; for (const p of JSON.parse(text).people) s += all(p); return s; }],
        ["dagr", () => { let s = 0; for (const p of PeopleAccessor.lazyRoot(bytes).people!) s += all(p!); return s; }],
        ["arena", () => { let s = 0; for (const p of restore(bytes).root!.people!) s += all(p!); return s; }]] },
      { id: "write", runs: [
        ["json", () => JSON.stringify({ people: values }).length - text.length],
        ["dagr", () => write(values).length - bytes.length]] },
    ] as { id: string; runs: [string, () => number][] }[],
  };
}
