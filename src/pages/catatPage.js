import { KATEGORI, KELAS_TAMBAHAN, NAMA_JENIS, PILIHAN_MASA, TINGKATAN } from '../config/appConfig.js';
import { state } from '../state/store.js';
import { bertindih, hariTeks, hhmm, kiraJam, masaTeks, minit, namaBulan, tarikhTeks } from '../utils/dateTime.js';
import { $, esc, jamTeks, rm } from '../utils/format.js';
import { kemasCacheDariState } from '../services/cache.js';
import { gilir, hantar, setGilir } from '../services/syncQueue.js';
import { sahkan } from '../components/modal.js';
import { mesej } from '../components/toast.js';
import { entriBulan, jumlahBayaran, statusSelesai } from '../components/printTemplates.js';

let tempoh = 120;
let callbacks = { onTukartab: () => {}, onBulanTukar: () => {}, onRender: () => {} };

export function isiTingkatan(intensif) {
  $('tingkatan').innerHTML =
    '<option value="" disabled>Pilih tingkatan...</option>' +
    TINGKATAN.map(t => `<option>${t}</option>`).join('') +
    (intensif
      ? `<optgroup label="Kelas Intensif">${Array.from({ length: intensif }, (_, i) => `<option>Kelas ${i + 1}</option>`).join('')}</optgroup>`
      : '');
  lukisChipsTingkatan();
}

export function lukisChipsTingkatan() {
  const sediaAda = [...$('tingkatan').options].map(o => o.value).filter(Boolean);
  let kerap = JSON.parse(localStorage.getItem('tingkatanKerap') || '["4A","4B","Syahadah","Tahsin"]');
  kerap = kerap.filter(t => sediaAda.includes(t));
  // Lengkapkan sehingga 4 chip (selepas simpan pertama, senarai kerap hanya ada 1)
  for (const t of ['4A', '4B', 'Syahadah', 'Tahsin', ...sediaAda]) {
    if (kerap.length < 4 && sediaAda.includes(t) && !kerap.includes(t)) kerap.push(t);
  }
  kerap = kerap.slice(0, 4);
  const semasa = $('tingkatan').value;
  // Pilihan semasa sentiasa nampak sebagai chip aktif, walaupun bukan antara yang kerap
  if (semasa && !kerap.includes(semasa)) kerap = [...kerap.slice(0, 3), semasa];
  $('chipsTingkatan').innerHTML = kerap
    .map(t => `<button type="button" class="chip${t === semasa ? ' aktif' : ''}" aria-pressed="${t === semasa}" data-tingkatan="${esc(t)}">${esc(t)}</button>`)
    .join('');
}

// Pilihan kelas tambahan pada borang semasa
let kategori = '';
let kelas = [];

const kelasDibenarkan = () => (kategori === 'Men. Ren' ? KELAS_TAMBAHAN.filter(k => k[0] <= '3') : KELAS_TAMBAHAN);
const subjekKerap = () => JSON.parse(localStorage.getItem('subjekKerap') || '[]');
const chip = (nilai, aktif, medan) =>
  `<button type="button" class="chip${aktif ? ' aktif' : ''}" aria-pressed="${aktif}" data-${medan}="${esc(nilai)}">${esc(nilai)}</button>`;

function lukisTambahan() {
  kelas = kelas.filter(k => kelasDibenarkan().includes(k));
  $('chipsKategori').innerHTML = KATEGORI.map(k => chip(k, k === kategori, 'kategori')).join('');
  $('chipsKelas').innerHTML = kelasDibenarkan().map(k => chip(k, kelas.includes(k), 'kelas')).join('');
  $('senaraiSubjek').innerHTML = subjekKerap().map(s => `<option value="${esc(s)}"></option>`).join('');
}

