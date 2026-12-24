import { NAMA_JENIS, UJIAN } from './config/appConfig.js';
import { state } from './state/store.js';
import { $ } from './utils/format.js';
import { api, initTokenDariHash, token } from './services/api.js';
import { initAkaunPage, perluLengkap, isiLengkap } from './pages/akaunPage.js';
import { bacaCache, tulisCache } from './services/cache.js';
import { gilir, hantar, menunggu } from './services/syncQueue.js';
import { initToast, kemasSync, mesej } from './components/toast.js';
import { bukaJadual, initModalJadual } from './components/modal.js';
import { initMonthPickers, kemasMonthPickers } from './components/monthPicker.js';
import { initKongsiPdf, iOS } from './components/kongsiPdf.js';
import { skalaBorang } from './components/printTemplates.js';
import {
  catatBulanIni,
  initCatatPage,
  isiTingkatan,
  kemasBannerKunci,
  kemasRingkas,
  lukisChipsTingkatan,
  mulaUbah,
  resetCatat,
  kemasMedanJenis,
} from './pages/catatPage.js';
import { initSenaraiPage, lukisSenarai } from './pages/senaraiPage.js';
import { initBorangPage, lukisBorang } from './pages/borangPage.js';
import { initTetapanPage, isiTetapan } from './pages/tetapanPage.js';
import { cetakGuru, initAdminPage, kemasJadual, lukisAdmin } from './pages/adminPage.js';
import { initSyahadahPage, lukisSyahadah } from './pages/syahadahPage.js';

// Jenis kelas yang dipaparkan: peranan guru, ditambah jenis yang ada rekod lama (selepas peranan dibuang)
function jenisGuru() {
  const peranan = state.guru.peranan?.length ? state.guru.peranan : ['quran'];
  return Object.keys(NAMA_JENIS).filter(
    j => peranan.includes(j) || state.entri.some(x => x.guru === state.guru.id && x.jenis === j)
  );
}

function lukisPilihJenis() {
  const senarai = jenisGuru();
  // Sebelum profil dimuat, kekalkan pilihan terakhir
  if (state.guru.id && !senarai.includes(state.jenis)) state.jenis = senarai[0];
  const aktif = document.querySelector('section.aktif')?.id;
  $('pilihJenis').hidden = !token() || senarai.length < 2 || perluLengkap() || ['tab-admin', 'tab-tetapan', 'tab-syahadah'].includes(aktif);
  $('pilihJenis').innerHTML = senarai
    .map(j => `<button type="button" class="chip${j === state.jenis ? ' aktif' : ''}" aria-pressed="${j === state.jenis}" data-jenis="${j}">${NAMA_JENIS[j]}</button>`)
    .join('');
}

function tukarJenis(j) {
  if (j === state.jenis) return;
  state.jenis = j;
  localStorage.setItem('jenisAkhir', j);
  if (state.idUbah) resetCatat();
  lukis();
}

