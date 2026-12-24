import { NAMA_JENIS } from '../config/appConfig.js';
import { state } from '../state/store.js';
import { namaBulan, tarikhTeks } from '../utils/dateTime.js';
import { $, esc, jamTeks, jumlah, rm } from '../utils/format.js';
import { kecilkanImej } from '../utils/image.js';
import { api } from '../services/api.js';
import { kemasCacheDariState } from '../services/cache.js';
import { mesej } from '../components/toast.js';
import { iOS, kongsiHalaman } from '../components/kongsiPdf.js';
import { sahkan } from '../components/modal.js';
import { lukisUrusGuru, initUrusGuru } from './urusGuru.js';
import {
  borangHTML,
  disekat,
  entriBulan,
  jumlahBayaran,
  penandatangan,
  ringkasanHTML,
  senaraiBayaran,
  skalaBorang,
  statusSelesai,
  suratHTML,
} from '../components/printTemplates.js';

export function kemasJadual() {
  $('btnJadual').hidden = !state.jadual;
  $('statusJadual').textContent =
    state.jadual
      ? `Jadual semasa dimuat naik ${tarikhTeks(state.jadual.masa)}. Muat naik PDF atau gambar baharu untuk menggantikannya.`
      : 'Belum ada jadual. Muat naik PDF atau gambar.';
}

// Satu guru: jumlah RM terus kelihatan; tekan untuk butang cetak
function barisGuru({ g, senarai, s }, jenis, buka) {
  const bayaran = jumlahBayaran(g.id, senarai, jenis);
  const adaBorang = senarai.length || bayaran;
  const [warna, status] = s ? ['hijau', 'Selesai'] : adaBorang ? ['kuning', 'Draf'] : ['merah', 'Belum diisi'];
  const isi = `<span class="item-isi"><b>${esc(g.nama) || '(tiada nama)'}</b>
      <small>${adaBorang ? `${senarai.length} kelas · ${jamTeks(jumlah(senarai))} jam` : 'Tiada rekod'}</small></span>
    <span class="kanan-rekod">${adaBorang ? `<span class="rm-rekod">RM${rm(bayaran)}</span>` : ''}<span class="lencana lencana-${warna}">${status}</span></span>`;
  if (!adaBorang) return `<div class="baris-rekod tabular">${isi}</div>`;
  return `<details class="lipat tabular" data-id="${esc(g.id)}"${buka ? ' open' : ''}><summary class="baris-rekod">${isi}</summary>
    <div class="item-tindakan"><button type="button" class="btn" data-cetak-guru="${esc(g.id)}">${iOS() ? 'Kongsi' : 'Cetak'} borang</button></div></details>`;
}

