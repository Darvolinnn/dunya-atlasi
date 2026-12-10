// K46 Paket F (§8.8): ayrıntılı bölge. Aynı işlemler aynı ızgarayı verir; kenarda genel arazi ile dikiş olmaz.
import { beforeAll, describe, expect, it } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { Hizmet } from '../src/calisan/hizmet';
import { BellekDeposu, type GorselIsleyici } from '../src/calisan/medya';
import { islemAciklamasi } from '../src/alan/islem-metni';
import { araziKur, type Arazi, type AraziIslemi } from '../src/alan/dunya3b/arazi';
import { bolgeBoyu, enInceBasamak, iKoseden, merkezden, yakinBolge, bolgeGeneli, bolgeIsiYap, bolgeKur, bolgeKurParcali, bolgeOlcusu, genelOrnek, type Bolge, type BolgeIsi } from '../src/alan/dunya3b/bolge';
import { bolgeTemizle } from '../src/alan/dunya3b/denetim';
import type { Sekil } from '../src/alan/dunya3b/sekil';
import { AraziOnbellegi, bolgeAlVeyaKur, type OnbellekDeposu, type OnbellekMetasi, type OnbellekVerisi } from '../src/arayuz/dunya3b/arazi-onbellegi';

const kure: Sekil = { tur: 'kure', yaricap: 1000 };
const uretim = { tohum: 5, karaOrani: 0.4, daglik: 0.5 };
const bolge: Bolge = { u0: 0.5, v0: 0.48, u1: 0.52, v1: 0.52, adim: 500 };
const taban = araziKur(kure, uretim, []);
const firca = (u: number, v: number, tur: 'yukselt' | 'yumusat' | 'duzlestir' = 'yukselt', yaricap = 30): AraziIslemi =>
  ({ tur: 'firca', darbe: { tur, yaricap, guc: 1, noktalar: [[u, v, 1]] } });
const ayni = (a: Float32Array, b: Float32Array) => Buffer.from(a.buffer).equals(Buffer.from(b.buffer));
/** En dıştaki noktalarda genel son araziyle en büyük fark (m). */
function kenarFarki(s: Sekil, b: Bolge, islemler: AraziIslemi[]): number {
  const t = araziKur(s, uretim, []), a = bolgeKur(t, b, islemler, uretim.tohum), genel = araziKur(s, uretim, islemler);
  const w = a.pencere!;
  let enCok = 0;
  for (let j = 0; j < a.boy; j++) for (let i = 0; i < a.en; i++) {
    if (i && j && i < a.en - 1 && j < a.boy - 1) continue;
    const g = genelOrnek(genel, genel.h, w.u0 + (i + 0.5) / a.en * w.du, w.v0 + (j + 0.5) / a.boy * w.dv);
    enCok = Math.max(enCok, Math.abs(a.h[j * a.en + i] - g));
  }
  return enCok;
}

