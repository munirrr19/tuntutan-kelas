import { BARIS_PENERIMA, BARIS_SEHALAMAN, BARIS_SYAHADAH, BULAN, KATEGORI } from '../config/appConfig.js';
import { state } from '../state/store.js';
import { hariTeks, masaTeks, namaBulan, tarikhHijri, tarikhTeks } from '../utils/dateTime.js';
import { $, esc, jamTeks, jumlah, lebarTeks, namaSurat, pecah, pecahBorang, rm } from '../utils/format.js';

const KEPALA = `<div class="kepala"><img src="assets/logo.png" alt=""><div>
      <div class="ar">معهد تحفيظ القرءان والقراءات</div>
      <b>MAAHAD TAHFIZ AL QURAN WAL QIRAAT</b><b>16600 PULAI CHONDONG</b></div></div>`;

// semua = termasuk rekod gagal dihantar (tab Senarai); borang dan jumlah tidak mengiranya
export const entriBulan = (idGuru, jenis = state.jenis, semua = false, b = state.bulan) =>
  state.entri
    .filter(x => x.guru === idGuru && x.jenis === jenis && x.tarikh.startsWith(b) && (semua || !x.gagal))
    .sort((a, b) => (a.tarikh + a.mula).localeCompare(b.tarikh + b.mula));

export const statusSelesai = (idGuru, b = state.bulan, jenis = state.jenis) =>
  state.selesai.find(s => s.guru === idGuru && s.bulan === b && s.jenis === jenis);

export const lainBulan = (idGuru, jenis = state.jenis, b = state.bulan) =>
  jenis === 'tambahan' ? state.lain.find(l => l.guru === idGuru && l.bulan === b) : undefined;

export const jumlahBayaran = (idGuru, senarai, jenis, b) =>
  jumlah(senarai) * state.kadarSejam + (lainBulan(idGuru, jenis, b)?.rm || 0);

export const disekat = g => g.status === 'tangguh' || g.status === 'sekat';

export const senaraiBayaran = (jenis = state.jenisAdmin) =>
  state.semuaGuru
    .filter(g => !disekat(g))
    .map(g => ({ g, senarai: entriBulan(g.id, jenis), lain: lainBulan(g.id, jenis)?.rm || 0 }))
    .filter(x => x.senarai.length || x.lain)
    .sort((a, b) => a.g.nama.localeCompare(b.g.nama, 'ms'));

const jumlahSemua = (ada, jenis) => ada.reduce((s, x) => s + jumlahBayaran(x.g.id, x.senarai, jenis), 0);

const medanKepala = profil => {
  const [thn, bln] = state.bulan.split('-');
  return `<div class="medan" style="justify-content:flex-end"><b>BULAN :</b><span style="flex:0 0 35mm">${BULAN[bln - 1].toUpperCase()}</span><b>TAHUN :</b><span style="flex:0 0 25mm">${thn}</span></div>
    <div class="medan"><b>NAMA :</b><span>${esc(profil.nama)}</span></div>
    <div class="medan"><b>NO KAD PENGENALAN :</b><span>${esc(profil.kp)}</span><b>NO TELEFON :</b><span>${esc(profil.telefon)}</span></div>`;
};

// Teks yang tidak muat sebaris dicetak dengan huruf kecil supaya blok tandatangan kekal dalam muka A4
const selTeks = (s, had) => `<td${lebarTeks(s) > had ? ' class="panjang"' : ''}>${esc(s)}</td>`;

