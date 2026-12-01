import { state } from '../state/store.js';
import { $ } from '../utils/format.js';

export function mesej(teks, ralat = false) {
  const m = $('mesej');
  $('mesejTeks').textContent = teks;
  m.classList.toggle('err', ralat);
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
    ? 'Luar talian'
    : (state.menghantar || q)
      ? `Menghantar (${q || 1})`
      : gagal
        ? `Gagal dihantar (${gagal})`
        : state.menyegar
        ? 'Menyegerakkan...'
        : 'Disegerakkan';
  pill.title = $('syncTeks').textContent;
}
