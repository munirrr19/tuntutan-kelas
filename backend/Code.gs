// Backend Google Apps Script untuk e-Tuntutan Mengajar (Al-Quran dan Kelas Tambahan).
// Tampal dalam Extensions > Apps Script pada Google Sheet sekolah. Lihat README.md.

// Alamat laman lalai; boleh diganti dengan kunci "site" dalam tab Tetapan (contoh: laman ujian)
const SITE = 'https://etuntutan.mtaqpc.edu.my/';
const DATA = 'Kehadiran';
const GURU = 'Guru';
const TETAPAN = 'Tetapan';
const SELESAI = 'Selesai'; // bulan yang guru tanda siap untuk dituntut, berasingan ikut jenis
const LAIN = 'Lain'; // tuntutan lain kelas tambahan: satu baris bagi setiap guru setiap bulan
const LANTIKAN = 'Lantikan'; // S/U (PIC) ikut tahun dan jenis
const SYAHADAH = 'Syahadah'; // klaim panel penilai ujian syahadah (5/10/20/30 juz)
// Lajur baharu sentiasa ditambah di hujung supaya data lama kekal betul (jenis kosong = quran)
const LAJUR = ['id', 'tarikh', 'tingkatan', 'mula', 'tamat', 'jam', 'catatan', 'guru', 'jenis', 'kategori', 'subjek'];
const LAJUR_GURU = ['id', 'nama', 'kp', 'telefon', 'token', 'admin', 'link', 'peranan', 'status', 'pin'];
const LAJUR_HELAI = {
  Selesai: ['guru', 'bulan', 'masa', 'jenis'],
  Lain: ['guru', 'bulan', 'keterangan', 'rm'],
  Lantikan: ['tahun', 'jenis', 'guru'],
  // Klaim syahadah: jenis = pdp (RM10 sejuzuk) atau luar (RM30 sejam); guru ialah nama panel penilai
  Syahadah: ['id', 'tarikh', 'pelajar', 'kategori', 'guru', 'muka', 'mula', 'tamat', 'jenis'],
};
const KATEGORI_SYAHADAH = ['5', '10', '20', '30'];
const JENIS = ['quran', 'tambahan'];
const KATEGORI = ['STAM/STTQ', 'SPM', 'SMTQ', 'Men. Ren'];
const STATUS = ['baru', 'sah', 'tangguh', 'sekat'];
const HAD_DAFTAR = 20; // pendaftaran sehari; boleh diganti dengan kunci "had_daftar" dalam Tetapan
const HAD_CUBAAN = 5; // PIN salah bagi satu nombor sebelum dikunci 1 jam (akaun admin: 6 jam)
const HAD_CUBAAN_SEMUA = 100; // PIN salah bagi semua nombor dalam 15 minit

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Tuntutan Kelas').addItem('Jana token & pautan guru', 'janaLink').addToUi();
}

// Jalankan dari editor selepas tampal kod. Selamat dijalankan berulang kali.
function setup() {
  const ss = SpreadsheetApp.getActive();
  const sediakan = (nama, lajur) => {
    const sh = ss.getSheetByName(nama) || ss.insertSheet(nama);
    if (sh.getMaxColumns() < lajur.length) sh.insertColumnsAfter(sh.getMaxColumns(), lajur.length - sh.getMaxColumns());
    // Simpan sebagai teks supaya Sheet tidak tukar tarikh/masa/nombor kepada format lain
    sh.getRange(1, 1, sh.getMaxRows(), lajur.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, lajur.length).setValues([lajur]);
    return sh;
  };
  const data = sediakan(DATA, LAJUR);
  const guru = sediakan(GURU, LAJUR_GURU);
  Object.keys(LAJUR_HELAI).forEach(n => sediakan(n, LAJUR_HELAI[n]));
  const tetapan = ss.getSheetByName(TETAPAN) || ss.insertSheet(TETAPAN);
  if (tetapan.getLastRow() === 0) tetapan.appendRow(['kunci', 'nilai']);
  tetapan.getRange('A:B').setNumberFormat('@');

  // Migrasi dari versi seorang guru: pemilik token lama menjadi admin pertama
  const props = PropertiesService.getScriptProperties();
  const lama = props.getProperty('TOKEN');
  if (lama && guru.getLastRow() === 1) {
    const t = tetapan_();
    const id = Utilities.getUuid().slice(0, 8);
    // setValues (bukan appendRow) supaya format teks dikekalkan dan sifar di depan tidak hilang
    guru.getRange(2, 1, 1, 7).setNumberFormat('@').setValues([[id, t.nama || '', t.kp || '', t.telefon || '', lama, 'ya', '']]);
    const n = data.getLastRow() - 1;
    if (n > 0) {
      const r = data.getRange(2, 8, n, 1);
      r.setValues(r.getValues().map(([g]) => [g || id]));
    }
    props.deleteProperty('TOKEN');
  }
  janaLink();
}

