# Sejarah Perubahan

Butiran penuh: `git log`.

## 2026-12-30
- Syahadah: jadual dan ringkasan guru dicetak dalam satu muka selagi muat; surat syahadah kini surat sahaja (jadual dicetak berasingan).
- Syahadah: kategori **30 juz** ditambah; setiap bacaan (satu guru, satu bahagian) dibayar 5 juz. Perlu deploy semula `backend/Code.gs`.

## 2026-12-25
- Catat: susunan borang kembali seperti versi asal (senarai Tingkatan, Masa mula, Masa tamat dan Catatan sentiasa kelihatan; Simpan di bawah). Butang pantas yang dipilih kini ditanda hijau.

## 2026-12-24
- Senarai: rekod yang belum sampai ke pelayan ditanda **Belum dihantar**; status luar talian, belum dihantar dan gagal dipaparkan sebagai teks di header.
- Catat: butang Simpan dilumpuhkan bagi bulan yang sudah SELESAI; tarikh akan datang perlu disahkan sebelum disimpan.
- Tukar tab atau tekan Ubah sentiasa bermula di atas halaman.
- Kemasan: jarak label, dialog telefon, kad terkunci di Tetapan, petunjuk BIN/BINTI, menu Lagi ditutup dengan Esc.
- Catat: jumlah RM dan butang Simpan sentiasa kelihatan (telefon); jumlah bulan semasa dipaparkan; masa dan tempoh dipilih melalui chip; tempoh terakhir diingati; tajuk "Mengubah rekod", dan kembali ke Senarai selepas kemas kini atau batal.
- Senarai: baris padat dengan jumlah RM setiap kelas; tekan baris untuk Ubah atau Padam.
- Borang: tiga langkah (Semak, Selesai, Cetak); butang cetak berada di langkah 3; pratonton boleh dibesarkan.
- Borang: catatan dan mata pelajaran yang panjang dicetak dengan huruf kecil, dan baris kosong dikurangkan jika perlu, supaya blok tandatangan tidak terpotong.
- Admin: jumlah RM setiap guru terus kelihatan dalam senarai; jumlah bulan dan tiga butang cetak dalam satu kad; **Cetak semua** memberi amaran jika ada guru belum SELESAI atau akaun belum disahkan. Butang muat naik jadual kelas kini di luar lipatan Tetapan admin. Akaun guru dilipat, dan pratonton borang di telefon/tablet dibuka dengan butang.
- Syahadah: borang dilipat (terbuka sendiri jika bulan itu tiada bacaan); baris padat, tekan untuk Ubah atau Padam.
- Tetapan: maklumat yang dikunci dipaparkan sebagai teks, ada butang Batal, dan Tukar PIN dilipat.

## 2026-12-03
- Klaim syahadah (admin Al-Quran dan admin utama sahaja): tab baharu **Syahadah** (telefon: di bawah butang Lagi bersama Tetapan). Isi bacaan syahadah, cetak jadual A4 mendatar (jadual, catatan dan ringkasan guru dalam satu muka) dan surat permohonan imbuhan panel penilai. Tab Sheet baharu `Syahadah` dicipta automatik; Code.gs perlu dipasang semula.

## 2026-12-01
- Getaran pendek bila rekod disimpan (Android sahaja).
- Tab Admin: senarai guru dan Akaun guru dilipat; tekan nama untuk butiran dan butang.
- Tab Admin: senarai guru memaparkan nama dan tanda Selesai sahaja; tekan nama untuk butiran dan butang Cetak.
- iPhone: butang cetak tab Admin menjadi Kongsi PDF.
- Cetak dan Kongsi PDF borang guru dibuka selepas SELESAI sahaja (admin/S/U masih boleh cetak dari tab Admin).
- Tetapan: kad profil dan jenis kelas dikunci sehingga butang Ubah ditekan.
- Rekod yang ditolak pelayan tidak lagi dibuang; ditanda "Gagal dihantar" dalam Senarai.
- Pelayan mengira jam sendiri, menghadkan masa 6.00 pg hingga 11.00 mlm (setiap 15 minit) dan menolak rekod pendua.
- Senarai penerima dan lampiran surat: 20 guru setiap muka; amaran akaun belum disahkan dan belum SELESAI sebelum cetak.
- Nama sistem ditukar kepada **eTuntutan MTAQ** (Al-Quran dan Kelas Tambahan).
- Log masuk No. telefon dan PIN 4 digit, daftar sendiri, status akaun, log keluar.
- Kelas Tambahan: peranan guru, lantikan S/U, borang, surat dan senarai penerima.
- Lajur `whatsapp` dipindah ke K.
- Alamat baharu: https://etuntutan.mtaqpc.edu.my/

