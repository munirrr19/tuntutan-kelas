import { MUKA_SYAHADAH, PILIHAN_MASA } from '../config/appConfig.js';
import { state } from '../state/store.js';
import { masaTeks, namaBulan, tarikhTeks } from '../utils/dateTime.js';
import { $, esc, rm } from '../utils/format.js';
import { api } from '../services/api.js';
import { kemasCacheDariState } from '../services/cache.js';
import { mesej } from '../components/toast.js';
import { sahkan } from '../components/modal.js';
import { iOS, kongsiHalaman } from '../components/kongsiPdf.js';
import { formulaSyahadah, imbuhanSyahadah, skalaBorang, suratSyahadahHTML, syahadahBulan, syahadahHTML } from '../components/printTemplates.js';

// Klaim syahadah: admin Al-Quran (dan admin utama) sahaja. Disimpan terus ke pelayan, tanpa gilir luar talian.
let idUbah = null;

const boleh = () => !!state.guru.urus?.includes('quran');
const ringkas = x => `${esc(x.pelajar)} · ${esc(x.guru)} · ${tarikhTeks(x.tarikh)}`;

function kira() {
  const x = baca();
  $('syKira').textContent = x.mula < x.tamat ? `Imbuhan: ${formulaSyahadah(x)} = RM${rm(imbuhanSyahadah(x))}` : 'Masa tamat mesti selepas masa mula';
}

const baca = () => ({
  id: idUbah || crypto.randomUUID(),
  pelajar: $('syPelajar').value.trim().replace(/\s+/g, ' ').toUpperCase(),
  kategori: $('syKategori').value,
  guru: $('syGuru').value.trim().replace(/\s+/g, ' ').toUpperCase(),
  muka: $('syMuka').value.trim(),
  tarikh: $('syTarikh').value,
  mula: $('syMula').value,
  tamat: $('syTamat').value,
  jenis: $('syJenis').value,
});

// Tarikh dihadkan kepada bulan yang dipilih supaya bacaan sentiasa kelihatan dalam senarai bulan itu
function kunciTarikh() {
  const [t, b] = state.bulan.split('-').map(Number);
  $('syTarikh').min = `${state.bulan}-01`;
  $('syTarikh').max = `${state.bulan}-${String(new Date(t, b, 0).getDate()).padStart(2, '0')}`;
}

function tetapBorang(x) {
  idUbah = x?.id || null;
  $('syPelajar').value = x?.pelajar || '';
  $('syKategori').value = x?.kategori || '5';
  $('syGuru').value = x?.guru || '';
  $('syMuka').value = x?.muka || MUKA_SYAHADAH[$('syKategori').value];
  // Tarikh lalai: hari ini jika dalam bulan dipilih, selain itu hari pertama bulan itu
  const hari = new Date().toLocaleDateString('en-CA');
  $('syTarikh').value = x?.tarikh || (hari.startsWith(state.bulan) ? hari : state.bulan + '-01');
  kunciTarikh();
  $('syMula').value = x?.mula || '07:45';
  $('syTamat').value = x?.tamat || '10:30';
  $('syJenis').value = x?.jenis || 'pdp';
  $('tajukSyahadah').textContent = x ? 'Ubah bacaan syahadah' : 'Tambah bacaan syahadah';
  $('syHantar').textContent = x ? 'Simpan perubahan' : 'Simpan';
  $('syBatal').hidden = !x;
  kira();
}

