import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { inflateSync } from 'node:zlib';
import { PDFArray, PDFDocument, PDFRawStream } from 'pdf-lib';
import { pdfIzi } from '../src/alan/pdf';
import { docxDosyalari } from '../src/alan/docx';
import { ean13, kapakAcilimiYaz, kapakOlcusu, KITAP_BOYU, KITAP_ENI } from '../src/alan/kapak-acilimi';
import { baskiSayfaSayisi, gorunumDuzelt, isbn13, isbnGecerli, kunyeSatirlari, sirtKalinligi, VARSAYILAN_GORUNUM, type Kitap } from '../src/alan/kitap';

const kok = createRequire(import.meta.url).resolve('@expo-google-fonts/literata/package.json').replace(/package\.json$/, '');
const yt = { duz: readFileSync(kok + '400Regular/Literata_400Regular.ttf'), egik: readFileSync(kok + '400Regular_Italic/Literata_400Regular_Italic.ttf'),
  kalin: readFileSync(kok + '700Bold/Literata_700Bold.ttf'), kalinEgik: readFileSync(kok + '700Bold_Italic/Literata_700Bold_Italic.ttf') };
const MM = 72 / 25.4;
const kunye = { yayinevi: 'Uydurma Yayınları', isbn: '978-0-306-40615-7', baski: '1. baskı', telif: '© 2026 Ayşe Uydurma' };
const kitap = (d: Partial<Kitap['gorunum']> = {}): Kitap => ({
  ad: 'Uydurma Kitap', gorunum: { ...VARSAYILAN_GORUNUM, yazar: 'Ayşe Uydurma', ...d },
  bolumler: [{ baslik: 'Bir', sahneler: [{ baslik: null, bloklar: [{ tur: 'paragraf', parcalar: [{ metin: 'Uydurma bir cümle.' }] }] }] }],
});

describe('künye ve ISBN (K46)', () => {
  it('ISBN denetim basamağı; ISBN-10 978 ile çevrilir', () => {
    expect(isbnGecerli('')).toBeNull();
    expect(isbnGecerli('978-0-306-40615-7')).toBe(true);
    expect(isbnGecerli('978-0-306-40615-8')).toBe(false);
    expect(isbnGecerli('0-306-40615-2')).toBe(true);
    expect(isbn13('0-306-40615-2')).toBe('9780306406157');
    expect(isbn13('12')).toBeNull();
  });
  it('EAN-13: 95 modül, kenar ve orta korumalar, ilk rakama göre düzen', () => {
    const c = ean13('9780306406157');
    expect(c).toHaveLength(95);
    expect(c.slice(0, 3)).toBe('101');
    expect(c.slice(45, 50)).toBe('01010');
    expect(c.slice(92)).toBe('101');
    expect(c.slice(3, 10)).toBe('0111011'); // 7, L düzeni (ilk rakam 9: LGGLGL)
    expect(c.slice(10, 17)).toBe('0001001'); // 8, G düzeni
  });
  it('sırt kalınlığı sayfa ve kâğıttan; sayfa sayısı çifte tamamlanır', () => {
    expect(baskiSayfaSayisi(201)).toBe(202);
    expect(sirtKalinligi(200, 'kitap-60')).toBe(10.6);
    expect(sirtKalinligi(200, 'kuse-90')).toBe(8.1);
    expect(kapakOlcusu(201, 'kitap-60')).toMatchObject({ sayfa: 202, sirt: 10.7, en: 2 * KITAP_ENI + 10.7 + 6, boy: KITAP_BOYU + 6 });
  });
  it('künye boşsa sayfa yok; doluysa satırlar; düzeltme rengi ve kâğıdı korur', () => {
    expect(kunyeSatirlari(kitap())).toEqual([]);
    expect(kunyeSatirlari(kitap({ kunye }))).toEqual(['Uydurma Kitap · Ayşe Uydurma', '© 2026 Ayşe Uydurma', '1. baskı', 'Uydurma Yayınları', 'ISBN 978-0-306-40615-7']);
    const g = gorunumDuzelt({ ...VARSAYILAN_GORUNUM, kapakRengi: 'kırmızı', kagit: 'yok' });
    expect([g.kapakRengi, g.kagit]).toEqual([VARSAYILAN_GORUNUM.kapakRengi, VARSAYILAN_GORUNUM.kagit]);
  });
  it('künye PDF\'te ad sayfasından sonra, Word\'de de var', async () => {
    const iz = await pdfIzi(kitap({ kunye }), yt);
    const yazilar = (i: number) => iz.sayfalar[i].filter((o) => o.tur === 'yazi').map((o) => (o as { metin: string }).metin);
    expect(yazilar(1)).toContain('ISBN 978-0-306-40615-7');
    expect((await pdfIzi(kitap(), yt)).sayfalar.length).toBe(iz.sayfalar.length - 1);
    const belge = new TextDecoder().decode(docxDosyalari(kitap({ kunye })).find((d) => d.ad === 'word/document.xml')!.veri as Uint8Array);
    expect(belge).toContain('Uydurma Yayınları');
  });
});

