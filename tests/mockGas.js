// Tiruan ringkas Apps Script supaya backend/Code.gs boleh diuji dan dijalankan secara tempatan.
import { createHmac, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function helai() {
  const d = [];
  const julat = (r, c, nr = 1, nc = 1) => ({
    getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => d[r - 1 + i]?.[c - 1 + j] ?? '')),
    setValues(v) {
      v.forEach((baris, i) => baris.forEach((x, j) => {
        while (d.length < r + i) d.push([]);
        d[r - 1 + i][c - 1 + j] = x;
      }));
      return this;
    },
    setValue(x) { return this.setValues([[x]]); },
    setNumberFormat() { return this; },
  });
  const lebar = () => Math.max(1, ...d.map(b => b.length));
  return {
    d,
    getRange(a, c, nr, nc) {
      if (typeof a !== 'string') return julat(a, c, nr, nc);
      return {
        setNumberFormat() { return this; },
        getValues: () => d.map(b => [b[0] ?? '']),
        createTextFinder: teks => ({
          matchEntireCell() { return this; },
          findNext() {
            const i = d.findIndex(b => String(b[0]) === teks);
            return i < 0 ? null : { getRow: () => i + 1 };
          },
        }),
      };
    },
    getDataRange: () => julat(1, 1, Math.max(1, d.length), lebar()),
    getLastRow: () => d.length,
    getMaxRows: () => 1000,
    getMaxColumns: () => 26,
    insertColumnsAfter() {},
    appendRow(b) { d.push([...b]); },
    deleteRow(n) { d.splice(n - 1, 1); },
  };
}

export function muatBackend() {
  const helaian = {};
  const prop = {};
  const cache = {};
  const ss = {
    getSheetByName: n => helaian[n] || null,
    insertSheet: n => (helaian[n] = helai()),
  };
  const konteks = vm.createContext({
    SpreadsheetApp: { getActive: () => ss },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: k => prop[k] ?? null,
      setProperty: (k, v) => { prop[k] = v; },
      deleteProperty: k => { delete prop[k]; },
    }) },
    CacheService: { getScriptCache: () => ({
      get: k => cache[k] ?? null,
      put: (k, v) => { cache[k] = v; },
      remove: k => { delete cache[k]; },
    }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: {}, createTextOutput: t => ({ teks: t, setMimeType() { return this; } }) },
    Utilities: {
      getUuid: randomUUID,
      computeHmacSha256Signature: (v, k) => createHmac('sha256', k).update(v).digest(),
      base64Encode: b => Buffer.from(b).toString('base64'),
      formatDate: (tarikh, zon, format) => {
        const s = tarikh.toLocaleString('sv', { timeZone: zon });
        return format === 'yyyy' ? s.slice(0, 4) : format === 'yyyy-MM' ? s.slice(0, 7)
          : format === 'yyyy-MM-dd' ? s.slice(0, 10) : s.slice(0, 16);
      },
    },
  });
  vm.runInContext(readFileSync(new URL('../backend/Code.gs', import.meta.url), 'utf8'), konteks);
  konteks.setup();
  return {
    helaian,
    cache,
    get: parameter => JSON.parse(konteks.doGet({ parameter }).teks),
    post: badan => JSON.parse(konteks.doPost({ postData: { contents: JSON.stringify(badan) } }).teks),
    // Tambah admin utama seperti yang dibuat secara manual dalam Sheet
    tambahAdmin(nama = 'Admin Ujian') {
      helaian.Guru.appendRow(['admin001', nama, '800101015555', '0110000001', 'token-admin', 'ya', '', 'quran,tambahan', 'sah', '']);
      return 'token-admin';
    },
  };
}
