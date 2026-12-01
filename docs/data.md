# Struktur Data

Semua data dalam satu **Google Sheet** sekolah. `Code.gs` ialah skrip Apps Script yang terikat pada Sheet itu. Semua lajur diformat sebagai teks supaya Sheet tidak menukar tarikh, masa atau membuang sifar di depan No KP dan telefon.

> **Jangan tukar nama tab atau susunan tajuk lajur.** Lajur baharu hanya di hujung.

## Tab `Kehadiran` (satu baris bagi setiap kelas)

| Lajur | Keterangan |
|---|---|
| `id` | ID rekod (dijana di telefon) |
| `tarikh` | `YYYY-MM-DD` |
| `tingkatan` | 1A–6B, Syahadah, Tahsin, Daurah, atau Kelas 1..n (intensif) |
| `mula`, `tamat` | `HH:MM` |
| `jam` | Jam kelas (nombor) |
| `catatan` | Pilihan |
| `guru` | `id` guru dalam tab `Guru` |
| `jenis` | `quran` atau `tambahan` (kosong = `quran`) |
| `kategori`, `subjek` | Kelas Tambahan sahaja |

## Tab `Guru`

| Lajur | Keterangan |
|---|---|
| `id` | ID pendek, dijana oleh *Jana token & pautan guru* |
| `nama`, `kp`, `telefon` | Diisi admin; guru boleh mengemas kini di tab Tetapan app |
| `token` | Kunci rahsia link peribadi. Kosongkan dan jana semula untuk membatalkan link lama |
| `admin` | `ya` untuk admin |
| `link` | Link peribadi guru (`<laman>#k=<token>`) |
| `peranan` | Jenis kelas, cth `quran,tambahan` |
| `status` | `baru`, `sah`, `tangguh`, `sekat` (kosong = `sah`) |
| `pin` | Hash PIN. Jangan ubah manual |
| `whatsapp` | Butang Hantar (lajur K) |

## Tab `Tetapan`
Pasangan `kunci` dan `nilai`: `kadar`, `intensif`, `jadual`, `site`, `had_daftar`, `ttd_*` (penandatangan surat). Lihat [panduan-admin.md](panduan-admin.md#tetapan).

## Tab `Selesai`
Bulan yang guru tanda SELESAI: `guru` (id), `bulan` (`YYYY-MM`), `masa`, `jenis`. Selagi baris ada, rekod bulan itu dikunci.

## Tab `Lain` dan `Lantikan`
`Lain`: tuntutan lain Kelas Tambahan (`guru`, `bulan`, `keterangan`, `rm`). `Lantikan`: S/U (`tahun`, `jenis`, `guru`).

## API (Apps Script Web App)

| Kaedah | Fungsi |
|---|---|
| `GET ?token=&tahun=` | Profil guru, kadar, intensif, rekod setahun, status Selesai dan `jadual` (`{id, masa}` atau `null`). Admin menerima semua guru |
| `POST {token, action: "simpan", entri}` | Tambah atau ubah satu rekod |
| `POST {token, action: "padam", entri}` | Padam satu rekod |
| `POST {token, action: "profil", profil}` | Kemas kini nama, KP, telefon |
| `POST {token, action: "jadual", mime, data}` | Admin sahaja. Muat naik jadual (PDF/gambar, base64) ke Drive, ganti yang lama |
| `POST {token, action: "selesai", bulan, jenis, batal?}` | Tanda atau buka semula SELESAI |
| `POST {action: "daftar" / "login"}` | Tanpa token: daftar akaun atau log masuk dengan telefon dan PIN |
| `POST {token, action: ...}` | Lain-lain: `pin`, `peranan`, `lain`, `status`, `resetPin`, `padamGuru`, `lantik`, `ttd` |

Keselamatan:
- Selain `daftar` dan `login`, setiap permintaan mesti membawa `token` yang sah.
- 5 PIN salah mengunci nombor itu 1 jam (akaun admin 6 jam).
- Guru hanya boleh mengubah rekod sendiri, termasuk admin.
- Bulan yang SELESAI tidak boleh diubah.
- `POST` memakai `LockService` (tunggu sehingga 30 saat) supaya simpanan serentak di hujung bulan tidak bertembung.

## Pertumbuhan data
Hanya rekod **setahun** dihantar ke telefon (anggaran ~7,000 rekod setahun untuk semua guru). Had Google Sheet ialah 10 juta sel bagi satu fail, jauh di atas penggunaan semasa.