describe('kapak açılımı (K46)', () => {
  it('tek sayfa: iki kapak, sırt, taşma payı ve kesim kenarı; kesim kutusu kitap ölçüsünde', async () => {
    const k = kitap({ kunye, arkaKapak: 'Uydurma bir arka kapak yazısı.', kagit: 'hamur-80' });
    const o = kapakOlcusu(240, 'hamur-80');
    const pdf = await PDFDocument.load(await kapakAcilimiYaz(k, yt, 240));
    expect(pdf.getPageCount()).toBe(1);
    const s = pdf.getPage(0);
    expect(s.getWidth()).toBeCloseTo((o.en + 20) * MM, 3);
    expect(s.getHeight()).toBeCloseTo((o.boy + 20) * MM, 3);
    const t = s.getTrimBox();
    expect(t.width).toBeCloseTo((2 * KITAP_ENI + o.sirt) * MM, 3);
    expect(t.height).toBeCloseTo(KITAP_BOYU * MM, 3);
    expect(s.getBleedBox().width).toBeCloseTo(o.en * MM, 3);
  });

  it('uzun arka kapak metni yazar adı ve barkodun üstüne taşmaz (Bulgu 15)', async () => {
    const icerikAkisi = (pdf: PDFDocument) => {
      const s = pdf.getPage(0);
      const icerik = pdf.context.lookup(s.node.Contents());
      const akislar = icerik instanceof PDFArray
        ? Array.from({ length: icerik.size() }, (_, i) => pdf.context.lookup(icerik.get(i)) as PDFRawStream)
        : [icerik as PDFRawStream];
      return akislar.map((a) => {
        const ham = a.getContents();
        try { return inflateSync(ham).toString('latin1'); } catch { return Buffer.from(ham).toString('latin1'); }
      }).join('\n');
    };
    const metinKonumlari = (akis: string) =>
      [...akis.matchAll(/1 0 0 1 ([\d.-]+) ([\d.-]+) Tm/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));

    const x0 = 13 * MM, y0 = 13 * MM;
    const arkaX = x0 + 18 * MM;
    const yazarY = y0 + 62 * MM;
    const barkodUstY = y0 + 47 * MM;
    const uzunParagraf = 'Kuzey dağlarının ardında unutulmuş bir krallığın sessiz sokaklarında yankılanan eski bir öykü. ';
    const cokUzunMetin = Array.from({ length: 24 }, (_, i) => `Paragraf ${i + 1}: ${uzunParagraf}`).join('\n\n');

    // 1) Yazar adı + ISBN varken arka kapak satırları yazar adının üstünde kalır.
    const pdf1 = await PDFDocument.load(await kapakAcilimiYaz(kitap({ kunye, arkaKapak: cokUzunMetin }), yt, 240));
    const arka1 = metinKonumlari(icerikAkisi(pdf1)).filter((p) => Math.abs(p.x - arkaX) < 0.5);
    const yazarSatirlari = arka1.filter((p) => Math.abs(p.y - yazarY) < 0.5);
    const metinSatirlari1 = arka1.filter((p) => Math.abs(p.y - yazarY) >= 0.5);
    expect(yazarSatirlari.length).toBe(1);
    expect(metinSatirlari1.length).toBeGreaterThan(0);
    expect(Math.min(...metinSatirlari1.map((p) => p.y))).toBeGreaterThan(yazarY + 9.5);

    // 2) Yazar adı yokken ama ISBN barkodu varken arka kapak satırları barkod kutusunun üstünde kalır.
    const pdf2 = await PDFDocument.load(await kapakAcilimiYaz(kitap({ yazar: '', kunye, arkaKapak: cokUzunMetin }), yt, 240));
    const arka2 = metinKonumlari(icerikAkisi(pdf2)).filter((p) => Math.abs(p.x - arkaX) < 0.5);
    expect(arka2.length).toBeGreaterThan(0);
    expect(Math.min(...arka2.map((p) => p.y))).toBeGreaterThan(barkodUstY);
  });
});
