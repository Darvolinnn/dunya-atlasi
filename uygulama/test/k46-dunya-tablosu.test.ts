import { describe, it, expect, beforeAll } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { Hizmet } from '../src/calisan/hizmet';
import { formulCoz, formulHesapla, formulKodla, formulAdla, tabloOku, type Aralik } from '../src/alan/dunya-tablosu';

describe('dünya tablosu (K46, 27)', () => {
  it('formül dört işlemi, ayraçları ve aralıkları hesaplar', () => {
    const d: Record<string, Aralik> = { nüfus: [1000, 1200], alan: [10, 10], boş: [0, 0] };
    const h = (f: string) => formulHesapla(formulCoz(f).agac, (a) => d[a] ?? null);
    expect(h('{nüfus} / {alan}')).toEqual([100, 120]);
    expect(h('({nüfus} - 200) × 2')).toEqual([1600, 2000]);
    expect(h('-{alan} + 2,5')).toEqual([-7.5, -7.5]);
    expect(h('{nüfus} / {boş}')).toBeNull();
    expect(h('{yok} + 1')).toBeNull();
    expect(formulCoz('{a} + {b} * {a}').alanlar).toEqual(['a', 'b']);
    expect(() => formulCoz('{a} +')).toThrow('yarım');
    expect(() => formulCoz('(1 + 2')).toThrow('Kapanmayan');
    expect(() => formulCoz('nüfus * 2')).toThrow('süslü ayraç');
    expect(() => formulCoz('{a} {b}')).toThrow('fazla');
  });
  it('alan adla yazılır, kodla saklanır; yalnız sayı alanı kullanılır', () => {
    const alanlar = [{ kod: 'nufus', ad: 'Nüfus', tur: 'sayi' }, { kod: 'iklim', ad: 'İklim', tur: 'metin' }];
    expect(formulKodla('{nüfus} * 2', alanlar)).toBe('{#nufus} * 2');
    expect(formulAdla('{#nufus} * 2', [{ kod: 'nufus', ad: 'Halk' }])).toBe('{Halk} * 2');
    expect(() => formulKodla('{İklim} + 1', alanlar)).toThrow('sayı alanı değil');
    expect(() => formulKodla('{Ordu} + 1', alanlar)).toThrow('alan yok');
  });
  it('yapıştırılan tablo: sekme, noktalı virgül, tırnak', () => {
    expect(tabloOku('Ad\tNüfus\nKarahisar\t1.200\n\nDeniz\t300')).toEqual([['Ad', 'Nüfus'], ['Karahisar', '1.200'], ['Deniz', '300']]);
    expect(tabloOku('Ad;Özet\n"Liman; eski";"O dedi ki ""gel"""')).toEqual([['Ad', 'Özet'], ['Liman; eski', 'O dedi ki "gel"']]);
    expect(tabloOku('﻿Ad,Nüfus\r\nA,1\r\n')).toEqual([['Ad', 'Nüfus'], ['A', '1']]);
  });

  let sqlite3: Awaited<ReturnType<typeof sqlite3InitModule>>;
  beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });
  it('tablo okunur, hesap sütunları saklanır, yapıştırılan tablo önizlenip yazılır', () => {
    const dosyalar = new Map<string, Database>();
    const ac = (d: string) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; };
    const h = new Hizmet(ac, 'Deneme', 'x');
    const { kod: evren } = h.evrenOlustur({ ad: 'Kuzey' });
    const temel = h.sablon({ evren, tur: 'sehir' }).sablon;
    h.sablonYaz({ evren, tur: 'sehir', sablon: { ...temel, alanlar: [...temel.alanlar,
      { kod: 'nufus', ad: 'Nüfus', tur: 'sayi', nicelik: 'diger', birim: 'kişi', hassasiyet: 0 },
      { kod: 'alan', ad: 'Yüzölçümü', tur: 'sayi', nicelik: 'diger', birim: 'km²', hassasiyet: 0 },
      { kod: 'liman', ad: 'Limanı var', tur: 'onay' },
    ] } });
    const { kod: eski } = h.kayitOlustur({ evren, ad: 'Karahisar', tur: 'sehir' });
    h.kayitAlanYaz({ evren, kod: eski, alan: 'nufus', deger: '900' });

    const metin = 'Ad\tKısa özet\tNüfus\tyüzölçümü\tLimanı var\tRenk\nKarahisar\t\t1200\t\t\t\nDeniz Kalesi\tKıyıda\t300\t4\tevet\tmavi\nBozkır\t\tçok\t\t\t\n\t\t5\t\t\t';
    const satirlar = tabloOku(metin);
    const on = h.tabloAktar({ evren, tur: 'sehir', satirlar, guncelle: true, dene: true });
    expect(on.sutunlar.map((s) => s.alan)).toEqual(['ad', 'ozet', 'nufus', 'alan', 'liman', null]);
    expect(on.satirlar.map((s) => s.durum)).toEqual(['guncellenecek', 'yeni', 'hatali', 'hatali']);
    expect(on.satirlar[2].hata).toContain('Nüfus');
    expect(h.dunyaTablosu({ evren, tur: 'sehir' }).satirlar).toHaveLength(1);

    const son = h.tabloAktar({ evren, tur: 'sehir', satirlar, guncelle: true, dene: false });
    expect([son.yeni, son.guncellenen, son.hatali]).toEqual([1, 1, 2]);
    const t = h.dunyaTablosu({ evren, tur: 'sehir' });
    expect(t.satirlar.map((s) => s.ad)).toEqual(['Deniz Kalesi', 'Karahisar']);
    const deniz = t.satirlar[0];
    expect(deniz.ozet).toBe('Kıyıda');
    expect((deniz.degerler.nufus as { enAz: number }).enAz).toBe(300);
    expect(deniz.degerler.liman).toBe(true);
    expect((t.satirlar[1].degerler.nufus as { enAz: number }).enAz).toBe(1200);
    // Güncelleme kapalıyken var olan ad atlanır.
    expect(h.tabloAktar({ evren, tur: 'sehir', satirlar: [['Ad', 'Nüfus'], ['Karahisar', '5']], guncelle: false, dene: true }).satirlar[0].durum).toBe('atlandi');

    h.tabloHesaplariYaz({ evren, tur: 'sehir', sutunlar: [{ ad: 'Yoğunluk', formul: '{Nüfus} / {Yüzölçümü}' }] });
    expect(h.dunyaTablosu({ evren, tur: 'sehir' }).hesaplar).toEqual([{ ad: 'Yoğunluk', formul: '{Nüfus} / {Yüzölçümü}' }]);
    expect(() => h.tabloHesaplariYaz({ evren, tur: 'sehir', sutunlar: [{ ad: 'X', formul: '{Limanı var} + 1' }] })).toThrow('X: “Limanı var” bir sayı alanı değil');
    expect(() => h.tabloAktar({ evren, tur: 'sehir', satirlar: [['İsim'], ['A']], guncelle: false, dene: true })).toThrow('“Ad” sütunu');
  });
});