// Isi id, token dan link untuk setiap guru baru (baris yang ada nama)
function janaLink() {
  const sh = SpreadsheetApp.getActive().getSheetByName(GURU);
  const n = sh.getLastRow() - 1;
  if (n < 1) return;
  const site = tetapan_().site || SITE;
  const r = sh.getRange(2, 1, n, LAJUR_GURU.length);
  r.setValues(r.getValues().map(g => {
    if (!g[1]) return g;
    if (!g[0]) g[0] = Utilities.getUuid().slice(0, 8);
    if (!g[4]) g[4] = Utilities.getUuid();
    g[6] = site + '#k=' + g[4];
    return g;
  }));
}

function helai_(nama) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(nama);
  if (!sh) {
    const lajur = LAJUR_HELAI[nama];
    sh = ss.insertSheet(nama);
    sh.getRange(1, 1, sh.getMaxRows(), lajur.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, lajur.length).setValues([lajur]);
  }
  return sh;
}

function baris_(nama) {
  return SpreadsheetApp.getActive().getSheetByName(nama).getDataRange().getValues().slice(1);
}

const barisHelai_ = nama => helai_(nama).getDataRange().getValues().slice(1);

function tetapan_() {
  const t = {};
  baris_(TETAPAN).forEach(r => { if (r[0]) t[r[0]] = String(r[1]); });
  return t;
}

function tambah_(sh, nilai) {
  // Ikut lajur A, bukan getLastRow(): ARRAYFORMULA (cth lajur whatsapp) membuatkan baris kosong dikira terisi
  const a = sh.getRange('A:A').getValues();
  let n = a.length;
  while (n && a[n - 1][0] === '') n--;
  if (n >= sh.getMaxRows()) sh.insertRowsAfter(n, 1);
  sh.getRange(n + 1, 1, 1, nilai.length).setNumberFormat('@').setValues([nilai]);
}

function setTetapan_(kunci, nilai) {
  const sh = SpreadsheetApp.getActive().getSheetByName(TETAPAN);
  const i = baris_(TETAPAN).findIndex(r => r[0] === kunci);
  if (i >= 0) sh.getRange(i + 2, 2).setNumberFormat('@').setValue(nilai);
  else tambah_(sh, [kunci, nilai]);
}

function setGuru_(baris, lajur, nilai) {
  SpreadsheetApp.getActive().getSheetByName(GURU).getRange(baris, LAJUR_GURU.indexOf(lajur) + 1)
    .setNumberFormat('@').setValue(nilai);
}

// Input pengguna: buang aksara awal yang boleh dianggap formula oleh Sheet, hadkan panjang
const teks_ = (v, had) => String(v == null ? '' : v).trim().replace(/^[=+\s]+/, '').slice(0, had || 120);

// Sheet menukar nombor seperti 0123456789 kepada 123456789 (cth bila tampal dari Excel); pulihkan sifar di depan
// (nombor Malaysia sentiasa bermula dengan 0; KP tanpa sengkang sentiasa 12 digit)
const telefon_ = v => /^[1-9][\d -]*$/.test(String(v)) ? '0' + v : String(v);
// Hanya 10-11 digit yang berbentuk tarikh lahir, supaya No. passport berangka (cth 8 atau 9 digit) tidak diubah
const kp_ = v => {
  const penuh = String(v).padStart(12, '0');
  return /^\d{10,11}$/.test(String(v)) && /^\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])/.test(penuh) ? penuh : String(v);
};
// Digit sahaja; awalan 60 dianggap 0 dan sifar depan yang hilang dipulihkan
const noTel_ = v => String(v).replace(/\D/g, '').replace(/^0?60/, '0').replace(/^(?=[1-9])/, '0');
const noKp_ = v => kp_(v).replace(/[^0-9a-z]/gi, '').toUpperCase();
const profil_ = g => ({ id: String(g[0]), nama: String(g[1]), kp: kp_(g[2]), telefon: telefon_(g[3]) });
const perananSah_ = v => JENIS.filter(j => String(v || '').split(',').indexOf(j) >= 0);
const status_ = g => STATUS.indexOf(String(g[8])) >= 0 ? String(g[8]) : 'sah';
const disekat_ = status => status === 'tangguh' || status === 'sekat';
const superAdmin_ = g => String(g[5]).trim().toLowerCase() === 'ya';
const hariIni_ = format => Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', format || 'yyyy-MM-dd');