## 2026-11-21
- **Penstrukturan semula kod & kualiti (tanpa ubah rupa atau tingkah laku):**
  - Pecahkan `index.html` monolitik kepada modul berasingan: `styles/` (`tokens.css`, `layout.css`, `components.css`, `print.css`), `src/config/`, `src/state/`, `src/utils/`, `src/services/`, `src/components/`, dan `src/pages/`.
  - Pindahkan aset imej ke `assets/` (termasuk kemas kini `manifest.json`) dan `Code.gs` ke `backend/Code.gs`.
  - Baiki bug `padam()` supaya tidak membuang rekod dari gilir sebelum API berjaya, kemas kini cache tempatan selepas setiap mutasi, bersihkan `#k=<token>` daripada URL selepas disimpan, dan baiki sanitasi `esc()` untuk apostrof (`'`) bersama event delegation.
  - Buang duplikasi helper `teksSelesai` dan `!important` CSS yang tidak diperlukan; pindahkan semakan `console.assert` ke ujian unit dalam `tests/utils.test.js`.
  - Tambah `ARCHITECTURE.md`, `.env.example`, dan kemas kini `README.md` serta `docs/pembangunan.md`.
- Reka semula UI responsif (fungsi, data dan kandungan kekal): token jarak/jejari/tipografi, breakpoint mobile-first (360–767, ≥768, ≥1280), sasaran sentuh 44px sebenar, teks minimum 12px, kontras AA. Tablet: tab atas dan borang Catat 2 lajur. Desktop: KPI melekat, kawalan kiri dan pratonton A4 kanan. Cetakan A4 tidak berubah.
- Polish visual: header, tab dan kandungan sejajar pada satu lebar bekas; state hover (hanya peranti hover), active dan fokus konsisten; toast berbilang baris dan modal bottom-sheet dikemas.

## 2026-11-20
- Penambahbaikan penggunaan (rupa kekal): tanpa pautan peribadi dipaparkan arahan 3 langkah dan borang disembunyikan; mesej ralat kekal sehingga ditutup dan toast tidak lagi menutup Simpan; Tingkatan tiada lalai 1A (Simpan lumpuh sehingga dipilih) dan pilihan semasa sentiasa chip aktif; kawasan sentuh butang dilebarkan (Ubah/Padam, chip, Masa); cincin fokus papan kekunci; modal guna `<dialog>`; senarai kosong ada butang **+ Catat kelas** dan SELESAI yang lumpuh menerangkan sebabnya; istilah *pautan* dan *Surat tuntutan*.
- Butang **Jadual** di header: memaparkan jadual bulanan (PDF/gambar). SU Quran muat naik dari tab Admin; fail baru menggantikan yang lama.

## 2026-11-12
- Dokumentasi dalam `docs/`: panduan guru, admin, serahan, pembangunan dan struktur data. README diringkaskan.

## 2026-11-04
- Nama ditukar kepada **e-Tuntutan**; ikon baharu (bulat, latar telus).

## 2026-11-03
- Surat claim dicetak sebagai PDF (butang Muat turun Excel dibuang); cogan kata dan rujukan surat dikemas kini.
- Admin: surat claim dan tajuk Senarai Penerima Imbuhan.
- Borang: tarikh SELESAI di bawah nama guru.
- Hanya rekod setahun dimuat; simpanan menunggu kunci sehingga 30 saat dan dicuba semula automatik.
- Link guru dihantar melalui lajur whatsapp di Sheet.

## 2026-11-02
- Kelas intensif (Kelas 1..n) dikawal dari tab Tetapan.
- Admin: senarai semua guru, ringkasan bayaran; amaran kelas bertindih.
- Butang **SELESAI** di tab Borang: kunci rekod bulan dan tunjuk status kepada admin.
- Simpan serta-merta dengan gilir di peranti.
- Butang muat semula di header (mod app).
- Kelas Syahadah, Tahsin dan Daurah.
- Fail senarai kakitangan diabaikan oleh git (data peribadi).
- Tanya dahulu sebelum menukar akaun apabila link guru lain dibuka.
- Ikon app, manifest dan logo berwarna.
- Sifar di depan No KP dan telefon dipulihkan.
- Tarikh dipaparkan dengan nama hari; tarikh terakhir dikekalkan selepas simpan.
- **Ramai guru:** link peribadi, tab Guru dan halaman Admin.
- Pilihan masa setiap 15 minit.
- Versi pertama: website tuntutan kelas Al-Quran dengan backend Google Sheet.