describe('3B dünya: ayrıntılı bölge (§8.8)', () => {
  it('iki köşeden ya da merkez ve kenardan kurulur; sığan en ince basamak ve yakından bakılan bölge bulunur', () => {
    expect(iKoseden(kure, [0.52, 0.52], [0.5, 0.48])).toEqual({ u0: 0.5, v0: 0.48, u1: 0.52, v1: 0.52 });
    const dikis = iKoseden(kure, [0.01, 0.5], [0.99, 0.52])!;
    expect([dikis.u0, dikis.u1]).toEqual([0.99, 1.01]);
    expect(iKoseden(kure, [0.5, 0.5], [0.5, 0.6])).toBeNull();
    const m = merkezden(kure, 0.3, 0.4, 100)!, o = bolgeBoyu(kure, m);
    expect(o.en).toBeCloseTo(100, 0); expect(o.boy).toBeCloseTo(100, 0); expect(o.u).toBeCloseTo(0.3, 6);
    expect(enInceBasamak(kure, m)).toBe(100);
    expect(enInceBasamak(kure, merkezden(kure, 0.3, 0.4, 800)!)).toBe(250);
    expect(yakinBolge(kure, [m], 0.3, 0.4, 150)).toBe(m);
    expect(yakinBolge(kure, [m], 0.3, 0.4, 3000)).toBeNull();
    expect(yakinBolge(kure, [m], 0.7, 0.4, 150)).toBeNull();
  });

  it('ızgara istenen adımla ölçülür, 4.096 noktayı aşmaz; bozuk bölge atılır', () => {
    const o = bolgeOlcusu(kure, bolge)!;
    expect(o.en).toBeGreaterThan(245); expect(o.en).toBeLessThan(260); // ≈ 126 km / 500 m
    expect(o.sigmadi).toBe(false);
    expect(bolgeOlcusu(kure, { ...bolge, u1: 0.9, adim: 100 })).toMatchObject({ en: 4096, sigmadi: true });
    expect(bolgeTemizle({ ...bolge, adim: 5 })?.adim).toBe(100);
    expect(bolgeTemizle({ ...bolge, u1: 0.4 })).toBeNull();
    expect(bolgeTemizle({ u0: 0.2, v0: 0.2, u1: 0.9, v1: 0.3, adim: 200 })?.u1).toBeCloseTo(0.7);
  });

  it('aynı işlemler iki kez bit bit aynı ızgarayı verir; taban değişmez', () => {
    const once = taban.h.slice();
    const islemler: AraziIslemi[] = [
      { tur: 'kara-sekli', sekil: { tur: 'volkanik-ada', u: 0.51, v: 0.5, yaricap: 60, aci: 20, tohum: 3 } },
      firca(0.505, 0.49), firca(0.51, 0.5, 'yumusat'), firca(0.512, 0.505, 'duzlestir'),
      { tur: 'gol', u: 0.51, v: 0.5, seviye: 900 }, { tur: 'nehir', kaynak: { u: 0.51, v: 0.5, halic: true } },
    ];
    const a = bolgeKur(taban, bolge, islemler, 5), b = bolgeKur(taban, bolge, islemler, 5);
    expect(ayni(a.h, b.h)).toBe(true);
    expect(ayni(a.suSeviyesi, b.suSeviyesi)).toBe(true);
    expect(Buffer.from(a.su).equals(Buffer.from(b.su))).toBe(true);
    expect(a.h.every(Number.isFinite)).toBe(true);
    expect(ayni(taban.h, once)).toBe(true);
  });

  it('kenarda genel araziyle fark yoktur (kenarı aşan darbe ve dikiş üstündeki bölge dahil)', () => {
    expect(kenarFarki(kure, bolge, [])).toBeLessThan(0.01);
    expect(kenarFarki(kure, bolge, [firca(0.5, 0.5), firca(0.52, 0.48, 'yumusat', 50)])).toBeLessThan(0.01);
    expect(kenarFarki(kure, { ...bolge, u0: 0.99, u1: 1.01 }, [firca(0.002, 0.5)])).toBeLessThan(0.01);
    expect(kenarFarki({ tur: 'disk', yaricap: 1000 }, bolge, [firca(0.5, 0.5)])).toBeLessThan(0.01);
  });

  it('dışarıdaki fırça bölgeyi değiştirmez, içindeki değiştirir; genel hücreden küçük darbe de görünür', () => {
    const bos = bolgeKur(taban, bolge, [], 5);
    expect(ayni(bolgeKur(taban, bolge, [firca(0.2, 0.3)], 5).h, bos.h)).toBe(true);
    const orta = Math.floor(bos.boy / 2) * bos.en + Math.floor(bos.en / 2);
    expect(bolgeKur(taban, bolge, [firca(0.51, 0.5)], 5).h[orta] - bos.h[orta]).toBeGreaterThan(200);
    expect(bolgeKur(taban, bolge, [firca(0.51, 0.5, 'yukselt', 2)], 5).h[orta] - bos.h[orta]).toBeGreaterThan(100);
    // Dikişin öbür yanında merkezlenen darbe de bölgeye ulaşır.
    const dikis = { ...bolge, u0: 0.99, u1: 1.01 };
    expect(ayni(bolgeKur(taban, dikis, [firca(0.005, 0.5)], 5).h, bolgeKur(taban, dikis, [], 5).h)).toBe(false);
  });
});