// Jenis yang diurus: admin utama semua; selain itu S/U yang dilantik pada tahun terkini (tidak melebihi tahun semasa)
function urus_(id, utama) {
  if (utama) return JENIS.slice();
  const tahun = hariIni_('yyyy');
  const lantikan = barisHelai_(LANTIKAN);
  return JENIS.filter(j => {
    const sah = lantikan.filter(r => String(r[1]) === j && String(r[0]) <= tahun)
      .sort((a, b) => String(b[0]).localeCompare(String(a[0])));
    return sah.length > 0 && String(sah[0][2]) === id;
  });
}

// Ralat akaun: telefon mengekalkan rekod belum dihantar (tidak dibuang seperti rekod yang ditolak)
function ralatAkaun_(mesej) {
  const e = new Error(mesej);
  e.kod = 'akaun';
  return e;
}

function cariGuru_(token) {
  const semua = baris_(GURU);
  const i = token ? semua.findIndex(r => String(r[4]) === String(token)) : -1;
  if (i < 0) throw ralatAkaun_('Pautan tidak sah. Minta pautan baharu daripada admin.');
  const g = semua[i];
  const status = status_(g);
  if (disekat_(status)) throw ralatAkaun_('Akses akaun ini ditangguhkan. Sila hubungi admin.');
  const utama = superAdmin_(g);
  const urus = urus_(String(g[0]), utama);
  return Object.assign({ baris: i + 2 }, profil_(g), {
    peranan: perananSah_(g[7]), status, adaPin: !!g[9], utama, urus, admin: urus.length > 0,
  });
}

function hashPin_(id, pin) {
  const props = PropertiesService.getScriptProperties();
  let rahsia = props.getProperty('RAHSIA_PIN');
  if (!rahsia) {
    rahsia = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('RAHSIA_PIN', rahsia);
  }
  return Utilities.base64Encode(Utilities.computeHmacSha256Signature(id + ':' + pin, rahsia));
}

// Penolakan muktamad: telefon menanda rekod "Gagal dihantar". Ralat lain (gangguan Google) dicuba semula
const tolak_ = mesej => Object.assign(new Error(mesej), { kod: 'tolak' });
const MASA = /^((0[6-9]|1\d|2[0-2]):(00|15|30|45)|23:00)$/;
const minit_ = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

function pinSah_(pin) {
  if (!/^\d{4}$/.test(String(pin))) throw new Error('PIN mesti 4 digit');
  return String(pin);
}

// Semak nama, KP dan telefon serta pastikan KP/telefon tidak digunakan oleh guru lain
// Nama penuh wajib: sekurang-kurangnya dua perkataan, disimpan HURUF BESAR
// BIN/B. dikecualikan jika nama tidak berubah daripada yang tersimpan (nama asing) atau admin yang menyimpan (bebasBin)
function namaSah_(v, lama, bebasBin) {
  const n = teks_(v, 80).replace(/\s+/g, ' ').toUpperCase();
  if (n.split(' ').length < 2) throw new Error('Sila isi nama penuh');
  if (!bebasBin && n !== String(lama || '').toUpperCase() && !/(^| )(BIN|BINTI|BT?\.?)( |$)/.test(n)) throw new Error('Sila isi nama penuh dengan BIN/B. (atau BINTI/BT.)');
  return n;
}