function quranHTML(profil, senarai) {
  const jumlahJam = jumlah(senarai);
  const halaman = pecahBorang(senarai, BARIS_SEHALAMAN);
  const selesaiPada = statusSelesai(profil.id, state.bulan, 'quran');
  const kadar = state.kadarSejam;

  return halaman.map((h, hi) => `<div class="halaman">${KEPALA}
    <div class="tajuk">BORANG TUNTUTAN MENGAJAR KELAS AL-QURAN</div>
    ${medanKepala(profil)}
    <p>Dengan ini, saya menuntut bayaran mengajar kelas Al Quran di Maahad Tahfiz Al Quran Wal Qiraat sebagaimana kenyataan berikut:</p>
    <table><thead><tr><th style="width:6%">BIL</th><th style="width:13%">TARIKH</th><th style="width:11%">HARI</th><th style="width:12%">TINGKATAN</th><th style="width:25%">MASA</th><th style="width:11%">JUMLAH JAM</th><th>CATATAN</th></tr></thead>
    <tbody>${Array.from({ length: h.baris }, (_, i) => {
      const x = h.rekod[i];
      const bil = h.mula + i + 1;
      return x
        ? `<tr><td>${bil}</td><td>${tarikhTeks(x.tarikh)}</td><td>${hariTeks(x.tarikh)}</td><td>${esc(x.tingkatan)}</td><td>${masaTeks(x.mula)} – ${masaTeks(x.tamat)}</td><td>${jamTeks(x.jam)}</td>${selTeks(x.catatan, 15.9)}</tr>`
        : `<tr><td>${bil}</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`;
    }).join('')}</tbody></table>
    ${hi < halaman.length - 1 ? '<p style="text-align:right"><i>bersambung...</i></p>' : `
    <p style="margin:3mm 0 0"><b>JUMLAH JAM MENGAJAR</b></p>
    <div class="kotak">JUMLAH KESELURUHAN JAM MENGAJAR <b>${jamTeks(jumlahJam)}</b> JAM X RM${kadar}<br>
      <b style="font-size:12pt">JUMLAH KESELURUHAN, RM : ${rm(jumlahJam * kadar)}</b></div>
    <div class="tt">
      <div>Nama dan tandatangan guru<div class="ruang"></div>( ${esc(profil.nama) || '&nbsp;'.repeat(60)} )
        <br>Tarikh : ${selesaiPada ? tarikhTeks(selesaiPada.masa.slice(0, 10)) : '..............................'}</div>
      <div>Disemak oleh :<div class="ruang"></div>(......................................................)<br>Setiausaha Al - Quran<br>Maahad Tahfiz Al Quran Wal Qiraat<br>Tarikh : ..............................</div></div>`}
  </div>`).join('');
}

function tambahanHTML(profil, senarai) {
  const jam = jumlah(senarai);
  const halaman = pecah(senarai, BARIS_SEHALAMAN);
  const kadar = state.kadarSejam;
  const lain = lainBulan(profil.id, 'tambahan');
  const ikut = k => rm(jumlah(senarai.filter(x => x.kategori === k)) * kadar);

  return halaman.map((h, hi) => {
    const akhir = hi === halaman.length - 1;
    return `<div class="halaman tambahan">${KEPALA}
    <div class="tajuk">BORANG TUNTUTAN MENGAJAR KELAS TAMBAHAN</div>
    ${medanKepala(profil)}
    <p>Dengan ini, saya menuntut bayaran mengajar kelas tambahan di Maahad Tahfiz Al-Quran Wal Qiraat sebagaimana kenyataan berikut:</p>
    <table><thead><tr><th style="width:6%">BIL</th><th style="width:13%">TARIKH</th><th style="width:16%">TINGKATAN</th><th style="width:25%">MASA</th><th style="width:28%">MATA PELAJARAN</th><th>JUMLAH JAM</th></tr></thead>
    <tbody>${Array.from({ length: BARIS_SEHALAMAN }, (_, i) => {
      const x = h[i];
      const bil = hi * BARIS_SEHALAMAN + i + 1;
      return x
        ? `<tr><td>${bil}</td><td>${tarikhTeks(x.tarikh)}</td><td>${esc(x.tingkatan.replaceAll(' + ', '+'))}</td><td>${masaTeks(x.mula)} – ${masaTeks(x.tamat)}</td>${selTeks(x.subjek, 24)}<td>${jamTeks(x.jam)}</td></tr>`
        : `<tr><td>${bil}</td><td></td><td></td><td></td><td></td><td></td></tr>`;
    }).join('')}
    ${akhir ? `<tr><td colspan="5" class="catatan"><b>JUMLAH JAM MENGAJAR</b></td><td><b>${jamTeks(jam)}</b></td></tr>` : ''}</tbody></table>
    ${!akhir ? '<p style="text-align:right"><i>bersambung...</i></p>' : `
    <div class="jum"><div><b>Jumlah tuntutan:</b><br>${jamTeks(jam)} jam × RM${kadar} = <b>RM${rm(jam * kadar)}</b><br><br>
      <b>Tuntutan-tuntutan lain:</b><br>Nyatakan: ${lain ? esc(lain.keterangan) : '..............................'}<br><b>RM${lain ? rm(lain.rm) : ''}</b></div>
      <div>${KATEGORI.map(k => `<div class="jum-baris"><span>${k}</span><span>: RM ${ikut(k)}</span></div>`).join('')}
      <br><b style="font-size:12pt">JUMLAH KESELURUHAN, RM ${rm(jam * kadar + (lain?.rm || 0))}</b></div></div>
    <div class="tandatangan"><div class="penuh">Nama dan tandatangan guru:<div class="ruang"></div>( ${esc(profil.nama) || '&nbsp;'.repeat(60)} )</div>
      <div>Disemak oleh:<div class="ruang"></div>(......................................................)<br>S/U Kecemerlangan<br><br>Tarikh: ..............................</div>
      <div>Disahkan oleh:<div class="ruang"></div>(......................................................)<br>Pengetua/PKP<br><br>Tarikh: ..............................</div></div>`}
  </div>`;
  }).join('');
}