export function kemasMedanJenis() {
  const tambahan = state.jenis === 'tambahan';
  $('medanQuran').hidden = tambahan;
  $('medanCatatan').hidden = tambahan;
  $('medanTambahan').hidden = !tambahan;
  lukisTambahan();
}

// Bulan bagi tarikh pada borang sudah SELESAI
const dikunci = () => !!statusSelesai(state.guru.id, $('tarikh').value.slice(0, 7));

export function kemasBannerKunci() {
  $('bannerKunci').style.display = dikunci() ? 'flex' : 'none';
}

export function paparTarikh() {
  const v = $('tarikh').value;
  $('tarikhPapar').textContent = v ? `${tarikhTeks(v)} (${hariTeks(v)})` : 'Pilih tarikh';
  kemasBannerKunci();
  kemasRingkas();
}

function setTamat(minitTambah) {
  const t = Math.min(minit($('mula').value) + minitTambah, 23 * 60);
  $('tamat').value = hhmm(t);
  kemasRingkas();
}

function setMulaPreset(t) {
  const d = Math.max(minit($('tamat').value) - minit($('mula').value), 30);
  $('mula').value = t;
  setTamat(d);
}

export function kemasRingkas() {
  const j = kiraJam($('mula').value, $('tamat').value);
  const el = $('ringkasCatat');
  el.classList.toggle('ralat', !(j > 0));
  if (j > 0) el.innerHTML = `<small>${jamTeks(j)} jam × RM${state.kadarSejam}</small><b>RM${rm(j * state.kadarSejam)}</b>`;
  else el.textContent = 'Masa tamat mesti selepas masa mula';
  kemasChipsMasa(j * 60);
  kemasRingkasBulan();
  const kurang = apaKurang();
  $('btnSimpan').disabled = !(j > 0 && !kurang);
  $('petunjukSimpan').hidden = !kurang;
  $('petunjukSimpan').textContent = kurang;
}

// Chip masa yang sepadan ditanda; masa di luar pilihan pantas dipaparkan pada chip "Lain"
function kemasChipsMasa(minitSemasa) {
  const tanda = (el, aktif) => { el.classList.toggle('aktif', aktif); return aktif; };
  const pilih = (senarai, padan) => [...senarai].filter(b => {
    b.setAttribute('aria-pressed', padan(b));
    return tanda(b, padan(b));
  }).length > 0;
  const mula = $('mula').value;
  const pantas = pilih(document.querySelectorAll('[data-preset]'), b => b.dataset.preset === mula);
  $('mulaLain').textContent = pantas ? 'Lain' : masaTeks(mula);
  tanda($('mulaLain').parentElement, !pantas);
  const tempohPantas = pilih(document.querySelectorAll('[data-minit]'), b => Number(b.dataset.minit) === minitSemasa);
  $('tamatPapar').textContent = `Tamat ${masaTeks($('tamat').value)}`;
  tanda($('tamatPapar').parentElement, !tempohPantas);
}

// Jumlah setakat ini bagi bulan pada borang; hanya tahun yang dimuat ada datanya
function kemasRingkasBulan() {
  const b = $('tarikh').value.slice(0, 7);
  const ada = !!state.guru.id && !state.idUbah && b.slice(0, 4) === state.tahunDimuat;
  $('ringkasBulan').hidden = !ada;
  if (!ada) return;
  const senarai = entriBulan(state.guru.id, state.jenis, false, b);
  $('ringkasBulan').innerHTML =
    `<span>${namaBulan(b)}</span><b>${senarai.length} kelas · RM${rm(jumlahBayaran(state.guru.id, senarai, state.jenis, b))}</b>`;
}