/** Yardımcı çalışan gibi: iş ve sonuç kopyalanır, öbekler dağıtıldıkları sırayla bitmez. */
async function yardimci(is: BolgeIsi) {
  const kopya = structuredClone(is);
  await new Promise((tamam) => setTimeout(tamam, (7 - (is.j0 % 7)) % 5));
  return structuredClone(bolgeIsiYap(kopya));
}
const ayniArazi = (a: Arazi, b: Arazi) => ayni(a.h, b.h) && ayni(a.suSeviyesi, b.suSeviyesi) && Buffer.from(a.su).equals(Buffer.from(b.su));
const karisik: AraziIslemi[] = [
  { tur: 'kara-sekli', sekil: { tur: 'volkanik-ada', u: 0.51, v: 0.5, yaricap: 60, aci: 20, tohum: 3 } },
  firca(0.505, 0.49), firca(0.51, 0.5, 'yumusat'), firca(0.512, 0.505, 'duzlestir'),
  { tur: 'gol', u: 0.51, v: 0.5, seviye: 900 }, { tur: 'nehir', kaynak: { u: 0.51, v: 0.5, halic: true } },
];

describe('3B dünya: ayrıntılı bölgenin parçalı hesabı (§8.8)', () => {
  it('satır öbeklerine bölünmüş hesap bölünmemişle bit bit aynıdır (dikiş üstü, disk, halka dahil)', async () => {
    const durumlar: [Sekil, Bolge][] = [
      [kure, bolge], [kure, { ...bolge, u0: 0.99, u1: 1.01 }], [{ tur: 'disk', yaricap: 1000 }, bolge],
      [{ tur: 'halka', yaricap: 1000 }, { u0: 0.99, v0: 0.98, u1: 1.01, v1: 1.02, adim: 1000 }],
    ];
    for (const [s, b] of durumlar) {
      const t = araziKur(s, uretim, []), g = bolgeGeneli(t, karisik), tek = bolgeKur(t, b, karisik, uretim.tohum);
      for (const parca of [17, 64]) {
        const p = (await bolgeKurParcali(t, g, b, uretim.tohum, { parca, esZamanli: 3, yap: yardimci }))!;
        expect(ayniArazi(p, tek)).toBe(true);
        expect(p.nehirler).toEqual(tek.nehirler);
        expect(p.pencere).toEqual(tek.pencere);
      }
    }
  });

  it('nehir bölgede sığ bir yatak oyar; deniz ve su hücreleri değişmez, genel arazi aynı kalır', async () => {
    // Bölgenin içinden geçen uydurma bir yol (genel arazideki nehir yerine elle verilir).
    const g = bolgeGeneli(taban, [firca(0.51, 0.5, 'yukselt', 200), firca(0.51, 0.5, 'yukselt', 200)]);
    const yol: [number, number][] = [[0.505, 0.485], [0.51, 0.5], [0.515, 0.515]];
    const kur = async (nehirler: [number, number][][]) =>
      (await bolgeKurParcali(taban, { ...g, genel: { ...g.genel, nehirler } }, bolge, 5, { parca: 17, esZamanli: 3, yap: yardimci }))!;
    const duz = await kur([]), a = await kur([yol]), b = await kur([yol]);
    expect(ayniArazi(a, b)).toBe(true);
    let oyulan = 0, enDerin = 0;
    for (let q = 0; q < a.h.length; q++) {
      const fark = duz.h[q] - a.h[q];
      expect(fark).toBeGreaterThanOrEqual(0);
      if (!fark) continue;
      oyulan++; enDerin = Math.max(enDerin, fark);
      expect([duz.su[q], a.h[q] >= 0.5]).toEqual([0, true]);
    }
    expect(oyulan).toBeGreaterThan(50);
    expect(oyulan).toBeLessThan(a.h.length / 5);
    expect(enDerin).toBeLessThanOrEqual(8.01);
  });

  it('ilerleme 1’e varır; iptal edilirse sonuç yoktur', async () => {
    const oranlar: number[] = [];
    const g = bolgeGeneli(taban, []);
    await bolgeKurParcali(taban, g, bolge, 5, { parca: 32, esZamanli: 2, yap: yardimci, ilerleme: (o) => oranlar.push(o) });
    expect(oranlar.at(-1)).toBe(1);
    expect(oranlar).toEqual([...oranlar].sort((a, b) => a - b));
    expect(await bolgeKurParcali(taban, g, bolge, 5, { parca: 32, esZamanli: 2, yap: yardimci, iptal: () => true })).toBeNull();
  });
});

