import { describe, it, expect, beforeAll } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { Hizmet } from '../src/calisan/hizmet';
import { metinSemasi } from '../src/alan/metin-sema';
import { gorunumDuzelt } from '../src/alan/kitap';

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
const adlar = (h: Hizmet, evren: string, eser: string) => h.eserYapisi({ evren, eser }).bolumler.map((b) => `${b.ad}: ${b.sahneler.map((s) => s.ad).join(', ')}`);

describe('bölümü buradan böl (K46)', () => {
  it('sahne ve sonrakiler hemen ardından gelen yeni bölüme geçer; geri alma eski hâline döndürür', () => {
    const { h, evren, eser } = kur();
    const { kod: b1 } = h.anlatiOlustur({ evren, ust: eser, ad: 'Bir', tur: 'bolum' });
    h.anlatiOlustur({ evren, ust: eser, ad: 'İki', tur: 'bolum' });
    const s = ['a', 'b', 'c', 'd'].map((ad) => h.anlatiOlustur({ evren, ust: b1, ad, tur: 'sahne' }).kod);
    expect(() => h.bolumBol({ evren, sahne: s[0], ad: 'X' })).toThrow(/ilk sahnesi/);
    const { kod } = h.bolumBol({ evren, sahne: s[2], ad: 'Bir buçuk' });
    expect(adlar(h, evren, eser)).toEqual(['Bir: a, b', 'Bir buçuk: c, d', 'İki: ']);
    expect(h.anlatiYeri({ evren, kod: s[2] }).bolum).toMatchObject({ kod, sira: 2 });
    h.bolumBolGeriAl({ evren, yeni: kod, eski: b1 });
    expect(adlar(h, evren, eser)).toEqual(['Bir: a, b, c, d', 'İki: ']);
  });
});

describe('önsöz ve sonsöz (K46)', () => {
  it('başa ve sona taşınır, numarası olmaz; kitapta bölüm sayımı olağan bölümlerle sürer', async () => {
    const { h, evren, eser } = kur();
    const b = ['Bir', 'İki', 'Giriş yazısı', 'Kapanış'].map((ad) => h.anlatiOlustur({ evren, ust: eser, ad, tur: 'bolum' }).kod);
    b.forEach((k, i) => yaz(h, evren, h.anlatiOlustur({ evren, ust: k, ad: `s${i}`, tur: 'sahne' }).kod, `Metin ${i}.`));
    h.bolumTuruYap({ evren, bolum: b[2], tur: 'onsoz' });
    h.bolumTuruYap({ evren, bolum: b[3], tur: 'sonsoz' });
    const y = h.eserYapisi({ evren, eser });
    expect(y.bolumler.map((x) => [x.ad, x.sira, x.bolumTuru])).toEqual([['Giriş yazısı', 0, 'onsoz'], ['Bir', 1, null], ['İki', 2, null], ['Kapanış', 0, 'sonsoz']]);
    h.kitapGorunumuYaz({ evren, eser, gorunum: { ...gorunumDuzelt(null), bolumYaziyla: true } });
    const k = (await h.eserKitabi({ evren, eser })).kitap;
    expect(k.bolumler.map((x) => [x.baslik, x.numara ?? null])).toEqual([['Giriş yazısı', null], ['Bir', 'Birinci Bölüm'], ['İki', 'İkinci Bölüm'], ['Kapanış', null]]);
    h.bolumTuruYap({ evren, bolum: b[2], tur: null });
    expect(h.eserYapisi({ evren, eser }).bolumler[0]).toMatchObject({ ad: 'Giriş yazısı', sira: 1, bolumTuru: null });
  });
});
