import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import jsQR from 'jsqr';
import { PDFDocument } from 'pdf-lib';
import { QR_KENAR, qrMatrisi, qrSvg, qrGif } from '../src/alan/qr';
import { pdfIzi, pdfYaz } from '../src/alan/pdf';
import { docxDosyalari } from '../src/alan/docx';
import { kapakOlcusu } from '../src/alan/kapak-acilimi';
import { gorunumDuzelt, sirtKalinligi, VARSAYILAN_GORUNUM, type Kitap } from '../src/alan/kitap';

const kok = createRequire(import.meta.url).resolve('@expo-google-fonts/literata/package.json').replace(/package\.json$/, '');
const yt = { duz: readFileSync(kok + '400Regular/Literata_400Regular.ttf'), egik: readFileSync(kok + '400Regular_Italic/Literata_400Regular_Italic.ttf'),
  kalin: readFileSync(kok + '700Bold/Literata_700Bold.ttf'), kalinEgik: readFileSync(kok + '700Bold_Italic/Literata_700Bold_Italic.ttf') };

/** Matrisi piksellere çevirip okur (telefonun yaptığı gibi). */
function oku(m: boolean[][], modul = 4) {
  const n = (m.length + 2 * QR_KENAR) * modul, d = new Uint8ClampedArray(n * n * 4).fill(255);
  m.forEach((s, r) => s.forEach((k, c) => {
    if (!k) return;
    for (let y = 0; y < modul; y++) for (let x = 0; x < modul; x++) { const i = (((r + QR_KENAR) * modul + y) * n + (c + QR_KENAR) * modul + x) * 4; d[i] = d[i + 1] = d[i + 2] = 0; }
  }));
  return jsQR(d, n, n)?.data;
}
const kitap = (qr: { adres: string; aciklama: string }): Kitap => ({
  ad: 'Uydurma Kitap', gorunum: { ...VARSAYILAN_GORUNUM, qr },
  bolumler: [{ baslik: 'Bir', sahneler: [{ baslik: null, bloklar: [{ tur: 'paragraf', parcalar: [{ metin: 'Uydurma bir cümle.' }] }] }] }],
});

describe('QR kod (K46)', () => {
  it('okununca adresin kendisi çıkar; Türkçe harfler UTF-8 kalır', () => {
    for (const a of ['https://ornek.com/kitap', 'https://örnek.com.tr/haritalar?bölüm=3', 'x'.repeat(300)]) expect(oku(qrMatrisi(a))).toBe(a);
  });
  it('SVG ve GIF', () => {
    expect(qrSvg('https://ornek.com', 'QR')).toMatch(/^<svg [^>]*viewBox="0 0 \d+ \d+"[\s\S]*<path d="M/);
    expect(new TextDecoder().decode(qrGif('https://ornek.com').slice(0, 6))).toBe('GIF87a');
  });
  it('adres varsa PDF\'in son sayfası QR; Word\'de GIF ve adres', async () => {
    const k = kitap({ adres: 'https://ornek.com/kitap', aciklama: 'Haritalar için' });
    const iz = await pdfIzi(k, yt), son = iz.sayfalar.at(-1)!;
    expect(son.some((o) => o.tur === 'yol')).toBe(true);
    expect(son.filter((o) => o.tur === 'yazi').map((o) => (o as { metin: string }).metin)).toEqual(expect.arrayContaining(['Haritalar için', 'https://ornek.com/kitap']));
    expect((await PDFDocument.load(await pdfYaz(k, yt))).getPageCount()).toBe((await pdfIzi(kitap({ adres: '', aciklama: '' }), yt)).sayfalar.length + 1);
    const d = docxDosyalari(k);
    expect(d.some((x) => /^word\/media\/gorsel\d+\.gif$/.test(x.ad))).toBe(true);
    expect(new TextDecoder().decode(d.find((x) => x.ad === 'word/document.xml')!.veri as Uint8Array)).toContain('https://ornek.com/kitap');
    expect(docxDosyalari(kitap({ adres: '', aciklama: '' })).some((x) => x.ad.endsWith('.gif'))).toBe(false);
  });
});

describe('özel baskı (K46)', () => {
  it('sert cilt sırtı kalınlaştırır; düzeltme bilinmeyeni atar', () => {
    expect(sirtKalinligi(200, 'kitap-60', 'sert')).toBe(14);
    expect(kapakOlcusu(200, 'kitap-60', 'sert').sirt).toBe(14);
    const g = gorunumDuzelt({ ...VARSAYILAN_GORUNUM, ozelBaski: { cilt: 'deri', yaldiz: 'evet', kurdele: true }, qr: { adres: ' https://a.b/ c ', aciklama: 3 } });
    expect(g.ozelBaski).toEqual({ cilt: 'karton', yaldiz: false, kurdele: true, kutu: false });
    expect(g.qr).toEqual({ adres: 'https://a.b/c', aciklama: '' });
  });
});
