import { state } from '../state/store.js';
import { $ } from '../utils/format.js';

export function mesej(teks, ralat = false, amaran = false) {
  const m = $('mesej');
  $('mesejTeks').textContent = teks;
  m.classList.toggle('err', ralat);
  m.classList.toggle('amaran', amaran);
  m.setAttribute('role', ralat ? 'alert' : 'status');
  m.style.display = 'flex';
  clearTimeout(mesej.t);
  if (!ralat) mesej.t = setTimeout(() => { m.style.display = 'none'; }, 2600);
}

export async function salinPautan(pautan, berjaya) {
  try {
    await navigator.clipboard.writeText(pautan);
    mesej(berjaya);
  } catch {
    prompt('Salin pautan ini:', pautan);
  }
}

export function initToast() {
  $('mesejTutup').onclick = () => { $('mesej').style.display = 'none'; };
}

export function kemasSync() {
  const pill = $('syncPill');
  const semua = JSON.parse(localStorage.getItem('gilir') || '[]');
  const gagal = semua.filter(x => x.gagal).length;
  const q = semua.length - gagal;
  pill.className = 'sync-pill' + (!navigator.onLine || gagal ? ' offline' : (state.menghantar || q || state.menyegar) ? ' sibuk' : '');
  $('syncTeks').textContent = !navigator.onLine
    ? `Luar talian${q ? ` (${q})` : ''}`
    : state.menghantar
      ? `Menghantar (${q || 1})`
      : q
        ? `${q} belum dihantar`
        : gagal
          ? `Gagal dihantar (${gagal})`
          : state.menyegar
            ? 'Menyegerakkan...'
            : 'Disegerakkan';
  // Teks kelihatan hanya apabila guru perlu tahu; keadaan biasa kekal titik sahaja
  $('syncTeks').classList.toggle('sr-only', navigator.onLine && !gagal && (state.menghantar || !q));
  pill.title = $('syncTeks').textContent;
}
