import { describe, it, expect, beforeAll } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { Hizmet } from '../src/calisan/hizmet';
import { metinSemasi } from '../src/alan/metin-sema';
import { olguDenetimi, olgulariDuzelt } from '../src/alan/kenar-olgulari';

const sahne = (paragraflar: string[]) => ({ kod: 's1', ad: 'Liman', paragraflar });
const ada = { kod: 'k1', ad: 'Ada', adlar: ['Kızıl'], olgular: [{ konu: 'göz', dogru: 'yeşil', celisen: ['mavi', 'ela'] }] };

describe('kenar olguları (K46, 29)', () => {
  it('ad, konu ve çelişen yazılış aynı cümlede geçerse bulgu çıkar', () => {
    const b = olguDenetimi([sahne([
      'Ada’nın mavi gözleri parladı. Nur’un gözleri ela idi.',
      'Kızıl, maviye çalan gözlerini kıstı.',
      'Ada mavi denize baktı.',
      'Ada’nın gözleri yeşildi.',
    ])], [ada]);
    expect(b.map((x) => [x.paragraf, x.isaretli])).toEqual([[0, 'mavi'], [1, 'maviye']]);
    expect(b[0].mesaj).toBe('Kenar olgusu: Ada, göz: yeşil.');
    expect(b[0].kayit).toBe('k1');
    // Konusu olmayan olgu: ad ve çelişen yazılış yeter.
    expect(olguDenetimi([sahne(['Ada Kervansaray’da doğdu.'])], [{ ...ada, olgular: [{ konu: '', dogru: 'Liman', celisen: ['Kervansaray'] }] }])).toHaveLength(1);
    // "Adalar" Ada değildir.
    expect(olguDenetimi([sahne(['Adalar mavi gözlü bir sisle örtüldü.'])], [ada])).toHaveLength(0);
  });

  it('liste düzeltilir', () => {
    expect(olgulariDuzelt([{ konu: ' göz ', dogru: 'yeşil', celisen: 'mavi, Yeşil,  ela ,mavi' }, { dogru: ' ' }, 5]))
      .toEqual([{ konu: 'göz', dogru: 'yeşil', celisen: ['mavi', 'ela'] }]);
  });

  let sqlite3: Awaited<ReturnType<typeof sqlite3InitModule>>;
  beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });
  it('olgular kayıtta saklanır; yazma ekranının kenarı ve metin denetimi çelişkiyi gösterir', () => {
    const dosyalar = new Map<string, Database>();
    const ac = (d: string) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; };
    const h = new Hizmet(ac, 'Deneme', 'x');
    const { kod: evren } = h.evrenOlustur({ ad: 'Kuzey' });
    const eser = h.kayitOlustur({ evren, ad: 'Kitap', tur: 'eser' }).kod;
    const kar = h.kayitOlustur({ evren, ad: 'Ada', tur: 'karakter' }).kod;
    h.kayitOlustur({ evren, ad: 'Nur', tur: 'karakter' });
    const s = h.anlatiOlustur({ evren, ust: eser, ad: 'Liman', tur: 'sahne' }).kod;
    const sm = metinSemasi.schema;
    h.metinKaydet({ evren, kayit: s, alan: 'govde', temel: h.metinAc({ evren, kayit: s, alan: 'govde' }).basliklar,
      spans: pmNodeToSpans(metinSemasi, sm.node('doc', null, [sm.node('paragraph', null, [sm.text('Ada’nın mavi gözleri parladı.')])])) as never });
    expect(h.sahneOlgulari({ evren, sahne: s })).toEqual({ kayitlar: [], bulgular: [] });
    h.kenarOlgulariYaz({ evren, kod: kar, olgular: [{ konu: 'göz', dogru: 'yeşil', celisen: ['mavi'] }] });
    expect(h.kenarOlgulari({ evren, kod: kar })).toEqual([{ konu: 'göz', dogru: 'yeşil', celisen: ['mavi'] }]);
    let v = h.sahneOlgulari({ evren, sahne: s });
    expect(v.kayitlar.map((k) => k.ad)).toEqual(['Ada']);
    expect(v.bulgular.map((b) => b.isaretli)).toEqual(['mavi']);
    h.metinBulguKarari({ evren, anahtar: v.bulgular[0].anahtar!, durum: 'kabul' });
    v = h.sahneOlgulari({ evren, sahne: s });
    expect(v.bulgular[0].karar?.durum).toBe('kabul');
    const d = h.metinDenetimi({ evren, kapsam: eser });
    expect(d.bulgular.find((b) => b.tur === 'olgu')?.karar?.durum).toBe('kabul');
    h.kenarOlgulariYaz({ evren, kod: kar, olgular: [] });
    expect(h.kenarOlgulari({ evren, kod: kar })).toEqual([]);
    expect(h.sahneOlgulari({ evren, sahne: s }).kayitlar).toEqual([]);
  });
});
