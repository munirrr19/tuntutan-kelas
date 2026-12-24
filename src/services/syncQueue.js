import { state } from '../state/store.js';
import { tarikhTeks } from '../utils/dateTime.js';
import { api, token } from './api.js';
import { kemasCacheDariState } from './cache.js';
import { kemasSync, mesej } from '../components/toast.js';

export const gilir = () => JSON.parse(localStorage.getItem('gilir') || '[]');

// Rekod yang masih menunggu dihantar; yang ditolak pelayan kekal dalam gilir dengan medan "gagal"
export const menunggu = () => gilir().filter(x => !x.gagal);

export function setGilir(q) {
  localStorage.setItem('gilir', JSON.stringify(q));
  kemasSync();
}

export async function hantar(onChange) {
  if (state.menghantar || !token()) return;
  state.menghantar = true;
  kemasSync();
  let berubah = false;
  try {
    for (let r; (r = menunggu()[0]);) {
      const sama = x => JSON.stringify(x) === JSON.stringify(r);
      try {
        await api({ action: 'simpan', entri: r });
        setGilir(gilir().filter(x => !sama(x)));
      } catch (err) {
        // Akaun ditangguhkan: simpan rekod dalam gilir
        if (err.kod === 'akaun') return mesej(err.message, true);
        // Gangguan rangkaian atau pelayan: cuba semula, rekod tidak sekali-kali dibuang
        if (err.kod !== 'tolak') {
          mesej(`${menunggu().length} rekod belum dihantar. ${err.message} Akan dicuba semula.`, false, true);
          clearTimeout(hantar.t);
          hantar.t = setTimeout(() => hantar(onChange), 30000);
          return;
        }
        // Jika rekod diubah semasa penghantaran, versi baharu tidak sepadan dan akan dihantar pula
        if (gilir().some(sama)) {
          const gagal = { ...r, gagal: err.message };
          setGilir(gilir().map(x => (sama(x) ? gagal : x)));
          state.entri = state.entri.map(x => (x.id === r.id ? { ...x, gagal: err.message } : x));
          kemasCacheDariState();
          mesej(`Rekod ${tarikhTeks(r.tarikh)} gagal dihantar: ${err.message}`, true);
        }
      }
      berubah = true;
    }
  } finally {
    state.menghantar = false;
    kemasSync();
    if (berubah && onChange) onChange();
  }
}
