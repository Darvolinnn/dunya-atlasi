import { describe, it, expect, beforeAll } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { pmNodeToSpans, pmDocFromSpans } from '@automerge/prosemirror';
import { Hizmet } from '../src/calisan/hizmet';
import { metinSemasi } from '../src/alan/metin-sema';

let sqlite3: Awaited<ReturnType<typeof sqlite3InitModule>>;
beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });
function kur() {
  const dosyalar = new Map<string, Database>();
  const ac = (d: string) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; };
  const h = new Hizmet(ac, 'Deneme', 'x');
  const { kod: evren } = h.evrenOlustur({ ad: 'Kuzey' });
  const eser = h.kayitOlustur({ evren, ad: 'Kuzeyin Kitabı', tur: 'eser' }).kod;
  return { h, evren, eser };
}
const sm = metinSemasi.schema;
const yaz = (h: Hizmet, evren: string, kayit: string, metin: string) => {
  const temel = h.metinAc({ evren, kayit, alan: 'govde' }).basliklar;
  h.metinKaydet({ evren, kayit, alan: 'govde', spans: pmNodeToSpans(metinSemasi, sm.node('doc', null, [sm.node('paragraph', null, [sm.text(metin)])])) as never, temel });
};

describe('plan araçları (K46)', () => {
  it('sahne gerilimi ve amacı yazılır, masada görünür, boş değer siler; sınırlar denetlenir', () => {
    const { h, evren, eser } = kur();
    const b = h.anlatiOlustur({ evren, ust: eser, ad: 'Bir', tur: 'bolum' }).kod;
    const s1 = h.anlatiOlustur({ evren, ust: b, ad: 'Liman', tur: 'sahne' }).kod;
    const s2 = h.anlatiOlustur({ evren, ust: b, ad: 'Fırtına', tur: 'sahne' }).kod;
    h.planAlaniYaz({ evren, kod: s1, alan: 'gerilim', deger: 3 });
    h.planAlaniYaz({ evren, kod: s2, alan: 'gerilim', deger: '9' });
    h.planAlaniYaz({ evren, kod: s2, alan: 'amac', deger: '  Gemi   batıyor; Ada  kararını veriyor. ' });
    const o = h.olayOrgusu({ evren, kapsam: eser });
    expect(o.sutunlar.map((s) => [s.ad, s.gerilim, s.amac])).toEqual([['Liman', 3, ''], ['Fırtına', 9, 'Gemi batıyor; Ada kararını veriyor.']]);
    // Kayıt sayfasındaki alanla aynı değer (şablon alanı).
    expect(h.kayitSablonu({ evren, kod: s2 }).sablon.alanlar.map((a: { kod: string }) => a.kod)).toEqual(expect.arrayContaining(['gerilim', 'amac']));
    expect(() => h.planAlaniYaz({ evren, kod: s1, alan: 'gerilim', deger: 11 })).toThrow('0 ile 10');
    expect(() => h.planAlaniYaz({ evren, kod: s1, alan: 'gerilim', deger: 2.5 })).toThrow();
    expect(() => h.planAlaniYaz({ evren, kod: b, alan: 'gerilim', deger: 4 })).toThrow('Bu alan burada yok');
    expect(() => h.planAlaniYaz({ evren, kod: eser, alan: 'amac', deger: 'x' })).toThrow('sahne ya da bölüm');
    expect(() => h.planAlaniYaz({ evren, kod: s1, alan: 'amac', deger: 'a'.repeat(301) })).toThrow('300');
    h.planAlaniYaz({ evren, kod: s2, alan: 'amac', deger: '   ' });
    expect(h.olayOrgusu({ evren, kapsam: eser }).sutunlar[1].amac).toBe('');
    h.planAlaniYaz({ evren, kod: s1, alan: 'gerilim', deger: null });
    expect(h.olayOrgusu({ evren, kapsam: eser }).sutunlar[0].gerilim).toBeNull();
  });

  it('mantar pano: bölümün amacı, durumu, uzunluğu ve kelimeye göre sıralı bakış açısı', () => {
    const { h, evren, eser } = kur();
    const b1 = h.anlatiOlustur({ evren, ust: eser, ad: 'Bir', tur: 'bolum' }).kod;
    const b2 = h.anlatiOlustur({ evren, ust: eser, ad: 'İki', tur: 'bolum' }).kod;
    const s1 = h.anlatiOlustur({ evren, ust: b1, ad: 'Liman', tur: 'sahne' }).kod;
    const s2 = h.anlatiOlustur({ evren, ust: b1, ad: 'Fırtına', tur: 'sahne' }).kod;
    const s3 = h.anlatiOlustur({ evren, ust: b2, ad: 'Kıyı', tur: 'sahne' }).kod;
    const ada = h.kayitOlustur({ evren, ad: 'Ada', tur: 'karakter' }).kod;
    const nur = h.kayitOlustur({ evren, ad: 'Nur', tur: 'karakter' }).kod;
    yaz(h, evren, s1, 'bir iki üç');
    yaz(h, evren, s2, 'bir iki üç dört beş altı yedi');
    h.iliskiEkle({ evren, tur: 'bakis', a: ada, b: s1 });
    h.iliskiEkle({ evren, tur: 'bakis', a: nur, b: s2 });
    h.planAlaniYaz({ evren, kod: b1, alan: 'amac', deger: 'Gemi limandan çıkar.' });
    h.planAlaniYaz({ evren, kod: b1, alan: 'calisma', deger: 'ilk_taslak' });
    expect(() => h.planAlaniYaz({ evren, kod: b1, alan: 'calisma', deger: 'bitti' })).toThrow();
    h.planAlaniYaz({ evren, kod: s3, alan: 'gerilim', deger: 6 });
    const p = h.eserPanosu({ evren, eser });
    expect(p.bolumler.map((b) => ({ ad: b.ad, amac: b.amac, calisma: b.calisma, kelime: b.kelime, bakis: b.bakis.map((k) => k.ad), sahne: b.sahneler.length }))).toEqual([
      { ad: 'Bir', amac: 'Gemi limandan çıkar.', calisma: 'ilk_taslak', kelime: 10, bakis: ['Nur', 'Ada'], sahne: 2 },
      { ad: 'İki', amac: '', calisma: null, kelime: 0, bakis: [], sahne: 1 },
    ]);
    expect(p.bolumler[1].sahneler[0].gerilim).toBe(6);
    // Bölüm kartı sürüklenince yeri değişir (var olan yerleştirme isteği).
    h.anlatiYerlestir({ evren, kod: b2, ust: eser, sira: 0 });
    expect(h.eserPanosu({ evren, eser }).bolumler.map((b) => b.ad)).toEqual(['İki', 'Bir']);
    expect(() => h.eserPanosu({ evren, eser: s1 })).toThrow('Bir eser seçin');
  });

  it('plan belgesi başlıkları hazır bir not olarak açılır', () => {
    const { h, evren } = kur();
    const { kod } = h.planBelgesiOlustur({ evren, sablon: 'karakter' });
    const k = h.kayit({ evren, kod });
    expect(k.ad).toBe('Karakter profili');
    expect(k.tur).toBe('not');
    const n = h.notPanosu({ evren }).find((x) => x.kod === kod)!;
    expect([n.notTuru, n.notDurumu]).toEqual(['plan', 'gelisiyor']);
    const d = pmDocFromSpans(metinSemasi, h.metinAc({ evren, kayit: kod, alan: 'govde' }).spans as never);
    const basliklar: string[] = [];
    d.forEach((c) => { if (c.type.name === 'heading') basliklar.push(c.textContent); });
    expect(basliklar[0]).toBe('Görünüşü');
    expect(basliklar).toHaveLength(7);
    expect(h.planBelgesiOlustur({ evren, sablon: 'roman', ad: 'Kuzey taslağı' }).kod).toBeTruthy();
    expect(() => h.planBelgesiOlustur({ evren, sablon: 'yok' })).toThrow('Böyle bir plan belgesi yok');
  });
});

