import { state } from '../state/store.js';
import { $ } from '../utils/format.js';
import { api, apiAwam, token } from '../services/api.js';
import { padamDataAkaun } from '../services/cache.js';
import { gilir, hantar } from '../services/syncQueue.js';
import { sahkan } from '../components/modal.js';
import { mesej } from '../components/toast.js';

export const bacaPeranan = id => [...$(id).querySelectorAll('input:checked')].map(i => i.value);

export function isiPeranan(id, peranan = []) {
  $(id).querySelectorAll('input').forEach(i => { i.checked = peranan.includes(i.value); });
}

export function bacaPin(id, idUlang) {
  if (!/^\d{4}$/.test($(id).value)) throw new Error('PIN mesti 4 digit');
  if ($(id).value !== $(idUlang).value) throw new Error('PIN tidak sepadan');
  return $(id).value;
}

// No. passport boleh mengandungi huruf, jadi tukar papan kekunci telefon
function setPassport(kotak, aktif) {
  kotak.checked = aktif;
  $(kotak.dataset.passport).inputMode = aktif ? 'text' : 'numeric';
}

export function isiKp(prefix, kp = '') {
  $(prefix + 'Kp').value = kp;
  // KP tersimpan yang bukan 12 digit ialah No. passport
  setPassport($(prefix + 'Passport'), !!kp && !/^\d{12}$/.test(kp.replace(/[\s-]/g, '')));
}

export const bacaProfil = p => ({
  passport: $(p + 'Passport').checked,
  nama: $(p + 'Nama').value.trim(),
  kp: $(p + 'Kp').value.trim(),
  telefon: $(p + 'Tel').value.trim(),
});

// Akaun sedia ada perlu memilih jenis kelas dan menetapkan PIN sekali
export const perluLengkap = () =>
  !!token() && !!state.guru.id && (!state.guru.peranan?.length || !state.guru.adaPin);

export function isiLengkap() {
  // Isi sekali sahaja supaya muat semula tidak menimpa apa yang sedang ditaip
  if (!perluLengkap() || $('fLengkap').dataset.isi === state.guru.id) return;
  $('fLengkap').dataset.isi = state.guru.id;
  $('lengkapNama').value = state.guru.nama || '';
  isiKp('lengkap', state.guru.kp);
  $('lengkapTel').value = state.guru.telefon || '';
  isiPeranan('lengkapPeranan', state.guru.peranan?.length ? state.guru.peranan : ['quran']);
  $('lengkapPinKotak').hidden = state.guru.adaPin;
  $('lengkapPinKotak').querySelectorAll('input').forEach(i => { i.disabled = state.guru.adaPin; });
}

// Elak hantaran berganda dan paparkan ralat
async function semasaHantar(form, fungsi) {
  const btn = form.querySelector('[type=submit]');
  btn.disabled = true;
  try {
    await fungsi();
  } catch (err) {
    mesej(err.message, true);
  } finally {
    btn.disabled = false;
  }
}

function masuk(t) {
  padamDataAkaun();
  localStorage.setItem('token', t);
  location.reload();
}

async function logKeluar(onRender) {
  // Rekod belum dihantar akan hilang jika data peranti dibuang
  if (!state.ralatAkaun) await hantar(onRender);
  if (gilir().length && !state.ralatAkaun) {
    return mesej('Ada rekod belum dihantar. Sambung internet dan cuba log keluar semula.', true);
  }
  const ok = await sahkan(
    'Log keluar?',
    gilir().length
      ? `${gilir().length} rekod belum dihantar pada peranti ini akan dibuang.`
      : 'Anda perlu No. telefon dan PIN, atau pautan peribadi, untuk masuk semula.',
    'Log keluar',
    true
  );
  if (!ok) return;
  padamDataAkaun();
  location.reload();
}

export function initAkaunPage({ onRender, onMuat }) {
  document.querySelectorAll('[data-passport]').forEach(k => { k.onchange = () => setPassport(k, k.checked); });
  const tukar = daftar => {
    $('fLogin').hidden = daftar;
    $('fDaftar').hidden = !daftar;
    $(daftar ? 'daftarNama' : 'loginTel').focus();
  };
  $('btnKeDaftar').onclick = () => tukar(true);
  $('btnKeLogin').onclick = () => tukar(false);

  $('fLogin').onsubmit = e => {
    e.preventDefault();
    semasaHantar(e.target, async () => {
      const d = await apiAwam({ action: 'login', telefon: $('loginTel').value, pin: $('loginPin').value });
      masuk(d.token);
    });
  };

  $('fDaftar').onsubmit = e => {
    e.preventDefault();
    semasaHantar(e.target, async () => {
      const pin = bacaPin('daftarPin', 'daftarPin2');
      const peranan = bacaPeranan('daftarPeranan');
      if (!peranan.length) throw new Error('Pilih sekurang-kurangnya satu jenis kelas');
      const d = await apiAwam({ action: 'daftar', profil: bacaProfil('daftar'), pin, peranan });
      masuk(d.token);
    });
  };

  $('fLengkap').onsubmit = e => {
    e.preventDefault();
    semasaHantar(e.target, async () => {
      const pin = $('lengkapPinKotak').hidden ? '' : bacaPin('lengkapPin', 'lengkapPin2');
      const peranan = bacaPeranan('lengkapPeranan');
      if (!peranan.length) throw new Error('Pilih sekurang-kurangnya satu jenis kelas');
      await api({ action: 'profil', profil: bacaProfil('lengkap') });
      await api({ action: 'peranan', peranan });
      if (pin) await api({ action: 'pin', pin });
      e.target.reset();
      mesej('Akaun dilengkapkan');
      await onMuat();
    });
  };

  document.querySelectorAll('[data-keluar]').forEach(b => { b.onclick = () => logKeluar(onRender); });
}