export const borangHTML = (profil, senarai, jenis = state.jenis) =>
  (jenis === 'tambahan' ? tambahanHTML : quranHTML)(profil, senarai);

const TEKS = {
  quran: {
    tajuk: 'SENARAI PENERIMA IMBUHAN<br>KELAS AL-QURAN MALAM &amp; HUJUNG MINGGU',
    penyedia: 'Setiausaha Al - Quran',
    kepala: 'Panitia Al-Quran',
    perkara: 'KELAS AL-QURAN MALAM DAN HUJUNG MINGGU',
    makluman: 'Untuk makluman pihak tuan bahawa Unit Al-Quran dan Tahfiz MTAQWQ telah menyusun jadual bertugas bagi setiap guru Al-Quran untuk memantau kelas Al-Quran bagi meningkatkan prestasi hafalan Al-Quran di kalangan pelajar.',
    bertugas: 'yang bertugas kelas Al-Quran sebagaimana senarai dan jadual yang dilampirkan',
    ttd: { nama: 'NORRUZAIMI BIN RUSMAN', jawatan: 'Penolong Kanan Al-Quran' },
  },
  tambahan: {
    tajuk: 'SENARAI PENERIMA IMBUHAN<br>KELAS TAMBAHAN',
    penyedia: 'S/U Kecemerlangan',
    kepala: 'Unit Kecemerlangan',
    perkara: 'KELAS TAMBAHAN',
    makluman: 'Untuk makluman pihak tuan bahawa Unit Kecemerlangan MTAQWQ telah menyusun kelas tambahan SMTQ, SPM, STAM/STTQ dan Menengah Rendah bagi meningkatkan prestasi akademik pelajar.',
    bertugas: 'yang mengajar kelas tambahan sebagaimana senarai yang dilampirkan',
    ttd: { nama: '', jawatan: 'S/U Kecemerlangan' },
  },
};

// Nama dan jawatan penandatangan surat yang ditetapkan admin, atau lalai
export function penandatangan(jenis) {
  const x = state.ttd?.[jenis] || {};
  return { nama: x.nama || TEKS[jenis].ttd.nama, jawatan: x.jawatan || TEKS[jenis].ttd.jawatan };
}

