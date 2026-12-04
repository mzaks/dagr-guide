// Written by tools/build_history.py from the history of Dagr's repository. Do not edit.
var HISTORY = {
 "commits": 815,
 "conformance": 55,
 "first": "2026-04-06",
 "firstSources": "2026-07-14",
 "generatorLines": 122938,
 "last": "2026-12-04",
 "models": [
  [
   "Claude Opus 4.8",
   386
  ],
  [
   "Claude Opus 5.5",
   287
  ],
  [
   "Claude Opus 5",
   71
  ],
  [
   "Claude Fable 5.1",
   55
  ],
  [
   "Claude Fable 5",
   13
  ],
  [
   "Claude Fable 5.2",
   1
  ]
 ],
 "months": [
  [
   "2026-04",
   1
  ],
  [
   "2026-07",
   254
  ],
  [
   "2026-08",
   103
  ],
  [
   "2026-09",
   234
  ],
  [
   "2026-10",
   163
  ],
  [
   "2026-11",
   59
  ],
  [
   "2026-12",
   1
  ]
 ],
 "pin": "420db0d",
 "ports": [
  {
   "generator": 8975,
   "key": "go",
   "name": "Go",
   "plan": "spec/37-go-codegen-plan.md",
   "planLines": 1344,
   "runtime": 3773,
   "steps": [
    {
     "id": "0cd7857",
     "subject": "spec 37: Go codegen plan",
     "when": "2026-09-21T16:06:17+02:00"
    },
    {
     "id": "f21edd9",
     "subject": "go: lazy reader runtime + generator, 1082/1082 fixtures (plan 37 milestones 0-2)",
     "when": "2026-09-21T16:06:17+02:00"
    },
    {
     "id": "f827d67",
     "subject": "go: arena + eager restore + byte-exact serializer, 1082/1082 (plan 37 milestones 3-4)",
     "when": "2026-09-21T16:37:11+02:00"
    },
    {
     "id": "ca9620c",
     "subject": "go: cross-lang Step 6, CLI emits arena + serde, plan progress log",
     "when": "2026-09-21T16:37:11+02:00"
    },
    {
     "id": "af24522",
     "subject": "go: DataSink reader + io.Writer writer, 173/173 sink specs (plan 37 milestone 5)",
     "when": "2026-09-21T16:47:31+02:00"
    },
    {
     "id": "8e70e67",
     "subject": "go: sinks in `dagr build`, cross-lang Sink Step 4b, plan progress log",
     "when": "2026-09-21T16:47:31+02:00"
    },
    {
     "id": "a71adab",
     "subject": "go: direct graph builder, 304/304 direct-buildable specs (plan 37 milestone 6)",
     "when": "2026-09-21T16:56:51+02:00"
    },
    {
     "id": "b270a59",
     "subject": "go: SharedBuffer overlays, 6/6 sb_spec gates byte-identical (plan 37 milestone 7)",
     "when": "2026-09-21T17:14:20+02:00"
    },
    {
     "id": "4606880",
     "subject": "go: identifier stress gate, RESERVED[\"go\"], receipt-built AddressBook example, CI (plan 37 milestone 8)",
     "when": "2026-09-21T17:23:57+02:00"
    },
    {
     "id": "5a63b3c",
     "subject": "go: initialisms, {Node}Key, aligned zero-copy views, spec-15 graph header, ImportedGraph, sink header gate",
     "when": "2026-09-21T19:37:57+02:00"
    },
    {
     "id": "6a117b2",
     "subject": "go: defaults via prototype blobs, validating Open, seqlock fence — plan 37 open items closed",
     "when": "2026-09-21T19:58:17+02:00"
    }
   ]
  },
  {
   "generator": 6718,
   "key": "cpp",
   "name": "C++",
   "plan": "spec/41-cpp-codegen-plan.md",
   "planLines": 1821,
   "runtime": 5943,
   "steps": [
    {
     "id": "2e526e9",
     "subject": "cpp: C++ target, milestones 0-3 — lazy reader complete, direct builder",
     "when": "2026-10-01T08:56:11+02:00"
    },
    {
     "id": "72f5b2c",
     "subject": "cpp: milestone 4 — the DataSink, byte-identical on all 173 sink goldens",
     "when": "2026-10-03T19:16:24+02:00"
    },
    {
     "id": "73c9a7d",
     "subject": "cpp: milestone 5 — the SharedBuffer, all seven strategies",
     "when": "2026-10-04T08:14:45+02:00"
    },
    {
     "id": "2069579",
     "subject": "cpp: milestone 6 — benchmarks against protobuf C++",
     "when": "2026-10-04T14:24:30+02:00"
    },
    {
     "id": "1a96565",
     "subject": "cpp: milestone 7 — the arena: deletion, cascade, structural methods",
     "when": "2026-10-05T10:13:16+02:00"
    },
    {
     "id": "0fc5f90",
     "subject": "cpp: milestone 8 — the arena's wire: restore and the full serializer",
     "when": "2026-10-07T08:02:17+02:00"
    },
    {
     "id": "b4adf3f",
     "subject": "cpp: milestone 9 — identifiers, CI, frozen nodes as packed union variants",
     "when": "2026-10-07T13:49:09+02:00"
    }
   ]
  },
  {
   "generator": 5860,
   "key": "c",
   "name": "C",
   "plan": "spec/44-c-codegen-plan.md",
   "planLines": 1144,
   "runtime": 5205,
   "steps": [
    {
     "id": "0e63e2e",
     "subject": "C target, first slice: SharedBuffer overlays (spec/44)",
     "when": "2026-10-11T08:21:44+02:00"
    },
    {
     "id": "44ef0ec",
     "subject": "C target: the DataSink (spec/44 §12.1)",
     "when": "2026-10-12T11:29:16+02:00"
    },
    {
     "id": "8fa9f68",
     "subject": "C target: the graph reader (spec/44 §12.2)",
     "when": "2026-10-12T20:57:29+02:00"
    },
    {
     "id": "64a31c2",
     "subject": "C target: the direct builder (spec/44 §12.3)",
     "when": "2026-10-13T13:06:25+02:00"
    },
    {
     "id": "ba0f1cf",
     "subject": "C target: the arena — the mutable model and its wire (spec/44 §12.4, milestones 14–16)",
     "when": "2026-10-14T07:59:21+02:00"
    },
    {
     "id": "90adac3",
     "subject": "C target: arena deletion and structural equality (spec/44 §12.4, milestone 17)",
     "when": "2026-10-14T09:54:56+02:00"
    },
    {
     "id": "f141a6d",
     "subject": "C target: the arena's setters gate and spec-15 header writing (spec/44 §12.4, milestone 18)",
     "when": "2026-10-14T14:16:32+02:00"
    }
   ]
  },
  {
   "generator": 5487,
   "key": "java",
   "name": "Java",
   "plan": "spec/45-java-codegen-plan.md",
   "planLines": 880,
   "runtime": 5556,
   "steps": [
    {
     "id": "0a10e8d",
     "subject": "spec/45: the Java codegen plan",
     "when": "2026-10-14T14:42:38+02:00"
    },
    {
     "id": "8f1749d",
     "subject": "Java target: milestone 0, the spike (spec/45 §12)",
     "when": "2026-10-14T14:49:05+02:00"
    },
    {
     "id": "07dfad1",
     "subject": "Java target: milestone 1, the lazy reader of regular nodes + dagr build (spec/45 §12)",
     "when": "2026-10-14T16:28:09+02:00"
    },
    {
     "id": "61817e7",
     "subject": "Java target: milestone 2, the lazy reader complete (spec/45 §12)",
     "when": "2026-10-14T16:48:45+02:00"
    },
    {
     "id": "dba8a91",
     "subject": "Java target: milestone 3, the writer runtime and the direct builder (spec/45 §12)",
     "when": "2026-10-14T18:02:22+02:00"
    },
    {
     "id": "33c0be6",
     "subject": "Java target: milestone 4, the DataSink (spec/45 §12)",
     "when": "2026-10-14T18:28:27+02:00"
    },
    {
     "id": "b2aaadf",
     "subject": "Java target: milestone 5, the SharedBuffer (spec/45 §6, §12)",
     "when": "2026-10-14T19:10:41+02:00"
    },
    {
     "id": "dcb15a4",
     "subject": "Java target: milestone 6, the benchmarks against protobuf-java (spec/45 §8, §12)",
     "when": "2026-10-15T08:32:31+02:00"
    },
    {
     "id": "4fc8423",
     "subject": "Java target: milestone 7, the arena (spec/45 §5.5, §12)",
     "when": "2026-10-15T15:23:23+02:00"
    },
    {
     "id": "eb957d2",
     "subject": "Java target: milestone 8, the arena's wire (spec/45 §5.5, §12)",
     "when": "2026-10-15T15:54:33+02:00"
    },
    {
     "id": "49ebb4e",
     "subject": "Java target: milestone 9, identifiers and CI (spec/45 §12)",
     "when": "2026-10-15T16:03:08+02:00"
    }
   ]
  }
 ],
 "specLines": 40116,
 "specs": 50,
 "targets": [
  "c",
  "cpp",
  "go",
  "java",
  "mojo",
  "odin",
  "rust",
  "swift",
  "typescript"
 ],
 "testGenerators": 170,
 "withClaude": 813
};
