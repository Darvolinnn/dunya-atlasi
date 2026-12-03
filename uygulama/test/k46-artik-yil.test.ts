import { describe, expect, it } from 'vitest';
import { yasHesapla } from '../src/alan/yas';
import { artikMi, eksenYeri, eksenYili, takvimGecerli, tarihAciklamasi, tarihCoz, yilBasGunu, yilBasi, yilinGunu, type Takvim } from '../src/alan/tarih';

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUNLER = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const t: Takvim = { kod: 'ana', surum: 1, ad: 'Yıl', yilGun: 365, aylar: AYLAR.map((ad, i) => ({ ad, gun: GUNLER[i] })), artik: { ay: 1, her: [4, 100, 400] } };

describe('artık yıl kuralı (K46)', () => {
  it('bölenlerin en büyüğü karar verir', () => {
    expect([1900, 2000, 2023, 2024, 0, -4, -100].map((y) => artikMi(t, y))).toEqual([false, true, false, true, true, true, false]);
    expect(yilinGunu(t, 2024)).toBe(366);
    expect(yilinGunu(t, 1900)).toBe(365);
  });
  it('400 yılda 97 artık yıl vardır; yıl başları artık yılları sayar', () => {
    expect(yilBasGunu(t, 400) - yilBasGunu(t, 0)).toBe(400 * 365 + 97);
    expect(yilBasGunu(t, 2025) - yilBasGunu(t, 2024)).toBe(366);
    expect(yilBasGunu(t, -3) - yilBasGunu(t, -4)).toBe(366);
  });
  it('eksendeki yer yılına geri döner (eksi yıllar dahil)', () => {
    for (const y of [-401, -100, -4, -1, 0, 1, 3, 4, 99, 100, 400, 1900, 2000, 2024, 12345]) {
      expect(eksenYili(yilBasi(t, y), t)).toBe(y);
      expect(eksenYili(yilBasi(t, y + 1) - 1, t)).toBe(y);
    }
  });
  it('29 Şubat yalnız artık yılda yazılır; sonraki gün 1 Mart olur', () => {
    const a = tarihCoz('29 Şubat 2024', t);
    expect(a?.eksen?.enErken).not.toBeNull();
    expect(eksenYeri(a!.eksen!.enErken!, t)).toMatchObject({ yil: 2024, ay: 1, gun: 29 });
    const mart = tarihCoz('1 Mart 2024', t)!;
    expect(mart.eksen!.enErken! - a!.eksen!.enErken!).toBe(1440);
    const yok = tarihCoz('29 Şubat 2023', t);
    expect(yok?.eksen ?? null).toBeNull();
    expect(tarihAciklamasi(a!, t)).toContain('Şubat ayının 29. günü');
  });
  it('ayın tamamı artık yılda bir gün uzundur', () => {
    const s = tarihCoz('Şubat 2024', t)!.eksen!, d = tarihCoz('Şubat 2023', t)!.eksen!;
    expect((s.enGec! - s.enErken! + 1) / 1440).toBe(29);
    expect((d.enGec! - d.enErken! + 1) / 1440).toBe(28);
  });
  it('yaş doğum gününde artar; artık yıllar yaşı kaydırmaz', () => {
    const yas = (d: string, a: string) => yasHesapla(tarihCoz(d, t), tarihCoz(a, t), null, t)!.metin;
    expect(yas('10 Mart 1900', '9 Mart 2000')).toBe('99 yaşında');
    expect(yas('10 Mart 1900', '10 Mart 2000')).toBe('100 yaşında');
    expect(yas('29 Şubat 2000', '28 Şubat 2001')).toBe('0 yaşında');
    expect(yas('29 Şubat 2000', '1 Mart 2001')).toBe('1 yaşında');
  });
  it('geçersiz kurallar reddedilir', () => {
    expect(takvimGecerli(t)).toBe(true);
    expect(takvimGecerli({ ...t, artik: { ay: 1, her: [4, 6] } })).toBe(false);
    expect(takvimGecerli({ ...t, artik: { ay: 12, her: [4] } })).toBe(false);
    expect(takvimGecerli({ ...t, artik: { ay: 1, her: [1] } })).toBe(false);
    expect(takvimGecerli({ ...t, aylar: [], artik: { ay: 0, her: [4] } })).toBe(false);
  });
});