function profilBaharu_(p, idSendiri) {
  const r = { nama: namaSah_(p.nama, (baris_(GURU).find(g => String(g[0]) === idSendiri) || [])[1]), kp: teks_(p.kp, 20), telefon: teks_(p.telefon, 20) };
  // Format bebas (KP atau passport); cuma tidak boleh kosong kerana digunakan untuk elak akaun pendua
  if (!noKp_(r.kp)) throw new Error('Sila isi No. kad pengenalan');
  if (!/^0\d{8,10}$/.test(noTel_(r.telefon))) throw new Error('No. telefon tidak sah');
  const pendua = baris_(GURU).some(g => g[0] && String(g[0]) !== idSendiri &&
    (noKp_(g[2]) === noKp_(r.kp) || noTel_(g[3]) === noTel_(r.telefon)));
  if (pendua) throw new Error('No. KP atau telefon ini sudah berdaftar. Log masuk, guna pautan peribadi atau hubungi admin.');
  return Object.assign(r, { telefon: noTel_(r.telefon) });
}

function daftar_(b) {
  const peranan = perananSah_(b.peranan);
  if (!peranan.length) throw new Error('Pilih sekurang-kurangnya satu jenis kelas');
  const pin = pinSah_(b.pin);
  const p = profilBaharu_(b.profil || {}, '');
  const props = PropertiesService.getScriptProperties();
  const hari = hariIni_();
  const simpanan = String(props.getProperty('DAFTAR') || '').split('|');
  const bil = simpanan[0] === hari ? Number(simpanan[1]) : 0;
  const t = tetapan_();
  if (bil >= (Number(t.had_daftar) || HAD_DAFTAR)) throw new Error('Had pendaftaran hari ini telah dicapai. Hubungi admin.');
  const id = Utilities.getUuid().slice(0, 8);
  const token = Utilities.getUuid();
  tambah_(SpreadsheetApp.getActive().getSheetByName(GURU), [id, p.nama, p.kp, p.telefon, token, '',
    (t.site || SITE) + '#k=' + token, peranan.join(','), 'baru', hashPin_(id, pin)]);
  props.setProperty('DAFTAR', hari + '|' + (bil + 1));
  return { ok: true, token };
}

function login_(b) {
  const telefon = noTel_(b.telefon || '');
  const cache = CacheService.getScriptCache();
  const kunci = 'pin_' + telefon;
  const cubaan = Number(cache.get(kunci)) || 0;
  const semuaCubaan = Number(cache.get('pin_semua')) || 0;
  if (cubaan >= HAD_CUBAAN || semuaCubaan >= HAD_CUBAAN_SEMUA) throw new Error('Terlalu banyak cubaan. Cuba lagi kemudian.');
  const akaun = telefon ? baris_(GURU).filter(r => r[0] && noTel_(r[3]) === telefon) : [];
  const g = akaun.find(r => r[9] && String(r[9]) === hashPin_(String(r[0]), String(b.pin)));
  // Mesej sama untuk semua kegagalan supaya nombor berdaftar tidak terdedah
  if (!g) {
    // Akaun admin nampak data semua guru: kunci lebih lama supaya PIN 4 digit sukar diteka
    const admin = akaun.some(r => urus_(String(r[0]), superAdmin_(r)).length);
    cache.put(kunci, String(cubaan + 1), admin ? 21600 : 3600);
    cache.put('pin_semua', String(semuaCubaan + 1), 900);
    throw new Error('No. telefon atau PIN tidak sah');
  }
  if (disekat_(status_(g))) throw new Error('Akses akaun ini ditangguhkan. Sila hubungi admin.');
  cache.remove(kunci);
  // shortcut: sesi PIN guna token kekal yang sama; wujudkan token sesi berasingan jika perlu batalkan peranti tertentu
  return { ok: true, token: String(g[4]) };
}

// Jadual bulanan: fail Drive dimuat naik admin, disimpan dalam Tetapan sebagai jadual = id|tarikh
function jadual_(v) {
  const [id, masa] = String(v || '').split('|');
  return id ? { id, masa } : null;
}

function folderJadual_() {
  const props = PropertiesService.getScriptProperties();
  try { return DriveApp.getFolderById(props.getProperty('FOLDER_JADUAL')); } catch (e) {
    const f = DriveApp.createFolder('Jadual Kelas (e-Tuntutan)');
    props.setProperty('FOLDER_JADUAL', f.getId());
    return f;
  }
}

function jawab_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

const gagal_ = err => jawab_({ ok: false, ralat: err.message, kod: err.kod });