function tukarTab(nama) {
  document.querySelectorAll('nav button').forEach(b => {
    const aktif = b.dataset.tab === nama;
    b.classList.toggle('aktif', aktif);
    if (aktif) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  document.querySelectorAll('section').forEach(s => s.classList.toggle('aktif', s.id === 'tab-' + nama));
  const dalamLagi = ['syahadah', 'tetapan'].includes(nama);
  $('navLagi').classList.toggle('aktif', dalamLagi);
  $('menuLagi').hidden = true;
  $('navLagi').setAttribute('aria-expanded', 'false');
  $('menuLagi').querySelectorAll('button').forEach(b => b.classList.toggle('aktif', b.dataset.tab === nama));
  lukisPilihJenis();
  if (['borang', 'admin', 'syahadah'].includes(nama)) skalaBorang();
  localStorage.setItem('tabAkhir', nama);
  scrollTo(0, 0);
}

// Selepas refresh, kembali ke tab terakhir (sekali sahaja, dan hanya jika tab itu dibenarkan)
function pulihTab() {
  if (state.tabPulih) return;
  state.tabPulih = true;
  const nama = localStorage.getItem('tabAkhir');
  const btn = nama && document.querySelector(`nav button[data-tab="${nama}"]`);
  if (btn && !btn.hidden && nama !== 'catat') tukarTab(nama);
}

function lukis() {
  kemasMonthPickers();
  const boleh = !!token() && !state.ralatAkaun;
  const lengkap = boleh && perluLengkap();
  $('bannerToken').hidden = !!token();
  $('btnKeluar').hidden = !token();
  $('bannerAkaun').hidden = !state.ralatAkaun;
  $('akaunTeks').textContent = state.ralatAkaun;
  $('fLengkap').hidden = !lengkap;
  $('fCatat').hidden = !boleh || lengkap;
  document.querySelector('nav').hidden = !boleh || lengkap;
  lukisPilihJenis();
  kemasMedanJenis();
  kemasBannerKunci();
  lukisSenarai();
  lukisBorang();
  if (state.guru.admin) lukisAdmin();
  lukisSyahadah();
  kemasRingkas();
  skalaBorang();
}

function gunaData(d) {
  state.guru = d.guru;
  // Rekod lama tanpa jenis ialah Al-Quran; ditetapkan sekali di sini
  const berjenis = x => ({ ...x, jenis: x.jenis || 'quran' });
  state.entri = d.entri
    .filter(x => !gilir().some(q => q.id === x.id))
    .concat(gilir().map(q => ({ ...q, guru: state.guru.id })))
    .map(berjenis);
  state.kadarSejam = d.kadar;
  state.intensif = Number(d.intensif) || 0;

  const t = $('tingkatan').value;
  isiTingkatan(state.intensif);
  $('tingkatan').value = state.idUbah ? t : (t || localStorage.getItem('tingkatanAkhir') || '');
  if (!$('tingkatan').value) $('tingkatan').value = '';

  state.semuaGuru = d.semuaGuru || [];
  state.selesai = (d.selesai || []).map(berjenis);
  state.lain = d.lain || [];
  state.syahadah = d.syahadah || [];
  state.kadarJuzuk = d.kadarJuzuk || 10;
  state.kadarJuzukLuar = d.kadarJuzukLuar || 15;
  state.ttd = d.ttd || {};
  state.lantikan = d.lantikan || [];
  state.ralatAkaun = '';
  state.jadual = d.jadual || null;
  kemasJadual();

  $('navAdmin').hidden = !state.guru.admin;
  $('namaHeader').textContent = state.guru.nama ? `${state.guru.nama} · MTAQ` : 'MTAQ Pulai Chondong';

  isiTetapan();
  isiLengkap();
  lukis();
  lukisChipsTingkatan();
  pulihTab();
}

async function muat() {
  const tahun = state.tahunDimuat;
  const c = bacaCache(tahun);
  if (c) {
    state.sedangMuat = false;
    gunaData(c);
  } else {
    state.sedangMuat = true;
    lukis();
  }
  state.menyegar = !!token();
  kemasSync();
  try {
    const d = await api();
    if (tahun !== state.tahunDimuat) return;
    tulisCache(tahun, d);
    state.sedangMuat = false;
    gunaData(d);
    hantar(lukis);
  } catch (e) {
    state.sedangMuat = false;
    if (!c) {
      $('namaHeader').textContent = 'MTAQ Pulai Chondong';
      lukis();
    }
    if (e.kod === 'akaun') {
      // Akses ditutup: jangan terus paparkan data simpanan
      localStorage.removeItem('cache_' + tahun);
      state.ralatAkaun = e.message;
      state.entri = [];
      state.semuaGuru = [];
      state.guru = {};
      $('navAdmin').hidden = true;
      tukarTab('catat');
      lukis();
      return;
    }
    if (token()) mesej(e.message, true);
  } finally {
    state.menyegar = false;
    kemasSync();
  }
}

function tukarBulan(b) {
  state.bulan = b;
  lukis();
  if (b.slice(0, 4) !== state.tahunDimuat) {
    state.tahunDimuat = b.slice(0, 4);
    muat();
  }
}

function mula() {
  initTokenDariHash();
  initToast();
  $('bannerUjian').hidden = !UJIAN;
  initModalJadual();

  $('btnJadual').onclick = bukaJadual;
  $('syncPill').onclick = () => hantar(lukis);
  document.querySelectorAll('nav button[data-tab], #menuLagi button').forEach(b => {
    b.onclick = () => tukarTab(b.dataset.tab);
  });
  $('navLagi').onclick = e => {
    e.stopPropagation();
    const buka = $('menuLagi').hidden;
    $('menuLagi').hidden = !buka;
    $('navLagi').setAttribute('aria-expanded', String(buka));
  };
  const tutupLagi = () => { $('menuLagi').hidden = true; $('navLagi').setAttribute('aria-expanded', 'false'); };
  document.addEventListener('click', tutupLagi);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || $('menuLagi').hidden) return;
    tutupLagi();
    $('navLagi').focus();
  });

  initMonthPickers(tukarBulan);
  // iOS: butang Cetak menjadi Kongsi PDF
  document.querySelectorAll('[data-cetak="borang"]').forEach(btn => {
    if (iOS()) initKongsiPdf(btn);
    else btn.onclick = () => print();
  });
  document.querySelectorAll('[data-cetak="admin"]').forEach(btn => {
    if (iOS()) btn.textContent = 'Kongsi semua';
    btn.onclick = () => cetakGuru(null);
  });

  initCatatPage({ onTukartab: tukarTab, onBulanTukar: tukarBulan, onRender: lukis });
  initSenaraiPage({ onUbah: mulaUbah, onCatatBulan: catatBulanIni, onRender: lukis, onMuat: muat });
  initBorangPage({ onRender: lukis });
  initTetapanPage({ onRender: lukis, onMuat: muat });
  initAdminPage({ onMuat: muat });
  initSyahadahPage();
  initAkaunPage({ onRender: lukis, onMuat: muat });
  $('pilihJenis').onclick = e => {
    const btn = e.target.closest('[data-jenis]');
    if (btn) tukarJenis(btn.dataset.jenis);
  };

  new ResizeObserver(skalaBorang).observe($('borang'));
  new ResizeObserver(skalaBorang).observe($('borangAdmin'));
  new ResizeObserver(skalaBorang).observe($('borangSyahadah'));

  addEventListener('online', () => { kemasSync(); hantar(lukis); });
  addEventListener('offline', kemasSync);
  addEventListener('beforeunload', e => { if (menunggu().length) e.preventDefault(); });

  kemasSync();
  resetCatat();
  lukis();
  muat();
}

mula();
