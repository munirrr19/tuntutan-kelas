import test from 'node:test';
import assert from 'node:assert/strict';
import { muatBackend } from './mockGas.js';

const bulan = new Date().toLocaleString('sv', { timeZone: 'Asia/Kuala_Lumpur' }).slice(0, 7);
const tahun = bulan.slice(0, 4);

function sediakan() {
  const s = muatBackend();
  const admin = s.tambahAdmin();
  const daftar = (n, peranan = ['quran', 'tambahan']) => s.post({
    action: 'daftar', pin: '1234', peranan,
    profil: { nama: 'Cikgu bin ' + n, kp: `90010101000${n}`, telefon: `012000000${n}` },
  });
  const lihat = token => s.get({ token, tahun });
  const rekod = (token, tambah = {}) => s.post({
    action: 'simpan', token,
    entri: { id: 'r1', tarikh: bulan + '-05', tingkatan: '5A + 5B', mula: '20:00', tamat: '22:00', jam: 2, jenis: 'tambahan', kategori: 'SPM', subjek: 'Matematik', ...tambah },
  });
  return { s, admin, daftar, lihat, rekod };
}

test('daftar: akaun baharu boleh terus guna, tanpa akses admin, pendua ditolak', () => {
  const { s, daftar, lihat } = sediakan();
  const a = daftar(1);
  assert.equal(a.ok, true);
  const d = lihat(a.token);
  assert.equal(d.guru.status, 'baru');
  assert.equal(d.guru.admin, false);
  assert.equal(d.semuaGuru, undefined);
  assert.equal(d.jadual, null);
  assert.match(daftar(1).ralat, /sudah berdaftar/);
  const sama = s.post({ action: 'daftar', pin: '1111', peranan: ['quran'], profil: { nama: 'X b. Y', kp: '900101-01-0009', telefon: '+6012-000 0001' } });
  assert.match(sama.ralat, /sudah berdaftar/);
});

test('No. pengenalan: format bebas, tidak boleh kosong, pendua ditolak', () => {
  const { s, lihat } = sediakan();
  const daftar = (kp, telefon) => s.post({ action: 'daftar', pin: '1234', peranan: ['quran'], profil: { nama: 'X b. Y', kp, telefon } });
  const arab = daftar('123456789', '0121111111');
  assert.equal(lihat(arab.token).guru.kp, '123456789');
  assert.equal(daftar('A1234567', '0122222222').ok, true);
  assert.equal(daftar('900101-03-512', '0123333333').ok, true);
  assert.match(daftar('a 1234567', '0124444444').ralat, /sudah berdaftar/);
  assert.match(daftar(' - ', '0125555555').ralat, /Sila isi/);
});

test('daftar: input dibersihkan dan had harian dikuatkuasakan', () => {
  const { s, daftar } = sediakan();
  s.post({ action: 'daftar', pin: '1234', peranan: ['quran'], profil: { nama: '=IMPORTXML("x") bin ab', kp: '900101010009', telefon: '0129999999' } });
  assert.equal(s.helaian.Guru.d.at(-1)[1], 'IMPORTXML("X") BIN AB');
  s.helaian.Tetapan.appendRow(['had_daftar', '1']);
  assert.match(daftar(2).ralat, /Had pendaftaran/);
});

test('nama: wajib nama penuh HURUF BESAR; admin boleh edit nama guru', () => {
  const { s, admin } = sediakan();
  const r = s.post({ action: 'daftar', pin: '1234', peranan: ['quran'], profil: { nama: 'Ali', kp: '900101010011', telefon: '0121111111' } });
  assert.match(r.ralat, /nama penuh/);
  assert.match(s.post({ action: 'daftar', pin: '1234', peranan: ['quran'], profil: { nama: 'Ali Abu', kp: '900101010011', telefon: '0121111111' } }).ralat, /BIN/);
  const r2 = s.post({ action: 'daftar', pin: '1234', peranan: ['quran'], profil: { nama: ' ali  bin abu ', kp: '900101010011', telefon: '0121111111' } });
  assert.equal(s.helaian.Guru.d.at(-1)[1], 'ALI BIN ABU');
  const id = s.helaian.Guru.d.at(-1)[0];
  assert.equal(s.post({ action: 'namaGuru', token: admin, id, nama: 'abu' }).ok, false);
  assert.equal(s.post({ action: 'namaGuru', token: admin, id, nama: 'abu al-ali' }).ok, true);
  assert.equal(s.helaian.Guru.d.find(r => r[0] === id)[1], 'ABU AL-ALI');
  // nama asing sedia ada boleh kekal tanpa BIN semasa kemas kini profil
  assert.equal(s.post({ action: 'profil', token: r2.token, profil: { nama: 'abu ali', kp: '900101010011', telefon: '0121111111' } }).ok, false);
  assert.equal(s.post({ action: 'profil', token: r2.token, profil: { nama: 'abu al-ali', kp: '900101010011', telefon: '0121111111' } }).ok, true);
  assert.equal(s.post({ action: 'namaGuru', token: admin, id, nama: 'abu bin ali' }).ok, true);
  assert.equal(s.helaian.Guru.d.find(r => r[0] === id)[1], 'ABU BIN ALI');
});