// GET: rekod sendiri + rekod semua guru bagi jenis yang diurus, untuk satu tahun
function doGet(e) {
  try {
    if (!e || !e.parameter) throw new Error('Permintaan tidak sah');
    const guru = cariGuru_(e.parameter.token);
    // Hantar setahun sahaja: data bertahun (~7,000 rekod/tahun) terlalu besar untuk telefon admin
    const tahun = String(e.parameter.tahun || '');
    const boleh = (id, jenis) => id === guru.id || guru.urus.indexOf(jenis) >= 0;
    const entri = baris_(DATA).filter(r => r[0] && String(r[1]).startsWith(tahun)).map(r => {
      const o = {};
      LAJUR.forEach((k, i) => o[k] = String(r[i] == null ? '' : r[i]));
      o.jam = Number(o.jam);
      o.jenis = o.jenis || 'quran';
      return o;
    }).filter(o => boleh(o.guru, o.jenis));
    const t = tetapan_();
    const selesai = barisHelai_(SELESAI)
      .map(r => ({ guru: String(r[0]), bulan: String(r[1]), masa: String(r[2]), jenis: String(r[3] || 'quran') }))
      .filter(r => r.guru && boleh(r.guru, r.jenis));
    const lain = barisHelai_(LAIN)
      .map(r => ({ guru: String(r[0]), bulan: String(r[1]), keterangan: String(r[2]), rm: Number(r[3]) || 0 }))
      .filter(r => r.guru && boleh(r.guru, 'tambahan'));
    // intensif: bilangan "Kelas 1..n" untuk musim cuti; kosongkan bila tamat
    const res = {
      ok: true, guru, kadar: Number(t.kadar) || 30, intensif: Number(t.intensif) || 0, entri, selesai, lain,
      jadual: guru.status === 'baru' ? null : jadual_(t.jadual),
    };
    if (guru.admin) {
      res.ttd = {};
      JENIS.forEach(j => res.ttd[j] = { nama: t['ttd_' + j + '_nama'] || '', jawatan: t['ttd_' + j + '_jawatan'] || '' });
      res.semuaGuru = baris_(GURU).filter(r => r[0]).map(r => {
        const p = Object.assign(profil_(r), { peranan: perananSah_(r[7]), status: status_(r) });
        // Pautan peribadi (kunci akaun) hanya untuk admin utama
        if (guru.utama) Object.assign(p, { link: String(r[6]), adaPin: !!r[9], utama: superAdmin_(r) });
        return p;
      }).filter(p => guru.utama || p.id === guru.id ||
        guru.urus.some(j => p.peranan.indexOf(j) >= 0) || entri.some(x => x.guru === p.id));
    }
    // Klaim syahadah: admin Al-Quran sahaja
    if (guru.urus.indexOf('quran') >= 0) {
      res.kadarJuzuk = Number(t.kadar_juzuk) || 10;
      res.kadarJuzukLuar = Number(t.kadar_juzuk_luar) || 15;
      res.syahadah = barisHelai_(SYAHADAH).filter(r => r[0] && String(r[1]).startsWith(tahun)).map(r => {
        const o = {};
        LAJUR_HELAI.Syahadah.forEach((k, i) => o[k] = String(r[i] == null ? '' : r[i]));
        return o;
      });
    }
    if (guru.utama) {
      res.lantikan = barisHelai_(LANTIKAN).filter(r => r[0])
        .map(r => ({ tahun: String(r[0]), jenis: String(r[1]), guru: String(r[2]) }));
    }
    return jawab_(res);
  } catch (err) {
    return gagal_(err);
  }
}

// POST (body JSON sebagai text/plain). Tanpa token: daftar | login. Selebihnya lihat TINDAKAN
function doPost(e) {
  const lock = LockService.getScriptLock();
  // Hujung bulan ramai guru simpan serentak; jika masih sibuk, ralat ini bukan JSON dan telefon akan cuba semula
  lock.waitLock(30000);
  try {
    if (!e || !e.postData || !e.postData.contents) throw new Error('Permintaan tidak sah');
    const b = JSON.parse(e.postData.contents);
    if (b.action === 'daftar') return jawab_(daftar_(b));
    if (b.action === 'login') return jawab_(login_(b));
    const guru = cariGuru_(b.token);
    if (!Object.prototype.hasOwnProperty.call(TINDAKAN, b.action)) throw new Error('Tindakan tidak dikenali');
    return jawab_(Object.assign({ ok: true }, TINDAKAN[b.action](b, guru)));
  } catch (err) {
    return gagal_(err);
  } finally {
    lock.releaseLock();
  }
}

