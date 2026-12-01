# e-Tuntutan Mengajar

Laman web untuk guru merekod kelas Al-Quran dan Kelas Tambahan yang diajar serta menjana Borang Tuntutan Mengajar (MTAQ Pulai Chondong) pada hujung bulan. Semua data disimpan dalam satu Google Sheet sekolah.

| | |
|---|---|
| **Laman** | https://etuntutan.mtaqpc.edu.my/ (GitHub Pages) |
| **Pelayan** | Google Apps Script (`backend/Code.gs`) yang terikat pada Google Sheet "Tuntutan Kelas" |
| **Pangkalan data** | Google Sheet sekolah |

## Ciri utama
- **Log masuk** dengan No. telefon dan PIN 4 digit, atau pautan peribadi. Guru baharu boleh mendaftar sendiri.
- **Dua jenis kelas:** Al-Quran dan Kelas Tambahan, dengan S/U (PIC) bagi setiap bahagian.
- **Catat** kelas selepas mengajar: tarikh, Tingkatan, masa mula dan tamat (setiap 15 minit). Amaran jika bertindih.
- **Simpan serta-merta** dengan gilir di telefon: rekod tidak hilang walaupun tiada internet.
- **Borang** bulanan dengan jumlah jam dan RM. Butang **SELESAI** mengunci bulan itu.
- **Admin:** status semua guru, senarai penerima imbuhan dan surat tuntutan (PDF).
- Kadar sejam dan kelas intensif ditetapkan dalam Sheet.
- Boleh dipasang di skrin utama telefon (PWA).

## Pemasangan & Pembangunan Tempatan

Projek ini tidak memerlukan `npm install` atau langkah binaan (*build step*). Hanya Node.js (v20+) atau Python 3 diperlukan untuk menjalankan pelayan tempatan dan ujian unit.

1. **Klon repositori:**
   ```bash
   git clone <url-repositori>
   cd tuntutan-kelas
   ```

2. **Konfigurasi (jika perlu tukar pelayan Apps Script):**
   - Rujuk `.env.example` untuk senarai pemboleh ubah konfigurasi.
   - Kemas kini `API` dalam `src/config/appConfig.js` dan `SITE` dalam `backend/Code.gs` mengikut URL deployment anda.

3. **Jalankan pelayan tempatan:**
   Oleh kerana frontend menggunakan ES Modules (`<script type="module">`), buka laman melalui pelayan HTTP tempatan (bukan terus `file://`):
   ```bash
   python -m http.server 8080
   # atau
   npx serve .
   ```
   Kemudian buka `http://localhost:8080` di pelayar.

4. **Jalankan ujian unit:**
   ```bash
   node --test tests/*.test.js
   node tests/devServer.js   # cuba aplikasi tanpa Google
   ```

## Deploy

- **Frontend (GitHub Pages):** Push perubahan ke branch `main`. GitHub Pages akan menerbitkan fail statik dari root (`/`) dalam masa 1–2 minit.
- **Backend (`backend/Code.gs`):** Tampal kandungan `backend/Code.gs` ke **Extensions → Apps Script** dalam Google Sheet, jalankan fungsi **setup** sekali, kemudian pilih **Deploy → Manage deployments → Edit → New version → Deploy**. Jangan cipta deployment baharu supaya URL `/exec` kekal sama.

## Dokumen

| Dokumen | Untuk siapa |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Pembangun: struktur folder, aliran data & keputusan reka bentuk |
| [docs/panduan-guru.md](docs/panduan-guru.md) | Guru: catat kelas, Borang, SELESAI |
| [docs/panduan-admin.md](docs/panduan-admin.md) | Admin / Setiausaha: tambah guru, pautan, tetapan, tuntutan |
| [docs/panduan-serahan.md](docs/panduan-serahan.md) | Pengganti: akses, sandaran, pemulihan |
| [docs/pembangunan.md](docs/pembangunan.md) | Pembangun: kemas kini laman dan `backend/Code.gs` |
| [docs/data.md](docs/data.md) | Struktur Sheet dan API |
| [CHANGELOG.md](CHANGELOG.md) | Sejarah perubahan |

## Privasi
Repo ini **awam**. Jangan commit senarai guru, No. KP, nombor telefon atau eksport Sheet. Fail seperti ini sudah dikecualikan dalam `.gitignore`.
