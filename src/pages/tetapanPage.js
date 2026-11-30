import { state } from '../state/store.js';
import { $ } from '../utils/format.js';
import { api, token } from '../services/api.js';
import { kemasCacheDariState } from '../services/cache.js';
import { mesej, salinPautan } from '../components/toast.js';
import { bacaPeranan, bacaPin, bacaProfil, isiKp, isiPeranan } from './akaunPage.js';

export function isiTetapan() {
  $('tNama').value = state.guru.nama || '';
  isiKp('t', state.guru.kp);
  $('tTel').value = state.guru.telefon || '';
  isiPeranan('tetapanPeranan', state.guru.peranan);
}

export function initTetapanPage({ onRender, onMuat }) {
  $('fPeranan').onsubmit = async e => {
    e.preventDefault();
    try {
      await api({ action: 'peranan', peranan: bacaPeranan('tetapanPeranan') });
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
    const { passport, ...profil } = bacaProfil('t');
    const btn = $('fTetapan').querySelector('[type=submit]');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    try {
      await api({ action: 'profil', profil: { ...profil, passport } });
      Object.assign(state.guru, profil);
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
    }
  };
}