function cariSelesai_(idGuru, bulan, jenis) {
  return helai_(SELESAI).getDataRange().getValues()
    .findIndex((r, i) => i > 0 && String(r[0]) === idGuru && String(r[1]) === bulan && String(r[3] || 'quran') === jenis);
}

function semakDikunci_(idGuru, tarikh, jenis) {
  if (cariSelesai_(idGuru, String(tarikh).slice(0, 7), jenis) > 0) throw tolak_('Bulan ini sudah ditandakan SELESAI');
}

function jenisSah_(v) {
  const j = v || 'quran';
  if (JENIS.indexOf(j) < 0) throw tolak_('Data tidak sah');
  return j;
}

function bulanSah_(v) {
  if (!/^\d{4}-\d{2}$/.test(v)) throw new Error('Data tidak sah');
  return String(v);
}

function rekod_(b, guru) {
  const sh = SpreadsheetApp.getActive().getSheetByName(DATA);
  // Cari id terus dalam lajur A; tidak perlu baca semua rekod (data membesar setiap bulan)
  const sel = sh.getRange('A:A').createTextFinder(String(b.entri.id)).matchEntireCell(true).findNext();
  const baris = sel && sel.getRow() > 1 ? sel.getRow() : 0;
  const lama = baris ? sh.getRange(baris, 1, 1, LAJUR.length).getValues()[0] : null;
  if (lama) {
    // Guru hanya boleh ubah rekod sendiri (admin juga)
    if (String(lama[7]) !== guru.id) throw tolak_('Bukan rekod anda');
    semakDikunci_(guru.id, lama[1], String(lama[8] || 'quran'));
  }
  if (b.action === 'padam') {
    if (baris) sh.deleteRow(baris);
    return {};
  }
  const x = b.entri;
  const r = {
    id: teks_(x.id, 60), tarikh: String(x.tarikh), tingkatan: teks_(x.tingkatan, 80), mula: teks_(x.mula, 5),
    tamat: teks_(x.tamat, 5), jam: 0, catatan: teks_(x.catatan, 200), guru: guru.id,
    jenis: jenisSah_(x.jenis), kategori: '', subjek: '',
  };
  if (!r.id || !/^\d{4}-\d{2}-\d{2}$/.test(r.tarikh)) throw tolak_('Data tidak sah');
  if (!MASA.test(r.mula) || !MASA.test(r.tamat) || r.tamat <= r.mula) {
    throw tolak_('Masa mesti antara 6.00 pagi dan 11.00 malam, setiap 15 minit');
  }
  // Jam dikira di sini; nilai daripada telefon tidak dipercayai
  r.jam = (minit_(r.tamat) - minit_(r.mula)) / 60;
  if (r.jenis === 'tambahan') {
    r.kategori = String(x.kategori);
    r.subjek = teks_(x.subjek, 60);
    const kelas = r.kategori === 'Men. Ren' ? /^[1-3][AB]$/ : /^[1-6][AB]$/;
    if (KATEGORI.indexOf(r.kategori) < 0 || !r.subjek || !r.tingkatan.split(' + ').every(k => kelas.test(k))) {
      throw tolak_('Lengkapkan kategori, tingkatan dan mata pelajaran');
    }
  }
  // Guru lama yang belum memilih peranan dianggap guru Al-Quran. Rekod sedia ada masih boleh dibetulkan
  const peranan = guru.peranan.length ? guru.peranan : ['quran'];
  if (!baris && peranan.indexOf(r.jenis) < 0) throw tolak_('Jenis kelas ini tiada dalam peranan anda. Ubah di Tetapan.');
  semakDikunci_(guru.id, r.tarikh, r.jenis);
  const nilai = LAJUR.map(k => String(r[k]));
  // Rekod sama sepenuhnya ditolak. Pendua lama yang tidak diubah tarikh/masa/kelasnya masih boleh dibetulkan
  const kunci = v => [v[1], v[2], v[3], v[4], v[8] || 'quran'].map(String).join('|');
  if ((!lama || kunci(lama) !== kunci(nilai)) &&
    baris_(DATA).some(d => d[0] && String(d[0]) !== r.id && String(d[7]) === guru.id && kunci(d) === kunci(nilai))) {
    throw tolak_('Rekod yang sama sudah wujud');
  }
  if (baris) sh.getRange(baris, 1, 1, LAJUR.length).setNumberFormat('@').setValues([nilai]);
  else tambah_(sh, nilai);
  return {};
}

