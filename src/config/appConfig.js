/**
 * Konfigurasi dan pemalar aplikasi.
 * URL API menunjuk kepada deployment Web App Google Apps Script.
 */
const API_LIVE = 'https://script.google.com/macros/s/AKfycbw9zaNiQtD7Z2TaqZCky1uiwonQTdCDmWte-rZWsaIH08MTRll5LtCvUE9QtouTrun0/exec';
// Sheet ujian (data rekaan). Kosong = belum disediakan; laman ujian tidak sekali-kali menggunakan API live
const API_UJIAN = 'https://script.google.com/macros/s/AKfycbz2iZ7BNz8513TmJbM9pkw2NdSWoD_41AGPZAuiR83sVVN1BAq4Qf2JHcSVQlf0cgCIXQ/exec';
const HOS_LIVE = ['munirrr19.github.io', 'etuntutan.mtaqpc.edu.my'];
const hos = globalThis.location?.hostname || '';

export const UJIAN = !HOS_LIVE.includes(hos);
// localhost: pelayan tiruan tests/devServer.js
export const API = ['localhost', '127.0.0.1'].includes(hos) ? '/api' : UJIAN ? API_UJIAN : API_LIVE;

export const NAMA_JENIS = { quran: 'Al-Quran', tambahan: 'Kelas Tambahan' };
export const KATEGORI = ['STAM/STTQ', 'SPM', 'SMTQ', 'Men. Ren'];
export const KELAS_TAMBAHAN = [1, 2, 3, 4, 5, 6].flatMap(t => [t + 'A', t + 'B']);

export const BULAN = [
  'Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun',
  'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember',
];

export const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];

export const BULAN_HIJRI = [
  'Muharam', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jamadilawal', 'Jamadilakhir',
  'Rejab', 'Syaaban', 'Ramadan', 'Syawal', 'Zulkaedah', 'Zulhijah',
];

export const TINGKATAN = [1, 2, 3, 4, 5, 6]
  .flatMap(t => [t + 'A', t + 'B'])
  .concat('Syahadah', 'Tahsin', 'Sanad');

// Klaim syahadah: muka surat lalai bagi setiap kategori juz (mushaf Madinah), boleh diubah semasa isi
export const MUKA_SYAHADAH = { 5: '1 – 101 (JUZ 1 – 5)', 10: '1 – 221 (JUZ 1 – 10)', 20: '1 – 401 (JUZ 1 – 20)', 30: '1 – 101 (JUZ 1 – 5)' };
export const BARIS_SYAHADAH = 20; // baris setiap muka jika jadual tidak muat satu muka (A4 mendatar)

export const BARIS_SEHALAMAN = 20;
// Senarai penerima dan lampiran surat: baris setiap muka A4 (ada ruang untuk nama dua baris)
export const BARIS_PENERIMA = 20;

export const PILIHAN_MASA = Array.from(
  { length: (23 * 60 - 6 * 60) / 15 + 1 },
  (_, i) => {
    const total = 6 * 60 + i * 15;
    return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
  }
);