describe('3B dünya: ayrıntılı bölgenin önbelleği (§8.8)', () => {
  const bellek = () => {
    const metalar = new Map<string, OnbellekMetasi>(), veriler = new Map<string, OnbellekVerisi>();
    const depo: OnbellekDeposu = {
      oku: async (k) => structuredClone(veriler.get(k) ?? null),
      erisimGuncelle: async () => {},
      yaz: async (m, v) => { metalar.set(m.anahtar, m); veriler.set(v.anahtar, structuredClone(v)); },
      sil: async (l) => { for (const k of l) { metalar.delete(k); veriler.delete(k); } },
      metaListele: async () => [...metalar.values()],
    };
    return { depo, metalar };
  };

  it('önbellekten gelen hesaplanana eşittir; bölgeye dokunan işlem yeniden hesaplatır, dokunmayan hesaplatmaz', async () => {
    const { depo, metalar } = bellek();
    const onbellek = new AraziOnbellegi({ depo });
    let hesap = 0;
    const iste = (islemler: AraziIslemi[], bolgeKodu = 'b-1') => {
      const genel = bolgeGeneli(taban, islemler);
      return bolgeAlVeyaKur(onbellek, { dunyaId: 'd-1', bolgeKodu, sekil: kure, uretim, bolge, genel }, () => { hesap++; return bolgeKur(taban, bolge, islemler, uretim.tohum); });
    };
    const ilk = await iste([]), ikinci = await iste([]);
    expect([hesap, ikinci.onbellekten]).toEqual([1, true]);
    expect(ayniArazi(ikinci.arazi!, ilk.arazi!)).toBe(true);
    expect(ikinci.arazi!.pencere).toEqual(ilk.arazi!.pencere);

    // Uzaktaki darbe ve nehir bölgeyi değiştirmez; nehir yolu yine de güncel gelir.
    const uzak: AraziIslemi[] = [firca(0.2, 0.3)];
    expect((await iste(uzak)).onbellekten).toBe(true);
    const nehir = await iste([...uzak, { tur: 'nehir', kaynak: { u: 0.2, v: 0.3, halic: false } }]);
    expect(nehir.onbellekten).toBe(true);
    expect(nehir.arazi!.nehirler).toEqual(bolgeKur(taban, bolge, [...uzak, { tur: 'nehir', kaynak: { u: 0.2, v: 0.3, halic: false } }], 5).nehirler);

    // Bölgeye dokunan işlemler: genel hücreden küçük darbe dahil.
    for (const x of [firca(0.51, 0.5), firca(0.51, 0.5, 'yukselt', 1)]) {
      const once = hesap, r = await iste([x]);
      expect([r.onbellekten, hesap]).toEqual([false, once + 1]);
      expect(ayniArazi(r.arazi!, bolgeKur(taban, bolge, [x], 5))).toBe(true);
    }
    expect(metalar.size).toBe(1); // bölge başına tek kayıt
    await iste([], 'b-2');
    expect(metalar.size).toBe(2);
  });
});

