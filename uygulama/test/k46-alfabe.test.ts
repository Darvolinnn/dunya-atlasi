import { describe, it, expect, beforeAll } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { Hizmet } from '../src/calisan/hizmet';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument } from 'pdf-lib';
import { cizgileriTemizle, sadelestir, yaziyaCevir, type Alfabe } from '../src/alan/alfabe';
import { postscriptAdi, yaziTipiUret } from '../src/alan/yazi-tipi';

const alfabe: Alfabe = {
  kalinlik: 70,
  isaretler: [
    { harf: 'a', cizgiler: [[[200, 800], [500, 200], [800, 800]], [[300, 600], [700, 600]]] },
    { harf: 'ı', cizgiler: [[[500, 300], [500, 800]]] },
    { harf: 'ş', cizgiler: [[[300, 300], [700, 300], [300, 800], [700, 800]], [[500, 900]]] },
    { harf: '?', cizgiler: [[[400, 300], [600, 300], [500, 600]], [[500, 780]]] },
  ],
};

describe('elle çizilen alfabe ve yazı tipi (K46, 25)', () => {
  it('çizgiler doğrulanır ve sadeleşir', () => {
    expect(sadelestir([[0, 0], [100, 1], [200, 0], [300, 2]])).toEqual([[0, 0], [300, 2]]);
    expect(cizgileriTemizle([[[10.4, 20.6], [10.4, 20.6], [2000, -5]], 'x', [[NaN, 1]]])).toEqual([[[10, 21], [1000, 0]]]);
    expect(() => cizgileriTemizle(Array(41).fill([[1, 1]]))).toThrow('en çok 40');
  });
  it('metin harf harf işaretlere çevrilir; büyük harf aynı işareti kullanır', () => {
    const l = yaziyaCevir('Işık!', alfabe);
    expect(l.map((x) => ('isaret' in x ? x.isaret.harf : `[${x.harf}]`)).join('')).toBe('ışı[k][!]');
  });
  it('TrueType dosyası okunur: harfler, büyük harfler, boşluk', async () => {
    const t = yaziTipiUret('Eski Kuzey dili', alfabe);
    const f = fontkit.create(Buffer.from(t));
    expect(f.familyName).toBe('Eski Kuzey dili');
    expect(f.postscriptName).toBe('Eski-kuzey-dili-Regular');
    expect(f.unitsPerEm).toBe(1000);
    expect(f.numGlyphs).toBe(6);
    const g = f.glyphForCodePoint('a'.codePointAt(0)!);
    expect(g.id).toBe(2);
    expect(f.glyphForCodePoint('A'.codePointAt(0)!).id).toBe(2);
    expect(f.glyphForCodePoint('I'.codePointAt(0)!).id).toBe(f.glyphForCodePoint('ı'.codePointAt(0)!).id);
    expect(f.glyphForCodePoint('Ş'.codePointAt(0)!).id).toBe(f.glyphForCodePoint('ş'.codePointAt(0)!).id);
    expect(f.glyphForCodePoint('x'.codePointAt(0)!).id).toBe(0);
    expect(f.glyphForCodePoint(32).advanceWidth).toBe(320);
    // "a": 200..800 arası, kalınlık 70, iki yanda 50 boşluk.
    expect(g.advanceWidth).toBe(770);
    const s = g.bbox;
    expect([s.minX, s.maxX]).toEqual([50, 720]);
    expect(s.minY).toBeLessThanOrEqual(-30);
    expect(s.maxY).toBeGreaterThanOrEqual(630);
    expect((g.path as unknown as { commands: unknown[] }).commands.length).toBeGreaterThan(20);
    // Yazı tipi bir PDF'e gömülebilir (dosya yapısı başka bir okuyucuda da tutuyor).
    const pdf = await PDFDocument.create(); pdf.registerFontkit(fontkit);
    const yt = await pdf.embedFont(t, { subset: false });
    pdf.addPage().drawText('aşı', { font: yt, size: 40, x: 20, y: 400 });
    expect((await pdf.save()).length).toBeGreaterThan(1000);
    expect(() => yaziTipiUret('X', { kalinlik: 70, isaretler: [] })).toThrow('en az bir harf');
    expect(postscriptAdi('Çığ Öğüş')).toBe('Cig-ogus-Regular');
  });

  let sqlite3: Awaited<ReturnType<typeof sqlite3InitModule>>;
  beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });
  it('işaretler dilde saklanır, silinir, kalınlık değişir', () => {
    const dosyalar = new Map<string, Database>();
    const ac = (d: string) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; };
    const h = new Hizmet(ac, 'Deneme', 'x');
    const { kod: evren } = h.evrenOlustur({ ad: 'Kuzey' });
    const { kod: dil } = h.kayitOlustur({ evren, ad: 'Eski Kuzey', tur: 'dil' });
    const { kod: kisi } = h.kayitOlustur({ evren, ad: 'Elin', tur: 'karakter' });
    expect(h.dil({ evren, kod: dil }).alfabe).toEqual({ kalinlik: 70, isaretler: [] });
    h.alfabeYaz({ evren, dil, harf: 'Ş', cizgiler: [[[300, 300], [700, 300]]] });
    h.alfabeYaz({ evren, dil, harf: 'a', cizgiler: [[[200, 800], [500, 200]]] });
    h.alfabeYaz({ evren, dil, harf: '?', cizgiler: [[[500, 780]]] });
    h.alfabeYaz({ evren, dil, kalinlik: 500 });
    let a = h.dil({ evren, kod: dil }).alfabe;
    expect(a.kalinlik).toBe(160);
    expect(a.isaretler.map((x) => x.harf)).toEqual(['a', 'ş', '?']);
    h.alfabeYaz({ evren, dil, harf: 'a', cizgiler: [] });
    a = h.dil({ evren, kod: dil }).alfabe;
    expect(a.isaretler.map((x) => x.harf)).toEqual(['ş', '?']);
    expect(() => h.alfabeYaz({ evren, dil, harf: 'ab', cizgiler: [] })).toThrow('tek bir harf');
    expect(() => h.alfabeYaz({ evren, dil: kisi, harf: 'a', cizgiler: [] })).toThrow('dil kaydı değil');
  });
});