export function lukisAdmin() {
  const urus = state.guru.urus || [];
  if (!urus.includes(state.jenisAdmin)) state.jenisAdmin = urus[0] || 'quran';
  const jenis = state.jenisAdmin;
  $('pilihJenisAdmin').hidden = urus.length < 2;
  $('pilihJenisAdmin').innerHTML = urus
    .map(j => `<button type="button" class="chip${j === jenis ? ' aktif' : ''}" aria-pressed="${j === jenis}" data-jenis="${j}">${NAMA_JENIS[j]}</button>`)
    .join('');
  if (!$('fTtd').contains(document.activeElement)) {
    const t = penandatangan(jenis);
    $('ttdNama').value = t.nama;
    $('ttdJawatan').value = t.jawatan;
  }
  lukisUrusGuru();

  const semua = state.semuaGuru
    .filter(g => !disekat(g))
    .map(g => ({ g, senarai: entriBulan(g.id, jenis), s: statusSelesai(g.id, state.bulan, jenis) }))
    // Guru bagi bahagian ini: memilih jenis kelas ini (belum memilih = Al-Quran) atau ada rekod bulan ini
    .filter(x => x.senarai.length || x.s || (x.g.peranan?.length ? x.g.peranan : ['quran']).includes(jenis))
    .sort((a, b) => a.g.nama.localeCompare(b.g.nama, 'ms'));
  const ada = senaraiBayaran(jenis);
  const jam = ada.reduce((s, x) => s + jumlah(x.senarai), 0);
  const jumlahRm = ada.reduce((s, x) => s + jumlahBayaran(x.g.id, x.senarai, jenis), 0);
  const siap = semua.filter(x => x.s).length;
  const peratus = semua.length ? Math.round((siap / semua.length) * 100) : 0;

  const tapis = semua.filter(x => {
    if (state.adminTapis === 'belum' && x.s) return false;
    if (state.adminTapis === 'selesai' && !x.s) return false;
    if (state.adminCari && !x.g.nama.toLowerCase().includes(state.adminCari.toLowerCase())) return false;
    return true;
  });

  // Nama yang sedang dibuka kekal terbuka selepas paparan dilukis semula
  const buka = [...$('ringkasAdmin').querySelectorAll('details[open]')].map(d => d.dataset.id);

  $('statusAdmin').innerHTML = `<div class="jumlah-bulan tabular">
      <div><small>Jumlah tuntutan</small><b>RM${rm(jumlahRm)}</b><small>${ada.length} guru · ${jamTeks(jam)} jam</small></div>
      <span class="lencana ${semua.length && siap === semua.length ? 'lencana-hijau' : 'lencana-kuning'}">${siap}/${semua.length} selesai</span>
    </div>
    <div class="progress-wrap" role="progressbar" aria-label="Guru selesai" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${peratus}"><div class="progress-bar" style="width:${peratus}%"></div></div>`;

  const chipTapis = (nilai, teks) =>
    `<button type="button" class="chip${state.adminTapis === nilai ? ' aktif' : ''}" data-tapis="${nilai}" aria-pressed="${state.adminTapis === nilai}">${teks}</button>`;
  $('ringkasAdmin').innerHTML = semua.length
    ? `<input type="search" id="adminCariInput" aria-label="Cari nama guru" placeholder="Cari nama guru..." value="${esc(state.adminCari)}">
       <div class="chips">${chipTapis('semua', `Semua (${semua.length})`)}${chipTapis('belum', `Belum (${semua.length - siap})`)}${chipTapis('selesai', `Selesai (${siap})`)}</div>` +
      (tapis.map(x => barisGuru(x, jenis, buka.includes(x.g.id))).join('') || '<div class="kosong">Tiada guru yang sepadan</div>')
    : '<div class="kosong">Tiada guru</div>';

  $('borangAdmin').innerHTML = ada
    .filter(x => !state.pilihCetak || x.g.id === state.pilihCetak)
    .map(x => borangHTML(x.g, x.senarai, jenis))
    .join('');
  skalaBorang();
}

/**
 * Cetak, kemudian pulihkan paparan hanya selepas dialog cetak ditutup.
 * Di telefon print() kembali serta-merta dan pratonton diambil kemudian;
 * jika paparan dipulihkan terus, borang semua guru ikut tercetak.
 */
function cetakKemudianPulih(pulih, nama) {
  if (iOS()) {
    const html = $('borangAdmin').innerHTML;
    pulih();
    return kongsiHalaman(html, nama);
  }
  let siap = false;
  const habis = () => {
    if (siap) return;
    siap = true;
    window.removeEventListener('afterprint', habis);
    document.removeEventListener('pointerdown', habis, true);
    pulih();
  };
  window.addEventListener('afterprint', habis);
  document.addEventListener('pointerdown', habis, true); // sandaran jika afterprint tidak dicetuskan
  print();
}

function cetakGuru(id) {
  state.pilihCetak = id;
  lukisAdmin();
  const nama = state.semuaGuru.find(g => g.id === id)?.nama || 'semua';
  cetakKemudianPulih(() => {
    state.pilihCetak = null;
    lukisAdmin();
  }, `Tuntutan-${state.bulan}-${nama}`);
}

// Amaran sebelum senarai bayaran dicetak: akaun belum disahkan dan guru belum SELESAI
async function semakSebelumCetak() {
  const ada = senaraiBayaran();
  const nama = senarai => senarai.map(x => '• ' + x.g.nama).join('\n');
  const baru = ada.filter(x => x.g.status === 'baru');
  const belum = ada.filter(x => !statusSelesai(x.g.id, state.bulan, state.jenisAdmin));
  const teks = [
    baru.length ? `Akaun belum disahkan (${baru.length}):\n${nama(baru)}` : '',
    belum.length ? `Belum tekan SELESAI (${belum.length}):\n${nama(belum)}` : '',
  ].filter(Boolean).join('\n\n');
  return !teks || sahkan('Semak sebelum cetak', `${teks}\n\nMereka tetap dimasukkan dalam cetakan.`, 'Cetak juga');
}

