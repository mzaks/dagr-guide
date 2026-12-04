// Written by tools/build_tools.py: the real output of Dagr's tools. Do not edit.
var TOOLS = {
 "build": "build: Demo — 7 file(s), receipt → dagr.lock.json",
 "diff": {
  "clash": "# Org semantic diff — base.team -> clash.team\n~ $.members[1].age = 45 -> 47  [modified]\n= verdict: has modifications (0 added, 0 deleted, 1 modified)",
  "mine": "# Org semantic diff — base.team -> mine.team\n~ $.members[1].age = 45 -> 46  [modified]\n+ $.members[3] :: Person\n+ $.members[3].name = \"Edsger\"\n+ $.members[3].age = 39\n+ $.members[3].role = Designer\n+ $.members[3].manager -> &$.members[1]\n= verdict: has modifications (1 added, 0 deleted, 1 modified)",
  "theirs": "# Org semantic diff — base.team -> theirs.team\n~ $.name = \"Compilers\" -> \"Compilers and Tools\"  [modified]\n~ $.members[2].role = Writer -> Engineer  [modified]\n= verdict: has modifications (0 added, 0 deleted, 2 modified)"
 },
 "dump": "# Org — canonical dagr dump\n$ :: Team\n$.name = \"Compilers\"\n$.lead :: Person\n$.lead.name = \"Ada\"\n$.lead.age = 36\n$.lead.role = Engineer\n$.members[0] -> &$.lead\n$.members[1] :: Person\n$.members[1].name = \"Grace\"\n$.members[1].age = 45\n$.members[1].role = Engineer\n$.members[1].manager -> &$.lead\n$.members[2] :: Person\n$.members[2].name = \"Alan\"\n$.members[2].age = 41\n$.members[2].role = Writer\n$.members[2].manager -> &$.lead",
 "explain": {
  "hex": "1006010204070c71012809436f6d70696c6572730c200111140c2d00d00547726163650801020304090c29025004416c616e08010203000908240003416461",
  "records": [
   {
    "description": "Framing word — graph Org",
    "hex": "10",
    "start": 0,
    "stop": 1,
    "value": "kind=DataGraph, header=0, root → abs pos 5 (distance 4)"
   },
   {
    "description": "VTable reference — node Team@5",
    "hex": "07",
    "start": 5,
    "stop": 6,
    "value": "→ vtable at abs pos 1"
   },
   {
    "description": "VTable — node Team@5",
    "hex": "06",
    "start": 1,
    "stop": 2,
    "value": "3 fields, 8-bit offsets"
   },
   {
    "description": "VTable entry — node Team@5",
    "hex": "01",
    "start": 2,
    "stop": 3,
    "value": "[index 0, field name] → abs pos 6"
   },
   {
    "description": "VTable entry — node Team@5",
    "hex": "02",
    "start": 3,
    "stop": 4,
    "value": "[index 1, field lead] → abs pos 7"
   },
   {
    "description": "VTable entry — node Team@5",
    "hex": "04",
    "start": 4,
    "stop": 5,
    "value": "[index 2, field members] → abs pos 9"
   },
   {
    "description": "Forward pointer → field name (utf8) — node Team@5",
    "hex": "0c",
    "start": 6,
    "stop": 7,
    "value": "→ abs pos 10 (fwd 3 bytes)"
   },
   {
    "description": "UTF-8 length — field name in node Team@5",
    "hex": "09",
    "start": 10,
    "stop": 11,
    "value": "9 bytes"
   },
   {
    "description": "Field name (utf8) — node Team@5",
    "hex": "43 6f 6d 70 69 6c 65 72 73",
    "start": 11,
    "stop": 20,
    "value": "\"Compilers\""
   },
   {
    "description": "Bidirectional pointer → field lead (Person) — node Team@5",
    "hex": "71 01",
    "start": 7,
    "stop": 9,
    "value": "→ abs pos 55 (signed offset 46)"
   },
   {
    "description": "VTable reference — node Person@55",
    "hex": "09",
    "start": 55,
    "stop": 56,
    "value": "→ vtable at abs pos 50"
   },
   {
    "description": "VTable — node Person@55",
    "hex": "08",
    "start": 50,
    "stop": 51,
    "value": "4 fields, 8-bit offsets"
   },
   {
    "description": "VTable entry — node Person@55",
    "hex": "01",
    "start": 51,
    "stop": 52,
    "value": "[index 0, field name] → abs pos 56"
   },
   {
    "description": "VTable entry — node Person@55",
    "hex": "02",
    "start": 52,
    "stop": 53,
    "value": "[index 1, field age] → abs pos 57"
   },
   {
    "description": "VTable entry — node Person@55",
    "hex": "03",
    "start": 53,
    "stop": 54,
    "value": "[index 2, field role] → abs pos 58"
   },
   {
    "description": "VTable entry — node Person@55",
    "hex": "00",
    "start": 54,
    "stop": 55,
    "value": "[index 3, field manager] absent (nil)"
   },
   {
    "description": "Forward pointer → field name (utf8) — node Person@55",
    "hex": "08",
    "start": 56,
    "stop": 57,
    "value": "→ abs pos 59 (fwd 2 bytes)"
   },
   {
    "description": "UTF-8 length — field name in node Person@55",
    "hex": "03",
    "start": 59,
    "stop": 60,
    "value": "3 bytes"
   },
   {
    "description": "Field name (utf8) — node Person@55",
    "hex": "41 64 61",
    "start": 60,
    "stop": 63,
    "value": "\"Ada\""
   },
   {
    "description": "Field age (u8) — node Person@55",
    "hex": "24",
    "start": 57,
    "stop": 58,
    "value": "36"
   },
   {
    "description": "Enum value — field role (Role) in node Person@55",
    "hex": "00",
    "start": 58,
    "stop": 59,
    "value": "engineer (raw: 0)"
   },
   {
    "description": "Forward pointer → field members ([Person]) — node Team@5",
    "hex": "28",
    "start": 9,
    "stop": 10,
    "value": "→ abs pos 20 (fwd 10 bytes)"
   },
   {
    "description": "Array header — field members ([Person]) in node Team@5",
    "hex": "0c",
    "start": 20,
    "stop": 21,
    "value": "3 elements, elementSize=1 bytes"
   },
   {
    "description": "Array entry — field members in node Team@5",
    "hex": "20",
    "start": 21,
    "stop": 22,
    "value": "→ node at abs pos 55"
   },
   {
    "description": "Cycle — node Person",
    "hex": "",
    "start": 55,
    "stop": 55,
    "value": "already explained at 55"
   },
   {
    "description": "Array entry — field members in node Team@5",
    "hex": "01",
    "start": 22,
    "stop": 23,
    "value": "→ node at abs pos 24"
   },
   {
    "description": "VTable reference — node Person@24",
    "hex": "14",
    "start": 24,
    "stop": 25,
    "value": "→ vtable at abs pos 35"
   },
   {
    "description": "VTable — node Person@24",
    "hex": "08",
    "start": 35,
    "stop": 36,
    "value": "4 fields, 8-bit offsets"
   },
   {
    "description": "VTable entry — node Person@24",
    "hex": "01",
    "start": 36,
    "stop": 37,
    "value": "[index 0, field name] → abs pos 25"
   },
   {
    "description": "VTable entry — node Person@24",
    "hex": "02",
    "start": 37,
    "stop": 38,
    "value": "[index 1, field age] → abs pos 26"
   },
   {
    "description": "VTable entry — node Person@24",
    "hex": "03",
    "start": 38,
    "stop": 39,
    "value": "[index 2, field role] → abs pos 27"
   },
   {
    "description": "VTable entry — node Person@24",
    "hex": "04",
    "start": 39,
    "stop": 40,
    "value": "[index 3, field manager] → abs pos 28"
   },
   {
    "description": "Forward pointer → field name (utf8) — node Person@24",
    "hex": "0c",
    "start": 25,
    "stop": 26,
    "value": "→ abs pos 29 (fwd 3 bytes)"
   },
   {
    "description": "UTF-8 length — field name in node Person@24",
    "hex": "05",
    "start": 29,
    "stop": 30,
    "value": "5 bytes"
   },
   {
    "description": "Field name (utf8) — node Person@24",
    "hex": "47 72 61 63 65",
    "start": 30,
    "stop": 35,
    "value": "\"Grace\""
   },
   {
    "description": "Field age (u8) — node Person@24",
    "hex": "2d",
    "start": 26,
    "stop": 27,
    "value": "45"
   },
   {
    "description": "Enum value — field role (Role) in node Person@24",
    "hex": "00",
    "start": 27,
    "stop": 28,
    "value": "engineer (raw: 0)"
   },
   {
    "description": "Bidirectional pointer → field manager (Person) — node Person@24",
    "hex": "d0",
    "start": 28,
    "stop": 29,
    "value": "→ abs pos 55 (signed offset 26)"
   },
   {
    "description": "Cycle — node Person",
    "hex": "",
    "start": 55,
    "stop": 55,
    "value": "already explained at 55"
   },
   {
    "description": "Array entry — field members in node Team@5",
    "hex": "11",
    "start": 23,
    "stop": 24,
    "value": "→ node at abs pos 40"
   },
   {
    "description": "VTable reference — node Person@40",
    "hex": "09",
    "start": 40,
    "stop": 41,
    "value": "→ vtable at abs pos 35"
   },
   {
    "description": "VTable — node Person@40",
    "hex": "08",
    "start": 35,
    "stop": 36,
    "value": "4 fields, 8-bit offsets"
   },
   {
    "description": "VTable entry — node Person@40",
    "hex": "01",
    "start": 36,
    "stop": 37,
    "value": "[index 0, field name] → abs pos 41"
   },
   {
    "description": "VTable entry — node Person@40",
    "hex": "02",
    "start": 37,
    "stop": 38,
    "value": "[index 1, field age] → abs pos 42"
   },
   {
    "description": "VTable entry — node Person@40",
    "hex": "03",
    "start": 38,
    "stop": 39,
    "value": "[index 2, field role] → abs pos 43"
   },
   {
    "description": "VTable entry — node Person@40",
    "hex": "04",
    "start": 39,
    "stop": 40,
    "value": "[index 3, field manager] → abs pos 44"
   },
   {
    "description": "Forward pointer → field name (utf8) — node Person@40",
    "hex": "0c",
    "start": 41,
    "stop": 42,
    "value": "→ abs pos 45 (fwd 3 bytes)"
   },
   {
    "description": "UTF-8 length — field name in node Person@40",
    "hex": "04",
    "start": 45,
    "stop": 46,
    "value": "4 bytes"
   },
   {
    "description": "Field name (utf8) — node Person@40",
    "hex": "41 6c 61 6e",
    "start": 46,
    "stop": 50,
    "value": "\"Alan\""
   },
   {
    "description": "Field age (u8) — node Person@40",
    "hex": "29",
    "start": 42,
    "stop": 43,
    "value": "41"
   },
   {
    "description": "Enum value — field role (Role) in node Person@40",
    "hex": "02",
    "start": 43,
    "stop": 44,
    "value": "writer (raw: 2)"
   },
   {
    "description": "Bidirectional pointer → field manager (Person) — node Person@40",
    "hex": "50",
    "start": 44,
    "stop": 45,
    "value": "→ abs pos 55 (signed offset 10)"
   },
   {
    "description": "Cycle — node Person",
    "hex": "",
    "start": 55,
    "stop": 55,
    "value": "already explained at 55"
   }
  ]
 },
 "fuzz": {
  "bytes": 322,
  "dump": [
   "# Org — canonical dagr dump",
   "$ :: Team",
   "$.name = \"ujrspnuh\"",
   "$.lead :: Person",
   "$.lead.name = \"zisdwqfq\"",
   "$.lead.role = Engineer",
   "$.lead.manager :: Person",
   "$.lead.manager.name = \"bpimwpcd\"",
   "$.lead.manager.role = Writer",
   "$.lead.manager.manager :: Person",
   "$.lead.manager.manager.name = \"hqhdosjw\"",
   "$.lead.manager.manager.age = 200",
   "$.lead.manager.manager.role = Designer",
   "$.lead.manager.manager.manager :: Person"
  ]
 },
 "merge": {
  "clash": {
   "bytes": 77,
   "ok": false,
   "result": null,
   "says": "dagr-merge: 1 conflict(s) in team — set DAGR_MERGE_UI=1 for the turn-by-turn browser UI, or resolve by hand:\nCONFLICT $.members[1].age\n    base:   45\n    ours:   46\n    theirs: 47"
  },
  "theirs": {
   "bytes": 87,
   "ok": true,
   "result": "# Org — canonical dagr dump\n$ :: Team\n$.name = \"Compilers and Tools\"\n$.lead :: Person\n$.lead.name = \"Ada\"\n$.lead.age = 36\n$.lead.role = Engineer\n$.members[0] -> &$.lead\n$.members[1] :: Person\n$.members[1].name = \"Grace\"\n$.members[1].age = 46\n$.members[1].role = Engineer\n$.members[1].manager -> &$.lead\n$.members[2] :: Person\n$.members[2].name = \"Alan\"\n$.members[2].age = 41\n$.members[2].role = Engineer\n$.members[2].manager -> &$.lead\n$.members[3] :: Person\n$.members[3].name = \"Edsger\"\n$.members[3].age = 39\n$.members[3].role = Designer\n$.members[3].manager -> &$.members[1]",
   "says": ""
  }
 },
 "schema": "from dagr.dsl import DataGraph, DataSink, Node, Enum, t, required\nfrom dagr.config import Library, Rust\n\norg = DataGraph(\"Org\", root_type=t.ref(\"Team\"), node_types=[\n    Node(\"Team\", fields=[\"name\" >> t.utf8 >> required, \"lead\" >> t.ref(\"Person\"), \"members\" >> t.ref(\"Person\").array]),\n    Node(\"Person\", fields=[\"name\" >> t.utf8 >> required, \"age\" >> t.u8, \"role\" >> t.ref(\"Role\"), \"manager\" >> t.ref(\"Person\")]),\n    Enum(\"Role\", [\"engineer\", \"designer\", \"writer\"]),\n])\nevents = DataSink(\"Events\", node_types=[\n    Node(\"Click\", fields=[\"x\" >> t.i32 >> required, \"y\" >> t.i32 >> required]),\n    Node(\"PageView\", fields=[\"url\" >> t.utf8 >> required, \"ms\" >> t.u32]),\n], doubly_linked=True)\nlibrary = Library(\"Demo\", schemas=[org, events], targets=[Rust(out=\"gen/rust\", features=[\"lazy\"])], wire_format_version=1)",
 "sizes": {
  "base": 63,
  "clash": 63,
  "mine": 77,
  "theirs": 73
 },
 "verify": "verify: OK — 7 file(s) match the receipt",
 "verifyEdited": "CHANGED (hand-edited?): gen/rust/build.rs"
};
