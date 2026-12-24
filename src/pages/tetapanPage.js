import { state } from '../state/store.js';
import { $ } from '../utils/format.js';
import { api, token } from '../services/api.js';
import { kemasCacheDariState } from '../services/cache.js';
import { mesej, salinPautan } from '../components/toast.js';
import { bacaPeranan, bacaPin, bacaProfil, isiPeranan } from './akaunPage.js';

// Kad yang sudah lengkap dikunci sehingga guru tekan Ubah
function kunciKad(id, terkunci) {
  const kad = $(id);
  kad.querySelectorAll('input, [type=submit]').forEach(el => { el.disabled = terkunci; });
  kad.querySelector('[type=submit]').hidden = terkunci;
  kad.querySelector('[data-buka-kad]').hidden = !terkunci;
}

export function isiTetapan() {
  const g = state.guru;
  // Kad yang sedang diubah tidak ditimpa apabila data dimuat semula
  if (!$('fTetapan').dataset.ubah) {
    $('tNama').value = g.nama || '';
    $('tKp').value = g.kp || '';
    $('tTel').value = g.telefon || '';
    kunciKad('fTetapan', !!(g.nama && g.kp && g.telefon));
  }
  if (!$('fPeranan').dataset.ubah) {
    isiPeranan('tetapanPeranan', g.peranan);
    kunciKad('fPeranan', !!g.peranan?.length);
  }
}

export function initTetapanPage({ onRender, onMuat }) {
  for (const id of ['fTetapan', 'fPeranan']) {
    $(id).querySelector('[data-buka-kad]').onclick = () => {
      $(id).dataset.ubah = '1';
      kunciKad(id, false);
      $(id).querySelector('input').focus();
    };
  }

  $('fPeranan').onsubmit = async e => {
    e.preventDefault();
    try {
      const peranan = bacaPeranan('tetapanPeranan');
      await api({ action: 'peranan', peranan });
      state.guru.peranan = peranan;
      delete $('fPeranan').dataset.ubah;
      isiTetapan();
      mesej('Jenis kelas disimpan');
      await onMuat();
    } catch (err) {
      mesej(err.message, true);
    }
  };

  $('btnSalinPautan').onclick = () =>
    salinPautan(`${location.origin}${location.pathname}#k=${token()}`, 'Pautan disalin. Simpan di tempat selamat.');

  $('fPin').onsubmit = async e => {
    e.preventDefault();
    try {
      await api({ action: 'pin', pin: bacaPin('tPin', 'tPin2') });
      e.target.reset();
      mesej('PIN ditukar');
    } catch (err) {
      mesej(err.message, true);
    }
  };

  $('fTetapan').onsubmit = async e => {
    e.preventDefault();
    const profil = bacaProfil('t');
    const btn = $('fTetapan').querySelector('[type=submit]');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    try {
      await api({ action: 'profil', profil });
      Object.assign(state.guru, profil);
      delete $('fTetapan').dataset.ubah;
      state.semuaGuru.filter(g => g.id === state.guru.id).forEach(g => Object.assign(g, profil));
      kemasCacheDariState();
      $('namaHeader').textContent = state.guru.nama ? `${state.guru.nama} · MTAQ` : 'MTAQ Pulai Chondong';
      mesej('Tetapan disimpan');
      onRender();
    } catch (err) {
      mesej(err.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Simpan tetapan';
      isiTetapan();
    }
  };
}