export function ringkasanHTML() {
  const jenis = state.jenisAdmin;
  const ada = senaraiBayaran(jenis);
  const jam = ada.reduce((s, x) => s + jumlah(x.senarai), 0);

  const halaman = pecah(ada, BARIS_PENERIMA);

  return halaman.map((h, hi) => `<div class="halaman">${KEPALA}
    <div class="tajuk">${TEKS[jenis].tajuk}<br>BULAN ${namaBulan(state.bulan).toUpperCase()}</div>
    <table><thead><tr><th style="width:7%">BIL</th><th>NAMA</th><th style="width:20%">NO KAD PENGENALAN</th><th style="width:9%">JAM</th><th style="width:14%">JUMLAH (RM)</th><th style="width:12%">STATUS</th></tr></thead>
    <tbody>${h.map(({ g, senarai }, i) => `<tr><td>${hi * BARIS_PENERIMA + i + 1}</td><td class="catatan">${esc(g.nama)}</td><td>${esc(g.kp)}</td><td>${jamTeks(jumlah(senarai))}</td>
      <td>${rm(jumlahBayaran(g.id, senarai, jenis))}</td><td>${statusSelesai(g.id, state.bulan, jenis) ? 'Selesai' : 'Belum'}</td></tr>`).join('')}
    ${hi < halaman.length - 1 ? '</tbody></table><p style="text-align:right"><i>bersambung...</i></p>' : `<tr><td colspan="3"><b>JUMLAH (${ada.length} GURU)</b></td><td><b>${jamTeks(jam)}</b></td><td><b>${rm(jumlahSemua(ada, jenis))}</b></td><td></td></tr></tbody></table>
    <div class="tt"><div>Disediakan oleh :<div class="ruang"></div>(......................................................)<br>${TEKS[jenis].penyedia}</div>
      <div>Tarikh : ..............................</div></div>`}
  </div>`).join('');
}

const MTAQ = 'Maahad Tahfiz Al-Quran Wal Qiraat,<br>16600 Pulai Chondong,<br>Kelantan.';

function mukaSurat(t, ttd, bln, jumlahRM) {
  const kini = new Date();
  return `<div class="halaman surat">
    <p>${t.kepala},<br>${MTAQ}</p><hr>
    <div class="alamat"><p>Ke majlis,<br><br>YBrs Pengetua,<br>${MTAQ}</p>
      <p>Ruj. Kami: 700-1/26 (&nbsp;&nbsp;&nbsp;)<br>Tarikh: ${tarikhHijri(kini)}<br>Bersamaan: ${kini.getDate()} ${BULAN[kini.getMonth()]} ${kini.getFullYear()}</p></div>
    <p>Tuan,</p>
    <p style="margin-top:9mm"><b>POHON PERUNTUKAN BAYARAN IMBUHAN ${t.perkara} BAGI BULAN ${bln}</b></p>
    <p>Dengan segala hormatnya perkara di atas adalah dirujuk.</p>
    <ol start="2">
      <li>${t.makluman}</li>
      <li>Sehubungan dengan itu kami memohon peruntukan kewangan sebanyak <b>RM${rm(jumlahRM)}</b> sebagai bayaran imbuhan kepada guru-guru ${t.bertugas}.</li>
      <li>Semoga permohonan ini mendapat perhatian dan pertimbangan daripada pihak tuan dan seterusnya saya dahului dengan ucapan ribuan terima kasih.</li>
    </ol>
    <p>Sekian, terima kasih.</p>
    <p><b><i>“RAJA DAN RAKYAT, BERPISAH TIADA”</i></b></p>
    <p><b><i>“SEMOGA ALLAH MELINDUNGI TUANKU DUNIA DAN AKHIRAT”</i></b></p>
    <p>Saya Yang Menjalankan Amanah,</p>
    <p style="margin-top:18mm"><b>(${ttd.nama ? esc(ttd.nama.toUpperCase()) : '.'.repeat(50)})</b><br>${esc(ttd.jawatan)},<br>Maahad Tahfiz Al-Quran Wal Qiraat</p>
  </div>`;
}