// Sebab borang belum boleh disimpan, atau '' jika lengkap
function apaKurang() {
  if (dikunci()) return 'Bulan ini telah ditandakan SELESAI. Buka semula di tab Borang.';
  const peranan = state.guru.peranan?.length ? state.guru.peranan : ['quran'];
  if (state.guru.id && !state.idUbah && !peranan.includes(state.jenis)) {
    return `${NAMA_JENIS[state.jenis]} tiada dalam jenis kelas anda. Ubah di Tetapan.`;
  }
  if (state.jenis === 'quran') return $('tingkatan').value ? '' : 'Sila pilih tingkatan dahulu untuk menyimpan.';
  return kategori && kelas.length && $('subjek').value.trim() ? '' : 'Pilih kategori dan tingkatan, serta isi mata pelajaran.';
}

export function resetCatat() {
  state.idUbah = null;
  $('tarikh').value = new Date().toLocaleDateString('en-CA');
  $('tingkatan').value = localStorage.getItem('tingkatanAkhir') || '';
  if (!$('tingkatan').value) $('tingkatan').value = '';
  $('mula').value = localStorage.getItem('mulaAkhir') || '20:00';
  $('catatan').value = '';
  $('medanCatatan').open = false;
  kategori = '';
  kelas = [];
  $('subjek').value = '';
  lukisTambahan();
  $('btnSimpan').textContent = 'Simpan';
  $('kepalaUbah').hidden = true;
  paparTarikh();
  lukisChipsTingkatan();
  setTamat(Number(localStorage.getItem('tempohAkhir')) || 120);
}

export function mulaUbah(id) {
  const x = state.entri.find(e => e.id === id);
  if (!x) return;
  state.idUbah = id;
  state.jenis = x.jenis || 'quran';
  const tambahan = state.jenis === 'tambahan';
  if (!tambahan && ![...$('tingkatan').options].some(o => o.value === x.tingkatan)) {
    $('tingkatan').add(new Option(x.tingkatan));
  }
  for (const k of ['tarikh', 'mula', 'tamat', 'catatan']) $(k).value = x[k];
  if (!tambahan) $('tingkatan').value = x.tingkatan;
  kategori = tambahan ? x.kategori : '';
  kelas = tambahan ? x.tingkatan.split(' + ') : [];
  $('subjek').value = tambahan ? x.subjek : '';
  kemasMedanJenis();
  $('btnSimpan').textContent = 'Kemas kini';
  $('kepalaUbah').hidden = false;
  $('medanCatatan').open = !!x.catatan;
  paparTarikh();
  lukisChipsTingkatan();
  callbacks.onTukartab('catat');
  kemasRingkas();
}

export function catatBulanIni() {
  if (!$('tarikh').value.startsWith(state.bulan)) {
    $('tarikh').value = state.bulan + '-01';
    paparTarikh();
  }
  callbacks.onTukartab('catat');
}

