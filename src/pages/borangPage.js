import { NAMA_JENIS } from '../config/appConfig.js';
import { state } from '../state/store.js';
import { namaBulan, teksSelesai } from '../utils/dateTime.js';
import { $, jamTeks, jumlah, rm } from '../utils/format.js';
import { api } from '../services/api.js';
import { kemasCacheDariState } from '../services/cache.js';
import { gilir, hantar } from '../services/syncQueue.js';
import { sahkan } from '../components/modal.js';
import { mesej } from '../components/toast.js';
import { borangHTML, entriBulan, jumlahBayaran, lainBulan, skalaBorang, statusSelesai } from '../components/printTemplates.js';

export function lukisBorang() {
  const senarai = entriBulan(state.guru.id);
  const s = statusSelesai(state.guru.id);
  const bln = namaBulan(state.bulan);
  const lain = lainBulan(state.guru.id);
  const ada = senarai.length || lain;

  $('fLain').hidden = state.jenis !== 'tambahan' || !state.guru.id;
  // Jangan timpa input yang sedang ditaip apabila data dimuat semula
  if (!$('fLain').contains(document.activeElement)) {
    $('lainKet').value = lain?.keterangan || '';
    $('lainRm').value = lain?.rm || '';
  }
  $('lainRingkas').textContent = lain ? `RM${rm(lain.rm)}` : 'Tiada';
  $('fLain').querySelectorAll('input, button').forEach(el => { el.disabled = !!s; });

  $('ringkasBorang').textContent = ada
    ? `${senarai.length} kelas · ${jamTeks(jumlah(senarai))} jam · RM${rm(jumlahBayaran(state.guru.id, senarai, state.jenis))}${s ? '' : '. Pastikan semua kelas telah diisi.'}`
    : `Belum ada rekod bagi ${bln}.`;
  $('langkahSemak').classList.toggle('siap', !!s);
  $('langkahSelesai').classList.toggle('siap', !!s);
  $('kotakSelesai').innerHTML = s
    ? `<div class="ringkas">${teksSelesai(s)}</div>
       <button type="button" class="btn penuh" data-selesai="batal">Buka semula untuk ubah</button>`
    : `<small>Rekod ${NAMA_JENIS[state.jenis]} ${bln} akan dikunci. Boleh dibuka semula jika perlu dibetulkan.</small>
       <button type="button" class="btn utama" ${ada ? '' : 'disabled aria-describedby="ringkasBorang"'} data-selesai="sah">SELESAI</button>`;

  $('borang').innerHTML = borangHTML(state.guru, senarai);

  // Guru hanya boleh cetak/kongsi selepas SELESAI dan tiada rekod bulan ini tertinggal di telefon
  const tertinggal = gilir().some(q => q.tarikh.startsWith(state.bulan) && q.jenis === state.jenis);
  const sebab = !s
    ? 'Dibuka selepas anda tekan SELESAI.'
    : tertinggal ? 'Ada rekod bulan ini belum atau gagal dihantar. Buka semula dan selesaikan di tab Senarai.' : '';
  $('borang').classList.toggle('tiada-cetak', !!sebab); // sekat juga cetakan melalui menu pelayar
  const btn = document.querySelector('[data-cetak="borang"]');
  btn.disabled = !!sebab;
  btn.classList.toggle('utama', !sebab);
  $('sebabCetak').textContent = sebab || 'Tandatangan borang dan hantar kepada S/U.';
}

export function initBorangPage({ onRender }) {
  $('btnBesar').onclick = () => {
    const besar = $('borang').classList.toggle('besar');
    $('btnBesar').textContent = besar ? 'Kecilkan' : 'Besarkan';
    $('btnBesar').setAttribute('aria-pressed', besar);
    skalaBorang();
  };

  $('fLain').onsubmit = async e => {
    e.preventDefault();
    const bulan = state.bulan;
    const guru = state.guru.id;
    const keterangan = $('lainKet').value.trim();
    const jumlahRm = Number($('lainRm').value || 0);
    try {
      await api({ action: 'lain', bulan, keterangan, rm: jumlahRm });
      state.lain = state.lain.filter(l => !(l.guru === guru && l.bulan === bulan));
      if (jumlahRm) state.lain.push({ guru, bulan, keterangan, rm: Math.round(jumlahRm * 100) / 100 });
      kemasCacheDariState();
      document.activeElement.blur();
      onRender();
      mesej('Tuntutan lain disimpan');
    } catch (err) {
      mesej(err.message, true);
    }
  };

  $('kotakSelesai').onclick = async e => {
    const btn = e.target.closest('[data-selesai]');
    if (!btn) return;
    const batal = btn.dataset.selesai === 'batal';
    const bulan = state.bulan;
    const jenis = state.jenis;
    const bln = `${NAMA_JENIS[jenis]} ${namaBulan(bulan)}`;

    const ok = await sahkan(
      batal ? `Buka semula ${bln}?` : `Tandakan ${bln} SELESAI?`,
      batal
        ? 'Status akan bertukar kepada BELUM SELESAI dan rekod boleh diubah semula.'
        : 'Rekod bulan ini akan dikunci supaya Setiausaha dapat memproses tuntutan.',
      batal ? 'Buka semula' : 'Ya, SELESAI'
    );
    if (!ok) return;

    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Memproses...';
    mesej('Menghantar...');
    try {
      await hantar(onRender);
      // Buka semula sentiasa dibenarkan, supaya rekod gagal boleh dibetulkan
      if (!batal && gilir().some(q => q.tarikh.startsWith(bulan))) {
        throw new Error('Ada rekod bulan ini belum atau gagal dihantar. Semak tab Senarai.');
      }
      await api({ action: 'selesai', bulan, jenis, batal });
      state.selesai = state.selesai.filter(s => !(s.guru === state.guru.id && s.bulan === bulan && (s.jenis || 'quran') === jenis));
      if (!batal) {
        state.selesai.push({
          guru: state.guru.id,
          bulan,
          jenis,
          masa: new Date().toLocaleString('sv').slice(0, 16),
        });
      }
      kemasCacheDariState();
      onRender();
      mesej(batal ? 'Dibuka semula' : 'Ditandakan SELESAI');
    } catch (err) {
      btn.disabled = false;
      btn.textContent = label;
      mesej(err.message, true);
    }
  };
}