export function suratHTML() {
  const jenis = state.jenisAdmin;
  const t = TEKS[jenis];
  const ttd = penandatangan(jenis);
  const ada = senaraiBayaran(jenis);
  const bln = namaBulan(state.bulan).toUpperCase();
  const kadar = state.kadarSejam;
  const jumlahRM = jumlahSemua(ada, jenis);
  const ribu = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const halaman = pecah(ada, BARIS_PENERIMA);
  const lampiran = halaman.map((h, hi) => `<div class="halaman surat">
    <div class="tajuk" style="font-size:14pt;margin-top:6mm">${t.tajuk}<br>BULAN ${bln}</div>
    <table class="penerima"><thead><tr><th style="width:6%">BIL</th><th>NAMA</th><th style="width:${jenis === 'tambahan' ? 34 : 25}%">KEKERAPAN</th><th style="width:19%">JUMLAH (RM)</th></tr></thead>
    <tbody>${Array.from({ length: halaman.length > 1 ? h.length : Math.max(23 - h.filter(x => x.lain || x.g.nama.length > 30).length, h.length) }, (_, i) => {
      const x = h[i];
      const j = x && jumlah(x.senarai);
      const lain = x?.lain ? `<span class="lain">+ RM${rm(x.lain)} (lain)</span>` : '';
      return `<tr><td>${hi * BARIS_PENERIMA + i + 1}</td><td class="catatan">${x ? esc(namaSurat(x.g.nama)) : ''}</td>
        <td>${x ? `<div class="kekerapan"><span>${jamTeks(j)} Jam</span><span>x</span><span>RM${kadar}</span>${lain}</div>` : ''}</td><td>${x ? ribu(jumlahBayaran(x.g.id, x.senarai, jenis)) : ''}</td></tr>`;
    }).join('')}
    ${hi < halaman.length - 1 ? '</tbody></table><p style="text-align:right"><i>bersambung...</i></p>' : `<tr><td colspan="3"><b>Jumlah</b></td><td><b>${ribu(jumlahRM)}</b></td></tr></tbody></table>
    <p>Jumlah imbuhan bagi setiap jam bertugas ialah sebanyak RM${rm(kadar)} ***</p>`}
  </div>`).join('');

  return mukaSurat(t, ttd, bln, jumlahRM) + lampiran;
}

// ---- Klaim syahadah: jadual A4 mendatar (satu muka) dan surat permohonan ----
export const syahadahBulan = () =>
  state.syahadah
    .filter(x => x.tarikh.startsWith(state.bulan))
    .sort((a, b) => (a.tarikh + a.mula).localeCompare(b.tarikh + b.mula));

// Waktu PDP: RM10 sejuzuk; luar PDP: RM15 sejuzuk
const kadarSyahadah = x => (x.jenis === 'luar' ? state.kadarJuzukLuar : state.kadarJuzuk);
// Pelajar 30 juz dibahagi kepada 6 bahagian: setiap panel menilai (dan dibayar) 5 juz
const juzukDibayar = x => (x.kategori === '30' ? 5 : Number(x.kategori));
export const imbuhanSyahadah = x => juzukDibayar(x) * kadarSyahadah(x);
export const formulaSyahadah = x => `RM ${kadarSyahadah(x)} × ${juzukDibayar(x)}`;

// Jumlah mengikut panel penilai, dengan pecahan jika bertugas lebih sekali
const ringkasSyahadah = senarai => {
  const kumpul = new Map();
  senarai.forEach(x => kumpul.set(x.guru, [...(kumpul.get(x.guru) || []), imbuhanSyahadah(x)]));
  return [...kumpul].sort((a, b) => a[0].localeCompare(b[0], 'ms')).map(([guru, v]) => ({ guru, v, jumlah: v.reduce((s, n) => s + n, 0) }));
};
const jumlahSyahadah = senarai => senarai.reduce((s, x) => s + imbuhanSyahadah(x), 0);

// Satu muka selagi muat (anggaran mm: baris 7.6, baris ringkasan 4.4, ruang tinggal 162); jika tidak, sambung
const muatSemuka = (baris, guru) => baris * 7.6 + (guru + 2) * 4.4 <= 162;

