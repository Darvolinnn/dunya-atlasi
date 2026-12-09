// Yedinci hata avı: kanıt sınamaları. Örnek adlar uydurmadır.
import { describe, it, expect } from 'vitest';
import { tarihCoz, gunIfadesi, yilBasi, yilinGunu, aylarYili, ayAraligi, type Takvim } from '../src/alan/tarih';

const takvim = (artik: Takvim['artik'], caglar: Takvim['caglar'] = []): Takvim => ({
  kod: 'x', surum: 1, ad: 'Yıl', yilGun: 0,
  aylar: [{ ad: 'Hasat', gun: 30 }, { ad: 'Kırağı', gun: 28 }, { ad: 'Kor', gun: 31 }], artik, caglar,
} as Takvim);

describe('tarih: gün ifadesi ↔ çözüm', () => {
  for (const [ad, t] of [
    ['artıksız', takvim(undefined)],
    ['artıklı (4,100,400)', takvim({ ay: 1, her: [4, 100, 400] })],
    ['artıklı + çağlı', takvim({ ay: 1, her: [4, 100, 400] }, [{ ad: 'Birinci Çağ', baslangic: 1 }, { ad: 'Eski Çağ', baslangic: 0, ters: true }])],
  ] as const) {
    it(`${ad}: yıl uzunlukları eksenle tutarlı ve her günün ifadesi aynı güne çözülür`, () => {
      const kotu: string[] = [];
      for (let y = -450; y <= 450; y++) {
        if (yilBasi(t, y + 1) - yilBasi(t, y) !== yilinGunu(t, y) * 1440) kotu.push(`uzunluk ${y}`);
        const aylar = aylarYili(t, y);
        for (let a = 0; a < aylar.length; a++) {
          const [bas] = ayAraligi(t, y, a);
          for (const g of [1, aylar[a].gun]) {
            const s = gunIfadesi(t, y, a, g)!;
            const c = tarihCoz(s, t);
            const beklenen = bas + (g - 1) * 1440;
            if (c?.bicim !== 'kesin' || c.eksen?.enErken !== beklenen || c.eksen?.enGec !== beklenen + 1439) kotu.push(`${s} → ${JSON.stringify(c?.eksen)} (beklenen ${beklenen})`);
          }
        }
      }
      expect(kotu.slice(0, 8)).toEqual([]);
    });
  }
});