export function lukisSyahadah() {
  $('navSyahadah').hidden = !boleh();
  document.querySelector('nav').classList.toggle('ada-lagi', boleh());
  if (!boleh()) return;
  kunciTarikh();
  if (!idUbah && !$('syTarikh').value.startsWith(state.bulan)) $('syTarikh').value = $('syTarikh').min;
  const senarai = syahadahBulan();
  const jumlah = senarai.reduce((s, x) => s + imbuhanSyahadah(x), 0);
  $('senaraiSyahadah').innerHTML = senarai.length
    ? `<b class="tabular">${senarai.length} bacaan · RM${rm(jumlah)} (${namaBulan(state.bulan)})</b>` +
      senarai.map(x => `<div class="item"><div class="item-isi"><b>${ringkas(x)}</b>
        <small class="tabular">${esc(x.kategori)} juz · ${masaTeks(x.mula)} – ${masaTeks(x.tamat)} · ${formulaSyahadah(x)} = RM${rm(imbuhanSyahadah(x))}</small></div>
        <button type="button" class="btn" data-ubah="${esc(x.id)}">Ubah</button>
        <button type="button" class="btn bahaya" data-padam="${esc(x.id)}">Padam</button></div>`).join('')
    : `<div class="kosong">Tiada bacaan syahadah bagi ${namaBulan(state.bulan)}</div>`;
  // Cadangan nama guru daripada rekod terdahulu
  $('syGuruSenarai').innerHTML = [...new Set(state.syahadah.map(x => x.guru))].map(g => `<option value="${esc(g)}">`).join('');
}

const simpanState = () => {
  kemasCacheDariState();
  lukisSyahadah();
};

// Cetak: letak HTML dalam #borangAdmin, cetak, kemudian pulihkan paparan admin
function cetak(html, nama, judul) {
  if (!syahadahBulan().length) return mesej('Tiada bacaan syahadah bulan ini', true);
  if (iOS()) return kongsiHalaman(html, nama);
  const tajuk = document.title;
  document.title = judul;
  $('borangSyahadah').innerHTML = html;
  skalaBorang();
  let siap = false;
  const habis = () => {
    if (siap) return;
    siap = true;
    removeEventListener('afterprint', habis);
    document.removeEventListener('pointerdown', habis, true);
    document.title = tajuk;
    $('borangSyahadah').innerHTML = '';
  };
  addEventListener('afterprint', habis);
  document.addEventListener('pointerdown', habis, true);
  print();
}

export function initSyahadahPage() {
  const pilihMasa = PILIHAN_MASA.map(t => `<option value="${t}">${masaTeks(t)}</option>`).join('');
  $('syMula').innerHTML = pilihMasa;
  $('syTamat').innerHTML = pilihMasa;
  tetapBorang(null);

  $('syKategori').onchange = () => { $('syMuka').value = MUKA_SYAHADAH[$('syKategori').value]; kira(); };
  ['syMula', 'syTamat', 'syJenis'].forEach(id => { $(id).onchange = kira; });
  $('syBatal').onclick = () => tetapBorang(null);

  $('fSyahadah').onsubmit = async e => {
    e.preventDefault();
    const x = baca();
    if (x.mula >= x.tamat) return mesej('Masa tamat mesti selepas masa mula', true);
    $('syHantar').disabled = true;
    try {
      await api({ action: 'syahadah', entri: x });
      state.syahadah = [...state.syahadah.filter(y => y.id !== x.id), x];
      simpanState();
      mesej(idUbah ? 'Bacaan dikemas kini' : 'Bacaan disimpan');
      tetapBorang(null);
    } catch (err) {
      mesej(err.message, true);
    } finally {
      $('syHantar').disabled = false;
    }
  };

  $('senaraiSyahadah').onclick = async e => {
    const ubah = e.target.closest('[data-ubah]');
    if (ubah) {
      tetapBorang(state.syahadah.find(x => x.id === ubah.dataset.ubah));
      return $('fSyahadah').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    const padam = e.target.closest('[data-padam]');
    const x = padam && state.syahadah.find(y => y.id === padam.dataset.padam);
    if (!x || !(await sahkan('Padam bacaan?', ringkas(x), 'Padam', true))) return;
    try {
      await api({ action: 'padamSyahadah', id: x.id });
      state.syahadah = state.syahadah.filter(y => y.id !== x.id);
      if (idUbah === x.id) tetapBorang(null);
      simpanState();
      mesej('Bacaan dipadam');
    } catch (err) {
      mesej(err.message, true);
    }
  };

  $('btnJadualSyahadah').onclick = () =>
    cetak(syahadahHTML(), `Jadual-Syahadah-${state.bulan}`, `Jadual Syahadah ${namaBulan(state.bulan)}`);
  $('btnSuratSyahadah').onclick = () =>
    cetak(suratSyahadahHTML(), `Surat-Syahadah-${state.bulan}`, `Surat Syahadah ${namaBulan(state.bulan)}`);
}
