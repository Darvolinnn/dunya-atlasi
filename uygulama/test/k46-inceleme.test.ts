import { describe, it, expect, beforeAll } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { Hizmet } from '../src/calisan/hizmet';
import { metinSemasi } from '../src/alan/metin-sema';
import { atesman, cumleDenetimi, kalipDenetimi, metniOlc } from '../src/alan/metin-olcumu';
import { kararlarDuzelt } from '../src/alan/yazim-kararlari';

const sahne = (paragraflar: string[], kod = 's1') => ({ kod, ad: 'Liman', paragraflar });

describe('metin ölçümleri (K46)', () => {
  it('cümle, paragraf, diyalog, okunabilirlik, sık kelime ve dolgu sayılır', () => {
    const o = metniOlc([sahne([
      'Rüzgâr döndü. Liman sustu. Gemiler bekledi ve kimse konuşmadı.',
      '— Gidiyor muyuz? dedi Ada.',
      'Nur başını salladı. Aslında çok yorgundu, gerçekten çok.',
    ])]);
    expect(o.paragraf).toBe(3);
    expect(o.cumle).toBe(6);
    expect(o.kelime).toBe(21);
    expect(o.enUzunCumle).toBe(5);
    expect(o.diyalog).toBeCloseTo(4 / 21, 2);
    expect(o.dolgu.map((x) => [x.kelime, x.sayi])).toEqual([['çok', 2], ['aslında', 1], ['gerçekten', 1]]);
    const unlu = 'Rüzgâr döndü Liman sustu Gemiler bekledi ve kimse konuşmadı Gidiyor muyuz dedi Ada Nur başını salladı Aslında çok yorgundu gerçekten çok'.match(/[aeıioöuüâîû]/giu)!.length;
    expect(o.okunabilirlik).toBe(atesman(21, 6, unlu));
    expect(o.okunabilirlikDuzeyi).toMatch(/kolay/);
    expect(o.sahneler[0]).toMatchObject({ kod: 's1', kelime: 21, cumle: 6 });
    expect(o.sikKelimeler.find((x) => x.kelime === 've')).toBeUndefined();
  });

  it('uzun cümle, cümle başı tekrarı, tekdüze ritim ve kalıp tekrar bulunur', () => {
    const uzun = Array.from({ length: 45 }, (_, i) => `söz${'abcdefghij'[i % 10]}`).join(' ') + '.';
    const c = cumleDenetimi([sahne([uzun, 'Ada koştu. Ada durdu. Ada baktı. Nur geldi.', 'Bir iki üç dört. Beş altı yedi sekiz. Dokuz on bir iki. Üç dört beş altı. Yedi sekiz dokuz on.'])]);
    expect(c.map((b) => b.tur).sort()).toEqual(['bas', 'ritim', 'uzun']);
    expect(c.find((b) => b.tur === 'bas')!.mesaj).toContain('Art arda 3 cümle “Ada”');
    const k = kalipDenetimi([sahne(['Gözlerini kıstı ve baktı.', 'Yine gözlerini kıstı ve baktı.', 'Ada gözlerini kıstı ve baktı.'])]);
    expect(k).toHaveLength(1);
    expect(k[0].isaretli).toBe('Gözlerini kıstı ve baktı');
    expect(kalipDenetimi([sahne(['Gözlerini kıstı ve baktı.', 'Yine gözlerini kıstı ve baktı.', 'Ada gözlerini kıstı ve baktı.'])], 3, 40, ['kıstı'])).toHaveLength(0);
  });
});

let sqlite3: Awaited<ReturnType<typeof sqlite3InitModule>>;
beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });
const sm = metinSemasi.schema;

