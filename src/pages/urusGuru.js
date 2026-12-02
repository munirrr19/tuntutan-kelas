import { NAMA_JENIS } from '../config/appConfig.js';
import { state } from '../state/store.js';
import { $, esc } from '../utils/format.js';
import { api } from '../services/api.js';
import { sahkan } from '../components/modal.js';
import { mesej, salinPautan } from '../components/toast.js';

// Bahagian admin utama: status akaun, jenis kelas, PIN, pautan peribadi dan lantikan S/U
const STATUS = { baru: 'Baru', sah: 'Disahkan', tangguh: 'Ditangguh', sekat: 'Disekat' };
const URUTAN = ['baru', 'sah', 'tangguh', 'sekat'];
const PERANAN = { quran: 'Al-Quran', tambahan: 'Kelas Tambahan', 'quran,tambahan': 'Kedua-duanya' };
const pilihan = (senarai, semasa) =>
  Object.entries(senarai).map(([v, t]) => `<option value="${esc(v)}"${v === semasa ? ' selected' : ''}>${esc(t)}</option>`).join('');

let cari = '';

function lukisSenaraiGuru() {
  const senarai = state.semuaGuru
    .filter(g => g.nama.toLowerCase().includes(cari.toLowerCase()))
    .sort((a, b) => URUTAN.indexOf(a.status) - URUTAN.indexOf(b.status) || a.nama.localeCompare(b.nama, 'ms'));
  // Nama yang sedang dibuka kekal terbuka selepas senarai dilukis semula
  const buka = [...$('senaraiGuru').querySelectorAll('details[open]')].map(d => d.dataset.id);
  $('senaraiGuru').innerHTML = senarai.map(g => `<details class="lipat" data-id="${esc(g.id)}"${buka.includes(g.id) ? ' open' : ''}>
      <summary><b>${esc(g.nama)}</b><span class="lencana ${g.status === 'sah' ? 'lencana-hijau' : 'lencana-merah'}">${STATUS[g.status]}</span></summary>
      <div class="item"><div class="item-isi">
      <small class="tabular">${esc(g.telefon) || 'Tiada telefon'}${g.utama ? ' · Admin utama' : ''}</small></div>
      <div class="guru-aksi" data-id="${esc(g.id)}">
        <input class="huruf-besar" data-nama maxlength="80" value="${esc(g.nama)}" aria-label="Nama penuh ${esc(g.nama)}" style="flex:1 1 100%">
        <button type="button" class="btn" data-aksi="namaGuru">Simpan nama</button>
        ${g.utama ? '' : `<select data-tukar="status" aria-label="Status ${esc(g.nama)}">${pilihan(STATUS, g.status)}</select>`}
        <select data-tukar="peranan" aria-label="Jenis kelas ${esc(g.nama)}"><option value="" disabled${g.peranan.length ? '' : ' selected'}>Belum pilih kelas</option>${pilihan(PERANAN, g.peranan.join(','))}</select>
        <button type="button" class="btn" data-aksi="pautan">Salin pautan</button>
        ${g.utama || !g.adaPin ? '' : '<button type="button" class="btn" data-aksi="resetPin">Reset PIN</button>'}
        ${g.utama || state.entri.some(x => x.guru === g.id) ? '' : '<button type="button" class="btn bahaya" data-aksi="padamGuru">Padam</button>'}
      </div></div></details>`).join('') ||'<div class="kosong">Tiada guru yang sepadan</div>';
}

