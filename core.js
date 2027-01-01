/* CSV Diff Local: standalone local comparison, no network or dependencies. */
(function (root) {
  "use strict";
  function parse(text, delimiter = ",") {
    if (![",", ";", "\t"].includes(delimiter)) throw Error("Unsupported delimiter");
    text = text.replace(/^\uFEFF/, "");
    const rows = [];
    let row = [], cell = "", state = "start", rowStarted = false;
    const finishCell = () => { row.push(cell); cell = ""; state = "start"; };
    const finishRow = () => { finishCell(); rows.push(row); row = []; rowStarted = false; };
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (state === "quoted") {
        if (c === '"') {
          if (text[i + 1] === '"') { cell += '"'; i++; }
          else state = "closed";
        } else cell += c;
        continue;
      }
      if (c === delimiter) { finishCell(); rowStarted = true; continue; }
      if (c === "\r" || c === "\n") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        if (rowStarted || cell.length || row.length || state !== "start") finishRow();
        continue;
      }
      if (state === "closed") throw Error("Unexpected text after closing quote at record " + (rows.length + 1));
      if (c === '"') {
        if (state !== "start") throw Error("Unexpected quote at record " + (rows.length + 1));
        state = "quoted"; rowStarted = true;
      } else { cell += c; state = "plain"; rowStarted = true; }
    }
    if (state === "quoted") throw Error("Unclosed quoted field at record " + (rows.length + 1));
    if (rowStarted || row.length || cell.length || state !== "start") finishRow();
    if (!rows.length) throw Error("Missing CSV header");
    const headers = rows.shift();
    if (headers.some(x => !x.trim())) throw Error("Empty column name");
    if (new Set(headers).size !== headers.length) throw Error("Duplicate column name");
    const data = rows.map((r, i) => {
      if (r.length !== headers.length) throw Error("Record " + (i + 2) + ": expected " + headers.length + " values, found " + r.length);
      return {record: i + 2, values: Object.fromEntries(headers.map((h,j) => [h,r[j]]))};
    });
    return {headers, rows:data};
  }
  function reconcile(before, after, keys) {
    if (!keys.length || new Set(keys).size !== keys.length) throw Error("Choose one or more distinct key columns");
    if (keys.some(k => !before.headers.includes(k) || !after.headers.includes(k))) throw Error("Key columns must exist in both files");
    const common = before.headers.filter(h => after.headers.includes(h) && !keys.includes(h));
    function index(rows) {
      const groups = new Map(), missing = [];
      for (const r of rows) {
        const key = keys.map(k => r.values[k]);
        if (key.some(k => k === "")) { missing.push(r); continue; }
        const token = JSON.stringify(key);
        if (!groups.has(token)) groups.set(token, []);
        groups.get(token).push(r);
      }
      return {groups, missing};
    }
    const a = index(before.rows), b = index(after.rows);
    const result = {keyColumns: keys.slice(), schema:{removed:before.headers.filter(h=>!after.headers.includes(h)),added:after.headers.filter(h=>!before.headers.includes(h)),compared:common}, added:[],removed:[],changed:[],duplicateKeys:[],missingKeys:{before:a.missing,after:b.missing},unchanged:0};
    for (const token of new Set([...a.groups.keys(), ...b.groups.keys()])) {
      const x = a.groups.get(token) || [], y = b.groups.get(token) || [], key = JSON.parse(token);
      if (x.length > 1 || y.length > 1) { result.duplicateKeys.push({key,before:x,after:y}); continue; }
      if (!x.length) { result.added.push({key,after:y[0]}); continue; }
      if (!y.length) { result.removed.push({key,before:x[0]}); continue; }
      const fields = common.filter(h=>x[0].values[h]!==y[0].values[h]).map(h=>({column:h,before:x[0].values[h],after:y[0].values[h]}));
      if (fields.length) result.changed.push({key,beforeRecord:x[0].record,afterRecord:y[0].record,fields});
      else result.unchanged++;
    }
    result.summary = {
      beforeRows:before.rows.length, afterRows:after.rows.length,
      unchanged:result.unchanged, added:result.added.length, removed:result.removed.length,
      changed:result.changed.length, duplicateKeyGroups:result.duplicateKeys.length,
      duplicateBeforeRows:result.duplicateKeys.reduce((n,r)=>n+r.before.length,0),
      duplicateAfterRows:result.duplicateKeys.reduce((n,r)=>n+r.after.length,0),
      missingBefore:result.missingKeys.before.length, missingAfter:result.missingKeys.after.length
    };
    return result;
  }
  const api = {parse,reconcile};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CsvDiff = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
