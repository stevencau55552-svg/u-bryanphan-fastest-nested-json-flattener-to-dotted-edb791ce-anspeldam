# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/stevencau55552-svg/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce-anspeldam/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/stevencau55552-svg/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce-anspeldam/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Bounty: https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce

Entry for the make.fun bounty `u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce`.

## Run

`node main.ts` (Node.js 22, standard library only). It reads the single
`<id>.in` file from `$MAKEFUN_INPUT_DIR` (default `/input`) and writes
`<id>.out` to `$MAKEFUN_OUTPUT_DIR` (default `/output`): a JSON array of
objects flattened into a dotted-column CSV table, byte-for-byte per the
brief (default JS sort of column names, LF line ends, quoting only where a
field holds a comma, quote, LF or CR).

## Approach

- One `JSON.parse`, then a single walk over the rows.
- A trie of key paths: each distinct path is resolved once, so no dotted
  name string is built per cell. Columns are keyed by dotted name, so a
  dotted key and the same nested path share one column; a path that only
  ever holds objects names no column.
- Cells are stored flat as (column, text) pairs per row. Strings are
  quote-checked with one regex; array cells use `JSON.stringify` with
  shape checks that skip scans the array's form already settles.
- Emission is hybrid: dense rows use an array join, sparse rows
  insertion-sort their few touched columns and join cells with cached
  comma runs for the empty spans.
