export const $ = id => document.getElementById(id);

export const rm = n => n.toFixed(2);

export const jamTeks = j => String(+j.toFixed(2)); // contoh: 0.75, 1.25, 2

export const jumlah = senarai => senarai.reduce((s, x) => s + x.jam, 0);

export const pecah = (arr, n) =>
  arr.length
    ? Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n))
    : [[]];

// Anggaran lebar teks Arial; 1 = lebar huruf "a"
export const lebarTeks = s => [...String(s ?? '')].reduce((n, c) => n + (/[ijltfrI .,'-]/.test(c) ? 0.55 : /[mMW]/.test(c) ? 1.6 : /[A-Z]/.test(c) ? 1.28 : 1), 0);

/**
 * Pecah rekod borang Al-Quran kepada muka A4 dengan n baris setiap muka.
 * Catatan panjang (huruf kecil, lebar 20 sebaris) mengambil ruang baris kosong; dua baris teks = satu baris jadual.
 * Muka mempunyai ruang lebihan untuk satu baris jadual (n + 1).
 */
export function pecahBorang(senarai, n) {
  const halaman = [{ mula: 0, rekod: [], tinggi: 0 }];
  senarai.forEach((x, i) => {
    const tinggi = Math.max(1, Math.ceil(lebarTeks(x.catatan) / 20) / 2);
    let h = halaman.at(-1);
    if (h.rekod.length && (h.rekod.length === n || h.tinggi + tinggi > n + 1)) halaman.push(h = { mula: i, rekod: [], tinggi: 0 });
    h.rekod.push(x);
    h.tinggi += tinggi;
  });
  return halaman.map(h => ({ ...h, baris: Math.max(h.rekod.length, Math.min(n, h.rekod.length + Math.floor(n + 1 - h.tinggi))) }));
}

export const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));

export const namaSurat = n =>
  String(n).toLowerCase().replace(/[^\s-]+/g, w =>
    /^(bin|binti|bt)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1)
  );