test('login: PIN betul dapat token; salah 5 kali dikunci; admin boleh guna PIN', () => {
  const { s, admin, daftar } = sediakan();
  const { token } = daftar(1);
  const login = pin => s.post({ action: 'login', telefon: '012-000 0001', pin });
  assert.equal(login('1234').token, token);
  for (let i = 0; i < 5; i++) assert.equal(login('0000').ralat, 'No. telefon atau PIN tidak sah');
  assert.match(login('1234').ralat, /Terlalu banyak/);
  s.post({ action: 'pin', token: admin, pin: '4321' });
  assert.equal(s.post({ action: 'login', telefon: '0110000001', pin: '4321' }).token, admin);
});

test('status: sekat dan tangguh menutup akses; hanya admin utama boleh mengubah', () => {
  const { s, admin, daftar, lihat } = sediakan();
  const { token } = daftar(1);
  const id = lihat(token).guru.id;
  assert.equal(s.post({ action: 'status', token, id, status: 'sah' }).ok, false);
  assert.equal(s.post({ action: 'status', token: admin, id, status: 'sekat' }).ok, true);
  assert.equal(lihat(token).kod, 'akaun');
  assert.equal(s.post({ action: 'login', telefon: '0120000001', pin: '1234' }).ok, false);
});

test('rekod: kelas tambahan disahkan, peranan dikuatkuasakan, SELESAI berasingan', () => {
  const { s, daftar, lihat, rekod } = sediakan();
  const { token } = daftar(1);
  assert.equal(rekod(token).ok, true);
  assert.equal(rekod(token, { id: 'r2', kategori: 'Men. Ren' }).ok, false);
  assert.equal(rekod(token, { id: 'r2', kategori: 'Men. Ren', tingkatan: '3A' }).ok, true);
  assert.match(s.post({ action: 'peranan', token, peranan: ['quran'] }).ralat, /SELESAI/);
  s.post({ action: 'selesai', token, bulan, jenis: 'tambahan' });
  assert.match(rekod(token).ralat, /SELESAI/);
  assert.equal(rekod(token, { id: 'q1', jenis: 'quran', tingkatan: '4A' }).ok, true);
  assert.equal(s.post({ action: 'peranan', token, peranan: ['quran'] }).ok, true);
  assert.match(rekod(token, { id: 'r9', tarikh: '2099-01-01' }).ralat, /peranan/);
  assert.equal(lihat(token).entri.length, 3);
});

test('tuntutan lain: sekali sebulan dan dikunci selepas SELESAI', () => {
  const { s, daftar, lihat } = sediakan();
  const { token } = daftar(1);
  const lain = rm => s.post({ action: 'lain', token, bulan, keterangan: 'Fotostat', rm });
  lain(20);
  lain(25);
  assert.deepEqual(lihat(token).lain.map(x => x.rm), [25]);
  s.post({ action: 'selesai', token, bulan, jenis: 'tambahan' });
  assert.equal(lain(30).ok, false);
});

test('lantikan: S/U hanya nampak bahagiannya, tanpa pautan dan token guru lain', () => {
  const { s, admin, daftar, lihat, rekod } = sediakan();
  const guru = daftar(1).token;
  const su = daftar(2, ['quran']).token;
  rekod(guru);
  rekod(guru, { id: 'q1', jenis: 'quran', tingkatan: '4A' });
  const idSu = lihat(su).guru.id;
  assert.equal(s.post({ action: 'lantik', token: su, id: idSu, jenis: 'tambahan', tahun }).ok, false);
  s.post({ action: 'lantik', token: admin, id: idSu, jenis: 'tambahan', tahun });
  const d = lihat(su);
  assert.deepEqual(d.guru.urus, ['tambahan']);
  assert.deepEqual(d.entri.map(x => x.jenis), ['tambahan']);
  assert.equal(d.semuaGuru.some(g => g.link), false);
  assert.equal(d.lantikan, undefined);
  assert.equal(s.post({ action: 'ttd', token: su, jenis: 'quran', nama: 'a', jawatan: 'b' }).ok, false);
  // S/U yang dilantik masih boleh masuk dengan PIN
  assert.equal(s.post({ action: 'login', telefon: '0120000002', pin: '1234' }).token, su);
});