export function lukisUrusGuru() {
  const utama = !!state.guru.utama;
  $('fLantik').hidden = !utama;
  $('kadGuru').hidden = !utama;
  if (!utama) return;

  const nama = id => state.semuaGuru.find(g => g.id === id)?.nama || '?';
  $('senaraiLantikan').innerHTML = state.lantikan.length
    ? [...state.lantikan].sort((a, b) => b.tahun.localeCompare(a.tahun))
      .map(l => `${esc(l.tahun)} · ${NAMA_JENIS[l.jenis]}: ${esc(nama(l.guru))}`).join('<br>')
    : 'Belum ada lantikan.';
  if (!$('fLantik').contains(document.activeElement)) {
    $('lantikTahun').value = $('lantikTahun').value || new Date().getFullYear();
    const semasa = $('lantikGuru').value;
    $('lantikGuru').innerHTML = '<option value="" disabled selected>Pilih guru...</option>' +
      state.semuaGuru.filter(g => !g.utama && ['baru', 'sah'].includes(g.status))
        .sort((a, b) => a.nama.localeCompare(b.nama, 'ms'))
        .map(g => `<option value="${esc(g.id)}">${esc(g.nama)}</option>`).join('');
    if (semasa) $('lantikGuru').value = semasa;
  }

  // Bina rangka sekali supaya fokus kotak carian kekal semasa menaip
  if (!$('senaraiGuru')) {
    $('kadGuru').innerHTML = '<b>Akaun guru</b><div class="label-petunjuk" id="kiraanBaru"></div><input type="search" id="cariGuru" aria-label="Cari akaun guru" placeholder="Cari nama guru..."><div id="senaraiGuru"></div>';
    $('cariGuru').oninput = e => { cari = e.target.value; lukisSenaraiGuru(); };
  }
  const baru = state.semuaGuru.filter(g => g.status === 'baru').length;
  $('kiraanBaru').textContent = baru ? `${baru} akaun baharu menunggu semakan anda.` : 'Tiada akaun baharu.';
  lukisSenaraiGuru();
}

export function initUrusGuru({ onMuat }) {
  const jalankan = async (body, berjaya) => {
    try {
      await api(body);
      mesej(berjaya);
    } catch (err) {
      mesej(err.message, true);
    }
    // Muat semula walaupun gagal supaya pilihan pada skrin sama dengan data pelayan
    document.activeElement?.blur();
    await onMuat();
  };

  $('kadGuru').onchange = async e => {
    const el = e.target.closest('[data-tukar]');
    if (!el) return;
    const id = el.parentElement.dataset.id;
    const g = state.semuaGuru.find(x => x.id === id);
    if (el.dataset.tukar === 'peranan') {
      return jalankan({ action: 'peranan', id, peranan: el.value.split(',') }, 'Jenis kelas dikemas kini');
    }
    if (['tangguh', 'sekat'].includes(el.value) &&
      !(await sahkan(`${el.value === 'sekat' ? 'Sekat' : 'Tangguh'} akaun?`, `${g.nama} tidak akan dapat masuk. Rekod disimpan tetapi tidak dimasukkan dalam senarai bayaran.`, 'Ya', true))) {
      return lukisSenaraiGuru();
    }
    jalankan({ action: 'status', id, status: el.value }, 'Status dikemas kini');
  };

  $('kadGuru').onclick = async e => {
    const btn = e.target.closest('[data-aksi]');
    if (!btn) return;
    const id = btn.parentElement.dataset.id;
    const g = state.semuaGuru.find(x => x.id === id);
    const aksi = btn.dataset.aksi;
    if (aksi === 'pautan') {
      return salinPautan(g.link, 'Pautan disalin. Hantar kepada guru itu sahaja.');
    }
    if (aksi === 'namaGuru') {
      const nama = btn.parentElement.querySelector('[data-nama]').value.trim().replace(/\s+/g, ' ').toUpperCase();
      if (nama.split(' ').length < 2 || !/(^| )(BIN|BINTI|BT?\.?)( |$)/.test(nama)) return mesej('Sila isi nama penuh dengan BIN/B. (atau BINTI/BT.)', true);
      return jalankan({ action: aksi, id, nama }, 'Nama dikemas kini');
    }
    const reset = aksi === 'resetPin';
    if (!(await sahkan(
      reset ? 'Reset PIN?' : 'Padam akaun?',
      reset ? `${g.nama} perlu membuka pautan peribadi untuk menetapkan PIN baharu.` : `Akaun ${g.nama} akan dipadam terus.`,
      reset ? 'Reset' : 'Padam',
      !reset
    ))) return;
    jalankan({ action: aksi, id }, reset ? 'PIN direset' : 'Akaun dipadam');
  };

  $('fLantik').onsubmit = async e => {
    e.preventDefault();
    const id = $('lantikGuru').value;
    const jenis = $('lantikJenis').value;
    const tahun = $('lantikTahun').value;
    const g = state.semuaGuru.find(x => x.id === id);
    if (!g) return mesej('Sila pilih guru', true);
    if (!(await sahkan('Lantik S/U?', `${g.nama} akan mendapat akses admin ${NAMA_JENIS[jenis]} bagi tahun ${tahun}.`, 'Lantik'))) return;
    jalankan({ action: 'lantik', id, jenis, tahun }, 'Lantikan disimpan');
  };
}
