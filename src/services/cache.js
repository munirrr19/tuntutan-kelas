import { state } from '../state/store.js';
import { token } from './api.js';

export function bacaCache(tahun) {
  try {
    const c = JSON.parse(localStorage.getItem('cache_' + tahun) || 'null');
    return c && c.token === token() ? c.d : null;
  } catch {
    return null;
  }
}

export function tulisCache(tahun, d) {
  try {
    localStorage.setItem('cache_' + tahun, JSON.stringify({ token: token(), d }));
  } catch {}
}

/**
 * Segerakkan cache tahun semasa selepas mutasi tempatan supaya muat semula tidak memaparkan data lama.
 */
export function kemasCacheDariState() {
  if (!token() || !state.guru.id) return;
  const { guru, intensif, entri, semuaGuru, selesai, jadual, lain, ttd, lantikan, syahadah, kadarJuzuk, kadarJuzukLuar } = state;
  tulisCache(state.tahunDimuat, {
    ok: true, guru, kadar: state.kadarSejam, intensif, entri, semuaGuru, selesai, jadual, lain, ttd, lantikan, syahadah, kadarJuzuk, kadarJuzukLuar,
  });
}

/**
 * Buang semua data akaun pada peranti ini (log keluar).
 */
export function padamDataAkaun() {
  Object.keys(localStorage)
    .filter(k => k.startsWith('cache_') || ['token', 'gilir', 'tingkatanAkhir', 'tingkatanKerap', 'mulaAkhir', 'tempohAkhir', 'jenisAkhir', 'subjekKerap'].includes(k))
    .forEach(k => localStorage.removeItem(k));
}