test('padam akaun hanya jika tiada rekod', () => {
  const { s, admin, daftar, lihat, rekod } = sediakan();
  const a = daftar(1).token, b = daftar(2).token;
  rekod(a);
  const idA = lihat(a).guru.id, idB = lihat(b).guru.id;
  assert.equal(s.post({ action: 'padamGuru', token: admin, id: idA }).ok, false);
  assert.equal(s.post({ action: 'padamGuru', token: admin, id: idB }).ok, true);
  assert.equal(lihat(b).ok, false);
});

test('daftar: baris baharu ikut lajur A walaupun lajur formula terisi sampai bawah', () => {
  const { s, daftar } = sediakan();
  const guru = s.helaian.Guru;
  const sebelum = guru.d.length;
  for (let i = 0; i < 20; i++) guru.appendRow(['', '', '', '', '', '', '', '', '', '', '']);
  assert.equal(daftar(1).ok, true);
  assert.equal(guru.d[sebelum][1], 'CIKGU BIN 1');
});

test('rekod: jam dikira pelayan, masa luar julat dan pendua ditolak', () => {
  const { daftar, lihat, rekod } = sediakan();
  const { token } = daftar(1);
  assert.equal(rekod(token, { jam: 24 }).ok, true);
  assert.equal(lihat(token).entri[0].jam, 2);
  for (const masa of [{ mula: '05:45' }, { tamat: '23:15' }, { mula: '20:10' }, { mula: '22:00' }, { mula: 'abc' }]) {
    assert.equal(rekod(token, { id: 'x', ...masa }).kod, 'tolak');
  }
  assert.equal(rekod(token, { id: 'r2' }).ralat, 'Rekod yang sama sudah wujud');
  assert.equal(rekod(token).ok, true); // hantaran semula rekod sendiri
  assert.equal(rekod(token, { id: 'r2', tingkatan: '4A' }).ok, true);
  assert.equal(rekod(token, { id: 'r2' }).kod, 'tolak'); // ubah menjadi pendua
});

test('syahadah: admin sahaja boleh simpan, ubah, padam dan lihat; input disahkan', () => {
  const { s, admin, daftar, lihat } = sediakan();
  const guru = daftar(1).token;
  const x = { id: 's1', tarikh: bulan + '-03', pelajar: 'ali bin abu', kategori: '5', guru: 'us fikri', muka: '1 – 101 (JUZ 1 – 5)', mula: '07:45', tamat: '10:30', jenis: 'pdp' };
  assert.match(s.post({ action: 'syahadah', token: guru, entri: x }).ralat, /admin Al-Quran/);
  assert.equal(lihat(guru).syahadah, undefined);

  assert.equal(s.post({ action: 'syahadah', token: admin, entri: x }).ok, true);
  assert.equal(s.post({ action: 'syahadah', token: admin, entri: { ...x, guru: 'us ikram', jenis: 'luar' } }).ok, true); // ubah id sama
  const d = lihat(admin);
  assert.equal(d.syahadah.length, 1);
  assert.deepEqual([d.syahadah[0].pelajar, d.syahadah[0].guru, d.syahadah[0].jenis], ['ALI BIN ABU', 'US IKRAM', 'luar']);
  assert.equal(d.kadarJuzuk, 10);
  assert.equal(d.kadarJuzukLuar, 15);
  assert.equal(s.post({ action: 'syahadah', token: admin, entri: { ...x, id: 's3', kategori: '30' } }).ok, true);
  assert.equal(s.post({ action: 'padamSyahadah', token: admin, id: 's3' }).ok, true);

  for (const salah of [{ kategori: '7' }, { jenis: 'lain' }, { tamat: '07:00' }, { mula: '07:10' }, { tarikh: '3/11' }, { pelajar: '' }]) {
    assert.ok(s.post({ action: 'syahadah', token: admin, entri: { ...x, id: 's2', ...salah } }).ralat, JSON.stringify(salah));
  }
  assert.match(s.post({ action: 'padamSyahadah', token: guru, id: 's1' }).ralat, /admin Al-Quran/);
  assert.equal(s.post({ action: 'padamSyahadah', token: admin, id: 's1' }).ok, true);
  assert.equal(lihat(admin).syahadah.length, 0);
});