export function syahadahHTML() {
  const senarai = syahadahBulan();
  const guru = ringkasSyahadah(senarai).length;
  const halaman = muatSemuka(senarai.length, guru) ? [senarai] : pecah(senarai, BARIS_SYAHADAH);
  if (!muatSemuka(halaman.at(-1).length, guru)) halaman.push([]); // ringkasan di muka sendiri
  const jumlahRM = jumlahSyahadah(senarai);
  return halaman.map((h, hi) => {
    const akhir = hi === halaman.length - 1;
    return `<div class="halaman mendatar syahadah">
    <div class="tajuk">JADUAL BACAAN SYAHADAH MTAQ BULAN ${namaBulan(state.bulan).toUpperCase()}</div>
    <table><thead><tr><th style="width:4%">BIL</th><th style="width:21%">NAMA PELAJAR</th><th style="width:8%">KATEGORI</th><th style="width:11%">GURU SYAHADAH</th><th style="width:13%">MUKA SURAT</th><th style="width:13%">WAKTU BACAAN</th><th style="width:10%">TARIKH BACAAN</th><th style="width:11%">IMBUHAN</th><th>JUMLAH</th></tr></thead>
    <tbody>${h.map((x, i) => `<tr><td>${hi * BARIS_SYAHADAH + i + 1}</td><td class="catatan">${esc(x.pelajar)}</td><td>${esc(x.kategori)}</td><td>${esc(x.guru)}</td>
      <td>${esc(x.muka).replace(' (', '<br>(')}</td><td>${masaTeks(x.mula)} –<br>${masaTeks(x.tamat)}</td><td>${tarikhTeks(x.tarikh)}</td><td>${formulaSyahadah(x)}</td><td>RM${rm(imbuhanSyahadah(x))}</td></tr>`).join('')}
    ${akhir ? `<tr class="jumlah"><td colspan="8"><b>JUMLAH</b></td><td><b>RM${rm(jumlahRM)}</b></td></tr>` : ''}</tbody></table>
    ${!akhir ? '<p style="text-align:right"><i>bersambung...</i></p>' : `<div class="syahadah-bawah">
      <div class="catatan-syahadah"><b>CATATAN;</b><br>1. BAYARAN WAKTU PDP 1 JUZUK = RM ${state.kadarJuzuk}<br>2. BAYARAN LUAR PDP 1 JUZUK = RM ${state.kadarJuzukLuar}</div>
      <div class="ringkas-syahadah"><b>CLAIM BULAN ${BULAN[state.bulan.slice(5) - 1].toUpperCase()} (GURU):</b>
        ${ringkasSyahadah(senarai).map(g => `<div><span>${esc(g.guru)}</span><span>${g.v.length > 1 ? g.v.map(rm).join(' + ') + ' = ' : ''}RM ${rm(g.jumlah)}</span></div>`).join('')}
        <div class="jum-akhir"><span>JUMLAH</span><span>RM ${rm(jumlahRM)}</span></div></div></div>`}
  </div>`;
  }).join('');
}

export function suratSyahadahHTML() {
  const senarai = syahadahBulan();
  const tahun = state.bulan.slice(0, 4);
  const t = {
    kepala: 'Panitia Al-Quran',
    perkara: 'PANEL PENILAI UJIAN SYAHADAH',
    makluman: `Untuk makluman pihak tuan bahawa Unit Al-Quran dan Qiraat MTAQWQ telah menyusun jadual bertugas bagi guru Al-Quran yang terpilih untuk memantau Ujian Syahadah 5 juz, 10 juz, 20 juz dan 30 juz bagi melayakkan pelajar mendapat sijil penghargaan di majlis graduasi YIK ${tahun}.`,
    bertugas: 'yang bertugas ujian syahadah sebagaimana senarai yang dilampirkan',
  };
  return mukaSurat(t, penandatangan('quran'), namaBulan(state.bulan).toUpperCase(), jumlahSyahadah(senarai)) + syahadahHTML();
}

export function skalaBorang() {
  for (const kotak of [$('borang'), $('borangAdmin'), $('borangSyahadah')]) {
    const lebar = kotak.clientWidth - 16;
    if (lebar <= 0) continue;
    kotak.querySelectorAll('.halaman').forEach(h => {
      h.style.zoom = kotak.classList.contains('besar') ? 1 : Math.min(1, lebar / ((h.classList.contains('mendatar') ? 297 : 210) * 96 / 25.4));
    });
  }
}
