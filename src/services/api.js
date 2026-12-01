import { API } from '../config/appConfig.js';
import { state } from '../state/store.js';

export const token = () => localStorage.getItem('token') || '';

/**
 * Baca token daripada URL fragment (#k=...) sekali semasa mula dan bersihkan URL.
 */
export function initTokenDariHash() {
  const tokenDariHash = new URLSearchParams(location.hash.slice(1)).get('k');
  if (!tokenDariHash) return;
  if (tokenDariHash !== token()) {
    // Rekod belum dihantar dihantar guna token semasa; jangan tukar akaun selagi ada
    if (JSON.parse(localStorage.getItem('gilir') || '[]').length) {
      alert('Ada rekod belum dihantar untuk akaun semasa. Tunggu sehingga dihantar (atau buang di tab Senarai), kemudian buka pautan itu semula.');
    } else if (!token() || confirm('Tukar ke akaun lain?')) {
      localStorage.setItem('token', tokenDariHash);
    }
  }
  history.replaceState(null, '', location.pathname + location.search);
}

async function minta(url, pilihan) {
  let data;
  try {
    if (!API) throw new Error();
    data = await (await fetch(url, pilihan)).json();
  } catch {
    throw new Error(navigator.onLine ? 'Pelayan tidak dapat dihubungi. Cuba lagi.' : 'Tiada sambungan internet. Cuba lagi.');
  }
  if (!data.ok) throw Object.assign(new Error(data.ralat || 'Ralat pelayan'), { pelayan: true, kod: data.kod });
  return data;
}

// Tanpa token: daftar dan log masuk
export const apiAwam = body => minta(API, { method: 'POST', body: JSON.stringify(body) });

export async function api(body) {
  if (!token()) throw new Error('Sila log masuk dahulu');
  return body
    ? minta(API, { method: 'POST', body: JSON.stringify({ ...body, token: token() }) })
    : minta(`${API}?token=${encodeURIComponent(token())}&tahun=${state.tahunDimuat}`);
}
