# Panduan Admin

Untuk Setiausaha atau pentadbir yang mengurus guru dan tuntutan. Admin juga guru biasa: semua tab guru masih ada, ditambah tab **Admin**.

Lihat juga: [panduan-guru.md](panduan-guru.md) · [panduan-serahan.md](panduan-serahan.md) · [data.md](data.md)

## Tambah guru baharu
Guru boleh mendaftar sendiri di laman (had 20 sehari; kunci `had_daftar` dalam Tetapan). Akaun baharu berstatus **Baru** sehingga disahkan. Cara manual:

1. Buka Google Sheet **Tuntutan Kelas**, tab **Guru**.
2. Isi satu baris baharu dengan **nama**, **kp** dan **telefon** sahaja.
3. Pilih menu **Tuntutan Kelas → Jana token & pautan guru**. Lajur `id`, `token` dan `link` terisi sendiri.
4. Tekan **Hantar** di lajur `whatsapp` (lajur K). WhatsApp dibuka ke nombor guru itu bersama pautan dan cara guna. Semak mesej, kemudian tekan Send. **Jangan hantar ke kumpulan.**

## Admin dan S/U
- **Admin utama:** lajur `admin` = `ya` dalam tab Guru. Mengurus semua bahagian dan akaun.
- **S/U Al-Quran atau Kelas Tambahan:** dilantik oleh admin utama di tab **Admin** (kad Lantikan), mengikut tahun. S/U hanya nampak bahagiannya. Jangan letak `ya` pada baris S/U.

Sesiapa yang perlu menambah guru dalam Sheet mesti diberi akses **Editor** melalui butang Share.

## Urus akaun guru (admin utama, tab Admin)
Tekan **Akaun guru** untuk membuka senarai (bilangan akaun baharu ditunjukkan di situ), kemudian tekan nama guru untuk memaparkan butirannya.
- **Status:** Baru, Disahkan, Ditangguh (tidak boleh masuk) atau Disekat (tidak boleh masuk atau daftar semula).
- **Jenis kelas**, **Salin pautan**, **Reset PIN**, dan **Padam** (hanya akaun tanpa rekod).
- **Pautan terdedah atau telefon hilang:** kosongkan sel **token** guru itu dan jana semula, kemudian hantar pautan baharu.

## Tetapan
Dalam tab **Tetapan** di Sheet (lajur `kunci` dan `nilai`):

| Kunci | Contoh | Maksud |
|---|---|---|
| `kadar` | `30` | Kadar RM sejam. Jika tiada, RM30 |
| `jadual` | (diisi aplikasi) | ID fail jadual semasa dan tarikh muat naik. Jangan ubah manual |
| `site` | `https://etuntutan.mtaqpc.edu.my/` | Alamat laman untuk pautan guru |
| `had_daftar` | `20` | Had pendaftaran sehari |
| `intensif` | `7` | Bilangan kelas intensif (Kelas 1 hingga Kelas 7) untuk musim cuti. Kosongkan untuk menutup. Rekod lama tidak terjejas |

## Jadual guru bertugas (setiap bulan)
Guru nampak butang **Jadual** (ikon kalendar) di bahagian atas. Apabila ditekan, jadual dipaparkan dalam tetingkap, dengan pautan **Buka penuh**.

**Untuk SU Quran (setiap bulan):**
1. Buka pautan peribadi SU (SU mesti sudah dilantik, atau admin utama).
2. Tekan tab **Admin**.
3. Dalam kad **Jadual kelas bulanan**, tekan **Muat naik** dan pilih PDF atau gambar.
4. Siap. Fail baru menggantikan yang lama serta-merta.

Nota:
- Satu jadual sahaja pada satu masa. Fail lama dihantar ke Trash Drive pemilik Sheet (boleh dipulihkan dalam 30 hari).
- Gambar dari kamera dikecilkan automatik. Saiz maksimum 10MB.
- Fail disimpan dalam folder Drive **Jadual Kelas (e-Tuntutan)** milik pemilik Sheet, dikongsi sebagai *sesiapa yang ada pautan boleh lihat* supaya guru boleh melihatnya tanpa log masuk Google.

## Tab Admin
- Kad atas menunjukkan jumlah RM bulan itu, bilangan guru yang selesai dan butang cetak.
- Senarai menunjukkan nama, bilangan kelas, jam, RM dan status setiap guru. Tekan nama untuk butang cetak. Senarai disusun mengikut nama; gunakan penapis **Belum** untuk melihat guru yang belum selesai.
- Cetak borang setiap guru, atau semua sekali dengan **Cetak semua**.
- Telefon dan tablet: tekan **Tunjuk pratonton borang** untuk melihat borang.

### Urusan tuntutan
- **Senarai penerima:** satu halaman senarai nama, No. KP, jam dan RM semua guru.
- **Surat tuntutan:** surat permohonan kepada Pengetua bersama lampiran senarai penerima. Pilih **Save as PDF** dalam tetingkap cetak.

### Tab Syahadah (admin Al-Quran dan admin utama)
- Buka tab **Syahadah** (telefon: butang **Lagi**, kemudian Syahadah). Pilih bulan di atas, tekan **Tambah bacaan syahadah**, isi nama pelajar, kategori (5/10/20/30 juz; bagi 30 juz, rekod satu bacaan untuk setiap guru dan setiap bahagian 5 juz), guru syahadah, muka surat, tarikh, masa dan jenis bayaran, kemudian **Simpan**. Tekan satu bacaan dalam senarai untuk **Ubah** atau **Padam**.
- **Waktu PDP:** RM10 × bilangan juz. **Luar PDP:** RM15 × bilangan juz (masa tidak mempengaruhi bayaran). Kadar boleh ditukar dengan kunci `kadar_juzuk` dan `kadar_juzuk_luar` dalam tab Tetapan.
- **Jadual syahadah:** satu muka A4 mendatar dengan catatan dan ringkasan jumlah setiap guru. **Surat syahadah:** surat permohonan kepada Pengetua (ditandatangani Penolong Kanan Al-Quran seperti surat Al-Quran), surat sahaja; cetak jadual syahadah secara berasingan sebagai lampiran.

## Aliran hujung bulan
1. Ingatkan guru menekan **SELESAI** di tab Borang.
2. Di tab Admin, pastikan semua guru berstatus Selesai.
3. Cetak borang, senarai penerima dan surat tuntutan. Amaran akan menyenaraikan akaun belum disahkan dan guru belum SELESAI.
4. Jika ada pembetulan, guru menekan **Buka semula untuk ubah**, betulkan, kemudian SELESAI semula.