describe('bulgu inceleme ve yazım kararları (K46)', () => {
  it('karar ve not saklanır; yazım kararı bulgusu çıkar; tekrarı serbest sözcük sayılmaz', () => {
    const dosyalar = new Map<string, Database>();
    const ac = (d: string) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; };
    const h = new Hizmet(ac, 'Deneme', 'x');
    const { kod: evren } = h.evrenOlustur({ ad: 'Kuzey' });
    const eser = h.kayitOlustur({ evren, ad: 'Kitap', tur: 'eser' }).kod;
    const s = h.anlatiOlustur({ evren, ust: eser, ad: 'Liman', tur: 'sahne' }).kod;
    h.metinKaydet({ evren, kayit: s, alan: 'govde', temel: h.metinAc({ evren, kayit: s, alan: 'govde' }).basliklar,
      spans: pmNodeToSpans(metinSemasi, sm.node('doc', null, [sm.node('paragraph', null, [sm.text('Ada eposta yazdı. Fener yandı, fener söndü, fenerin ışığı kayboldu.')])])) as never });
    let d = h.metinDenetimi({ evren, kapsam: eser });
    const tekrar = d.bulgular.find((b) => b.tur === 'tekrar')!;
    expect(tekrar.sozcuk).toBe('fener');
    expect(tekrar.anahtar).toMatch(/^metin:tekrar:/);
    h.metinBulguKarari({ evren, anahtar: tekrar.anahtar!, durum: 'kabul', not: 'Bilerek tekrar.' });
    d = h.metinDenetimi({ evren, kapsam: eser });
    expect(d.bulgular.find((b) => b.tur === 'tekrar')!.karar).toEqual({ durum: 'kabul', not: 'Bilerek tekrar.' });
    h.metinBulguKarari({ evren, anahtar: tekrar.anahtar!, durum: null });
    expect(h.metinDenetimi({ evren, kapsam: eser }).bulgular.find((b) => b.tur === 'tekrar')!.karar).toBeNull();
    expect(() => h.metinBulguKarari({ evren, anahtar: 'denetim:x', durum: 'kabul' })).toThrow('Geçersiz bulgu');

    h.yazimKararlariYaz({ evren, liste: { kararlar: [{ dogru: 'e-posta', yanlislar: ['eposta', 'e posta', 'E-posta'], not: '' }], serbest: ['Fener'] } });
    expect(h.yazimKararlari({ evren })).toEqual({ kararlar: [{ dogru: 'e-posta', yanlislar: ['eposta', 'e posta'], not: '' }], serbest: ['fener'] });
    d = h.metinDenetimi({ evren, kapsam: eser });
    expect(d.bulgular.filter((b) => b.tur === 'karar').map((b) => b.isaretli)).toEqual(['eposta']);
    expect(d.bulgular.some((b) => b.tur === 'tekrar')).toBe(false);
    expect(d.olcum.kelime).toBe(10);
  });

  it('taslak sürümle ölçümler karşılaştırılır (17)', () => {
    const dosyalar = new Map<string, Database>();
    const ac = (d: string) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; };
    const h = new Hizmet(ac, 'Deneme', 'x');
    const { kod: evren } = h.evrenOlustur({ ad: 'Kuzey' });
    const eser = h.kayitOlustur({ evren, ad: 'Kitap', tur: 'eser' }).kod;
    const s = h.anlatiOlustur({ evren, ust: eser, ad: 'Liman', tur: 'sahne' }).kod;
    const yaz = (t: string) => h.metinKaydet({ evren, kayit: s, alan: 'govde', temel: h.metinAc({ evren, kayit: s, alan: 'govde' }).basliklar,
      spans: pmNodeToSpans(metinSemasi, sm.node('doc', null, [sm.node('paragraph', null, [sm.text(t)])])) as never });
    yaz('Ada uzun uzun denize baktı ve hiç konuşmadı. Nur geldi.');
    const { kod: surum } = h.surumOlustur({ evren, ad: 'İlk taslak' });
    yaz('Ada denize baktı. Nur geldi. Rüzgâr döndü.');
    const k = h.metinOlcumuKarsilastir({ evren, kapsam: eser, surum });
    expect(k.surum.ad).toBe('İlk taslak');
    expect(k.once).toMatchObject({ kelime: 10, cumle: 2 });
    expect(k.simdi).toMatchObject({ kelime: 7, cumle: 3 });
    const yeniEser = h.kayitOlustur({ evren, ad: 'İkinci', tur: 'eser' }).kod;
    expect(h.metinOlcumuKarsilastir({ evren, kapsam: yeniEser, surum }).once).toBeNull();
  });

  it('bozuk liste düzeltilir', () => {
    expect(kararlarDuzelt({ kararlar: [{ dogru: ' ', yanlislar: [] }, { dogru: 'x', yanlislar: 'y' }, { dogru: 'X', yanlislar: [] }], serbest: [1, ' Ada '] }))
      .toEqual({ kararlar: [{ dogru: 'x', yanlislar: [], not: '' }], serbest: ['ada'] });
  });
});
