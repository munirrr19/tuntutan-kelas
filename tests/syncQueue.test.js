import test from 'node:test';
import assert from 'node:assert/strict';

const simpanan = { token: 't' };
const elemen = { classList: { toggle() {} }, setAttribute() {}, style: {} };
globalThis.localStorage = { getItem: k => simpanan[k] ?? null, setItem: (k, v) => { simpanan[k] = String(v); }, removeItem: k => { delete simpanan[k]; } };
globalThis.document = { getElementById: () => elemen };
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
const jawapan = [];
globalThis.fetch = async () => ({ json: async () => jawapan.shift() });

const { gilir, hantar, menunggu, setGilir } = await import('../src/services/syncQueue.js');

test('gilir: rekod ditolak ditanda gagal, ralat pelayan lain disimpan, tiada yang dibuang', async () => {
  const r = id => ({ id, tarikh: '2026-12-01', jenis: 'quran' });
  setGilir([r('a'), r('b'), r('c')]);
  jawapan.push({ ok: false, ralat: 'Bulan dikunci', kod: 'tolak' }, { ok: true }, { ok: false, ralat: 'Service Spreadsheets failed' });
  await hantar();
  clearTimeout(hantar.t);
  clearTimeout((await import('../src/components/toast.js')).mesej.t);
  assert.deepEqual(gilir().map(x => [x.id, x.gagal]), [['a', 'Bulan dikunci'], ['c', undefined]]);
  assert.deepEqual(menunggu().map(x => x.id), ['c']);
});
