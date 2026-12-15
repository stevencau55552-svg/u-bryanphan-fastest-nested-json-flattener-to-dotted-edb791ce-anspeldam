import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const NEED_QUOTE = /[",\n\r]/;

function esc(s) {
  if (!NEED_QUOTE.test(s)) return s;
  return '"' + (s.indexOf('"') < 0 ? s : s.replaceAll('"', '""')) + '"';
}

// CSV cell for an array value: JSON.stringify text, quoted exactly when it
// holds a comma or a quote (it never holds a literal LF or CR). The shape
// checks skip scans that the array's form already settles.
function arrayCell(a) {
  const s = JSON.stringify(a);
  const len = a.length;
  if (len >= 2) {
    // A separator comma is certain; only quotes are in doubt.
    return s.indexOf('"') < 0 ? '"' + s + '"' : '"' + s.replaceAll('"', '""') + '"';
  }
  if (len === 0) return s;
  const e = a[0];
  if (e === null || typeof e === 'number' || typeof e === 'boolean') return s;
  if (s.indexOf('"') >= 0) return '"' + s.replaceAll('"', '""') + '"';
  return s.indexOf(',') >= 0 ? '"' + s + '"' : s;
}

function solve(text) {
  const rows = JSON.parse(text);
  // Trie of key paths. Node 0 is the root. kids[i] maps a key to a child
  // node id (created lazily, only for paths that hold objects), name[i] is
  // the dotted column name of the path, col[i] is the column index once the
  // path is first used as a leaf (-1 until then, so a path that only ever
  // holds objects names no column). Columns are keyed by dotted name, so a
  // dotted key and the same nested path share one column.
  const kids = [null];
  const name = [''];
  const col = [-1];
  const names = []; // column names in discovery order
  const colOfName = Object.create(null); // dotted name -> column index
  const flat = []; // per row: col, cell, col, cell, ...
  const rowStart = [0];

  function walk(obj, node) {
    let k = kids[node];
    if (k === null) k = kids[node] = Object.create(null);
    for (const key in obj) {
      let child = k[key];
      if (child === undefined) {
        child = kids.length;
        k[key] = child;
        kids.push(null);
        name.push(node === 0 ? key : name[node] + '.' + key);
        col.push(-1);
      }
      const v = obj[key];
      let cell;
      if (v === null) {
        cell = '';
      } else {
        const t = typeof v;
        if (t === 'object') {
          if (!Array.isArray(v)) { walk(v, child); continue; }
          cell = arrayCell(v);
        } else if (t === 'string') {
          cell = esc(v);
        } else if (t === 'number') {
          cell = v.toString();
        } else {
          cell = v ? 'true' : 'false';
        }
      }
      let c = col[child];
      if (c < 0) {
        const nm = name[child];
        c = colOfName[nm];
        if (c === undefined) {
          c = names.length;
          colOfName[nm] = c;
          names.push(nm);
        }
        col[child] = c;
      }
      flat.push(c, cell);
    }
  }

  for (let i = 0; i < rows.length; i++) {
    walk(rows[i], 0);
    rowStart.push(flat.length);
  }

  const ncols = names.length;
  names.sort(); // default UTF-16 order, as the brief's sort means
  const remap = new Int32Array(ncols);
  for (let i = 0; i < ncols; i++) remap[colOfName[names[i]]] = i;

  const parts = new Array(rows.length + 1);
  const header = new Array(ncols);
  for (let i = 0; i < ncols; i++) header[i] = esc(names[i]);
  parts[0] = header.join(',') + '\n';

  const dense = new Array(ncols).fill('');
  const touched = [];
  const gapCache = []; // gapCache[g] = ',' repeated g times, built on demand
  for (let r = 0; r < rows.length; r++) {
    const start = rowStart[r];
    const end = rowStart[r + 1];
    const k = (end - start) >> 1;
    if (k * 3 < ncols) {
      // Sparse row: place cells, insertion-sort the touched columns (few),
      // then join the cells with cached comma runs for the empty spans.
      for (let j = start; j < end; j += 2) {
        const c = remap[flat[j]];
        dense[c] = flat[j + 1];
        let i = touched.length;
        while (i > 0 && touched[i - 1] > c) { touched[i] = touched[i - 1]; i--; }
        touched[i] = c;
      }
      let s = '';
      let prev = 0;
      for (let i = 0; i < touched.length; i++) {
        const c = touched[i];
        const g = c - prev;
        s += (gapCache[g] ??= ','.repeat(g)) + dense[c];
        prev = c;
        dense[c] = '';
      }
      const g = ncols - 1 - prev;
      // k can be 0 here (empty row, wide table): prev is still 0 and the
      // row is ncols - 1 commas, which the formula above also gives when
      // the loop ran; with no cells at all it gives the same count.
      parts[r + 1] = s + (gapCache[g] ??= ','.repeat(g)) + '\n';
      touched.length = 0;
    } else {
      for (let j = start; j < end; j += 2) {
        const c = remap[flat[j]];
        dense[c] = flat[j + 1];
        touched.push(c);
      }
      parts[r + 1] = dense.join(',') + '\n';
      for (let j = 0; j < touched.length; j++) dense[touched[j]] = '';
      touched.length = 0;
    }
  }
  return parts.join('');
}

//IO
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const files = readdirSync(inDir);
let id = '';
for (let i = 0; i < files.length; i++) {
  if (files[i].endsWith('.in')) { id = files[i].slice(0, -3); break; }
}
writeFileSync(outDir + '/' + id + '.out', solve(readFileSync(inDir + '/' + id + '.in', 'utf8')));