describe('3B dünya: ayrıntılı bölgenin saklanması (§8.8)', () => {
  let sqlite3: Awaited<ReturnType<typeof sqlite3InitModule>>;
  beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });
  const isleyici: GorselIsleyici = async (veri, tur) => ({ veri, tur, en: 10, boy: 10, onizleme: new Uint8Array([1]) });
  const dosyalar = new Map<string, Database>();
  const ac = (ad: string) => { let x = dosyalar.get(ad); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(ad, x); } return x; };
  const hizmet = () => new Hizmet(ac, 'A', 'A', () => {}, new BellekDeposu(), isleyici);

  it('kayıt, izdüşüm, okuma; kaldırma ve geri getirme; eski sürümden geçiş', () => {
    const h = hizmet();
    const { kod: evren } = h.evrenOlustur({ ad: 'Atlas' });
    const { kod: harita } = h.dunyaOlustur({ evren, ad: 'Erdemar', sekil: kure, uretim });
    const { kod } = h.dunyaBolgesiAc({ evren, harita, bolge });
    const oku = (x = h) => x.harita({ evren, kod: harita }).dunya!.bolgeler;
    expect(oku()).toEqual([{ kod, ad: 'Bölge 1', ...bolge }]);
    h.dunyaBolgesiAdla({ evren, harita, kod, ad: '  Kuzey   Koyu ' });
    expect(oku()[0].ad).toBe('Kuzey Koyu');
    const ikinci = h.dunyaBolgesiAc({ evren, harita, bolge, ad: 'Liman' }).kod;
    expect(oku().map((b) => b.ad)).toEqual(['Kuzey Koyu', 'Liman']);
    h.dunyaBolgesiSil({ evren, harita, kod: ikinci });
    expect(() => h.dunyaBolgesiAc({ evren, harita, bolge: { ...bolge, u1: 0.9, adim: 100 } })).toThrow(/çok büyük/);
    expect(() => h.dunyaBolgesiAc({ evren, harita, bolge: { ...bolge, u1: 0.1 } })).toThrow(/okunamadı/);
    h.dunyaBolgesiSil({ evren, harita, kod });
    expect(oku()).toEqual([]);
    h.dunyaBolgesiSil({ evren, harita, kod, geriYukle: true });
    expect(oku()).toHaveLength(1);
    // 63'ten geçiş: eski program bölge işlemlerini uygulamamış.
    const db = ac(`/evren-${evren}.db`);
    db.exec("UPDATE meta SET v='63' WHERE k='izdusum_surumu'");
    db.exec('DELETE FROM dunya_bolgeleri');
    expect(oku(hizmet())).toEqual([{ kod, ad: 'Kuzey Koyu', ...bolge }]);
    for (const tur of ['dunya_bolgesi_ac', 'dunya_bolgesi_adla', 'dunya_bolgesi_sil']) expect(islemAciklamasi(tur as never, { haritaAd: 'Erdemar' } as never)).toMatch(/Erdemar.*bölge/);
  });

  it('64’te adsız uygulanmış açma, yerinde 65 geçişiyle adını alır; sonuç baştan kurulumla aynıdır', () => {
    const h = hizmet();
    const { kod: evren } = h.evrenOlustur({ ad: 'Atlas' });
    const { kod: harita } = h.dunyaOlustur({ evren, ad: 'Erdemar', sekil: kure, uretim });
    h.dunyaBolgesiAc({ evren, harita, bolge, ad: 'Liman' });
    const { kod: sonra } = h.dunyaBolgesiAc({ evren, harita, bolge, ad: 'Eski Koy' });
    h.dunyaBolgesiAdla({ evren, harita, kod: sonra, ad: 'Yeni Koy' });
    const db = ac(`/evren-${evren}.db`);
    const satirlar = () => db.selectObjects('SELECT * FROM dunya_bolgeleri ORDER BY kod');
    const ac65 = () => { hizmet().harita({ evren, kod: harita }); return satirlar(); };
    const beklenen = satirlar();
    // 64'ün bıraktığı durum: satırlar var, adları yok.
    db.exec("UPDATE meta SET v='64' WHERE k='izdusum_surumu'");
    db.exec("UPDATE dunya_bolgeleri SET deger=json_remove(deger, '$.ad')");
    const yerinde = ac65();
    expect(hizmet().harita({ evren, kod: harita }).dunya!.bolgeler.map((b) => b.ad)).toEqual(['Liman', 'Yeni Koy']);
    expect(yerinde).toEqual(beklenen);
    // Yerinde geçişi olmayan bir sürüm tabloları günlükten baştan kurar.
    db.exec("UPDATE meta SET v='1' WHERE k='izdusum_surumu'");
    expect(ac65()).toEqual(yerinde);
  });
});