describe('blok türleri ileti yolunda bozulmaz', () => {
  it('kopyalanmış ({ val }) ya da düz yazı türü başlık olarak saklanır ve okunur', async () => {
    const { bloklariOnar, spanlardanBelge } = await import('../src/alan/metin-sema');
    const { h, evren } = kur();
    const k = h.kayitOlustur({ evren, ad: 'Deneme', tur: 'not' }).kod;
    const parcalar = structuredClone(pmNodeToSpans(metinSemasi, sm.node('doc', null, [sm.node('heading', { level: 3 }, [sm.text('Liman')]), sm.node('blockquote', null, [sm.node('paragraph', null, [sm.text('Rüzgâr')])])])));
    // İleti yolunda kopyalanınca blok türü düz nesneye döner.
    expect((parcalar[0] as { value: { type: unknown } }).value.type).toEqual({ val: 'heading' });
    h.metinKaydet({ evren, kayit: k, alan: 'govde', spans: parcalar as never, temel: h.metinAc({ evren, kayit: k, alan: 'govde' }).basliklar });
    const okunan = structuredClone(h.metinAc({ evren, kayit: k, alan: 'govde' }).spans);
    const d = spanlardanBelge(okunan);
    expect(d.child(0).type.name).toBe('heading');
    expect(d.child(0).attrs.level).toBe(3);
    expect(d.child(1).type.name).toBe('blockquote');
    expect(bloklariOnar([{ type: 'block', value: { type: 'paragraph', parents: [] } }])).toHaveLength(1);
  });
});
