/**
 * Jana PDF borang dalam app dan buka helaian kongsi (iPhone: Simpan ke Fail, Cetak, WhatsApp).
 * Diperlukan kerana app Skrin Utama iOS tiada bar Safari / butang Kongsi, dan print() tidak berfungsi.
 * Pustaka dimuat ikut keperluan sahaja supaya app biasa tidak diperlahankan.
 */
import { state } from '../state/store.js';
import { $ } from '../utils/format.js';
import { mesej } from './toast.js';
import { sahkan } from './modal.js';

// iOS: print() tidak berfungsi dalam app Skrin Utama.
// UA boleh menyamar sebagai Mac (mod laman desktop); standalone + skrin sentuh mengesannya.
export const iOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || ('standalone' in navigator && navigator.maxTouchPoints > 1);

const CDN = {
  html2canvas: 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
  jspdf: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
};
const px = mm => mm * 96 / 25.4;
const A4 = { tegak: [210, 297], mendatar: [297, 210] };

const muatSkrip = src => new Promise((ok, gagal) => {
  if (document.querySelector(`script[src="${src}"]`)) return ok();
  const s = document.createElement('script');
  s.src = src;
  s.onload = ok;
  s.onerror = () => gagal(new Error('Gagal memuat pustaka PDF. Semak sambungan internet.'));
  document.head.appendChild(s);
});

async function janaPdf(html) {
  await Promise.all([muatSkrip(CDN.html2canvas), muatSkrip(CDN.jspdf)]);
  const { jsPDF } = window.jspdf;
  let pdf;

  // Salin halaman ke bekas luar skrin pada saiz sebenar A4 (tanpa zoom pratonton)
  const bekas = document.createElement('div');
  bekas.style.cssText = 'position:fixed;left:-10000px;top:0;';
  bekas.innerHTML = html;
  bekas.querySelectorAll('.halaman').forEach(h => {
    const [l, t] = A4[h.classList.contains('mendatar') ? 'mendatar' : 'tegak'];
    h.style.zoom = '1';
    h.style.margin = '0';
    h.style.height = t + 'mm';
  });
  document.body.appendChild(bekas);
  try {
    const halaman = [...bekas.querySelectorAll('.halaman')];
    for (let i = 0; i < halaman.length; i++) {
      const arah = halaman[i].classList.contains('mendatar') ? 'mendatar' : 'tegak';
      const [l, t] = A4[arah];
      const canvas = await window.html2canvas(halaman[i], {
        scale: 2, backgroundColor: '#ffffff', useCORS: true,
        width: px(l), height: px(t), windowWidth: px(l),
      });
      const orientation = arah === 'mendatar' ? 'landscape' : 'portrait';
      if (i) pdf.addPage('a4', orientation);
      else pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation });
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, l, t);
    }
  } finally {
    bekas.remove();
  }
  return pdf.output('blob');
}

// false = gerak isyarat pengguna sudah tamat tempoh; perlu satu ketikan lagi
async function hantarFail(fail) {
  if (!navigator.canShare || !navigator.canShare({ files: [fail] })) {
    // Pelayar tiada kongsi fail: muat turun terus
    const a = document.createElement('a');
    a.href = URL.createObjectURL(fail);
    a.download = fail.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return true;
  }
  try {
    await navigator.share({ files: [fail], title: fail.name });
    return true;
  } catch (e) {
    if (e.name === 'AbortError') return true; // pengguna tutup helaian kongsi
    if (e.name === 'NotAllowedError') return false;
    throw e;
  }
}

const failPdf = async (html, nama) => new File([await janaPdf(html)], `${nama}.pdf`, { type: 'application/pdf' });

let sibuk = false;

// Tab Admin: jana PDF daripada HTML halaman, kemudian kongsi
export async function kongsiHalaman(html, nama) {
  if (sibuk) return;
  sibuk = true;
  try {
    mesej('Menyediakan PDF...');
    const fail = await failPdf(html, nama);
    if (!(await hantarFail(fail)) && (await sahkan('PDF siap', fail.name, 'Kongsi'))) await hantarFail(fail);
  } catch (e) {
    mesej(e.message || 'Gagal menyediakan PDF', true);
  } finally {
    sibuk = false;
  }
}

export function initKongsiPdf(btn) {
  const labelAsal = 'Kongsi PDF';
  btn.textContent = labelAsal;
  let siap = null; // { kunci, fail }

  btn.onclick = async () => {
    if (!$('borang').querySelector('.halaman')) return mesej('Tiada borang untuk dikongsi', true);
    if ($('borang').classList.contains('tiada-cetak')) return mesej('Tekan SELESAI dahulu', true);
    const kunci = state.bulan + $('borang').innerHTML.length + $('borang').textContent;
    btn.disabled = true;
    try {
      if (!siap || siap.kunci !== kunci) {
        btn.textContent = 'Menyediakan PDF...';
        siap = { kunci, fail: await failPdf($('borang').innerHTML, `Tuntutan-${state.bulan}`) };
      }
      btn.textContent = (await hantarFail(siap.fail)) ? labelAsal : 'PDF siap. Ketik sekali lagi untuk kongsi';
    } catch (e) {
      siap = null;
      btn.textContent = labelAsal;
      mesej(e.message || 'Gagal menyediakan PDF', true);
    } finally {
      btn.disabled = $('borang').classList.contains('tiada-cetak');
    }
  };
}
