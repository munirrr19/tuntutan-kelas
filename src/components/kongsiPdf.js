/**
 * Jana PDF borang dalam app dan buka helaian kongsi (iPhone: Simpan ke Fail, Cetak, WhatsApp).
 * Diperlukan kerana app Skrin Utama iOS tiada bar Safari / butang Kongsi, dan print() tidak berfungsi.
 * Pustaka dimuat ikut keperluan sahaja supaya app biasa tidak diperlahankan.
 */
import { state } from '../state/store.js';
import { $ } from '../utils/format.js';
import { mesej } from './toast.js';

const CDN = {
  html2canvas: 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
  jspdf: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
};
const SAIZ_PX = { lebar: 210 * 96 / 25.4, tinggi: 297 * 96 / 25.4 };

const muatSkrip = src => new Promise((ok, gagal) => {
  if (document.querySelector(`script[src="${src}"]`)) return ok();
  const s = document.createElement('script');
  s.src = src;
  s.onload = ok;
  s.onerror = () => gagal(new Error('Gagal memuat pustaka PDF. Semak sambungan internet.'));
  document.head.appendChild(s);
});

async function janaPdf() {
  await Promise.all([muatSkrip(CDN.html2canvas), muatSkrip(CDN.jspdf)]);
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });

  // Salin halaman ke bekas luar skrin pada saiz sebenar A4 (tanpa zoom pratonton)
  const bekas = document.createElement('div');
  bekas.style.cssText = 'position:fixed;left:-10000px;top:0;width:210mm;';
  bekas.innerHTML = $('borang').innerHTML;
  bekas.querySelectorAll('.halaman').forEach(h => {
    h.style.zoom = '1';
    h.style.margin = '0';
    h.style.height = '297mm';
  });
  document.body.appendChild(bekas);
  try {
    const halaman = [...bekas.querySelectorAll('.halaman')];
    for (let i = 0; i < halaman.length; i++) {
      const canvas = await window.html2canvas(halaman[i], {
        scale: 2, backgroundColor: '#ffffff', useCORS: true,
        width: SAIZ_PX.lebar, height: SAIZ_PX.tinggi, windowWidth: SAIZ_PX.lebar,
      });
      if (i) pdf.addPage();
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297);
    }
  } finally {
    bekas.remove();
  }
  return pdf.output('blob');
}

export function initKongsiPdf(btn) {
  const labelAsal = 'Kongsi PDF';
  btn.textContent = labelAsal;
  let siap = null; // { kunci, fail }

  const kongsi = async fail => {
    try {
      await navigator.share({ files: [fail], title: fail.name });
      return true;
    } catch (e) {
      if (e.name === 'AbortError') return true; // pengguna tutup helaian kongsi
      if (e.name === 'NotAllowedError') return false; // gerak isyarat tamat tempoh semasa jana PDF
      throw e;
    }
  };

  btn.onclick = async () => {
    if (!$('borang').querySelector('.halaman')) return mesej('Tiada borang untuk dikongsi', true);
    if ($('borang').classList.contains('tiada-cetak')) return mesej('Tekan SELESAI dahulu', true);
    const kunci = state.bulan + $('borang').innerHTML.length + $('borang').textContent;
    btn.disabled = true;
    try {
      if (!siap || siap.kunci !== kunci) {
        btn.textContent = 'Menyediakan PDF...';
        const blob = await janaPdf();
        siap = { kunci, fail: new File([blob], `Tuntutan-${state.bulan}.pdf`, { type: 'application/pdf' }) };
      }
      if (!navigator.canShare || !navigator.canShare({ files: [siap.fail] })) {
        // Pelayar tiada kongsi fail: muat turun terus
        const a = document.createElement('a');
        a.href = URL.createObjectURL(siap.fail);
        a.download = siap.fail.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        btn.textContent = labelAsal;
      } else if (await kongsi(siap.fail)) {
        btn.textContent = labelAsal;
      } else {
        btn.textContent = 'PDF siap. Ketik sekali lagi untuk kongsi';
      }
    } catch (e) {
      siap = null;
      btn.textContent = labelAsal;
      mesej(e.message || 'Gagal menyediakan PDF', true);
    } finally {
      btn.disabled = $('borang').classList.contains('tiada-cetak');
    }
  };
}