export function initAdminPage({ onMuat }) {
  initUrusGuru({ onMuat });

  $('pilihJenisAdmin').onclick = e => {
    const btn = e.target.closest('[data-jenis]');
    if (!btn) return;
    state.jenisAdmin = btn.dataset.jenis;
    lukisAdmin();
  };

  $('fTtd').onsubmit = async e => {
    e.preventDefault();
    const jenis = state.jenisAdmin;
    const t = { nama: $('ttdNama').value.trim(), jawatan: $('ttdJawatan').value.trim() };
    try {
      await api({ action: 'ttd', jenis, ...t });
      state.ttd = { ...state.ttd, [jenis]: t };
      kemasCacheDariState();
      mesej('Penandatangan disimpan');
    } catch (err) {
      mesej(err.message, true);
    }
  };

  $('ringkasAdmin').onclick = e => {
    const btnTapis = e.target.closest('[data-tapis]');
    if (btnTapis) {
      state.adminTapis = btnTapis.dataset.tapis;
      lukisAdmin();
      return;
    }
    const btnCetak = e.target.closest('[data-cetak-guru]');
    if (btnCetak) cetakGuru(btnCetak.dataset.cetakGuru);
  };

  $('ringkasAdmin').oninput = e => {
    if (e.target.id !== 'adminCariInput') return;
    const pos = e.target.selectionStart;
    state.adminCari = e.target.value;
    lukisAdmin();
    // Kekalkan fokus dan kedudukan kursor semasa menaip dalam input carian
    const inp = $('adminCariInput');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(pos, pos);
    }
  };

  if (iOS()) $('btnCetakSemua').textContent = 'Kongsi semua';
  $('btnCetakSemua').onclick = async () => {
    if (!senaraiBayaran().length) return mesej('Tiada rekod untuk bulan ini', true);
    if (await semakSebelumCetak()) cetakGuru(null);
  };

  $('btnPratontonAdmin').onclick = () => {
    const buka = $('borangAdmin').classList.toggle('buka');
    $('btnPratontonAdmin').textContent = buka ? 'Sembunyikan pratonton' : 'Tunjuk pratonton borang';
    $('btnPratontonAdmin').setAttribute('aria-expanded', String(buka));
    skalaBorang();
  };

  $('btnCetakRingkasan').onclick = async () => {
    if (!(await semakSebelumCetak())) return;
    $('borangAdmin').innerHTML = ringkasanHTML();
    skalaBorang();
    cetakKemudianPulih(lukisAdmin, `Senarai-Penerima-${state.bulan}`);
  };

  $('btnSuratClaim').onclick = async () => {
    if (!senaraiBayaran().length) return mesej('Tiada rekod untuk bulan ini', true);
    if (!(await semakSebelumCetak())) return;
    const tajuk = document.title;
    document.title = `Surat Tuntutan ${NAMA_JENIS[state.jenisAdmin]} ${namaBulan(state.bulan)}`;
    $('borangAdmin').innerHTML = suratHTML();
    skalaBorang();
    cetakKemudianPulih(() => {
      document.title = tajuk;
      lukisAdmin();
    }, `Surat-Tuntutan-${state.bulan}`);
  };

  $('inputJadual').onchange = async e => {
    const input = e.target;
    const fail = input.files[0];
    input.value = '';
    if (!fail) return;
    try {
      const blob = fail.type === 'application/pdf' ? fail : await kecilkanImej(fail);
      if (blob.size > 10e6) throw new Error('Fail terlalu besar (maksimum 10MB)');
      mesej('Memuat naik jadual...');
      const data = await new Promise((ok, gagal) => {
        const r = new FileReader();
        r.onload = () => ok(r.result.split(',')[1]);
        r.onerror = gagal;
        r.readAsDataURL(blob);
      });
      const d = await api({ action: 'jadual', mime: blob.type, data });
      state.jadual = d.jadual;
      kemasJadual();
      kemasCacheDariState();
      mesej('Jadual dikemas kini');
    } catch (err) {
      mesej(err.message || 'Gagal memuat naik', true);
    }
  };
}
