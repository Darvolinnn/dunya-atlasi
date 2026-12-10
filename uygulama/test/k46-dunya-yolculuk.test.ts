// K46 Paket F (§8.8): yolculuğun evren takvimine ve Rota kaydına bağlanması. Adlar uydurmadır.
import { describe, it, expect, beforeAll } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { Hizmet } from '../src/calisan/hizmet';
import { BellekDeposu, type GorselIsleyici } from '../src/calisan/medya';
import { rotaTaslagi, varisHesapla } from '../src/alan/dunya3b/yolculuk';
import type { Takvim } from '../src/alan/tarih';
import { altlikOturt, sigdirDonusumu } from '../src/alan/dunya3b/altlik';
import { uygula } from '../src/alan/hizalama';

let sqlite3: Awaited<ReturnType<typeof sqlite3InitModule>>;
beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });
const isleyici: GorselIsleyici = async (veri, tur) => ({ veri, tur, en: 10, boy: 10, onizleme: new Uint8Array([1]) });
function cihaz() {
  const d = new Map<string, Database>();
  return new Hizmet((ad) => { let x = d.get(ad); if (!x) { x = new sqlite3.oo1.DB(':memory:'); d.set(ad, x); } return x; }, 'A', 'A', () => {}, new BellekDeposu(), isleyici);
}
const takvim: Takvim = { kod: 't', surum: 1, ad: 'Yıl', yilGun: 60, aylar: [{ ad: 'Ekim', gun: 30 }, { ad: 'Hasat', gun: 30 }] };

describe('3B yolculuk: takvim', () => {
  it('varış günü ay ve yıl sınırını aşar, saat ve gece sayısı verilir', () => {
    // 20 saat, günde 8: 3 gün, 2 gece; son gün 4 saat → 12.00.
    expect(varisHesapla(takvim, '29 Hasat 412', 20, 8)).toEqual({ cikis: '29 Hasat 412', varis: '1 Ekim 413', saat: '12.00', gun: 3, gece: 2 });
  });
  it('güne çözülemeyen çıkış ya da aysız takvim tarih üretmez', () => {
    expect(varisHesapla(takvim, '412', 5, 8)).toBeNull();
    expect(varisHesapla(takvim, 'bir sabah', 5, 8)).toBeNull();
    expect(varisHesapla({ kod: 'v', surum: 1, ad: 'Yıl', yilGun: 365 }, '4 Hasat 412', 5, 8)).toBeNull();
  });
});

describe('3B yolculuk: Rota kaydı', () => {
  it('uçlar, mesafe ve hesaplanan tahmin yazılır; tahmin adıyla ayrılır', () => {
    const h = cihaz();
    const { kod: evren } = h.evrenOlustur({ ad: 'Atlas' });
    const { kod: a } = h.kayitOlustur({ evren, tur: 'mekan', ad: 'Kuzey Kalesi' });
    const { kod: b } = h.kayitOlustur({ evren, tur: 'mekan', ad: 'Güney Limanı' });
    const { rota, ozet } = rotaTaslagi({ km: 120.04, saat: 28, tirmanis: 0, inis: 0 }, 8, a, b);
    const { kod } = h.kayitOlustur({ evren, tur: 'rota', ad: 'Kale yolu', ozet });
    h.rotaYaz({ evren, kod, rota });
    const r = h.rota({ evren, kod });
    expect([r.a?.kod, r.b?.kod]).toEqual([a, b]);
    expect(r.mesafe).toEqual({ deger: 120, birim: 'km' });
    expect(r.sureler).toEqual([{ kosul: 'hesaplanan tahmin: yürüyerek, günde 8 saat', gun: 3.5 }]);
    expect(ozet).toContain('Varsayım');
    expect(ozet.length).toBeLessThanOrEqual(500);
  });
});

describe('3B altlık resmi: oturtma', () => {
  const ac = { en: 20000, boy: 10000 };
  it('oturtulmamış resim oranı korunarak ortalanır', () => {
    const d = sigdirDonusumu(100, 100, ac);
    expect(uygula(d, [0, 0])).toEqual([0.25, 0]);
    expect(uygula(d, [100, 100])).toEqual([0.75, 1]);
  });
  it('iki nokta çifti resmi yerine oturtur; tarih çizgisini aşan nokta öbür uca atlamaz', () => {
    const d = altlikOturt([{ resim: [0, 0], yer: [0.9, 0.2] }, { resim: [200, 0], yer: [0.1, 0.2] }], ac, true)!;
    const [u, v] = uygula(d, [100, 100]);
    expect(u).toBeCloseTo(1, 6);
    expect(v).toBeCloseTo(0.4, 6);
    expect(altlikOturt([{ resim: [0, 0], yer: [0.5, 0.5] }], ac, true)).toBeNull();
  });
});