// Admin utama bertindak ke atas akaun guru lain
function sasaran_(b, guru) {
  if (!guru.utama) throw new Error('Untuk admin utama sahaja');
  const semua = baris_(GURU);
  const i = semua.findIndex(r => r[0] && String(r[0]) === String(b.id));
  if (i < 0) throw new Error('Guru tidak ditemui');
  return { baris: i + 2, data: semua[i] };
}

const TINDAKAN = {
  simpan: rekod_,
  padam: rekod_,

  profil(b, guru) {
    const p = profilBaharu_(b.profil || {}, guru.id);
    SpreadsheetApp.getActive().getSheetByName(GURU).getRange(guru.baris, 2, 1, 3).setNumberFormat('@')
      .setValues([[p.nama, p.kp, p.telefon]]);
    return {};
  },

  pin(b, guru) {
    setGuru_(guru.baris, 'pin', hashPin_(guru.id, pinSah_(b.pin)));
    return {};
  },

  // Guru pilih peranan sendiri; admin utama boleh betulkan peranan guru lain (b.id)
  peranan(b, guru) {
    const baru = perananSah_(b.peranan);
    if (!baru.length) throw new Error('Pilih sekurang-kurangnya satu jenis kelas');
    const lain = b.id && b.id !== guru.id;
    const baris = lain ? sasaran_(b, guru).baris : guru.baris;
    const id = lain ? String(b.id) : guru.id;
    const bulan = hariIni_('yyyy-MM');
    JENIS.filter(j => baru.indexOf(j) < 0).forEach(j => {
      const ada = baris_(DATA).some(r => r[0] && String(r[7]) === id && String(r[8] || 'quran') === j && String(r[1]).startsWith(bulan));
      if (ada && cariSelesai_(id, bulan, j) < 0) throw new Error('Tandakan rekod bulan ini SELESAI dahulu sebelum membuang jenis kelas itu');
    });
    setGuru_(baris, 'peranan', baru.join(','));
    return {};
  },

  selesai(b, guru) {
    const bulan = bulanSah_(b.bulan);
    const jenis = jenisSah_(b.jenis);
    const sh = helai_(SELESAI);
    const i = cariSelesai_(guru.id, bulan, jenis);
    if (b.batal) { if (i > 0) sh.deleteRow(i + 1); }
    else if (i < 0) tambah_(sh, [guru.id, bulan, hariIni_('yyyy-MM-dd HH:mm'), jenis]);
    return {};
  },

  lain(b, guru) {
    const bulan = bulanSah_(b.bulan);
    semakDikunci_(guru.id, bulan, 'tambahan');
    const ket = teks_(b.keterangan, 120);
    const rm = Math.round(Number(b.rm || 0) * 100) / 100;
    if (!(rm >= 0 && rm <= 100000) || (rm > 0 && !ket)) throw new Error('Isi keterangan dan jumlah RM yang sah');
    if (rm > 0 && guru.peranan.indexOf('tambahan') < 0) throw new Error('Untuk guru kelas tambahan sahaja');
    const sh = helai_(LAIN);
    const i = sh.getDataRange().getValues().findIndex((r, n) => n > 0 && String(r[0]) === guru.id && String(r[1]) === bulan);
    if (!rm) { if (i > 0) sh.deleteRow(i + 1); }
    else if (i > 0) sh.getRange(i + 1, 3, 1, 2).setNumberFormat('@').setValues([[ket, String(rm)]]);
    else tambah_(sh, [guru.id, bulan, ket, String(rm)]);
    return {};
  },

  status(b, guru) {
    const s = sasaran_(b, guru);
    if (STATUS.indexOf(b.status) < 0) throw new Error('Data tidak sah');
    if (superAdmin_(s.data)) throw new Error('Status admin utama tidak boleh diubah');
    setGuru_(s.baris, 'status', b.status);
    return {};
  },

  namaGuru(b, guru) {
    const s = sasaran_(b, guru);
    setGuru_(s.baris, 'nama', namaSah_(b.nama, '', true));
    return {};
  },

  resetPin(b, guru) {
    const s = sasaran_(b, guru);
    setGuru_(s.baris, 'pin', '');
    CacheService.getScriptCache().remove('pin_' + noTel_(s.data[3]));
    return {};
  },

  // Buang akaun palsu. Akaun yang ada rekod tidak boleh dipadam (guna Sekat) supaya tiada data hilang
  padamGuru(b, guru) {
    const s = sasaran_(b, guru);
    if (superAdmin_(s.data)) throw new Error('Admin utama tidak boleh dipadam');
    if (baris_(DATA).some(r => r[0] && String(r[7]) === String(b.id))) throw new Error('Akaun ini ada rekod. Guna Sekat.');
    SpreadsheetApp.getActive().getSheetByName(GURU).deleteRow(s.baris);
    return {};
  },

  lantik(b, guru) {
    const s = sasaran_(b, guru);
    const jenis = jenisSah_(b.jenis);
    if (!/^20\d{2}$/.test(b.tahun)) throw new Error('Tahun tidak sah');
    const sh = helai_(LANTIKAN);
    const i = sh.getDataRange().getValues().findIndex((r, n) => n > 0 && String(r[0]) === String(b.tahun) && String(r[1]) === jenis);
    if (i > 0) sh.getRange(i + 1, 3).setNumberFormat('@').setValue(String(s.data[0]));
    else tambah_(sh, [String(b.tahun), jenis, String(s.data[0])]);
    return {};
  },

  // Klaim syahadah: tambah atau ubah (id sama), admin Al-Quran sahaja
  syahadah(b, guru) {
    if (guru.urus.indexOf('quran') < 0) throw new Error('Untuk admin Al-Quran sahaja');
    const x = b.entri || {};
    const r = {
      id: teks_(x.id, 60), tarikh: String(x.tarikh), pelajar: teks_(x.pelajar, 80).toUpperCase(),
      kategori: String(x.kategori), guru: teks_(x.guru, 40).toUpperCase(), muka: teks_(x.muka, 40),
      mula: teks_(x.mula, 5), tamat: teks_(x.tamat, 5), jenis: String(x.jenis),
    };
    if (!r.id || !/^\d{4}-\d{2}-\d{2}$/.test(r.tarikh) || !r.pelajar || !r.guru || !r.muka ||
      KATEGORI_SYAHADAH.indexOf(r.kategori) < 0 || ['pdp', 'luar'].indexOf(r.jenis) < 0) {
      throw new Error('Lengkapkan maklumat syahadah');
    }
    if (!MASA.test(r.mula) || !MASA.test(r.tamat) || r.tamat <= r.mula) throw new Error('Masa bacaan tidak sah');
    const sh = helai_(SYAHADAH);
    const i = sh.getDataRange().getValues().findIndex((v, n) => n > 0 && String(v[0]) === r.id);
    const nilai = LAJUR_HELAI.Syahadah.map(k => r[k]);
    if (i > 0) sh.getRange(i + 1, 1, 1, nilai.length).setNumberFormat('@').setValues([nilai]);
    else tambah_(sh, nilai);
    return {};
  },

  padamSyahadah(b, guru) {
    if (guru.urus.indexOf('quran') < 0) throw new Error('Untuk admin Al-Quran sahaja');
    const sh = helai_(SYAHADAH);
    const i = sh.getDataRange().getValues().findIndex((v, n) => n > 0 && String(v[0]) === String(b.id));
    if (i > 0) sh.deleteRow(i + 1);
    return {};
  },

  ttd(b, guru) {
    const jenis = jenisSah_(b.jenis);
    if (guru.urus.indexOf(jenis) < 0) throw new Error('Untuk admin sahaja');
    setTetapan_('ttd_' + jenis + '_nama', teks_(b.nama, 80));
    setTetapan_('ttd_' + jenis + '_jawatan', teks_(b.jawatan, 80));
    return {};
  },

  jadual(b, guru) {
    if (!guru.admin) throw new Error('Untuk admin sahaja');
    if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(b.mime)) throw new Error('Hanya gambar atau PDF');
    const masa = hariIni_();
    const fail = folderJadual_().createFile(Utilities.newBlob(Utilities.base64Decode(b.data), b.mime, 'Jadual ' + masa));
    fail.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    const lama = jadual_(tetapan_().jadual);
    // Buang fail lama ke Trash (boleh dipulihkan dalam 30 hari)
    if (lama) { try { DriveApp.getFileById(lama.id).setTrashed(true); } catch (e) {} }
    setTetapan_('jadual', fail.getId() + '|' + masa);
    return { jadual: { id: fail.getId(), masa } };
  },
};
