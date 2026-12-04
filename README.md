# dagr-guide

A guide to binary formats and to [Dagr](https://codeberg.org/mzaks/dagr), with interactive
panels. Plain HTML, CSS and JavaScript in `docs/`, served as it is by GitHub Pages (source:
the `docs` folder of `main`). No build step for the pages themselves.

    python3 -m http.server -d docs      # then open http://localhost:8000

## Where the bytes come from

- Chapters on foundations (`numbers.html`) compute their bytes in the browser. The encoders
  are in `docs/guide.js` (`Enc`) and agree with Dagr's Python writer.
- `records.html` writes one record as JSON, CBOR, Protocol Buffers and FlatBuffers in the
  browser (`docs/formats.js`). `node tools/check_formats.js` compares those bytes with
  `flatc`, `protoc` and `cbor2` (set `PYTHON` to an interpreter that has cbor2).
- `packed.html` writes one message as a Dagr packed node and as Protocol Buffers in the
  browser (`docs/packed.js`, a port of the reference writer's packed stores for five field
  types). `python3 tools/check_packed.py` compares it with the reference writer and `protoc`.
- `tables.html` adds Cap'n Proto and Dagr's regular node (`docs/tables.js`), checked by
  `python3 tools/check_tables.py` against `capnp` and the reference writer. Its second panel
  shows sizes measured by `python3 tools/build_tables.py` (flatc, capnp, the reference writer).
- `values.html` writes any JSON value as CBOR and as a Dagr graph of a seven-variant union
  (`docs/values.js`, schema in `tools/value_schema.py`). `python3 tools/check_values.py`
  compares it with the reference writer, and with `cbor2` when the interpreter has it.
- `token.html` builds a JSON Web Token and a Dagr token with its signature in a header
  (`docs/token.js`, with its own SHA-256 and HMAC; schema in `tools/token_schema.py`), and runs a
  verifier. `python3 tools/check_token.py` compares the bytes with Python's `hmac` and the
  reference writer, and checks that the verifier refuses every damaged token.
- `sink.html` writes and reads a DataSink stream, plain and doubly linked (`docs/sink.js`,
  schema in `tools/events_schema.py`). `python3 tools/check_sink.py` compares the bytes and
  both readers with the reference implementation, every truncation included.
- `attest.html` writes a DataSink that carries signed checkpoints and a seal, and verifies it
  (`docs/attest.js`, over `token.js`'s SHA-256 and HMAC; the schema is Dagr's
  `examples/audit_log/schema.py`). `python3 tools/check_attest.py` compares the streams and the
  verifier's verdicts with that example's Python reference: records deleted, swapped, repeated,
  every truncation, single bytes changed.
- `align.html` writes a regular node whose list of floats is asked onto a boundary
  (`docs/align.js`, schema in `tools/sensor_schema.py`). `python3 tools/check_align.py` compares
  it with the reference writer for every boundary, with and without bytes in front.
- `kinds.html` (enums and unions) and `lists.html` (lists, lists with gaps, lists of unions)
  share `docs/kinds.js`; `python3 tools/check_kinds.py` compares every kind of list and the
  recursive `Expr` union with the reference writer (schema `tools/kinds_schema.py`).
- The floats panel of `numbers.html` uses `docs/floats.js`, Dagr's packed float forms;
  `python3 tools/check_floats.py` compares them with the reference writer (schema
  `tools/floats_schema.py`).
- `shared.html` changes a SharedBuffer region in place (`docs/shared.js`). Field positions come
  from Dagr's own layout via `python3 tools/build_shared.py` (schema `tools/status_schema.py`);
  `python3 tools/check_shared.py` reads the page's bytes back with Dagr's reference reader. Its
  second panel is a hand-stepped simulation of a seqlock, not generated code.
- `evolve.html` shows what schema changes do. It computes nothing: `python3 tools/build_evolve.py`
  writes `docs/data/evolve.js` from Dagr's reference writer and reader and the code behind
  `dagr check` (schemas in `tools/evolve_schema.py`), and asserts that the readings and the
  verdicts agree. It needs a Dagr checkout from 2026-12-04 or later (the reference reader's
  handling of other schema versions). `--check` says whether the committed file is still what Dagr gives.
- `compress.html` shows measured sizes: `python3 tools/build_compress.py` (Python 3.14+, for
  zstd) writes `docs/data/compress.js` from the commit log of the Dagr checkout up to a pinned
  commit, as JSON Lines and as a Dagr sink, whole, per record, with dictionaries and in blocks.
  Its first panel is a small matcher in the page, an illustration with no gate.
- `perf.html` measures in the reader's browser: `python3 tools/build_perf.py` runs `dagr build` on
  `tools/perf_schema.py`, bundles the generated TypeScript, Dagr's TypeScript runtime and
  `tools/perf_entry.ts` into `docs/data/perf.js` (esbuild from the Dagr checkout's
  `targets/typescript/node_modules`), and checks in node that its bytes are the reference writer's
  and that every task gives the same answer both ways. It needs a Dagr checkout whose TypeScript
  reader has `{f}At(i)` for node arrays (2026-12-04 or later). The factors in its second panel are copied
  by hand from the benchmarks it links to.
- `built.html` shows figures from Dagr's commit history: `python3 tools/build_history.py`
  writes `docs/data/history.js` (dates, commit subjects, model names in co-author lines,
  line counts; no author names or addresses), up to the same pinned commit.
- `tools.html` shows the real output of Dagr's tools: `python3 tools/build_tools.py` runs
  `dagr build / verify / explain / graph-explorer / sink-explorer / fuzz / git-tools` on
  `tools/tools_schema.py`, writes `docs/data/tools.js` and copies the generated explorer pages
  and sample files to `docs/demo/`. It needs a Rust toolchain. All four take `--check`.
- `why.html` (chapter 1) has two illustrative panels and no gate: they show ideas, not a format.
- From `flavours.html` on, the bytes on a page are written by Dagr's reference writer and
  explained by `dagr explain`. `tools/build_flavours.py` produces `docs/data/flavours.js`
  from `tools/team_schema.py`; the result is committed, so readers and Pages need neither
  Dagr nor cargo.

      python3 tools/build_flavours.py --dagr ~/dev/RethinkingDagr
      python3 tools/build_graphs.py --dagr ~/dev/RethinkingDagr     # graphs.html: docs/data/graphs.js

## Adding a chapter

Add the file to `docs/`, and its name to `CHAPTERS` in `docs/guide.js`: the list at the foot
of every page is drawn from there.