export function initCatatPage(opts) {
  callbacks = opts;
  isiTingkatan(0);
  for (const id of ['mula', 'tamat']) {
    $(id).innerHTML = PILIHAN_MASA.map(t => `<option value="${t}">${masaTeks(t)}</option>`).join('');
  }

  $('chipsTingkatan').onclick = e => {
    const btn = e.target.closest('[data-tingkatan]');
    if (!btn) return;
    $('tingkatan').value = btn.dataset.tingkatan;
    lukisChipsTingkatan();
    kemasRingkas();
  };

  $('tingkatan').onchange = () => {
    lukisChipsTingkatan();
    kemasRingkas();
  };

  $('chipsKategori').onclick = e => {
    const btn = e.target.closest('[data-kategori]');
    if (!btn) return;
    kategori = btn.dataset.kategori;
    lukisTambahan();
    kemasRingkas();
  };
  $('chipsKelas').onclick = e => {
    const btn = e.target.closest('[data-kelas]');
    if (!btn) return;
    const k = btn.dataset.kelas;
    kelas = kelas.includes(k) ? kelas.filter(x => x !== k) : [...kelas, k].sort();
    lukisTambahan();
    $('chipsKelas').querySelector(`[data-kelas="${k}"]`)?.focus();
    kemasRingkas();
  };
  $('subjek').oninput = kemasRingkas;

  $('tarikh').onchange = paparTarikh;
  $('tarikh').onclick = () => { try { $('tarikh').showPicker(); } catch {} };

  document.querySelectorAll('[data-preset]').forEach(btn => {
    btn.onclick = () => setMulaPreset(btn.dataset.preset);
  });
  document.querySelectorAll('[data-minit]').forEach(b => {
    b.onclick = () => setTamat(Number(b.dataset.minit));
  });

  $('mula').onfocus = () => { tempoh = Math.max(minit($('tamat').value) - minit($('mula').value), 15); };
  $('mula').onchange = () => setTamat(tempoh);
  $('tamat').onchange = kemasRingkas;
  $('btnBatal').onclick = () => {
    resetCatat();
    callbacks.onTukartab('senarai');
  };
  $('btnKeBorang').onclick = () => callbacks.onTukartab('borang');

  $('fCatat').onsubmit = async e => {
    e.preventDefault();
    const kurang = apaKurang();
    if (kurang) return mesej(kurang, true);
    const tambahan = state.jenis === 'tambahan';
    const r = {
      id: state.idUbah || crypto.randomUUID(),
      tarikh: $('tarikh').value,
      tingkatan: tambahan ? kelas.join(' + ') : $('tingkatan').value,
      mula: $('mula').value,
      tamat: $('tamat').value,
      catatan: tambahan ? '' : $('catatan').value.trim(),
      guru: state.guru.id,
      jenis: state.jenis,
      kategori: tambahan ? kategori : '',
      subjek: tambahan ? $('subjek').value.trim() : '',
    };
    r.jam = kiraJam(r.mula, r.tamat);
    if (
      r.tarikh > new Date().toLocaleDateString('en-CA') &&
      !(await sahkan('Tarikh akan datang', `${tarikhTeks(r.tarikh)} (${hariTeks(r.tarikh)}) belum tiba. Simpan juga?`, 'Simpan juga'))
    ) {
      return;
    }
    const tindih = state.entri.find(
      x => x.guru === state.guru.id && x.id !== r.id && x.tarikh === r.tarikh && bertindih(x, r)
    );
    if (
      tindih &&
      !(await sahkan(
        'Masa bertindih',
        `Bertindih dengan rekod ${NAMA_JENIS[tindih.jenis || 'quran']} ${tindih.tingkatan} (${masaTeks(tindih.mula)} – ${masaTeks(tindih.tamat)}). Simpan juga?`,
        'Simpan juga'
      ))
    ) {
      return;
    }

    setGilir(gilir().filter(x => x.id !== r.id).concat(r));
    state.entri = state.entri.filter(x => x.id !== r.id).concat(r);
    kemasCacheDariState();

    localStorage.setItem('mulaAkhir', r.mula);
    localStorage.setItem('tempohAkhir', r.jam * 60);
    if (tambahan) {
      localStorage.setItem('subjekKerap', JSON.stringify([r.subjek, ...subjekKerap().filter(s => s !== r.subjek)].slice(0, 8)));
    } else {
      localStorage.setItem('tingkatanAkhir', r.tingkatan);
      const kerap = [
        r.tingkatan,
        ...JSON.parse(localStorage.getItem('tingkatanKerap') || '[]').filter(x => x !== r.tingkatan),
      ].slice(0, 4);
      localStorage.setItem('tingkatanKerap', JSON.stringify(kerap));
    }

    navigator.vibrate?.(60); // getaran pendek; iPhone tidak menyokongnya
    const ubah = !!state.idUbah;
    mesej(ubah ? 'Dikemas kini' : 'Disimpan');
    resetCatat();
    callbacks.onBulanTukar(r.tarikh.slice(0, 7));
    $('tarikh').value = r.tarikh;
    paparTarikh();
    if (ubah) callbacks.onTukartab('senarai');
    hantar(callbacks.onRender);
  };
}
