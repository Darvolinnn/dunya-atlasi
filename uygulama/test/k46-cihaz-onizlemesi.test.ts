import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PDFDocument } from 'pdf-lib';
import { pdfIzi, pdfYaz } from '../src/alan/pdf';
import type { Kitap } from '../src/alan/kitap';

const kok = createRequire(import.meta.url).resolve('@expo-google-fonts/literata/package.json').replace(/package\.json$/, '');
const yt = { duz: readFileSync(kok + '400Regular/Literata_400Regular.ttf'), egik: readFileSync(kok + '400Regular_Italic/Literata_400Regular_Italic.ttf'),
  kalin: readFileSync(kok + '700Bold/Literata_700Bold.ttf'), kalinEgik: readFileSync(kok + '700Bold_Italic/Literata_700Bold_Italic.ttf') };
const paragraf = (n: number) => ({ tur: 'paragraf' as const, parcalar: [{ metin: Array.from({ length: n }, (_, i) => `uydurma${i % 7}`).join(' ') }, { metin: ' son.', egik: true, dipnot: 'Uydurma not.' }] });

describe('baskı provası izi (K46 cihaz önizlemesi)', () => {
  it('PDF ile aynı sayfa sayısı; içindekiler sayfası yerinde, notun çizgisi ve sayfa numaraları var', async () => {
    const k: Kitap = {
      ad: 'Uydurma Kitap', gorunum: { ...(await import('../src/alan/kitap')).VARSAYILAN_GORUNUM, icindekiler: 'bolumler', sus: true },
      bolumler: [1, 2, 3].map((b) => ({ baslik: `Bölüm ${b}`, sahneler: [{ baslik: null, bloklar: Array.from({ length: 12 }, () => paragraf(60)) }] })),
    };
    const iz = await pdfIzi(k, yt);
    const pdf = await PDFDocument.load(await pdfYaz(k, yt));
    expect(iz.sayfalar).toHaveLength(pdf.getPageCount());
    expect([iz.gen, iz.yuk]).toEqual([pdf.getPage(0).getWidth(), pdf.getPage(0).getHeight()]);
    const yazilar = (i: number) => iz.sayfalar[i].filter((o) => o.tur === 'yazi').map((o) => (o as { metin: string }).metin);
    expect(yazilar(0)).toContain('Uydurma Kitap');
    expect(yazilar(1)).toContain('İçindekiler');
    expect(iz.sayfalar.flat().some((o) => o.tur === 'cizgi')).toBe(true);
    expect(iz.sayfalar.flat().some((o) => o.tur === 'yol')).toBe(true);
    expect(iz.sayfalar.flat().some((o) => o.tur === 'yazi' && o.yt === 'egik')).toBe(true);
    expect(yazilar(iz.sayfalar.length - 1)).toContain(String(iz.sayfalar.length - 2));
  });
});
