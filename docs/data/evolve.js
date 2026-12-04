// Written by tools/build_evolve.py from Dagr's reference writer, reader and compatibility check. Do not edit.
var EVOLVE = {
 "black": {
  "a": 255,
  "b": 0,
  "g": 0,
  "r": 0
 },
 "changes": [
  [
   "add-optional",
   "add an optional field"
  ],
  [
   "add-required-default",
   "add a required field with a default"
  ],
  [
   "add-required",
   "add a required field without a default"
  ],
  [
   "rename",
   "rename a field"
  ],
  [
   "deprecate-optional",
   "deprecate an optional field"
  ],
  [
   "deprecate-required",
   "deprecate a required field"
  ],
  [
   "remove",
   "remove a field"
  ],
  [
   "insert",
   "insert a field in the middle"
  ],
  [
   "change-type",
   "change a field's type"
  ],
  [
   "optional-to-required",
   "make an optional field required"
  ],
  [
   "required-to-optional",
   "make a required field optional"
  ],
  [
   "add-default",
   "give an existing required field a default"
  ],
  [
   "change-default",
   "change a default"
  ]
 ],
 "entries": {
  "frozen/add-default": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "minor",
   "check": "  Shop: API minor\n      [minor] changed_field_default Product.price\n==> required bump: minor",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      0
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required >> int_val(0)",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "0001180000000014200374656103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 0,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000118c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": null
  },
  "frozen/add-optional": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ],
     [
      "stock",
      null
     ]
    ],
    "verdict": "ok"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 AddedFieldToFrozenNode: Node 'Product': field 'stock' was added to a frozen node \u2014 frozen layouts are positional, so any added field is data-breaking in both directions\n  Shop: API minor\n      [minor] added_field Product.stock\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8",
    "\"stock\" >> t.u32"
   ],
   "newBytes": "000328c201000024300c0000000374656103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "stock": 12,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000118c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": true,
   "wire": "AddedFieldToFrozenNode"
  },
  "frozen/add-required": {
   "backward": {
    "error": "the reader gives up: outsideOfBuffer",
    "verdict": "error"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 AddedFieldToFrozenNode: Node 'Product': field 'currency' was added to a frozen node \u2014 frozen layouts are positional, so any added field is data-breaking in both directions\n  Shop: API major\n      [major] added_field Product.currency\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8",
    "\"currency\" >> t.utf8 >> required"
   ],
   "newBytes": "00011cc20100001824380374656103626f78056c6f6f736503555344",
   "newValue": {
    "currency": "USD",
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000118c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "AddedFieldToFrozenNode"
  },
  "frozen/add-required-default": {
   "backward": {
    "error": "the reader gives up: outsideOfBuffer",
    "verdict": "error"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 AddedFieldToFrozenNode: Node 'Product': field 'currency' was added to a frozen node \u2014 frozen layouts are positional, so any added field is data-breaking in both directions\n  Shop: API minor\n      [minor] added_field Product.currency\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8",
    "\"currency\" >> t.utf8 >> required >> string_val(\"EUR\")"
   ],
   "newBytes": "00011cc20100001824380374656103626f78056c6f6f736503555344",
   "newValue": {
    "currency": "USD",
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000118c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "AddedFieldToFrozenNode"
  },
  "frozen/change-default": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "piece"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 ChangedRequiredFieldDefault: Node 'Product': required field 'unit' changed its default from string_val('piece') to string_val('box') \u2014 old buffers that elided it (or predate it) would silently synthesize the new value on read\n  Shop: API minor\n      [minor] changed_field_default Product.unit\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"box\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "000118c201000014200374656103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000118c2010000142803746561057069656365056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "piece"
   },
   "quiet": true,
   "wire": "ChangedRequiredFieldDefault"
  },
  "frozen/change-type": {
   "backward": {
    "error": "the reader gives up: outsideOfBuffer",
    "verdict": "error"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 ChangedFieldType: Node 'Product': field 'price' changed type\n  Shop: API major\n      [major] changed_field_type Product.price\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      705032704
     ],
     [
      "unit",
      ""
     ],
     [
      "note",
      ""
     ]
    ],
    "verdict": "wrong"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u64 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "00012800f2052a0100000014200374656103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 5000000000,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000118c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "ChangedFieldType"
  },
  "frozen/deprecate-optional": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "none",
   "check": "==> required bump: none",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      null
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8 >> deprecated"
   ],
   "newBytes": "000014c2010000100374656103626f78",
   "newValue": {
    "name": "tea",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000118c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": null
  },
  "frozen/deprecate-required": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "minor",
   "check": "  Shop: API minor\n      [minor] changed_field_default Product.price\n==> required bump: minor",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      0
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required >> deprecated >> int_val(0)",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "0001180000000014200374656103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 0,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000118c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": null
  },
  "frozen/insert": {
   "backward": {
    "error": "the reader gives up: outsideOfBuffer",
    "verdict": "error"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 ChangedFieldType: Node 'Product': field 'price' changed type\n  Shop: API minor\n      [minor] added_field Product.sku\n==> required bump: major",
   "forward": {
    "error": "the reader gives up: outsideOfBuffer",
    "verdict": "error"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"sku\"   >> t.utf8",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "00031c28c201000024300374656103542d3103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "sku": "T-1",
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000118c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "ChangedFieldType"
  },
  "frozen/optional-to-required": {
   "backward": {
    "error": "the reader gives up: outsideOfBuffer",
    "verdict": "error"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 IncompatibleFieldOptions: Node 'Product': field 'note' has incompatible options change\n  Shop: API major\n      [major] changed_field_requiredness Product.note\n==> required bump: major",
   "forward": {
    "error": "the reader gives up: outsideOfBuffer",
    "verdict": "error"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8 >> required"
   ],
   "newBytes": "0018c201000014200374656103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000014c2010000100374656103626f78",
   "oldValue": {
    "name": "tea",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "IncompatibleFieldOptions"
  },
  "frozen/remove": {
   "backward": {
    "error": "the reader gives up: outsideOfBuffer",
    "verdict": "error"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 RemovedField: Node 'Product': field 'note' was removed\n  Shop: API major\n      [major] removed_field Product.note\n==> required bump: major",
   "forward": {
    "error": "the reader gives up: outsideOfBuffer",
    "verdict": "error"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")"
   ],
   "newBytes": "0014c2010000100374656103626f78",
   "newValue": {
    "name": "tea",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000118c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "RemovedField"
  },
  "frozen/rename": {
   "backward": {
    "fields": [
     [
      "title",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "major",
   "check": "  Shop: API major\n      [major] removed_field Product.name\n      [major] added_field Product.title\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"title\" >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "000118c201000014200374656103626f78056c6f6f7365",
   "newValue": {
    "note": "loose",
    "price": 450,
    "title": "tea",
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000118c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": null
  },
  "frozen/required-to-optional": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      null
     ]
    ],
    "verdict": "wrong"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 RequiredToOptionalBreaksOldReaders: Node 'Product': required field 'price' was relaxed to optional \u2014 new writers may omit it, but old readers treat it as required-without-default and fail on its absence (forward break)\n  Shop: API major\n      [major] changed_field_requiredness Product.price\n==> required bump: major",
   "forward": {
    "error": "the reader gives up: outsideOfBuffer",
    "verdict": "error"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "00020814200374656103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000118c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "RequiredToOptionalBreaksOldReaders"
  },
  "packed/add-default": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 AddedDefaultBreaksOldReaders: Node 'Product': required field 'price' gained default int_val(0) \u2014 new writers elide the field when it equals the default, which old (default-less) readers cannot synthesize (forward break)\n  Shop: API minor\n      [minor] changed_field_default Product.price\n==> required bump: major",
   "forward": {
    "error": "the required field \"price\" is missing",
    "verdict": "error"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required >> int_val(0)",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "001101037465610503626f7807056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 0,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "0014010374656102c2030503626f7807056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "AddedDefaultBreaksOldReaders"
  },
  "packed/add-optional": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ],
     [
      "stock",
      null
     ]
    ],
    "verdict": "ok"
   },
   "bump": "minor",
   "check": "  Shop: API minor\n      [minor] added_field Product.stock\n==> required bump: minor",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8",
    "\"stock\" >> t.u32"
   ],
   "newBytes": "0016010374656102c2030503626f7807056c6f6f7365080c",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "stock": 12,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "0014010374656102c2030503626f7807056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": null
  },
  "packed/add-required": {
   "backward": {
    "error": "the required field \"currency\" is missing",
    "verdict": "error"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 NewFieldShouldNotBeRequired: Node 'Product': new field 'currency' is required but has no default value\n  Shop: API major\n      [major] added_field Product.currency\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8",
    "\"currency\" >> t.utf8 >> required"
   ],
   "newBytes": "0019010374656102c2030503626f7807056c6f6f73650903555344",
   "newValue": {
    "currency": "USD",
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "0014010374656102c2030503626f7807056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "NewFieldShouldNotBeRequired"
  },
  "packed/add-required-default": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ],
     [
      "currency",
      "EUR"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "minor",
   "check": "  Shop: API minor\n      [minor] added_field Product.currency\n==> required bump: minor",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8",
    "\"currency\" >> t.utf8 >> required >> string_val(\"EUR\")"
   ],
   "newBytes": "0019010374656102c2030503626f7807056c6f6f73650903555344",
   "newValue": {
    "currency": "USD",
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "0014010374656102c2030503626f7807056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": null
  },
  "packed/change-default": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "wrong"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 ChangedRequiredFieldDefault: Node 'Product': required field 'unit' changed its default from string_val('piece') to string_val('box') \u2014 old buffers that elided it (or predate it) would silently synthesize the new value on read\n  Shop: API minor\n      [minor] changed_field_default Product.unit\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "piece"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "wrong"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"box\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "000f010374656102c20307056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000f010374656102c20307056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "piece"
   },
   "quiet": false,
   "wire": "ChangedRequiredFieldDefault"
  },
  "packed/change-type": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 ChangedFieldType: Node 'Product': field 'price' changed type\n  Shop: API major\n      [major] changed_field_type Product.price\n==> required bump: major",
   "forward": {
    "error": "\"price\" is 5000000000, which does not fit the reader's 32-bit number",
    "verdict": "error"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u64 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "001701037465610280e497d0120503626f7807056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 5000000000,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "0014010374656102c2030503626f7807056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "ChangedFieldType"
  },
  "packed/deprecate-optional": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "none",
   "check": "==> required bump: none",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      null
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8 >> deprecated"
   ],
   "newBytes": "000d010374656102c2030503626f78",
   "newValue": {
    "name": "tea",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "0014010374656102c2030503626f7807056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": null
  },
  "packed/deprecate-required": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "minor",
   "check": "  Shop: API minor\n      [minor] changed_field_default Product.price\n==> required bump: minor",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      0
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required >> deprecated >> int_val(0)",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "0013010374656102000503626f7807056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 0,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "0014010374656102c2030503626f7807056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": null
  },
  "packed/insert": {
   "backward": {
    "error": "the reader gives up: outsideOfBuffer",
    "verdict": "error"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 ChangedFieldType: Node 'Product': field 'price' changed type\n  Shop: API minor\n      [minor] added_field Product.sku\n==> required bump: major",
   "forward": {
    "error": "the reader gives up: outsideOfBuffer",
    "verdict": "error"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"sku\"   >> t.utf8",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "001901037465610303542d3104c2030703626f7809056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "sku": "T-1",
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "0014010374656102c2030503626f7807056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "ChangedFieldType"
  },
  "packed/optional-to-required": {
   "backward": {
    "error": "the required field \"note\" is missing",
    "verdict": "error"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 IncompatibleFieldOptions: Node 'Product': field 'note' has incompatible options change\n  Shop: API major\n      [major] changed_field_requiredness Product.note\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8 >> required"
   ],
   "newBytes": "0014010374656102c2030503626f7807056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "000d010374656102c2030503626f78",
   "oldValue": {
    "name": "tea",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "IncompatibleFieldOptions"
  },
  "packed/remove": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 RemovedField: Node 'Product': field 'note' was removed\n  Shop: API major\n      [major] removed_field Product.note\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      null
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")"
   ],
   "newBytes": "000d010374656102c2030503626f78",
   "newValue": {
    "name": "tea",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "0014010374656102c2030503626f7807056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": true,
   "wire": "RemovedField"
  },
  "packed/rename": {
   "backward": {
    "fields": [
     [
      "title",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "major",
   "check": "  Shop: API major\n      [major] removed_field Product.name\n      [major] added_field Product.title\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"title\" >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "0014010374656102c2030503626f7807056c6f6f7365",
   "newValue": {
    "note": "loose",
    "price": 450,
    "title": "tea",
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "0014010374656102c2030503626f7807056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": null
  },
  "packed/required-to-optional": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 RequiredToOptionalBreaksOldReaders: Node 'Product': required field 'price' was relaxed to optional \u2014 new writers may omit it, but old readers treat it as required-without-default and fail on its absence (forward break)\n  Shop: API major\n      [major] changed_field_requiredness Product.price\n==> required bump: major",
   "forward": {
    "error": "the required field \"price\" is missing",
    "verdict": "error"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "001101037465610503626f7807056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "0014010374656102c2030503626f7807056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "RequiredToOptionalBreaksOldReaders"
  },
  "regular/add-default": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 AddedDefaultBreaksOldReaders: Node 'Product': required field 'price' gained default int_val(0) \u2014 new writers elide the field when it equals the default, which old (default-less) readers cannot synthesize (forward break)\n  Shop: API minor\n      [minor] changed_field_default Product.price\n==> required bump: major",
   "forward": {
    "error": "the required field \"price\" is missing",
    "verdict": "error"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required >> int_val(0)",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "140801000203090814200374656103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 0,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "1408010206070918c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "AddedDefaultBreaksOldReaders"
  },
  "regular/add-optional": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ],
     [
      "stock",
      null
     ]
    ],
    "verdict": "ok"
   },
   "bump": "minor",
   "check": "  Shop: API minor\n      [minor] added_field Product.stock\n==> required bump: minor",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8",
    "\"stock\" >> t.u32"
   ],
   "newBytes": "180a01020607080b28c201000024300c0000000374656103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "stock": 12,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "1408010206070918c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": null
  },
  "regular/add-required": {
   "backward": {
    "error": "the required field \"currency\" is missing",
    "verdict": "error"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 NewFieldShouldNotBeRequired: Node 'Product': new field 'currency' is required but has no default value\n  Shop: API major\n      [major] added_field Product.currency\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8",
    "\"currency\" >> t.utf8 >> required"
   ],
   "newBytes": "180a01020607080b1cc20100001824380374656103626f78056c6f6f736503555344",
   "newValue": {
    "currency": "USD",
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "1408010206070918c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "NewFieldShouldNotBeRequired"
  },
  "regular/add-required-default": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ],
     [
      "currency",
      "EUR"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "minor",
   "check": "  Shop: API minor\n      [minor] added_field Product.currency\n==> required bump: minor",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8",
    "\"currency\" >> t.utf8 >> required >> string_val(\"EUR\")"
   ],
   "newBytes": "180a01020607080b1cc20100001824380374656103626f78056c6f6f736503555344",
   "newValue": {
    "currency": "USD",
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "1408010206070918c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": null
  },
  "regular/change-default": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "wrong"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 ChangedRequiredFieldDefault: Node 'Product': required field 'unit' changed its default from string_val('piece') to string_val('box') \u2014 old buffers that elided it (or predate it) would silently synthesize the new value on read\n  Shop: API minor\n      [minor] changed_field_default Product.unit\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "piece"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "wrong"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"box\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "1408010200060914c20100001003746561056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "1408010200060914c20100001003746561056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "piece"
   },
   "quiet": false,
   "wire": "ChangedRequiredFieldDefault"
  },
  "regular/change-type": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      8359560603601207746
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "wrong"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 ChangedFieldType: Node 'Product': field 'price' changed type\n  Shop: API major\n      [major] changed_field_type Product.price\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      705032704
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "wrong"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u64 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "140801020a0b092800f2052a0100000014200374656103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 5000000000,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "1408010206070918c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "ChangedFieldType"
  },
  "regular/deprecate-optional": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "none",
   "check": "==> required bump: none",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      null
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8 >> deprecated"
   ],
   "newBytes": "1408010206000914c2010000100374656103626f78",
   "newValue": {
    "name": "tea",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "1408010206070918c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": null
  },
  "regular/deprecate-required": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "minor",
   "check": "  Shop: API minor\n      [minor] changed_field_default Product.price\n==> required bump: minor",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      0
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required >> deprecated >> int_val(0)",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "14080102060709180000000014200374656103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 0,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "1408010206070918c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": null
  },
  "regular/insert": {
   "backward": {
    "error": "the reader gives up: outsideOfBuffer",
    "verdict": "error"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 ChangedFieldType: Node 'Product': field 'price' changed type\n  Shop: API minor\n      [minor] added_field Product.sku\n==> required bump: major",
   "forward": {
    "error": "the reader gives up: outsideOfBuffer",
    "verdict": "error"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"sku\"   >> t.utf8",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "180a01020307080b1c28c201000024300374656103542d3103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "sku": "T-1",
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "1408010206070918c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "ChangedFieldType"
  },
  "regular/optional-to-required": {
   "backward": {
    "error": "the required field \"note\" is missing",
    "verdict": "error"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 IncompatibleFieldOptions: Node 'Product': field 'note' has incompatible options change\n  Shop: API major\n      [major] changed_field_requiredness Product.note\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8 >> required"
   ],
   "newBytes": "1408010206070918c201000014200374656103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "1408010206000914c2010000100374656103626f78",
   "oldValue": {
    "name": "tea",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "IncompatibleFieldOptions"
  },
  "regular/remove": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 RemovedField: Node 'Product': field 'note' was removed\n  Shop: API major\n      [major] removed_field Product.note\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      null
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")"
   ],
   "newBytes": "10060102060714c2010000100374656103626f78",
   "newValue": {
    "name": "tea",
    "price": 450,
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "1408010206070918c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": true,
   "wire": "RemovedField"
  },
  "regular/rename": {
   "backward": {
    "fields": [
     [
      "title",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "major",
   "check": "  Shop: API major\n      [major] removed_field Product.name\n      [major] added_field Product.title\n==> required bump: major",
   "forward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "new": [
    "\"title\" >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "1408010206070918c201000014200374656103626f78056c6f6f7365",
   "newValue": {
    "note": "loose",
    "price": 450,
    "title": "tea",
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "1408010206070918c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": null
  },
  "regular/required-to-optional": {
   "backward": {
    "fields": [
     [
      "name",
      "tea"
     ],
     [
      "price",
      450
     ],
     [
      "unit",
      "box"
     ],
     [
      "note",
      "loose"
     ]
    ],
    "verdict": "ok"
   },
   "bump": "major",
   "check": "  Shop: WIRE BREAK \u2014 RequiredToOptionalBreaksOldReaders: Node 'Product': required field 'price' was relaxed to optional \u2014 new writers may omit it, but old readers treat it as required-without-default and fail on its absence (forward break)\n  Shop: API major\n      [major] changed_field_requiredness Product.price\n==> required bump: major",
   "forward": {
    "error": "the required field \"price\" is missing",
    "verdict": "error"
   },
   "new": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "newBytes": "140801000203090814200374656103626f78056c6f6f7365",
   "newValue": {
    "name": "tea",
    "note": "loose",
    "unit": "box"
   },
   "old": [
    "\"name\"  >> t.utf8 >> required",
    "\"price\" >> t.u32 >> required",
    "\"unit\"  >> t.utf8 >> required >> string_val(\"piece\")",
    "\"note\"  >> t.utf8"
   ],
   "oldBytes": "1408010206070918c201000014200374656103626f78056c6f6f7365",
   "oldValue": {
    "name": "tea",
    "note": "loose",
    "price": 450,
    "unit": "box"
   },
   "quiet": false,
   "wire": "RequiredToOptionalBreaksOldReaders"
  }
 },
 "layouts": [
  "regular",
  "packed",
  "frozen"
 ],
 "paintBefore": "00050103736b79",
 "paints": {
  "black/0.5": "000f0103736b790304000000ff04060038",
  "black/1.0": "000b0103736b790304000000ff",
  "red/0.5": "000f0103736b790304c81e1eff04060038",
  "red/1.0": "000b0103736b790304c81e1eff",
  "white/0.5": "000f0103736b790304ffffffff04060038",
  "white/1.0": "000b0103736b790304ffffffff"
 },
 "receipt": {
  "library": {
   "graphs": {
    "Shop": {
     "header": null,
     "imports": [],
     "name": "Shop",
     "node_types": [
      {
       "fields": [
        {
         "alignment": null,
         "capacity": null,
         "default": null,
         "index": null,
         "name": "name",
         "options": 1,
         "timestamp": null,
         "type": {
          "kind": "utf8"
         }
        },
        {
         "alignment": null,
         "capacity": null,
         "default": null,
         "index": null,
         "name": "price",
         "options": 1,
         "timestamp": null,
         "type": {
          "kind": "u32"
         }
        },
        {
         "alignment": null,
         "capacity": null,
         "default": {
          "kind": "string",
          "payload": "piece"
         },
         "index": null,
         "name": "unit",
         "options": 1,
         "timestamp": null,
         "type": {
          "kind": "utf8"
         }
        },
        {
         "alignment": null,
         "capacity": null,
         "default": null,
         "index": null,
         "name": "note",
         "options": 0,
         "timestamp": null,
         "type": {
          "kind": "utf8"
         }
        }
       ],
       "frozen": false,
       "kind": "node",
       "name": "Product",
       "packed": true,
       "prefabs": {}
      }
     ],
     "root_type": {
      "kind": "ref",
      "ref": "Product"
     }
    }
   },
   "ir_version": 1,
   "name": "Shop",
   "schemas": [
    {
     "kind": "graph",
     "name": "Shop"
    }
   ],
   "shared_buffers": {},
   "sinks": {},
   "wire_format_version": 1
  },
  "library_hash": "sha256:cdb53752750b0f9ba591e8f98bcb1f6995a39f4ecf9796c1ec8cae2a56e58aa9",
  "outputs": {},
  "provenance": {
   "command": "dagr build",
   "generated_at": "2026-12-04T09:00:00Z",
   "host": null,
   "tool_version": "dagr 2026.11.9"
  },
  "receipt_version": 1,
  "targets": []
 }
};
