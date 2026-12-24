import { state } from '../state/store.js';
import { hariTeks, masaTeks, namaBulan, tarikhTeks, teksSelesai } from '../utils/dateTime.js';
import { $, esc, jamTeks, jumlah, rm } from '../utils/format.js';
import { api, token } from '../services/api.js';
import { kemasCacheDariState } from '../services/cache.js';
import { gilir, menunggu, setGilir } from '../services/syncQueue.js';
import { sahkan } from '../components/modal.js';
import { mesej } from '../components/toast.js';
import { entriBulan, jumlahBayaran, lainBulan, statusSelesai } from '../components/printTemplates.js';

// Satu rekod: baris ringkas; tekan untuk membuka Ubah dan Padam
function barisRekod(x, { dikunci, belum, buka }) {
  const id = esc(x.id);
  const isi = `<span class="hari" aria-hidden="true"><b>${Number(x.tarikh.slice(8))}</b><small>${hariTeks(x.tarikh)}</small></span>
    <span class="item-isi"><span class="sr-only">${tarikhTeks(x.tarikh)}</span>
      <b>${x.kategori ? esc(x.kategori) + ' · ' : ''}${esc(x.tingkatan)}</b>
      ${x.subjek ? `<small>${esc(x.subjek)}</small>` : ''}
      <small>${masaTeks(x.mula)} – ${masaTeks(x.tamat)} · ${jamTeks(x.jam)} jam</small>
      ${x.catatan ? `<small>${esc(x.catatan)}</small>` : ''}
      ${x.gagal ? `<small><span class="lencana lencana-merah">Gagal dihantar</span> ${esc(x.gagal)}</small>` : ''}
      ${belum ? '<small><span class="lencana lencana-kuning">Belum dihantar</span></small>' : ''}</span>
    ${x.gagal ? '' : `<span class="rm-rekod">RM${rm(x.jam * state.kadarSejam)}</span>`}`;
  // Bulan SELESAI: rekod tidak boleh diubah; yang gagal masih boleh dibuang
  if (dikunci && !x.gagal) return `<div class="baris-rekod tabular">${isi}</div>`;
  return `<details class="lipat tabular" data-id="${id}"${buka ? ' open' : ''}><summary class="baris-rekod">${isi}</summary>
    <div class="item-tindakan">${dikunci ? '' : `<button type="button" class="btn" data-ubah="${id}">Ubah</button>`}
    <button type="button" class="btn bahaya" data-padam="${id}">${x.gagal ? 'Buang' : 'Padam'}</button></div></details>`;
}

export function lukisSenarai() {
  const semua = entriBulan(state.guru.id, state.jenis, true);
  const senarai = semua.filter(x => !x.gagal);
  const s = statusSelesai(state.guru.id);
  const bln = namaBulan(state.bulan);
  const lain = lainBulan(state.guru.id)?.rm;

  $('kpiSenarai').innerHTML = `<div class="kad jumlah-bulan tabular">
    <div><small>Jumlah tuntutan</small><b>RM${rm(jumlahBayaran(state.guru.id, senarai, state.jenis))}</b>
    <small>${senarai.length} kelas · ${jamTeks(jumlah(senarai))} jam${lain ? ` · termasuk RM${rm(lain)} tuntutan lain` : ''}</small></div>
    <span class="lencana ${s ? 'lencana-hijau' : 'lencana-kuning'}">${s ? 'Selesai' : 'Draf'}</span>
  </div>`;

  if (!token()) {
    $('senarai').innerHTML = '<div class="kosong">Sila log masuk di tab Catat.</div>';
  } else if (state.sedangMuat) {
    $('senarai').innerHTML = '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
  } else {
    const belum = new Set(menunggu().map(q => q.id));
    // Rekod yang sedang dibuka kekal terbuka selepas senarai dilukis semula
    const buka = [...$('senarai').querySelectorAll('details[open]')].map(d => d.dataset.id);
    $('senarai').innerHTML =
      (s ? `<div class="ringkas" style="margin:0 0 8px">${teksSelesai(s)}</div>` : '') +
      (semua.length
        ? semua.map(x => barisRekod(x, { dikunci: !!s, belum: belum.has(x.id), buka: buka.includes(x.id) })).join('')
        : `<div class="kosong">Tiada rekod untuk ${bln}.${s ? '' : '<br><button type="button" class="btn" data-catat-bulan>+ Catat kelas</button>'}</div>`);
  }
}

export function initSenaraiPage({ onUbah, onCatatBulan, onRender, onMuat }) {
  $('senarai').onclick = async e => {
    const btnUbah = e.target.closest('[data-ubah]');
    if (btnUbah) return onUbah(btnUbah.dataset.ubah);

    const btnCatat = e.target.closest('[data-catat-bulan]');
    if (btnCatat) return onCatatBulan();

    const btnPadam = e.target.closest('[data-padam]');
    if (!btnPadam) return;
    const id = btnPadam.dataset.padam;
    const x = state.entri.find(item => item.id === id);
    if (!x) return;

    // Rekod gagal: buang perubahan di telefon sahaja, kemudian ambil semula versi pelayan (jika ada)
    if (x.gagal) {
      if (!(await sahkan('Buang rekod gagal?', `Perubahan ${tarikhTeks(x.tarikh)} (${x.tingkatan}) yang tidak diterima akan dibuang.`, 'Buang', true))) return;
      setGilir(gilir().filter(q => q.id !== id));
      state.entri = state.entri.filter(item => item.id !== id);
      kemasCacheDariState();
      onRender();
      return onMuat();
    }

    const sah = await sahkan(
      'Padam Rekod?',
      `Padam rekod ${tarikhTeks(x.tarikh)} (${x.tingkatan}) daripada senarai?`,
      'Padam',
      true
    );
    if (!sah) return;

    btnPadam.disabled = true;
    btnPadam.textContent = 'Memadam...';
    try {
      await api({ action: 'padam', entri: { id } });
      setGilir(gilir().filter(q => q.id !== id));
      state.entri = state.entri.filter(item => item.id !== id);
      kemasCacheDariState();
      onRender();
      mesej('Dipadam');
    } catch (err) {
      btnPadam.disabled = false;
      btnPadam.textContent = 'Padam';
      mesej(err.message, true);
    }
  };
}
