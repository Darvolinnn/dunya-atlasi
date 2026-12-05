// QR kod (K46, basılı kitap): kitabın son sayfasında yazarın verdiği adres. Metin UTF-8 bayt olarak, M düzeyi hata
// düzeltmesiyle kodlanır; PDF'te yol, EPUB ve yazdırmada SVG, Word'de GIF olarak çizilir.
import qrcode from 'qrcode-generator';
import type { KitapGorunumu } from './kitap';

/** Sessiz bölge (modül); standart en az 4 ister. */
export const QR_KENAR = 4;

function kod(metin: string) {
  const q = qrcode(0, 'M');
  q.addData(String.fromCharCode(...new TextEncoder().encode(metin)), 'Byte');
  q.make();
  return q;
}

/** Koyu modüller: [satır][sütun]. */
export function qrMatrisi(metin: string): boolean[][] {
  const q = kod(metin), n = q.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => q.isDark(r, c)));
}

/** Modülleri SVG yolu olarak (bir modül 1 birim, sessiz bölge dahil değil); yatay koşular birleştirilir. */
export function qrYolu(m: boolean[][], ofset = 0): string {
  const p: string[] = [];
  m.forEach((satir, r) => {
    for (let c = 0; c < satir.length; c++) {
      if (!satir[c]) continue;
      let u = 1;
      while (c + u < satir.length && satir[c + u]) u++;
      p.push(`M${c + ofset} ${r + ofset}h${u}v1h${-u}z`);
      c += u - 1;
    }
  });
  return p.join('');
}

/** Beyaz zeminli, sessiz bölgeli SVG (EPUB ve yazdırma). */
export function qrSvg(metin: string, etiket: string): string {
  const m = qrMatrisi(metin), n = m.length + 2 * QR_KENAR;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" role="img" aria-label="${etiket.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${qrYolu(m, QR_KENAR)}" fill="#000"/></svg>`;
}

/** GIF (Word). */
export function qrGif(metin: string, modul = 8): Uint8Array {
  const url = kod(metin).createDataURL(modul, modul * QR_KENAR);
  const b = atob(url.slice(url.indexOf(',') + 1));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

/** QR sayfası çıkar mı: adres yazılmışsa. */
export const qrVar = (g: KitapGorunumu | undefined): g is KitapGorunumu => !!g?.qr?.adres;
