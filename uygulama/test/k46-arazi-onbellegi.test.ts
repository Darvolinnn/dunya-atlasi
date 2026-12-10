import { describe, expect, it } from 'vitest';
import { araziKur, type AraziIslemi, type UretimAyari } from '../src/alan/dunya3b/arazi';
import type { Sekil } from '../src/alan/dunya3b/sekil';
import {
  AraziOnbellegi,
  araziAlVeyaKur,
  araziBoyutu,
  araziOzeti,
  type OnbellekDeposu,
  type OnbellekGirdisi,
  type OnbellekMetasi,
  type OnbellekVerisi,
} from '../src/arayuz/dunya3b/arazi-onbellegi';

const kure: Sekil = { tur: 'kure', yaricap: 500 };
const uretim: UretimAyari = { tohum: 11, karaOrani: 0.35, daglik: 0.55 };

/** IndexedDB yapısal kopyalama davranışını benzeten bellek içi sınama deposu. */
class BellekDeposu implements OnbellekDeposu {
  readonly metalar = new Map<string, OnbellekMetasi>();
  readonly veriler = new Map<string, OnbellekVerisi>();

  async oku(anahtar: string): Promise<OnbellekVerisi | null> {
    const v = this.veriler.get(anahtar);
    if (!v) return null;
    return {
      ...v,
      sekil: { ...v.sekil },
      h: v.h.slice(),
      su: v.su.slice(),
      suSeviyesi: v.suSeviyesi.slice(),
      nehirler: v.nehirler.map((n) => n.map(([u, w]) => [u, w] as [number, number])),
    };
  }

  async erisimGuncelle(anahtar: string, zaman: number): Promise<void> {
    const m = this.metalar.get(anahtar);
    if (m) this.metalar.set(anahtar, { ...m, sonErisim: zaman });
  }

  async yaz(meta: OnbellekMetasi, veri: OnbellekVerisi): Promise<void> {
    this.metalar.set(meta.anahtar, { ...meta });
    this.veriler.set(veri.anahtar, {
      ...veri,
      sekil: { ...veri.sekil },
      h: veri.h.slice(),
      su: veri.su.slice(),
      suSeviyesi: veri.suSeviyesi.slice(),
      nehirler: veri.nehirler.map((n) => n.map(([u, w]) => [u, w] as [number, number])),
    });
  }

  async sil(anahtarlar: string[]): Promise<void> {
    for (const k of anahtarlar) {
      this.metalar.delete(k);
      this.veriler.delete(k);
    }
  }

  async metaListele(): Promise<OnbellekMetasi[]> {
    return Array.from(this.metalar.values(), (m) => ({ ...m }));
  }
}

describe('3B dünya: arazi önbelleği (§8.8)', () => {
  it('aynı işlemlerle önbellekten gelir ve hesaplanana bit bit eşittir', async () => {
    const depo = new BellekDeposu();
    const onbellek = new AraziOnbellegi({ depo });
    const islemler: AraziIslemi[] = [
      { tur: 'kara-sekli', sekil: { tur: 'volkanik-ada', u: 0.4, v: 0.5, yaricap: 90, aci: 0.2, tohum: 3 } },
      { tur: 'firca', darbe: { tur: 'yukselt', yaricap: 60, guc: 0.6, noktalar: [[0.5, 0.5, 1]] } },
    ];
    const girdi: OnbellekGirdisi = { dunyaId: 'evren-1/h-1', sekil: kure, uretim, islemler, islemKodlari: ['i1', 'i2'] };

    let hesapSayisi = 0;
    const kur = () => { hesapSayisi++; return araziKur(kure, uretim, islemler); };

    const ilk = await araziAlVeyaKur(onbellek, girdi, kur);
    expect(ilk.onbellekten).toBe(false);
    expect(hesapSayisi).toBe(1);

    const ikinci = await araziAlVeyaKur(onbellek, girdi, kur);
    expect(ikinci.onbellekten).toBe(true);
    expect(hesapSayisi).toBe(1);

    expect(ikinci.arazi.en).toBe(ilk.arazi.en);
    expect(ikinci.arazi.boy).toBe(ilk.arazi.boy);
    expect(Buffer.from(ikinci.arazi.h.buffer).equals(Buffer.from(ilk.arazi.h.buffer))).toBe(true);
    expect(Buffer.from(ikinci.arazi.su.buffer).equals(Buffer.from(ilk.arazi.su.buffer))).toBe(true);
    expect(Buffer.from(ikinci.arazi.suSeviyesi.buffer).equals(Buffer.from(ilk.arazi.suSeviyesi.buffer))).toBe(true);
    expect(ikinci.arazi.nehirler).toEqual(ilk.arazi.nehirler);
  });

  it('işlem eklenince özet değişir, yeniden hesaplanır ve eski kayıt silinir', async () => {
    const depo = new BellekDeposu();
    const onbellek = new AraziOnbellegi({ depo });
    const i1: AraziIslemi = { tur: 'firca', darbe: { tur: 'yukselt', yaricap: 80, guc: 0.8, noktalar: [[0.3, 0.5, 1]] } };
    const i2: AraziIslemi = { tur: 'firca', darbe: { tur: 'oy', yaricap: 70, guc: 0.7, noktalar: [[0.6, 0.5, 1]] } };

    const g1: OnbellekGirdisi = { dunyaId: 'evren-1/h-1', sekil: kure, uretim, islemler: [i1], islemKodlari: ['k1'] };
    const g2: OnbellekGirdisi = { dunyaId: 'evren-1/h-1', sekil: kure, uretim, islemler: [i1, i2], islemKodlari: ['k1', 'k2'] };

    expect(await araziOzeti(g1)).not.toBe(await araziOzeti(g2));

    let hesap = 0;
    await araziAlVeyaKur(onbellek, g1, () => { hesap++; return araziKur(kure, uretim, g1.islemler); });
    expect(depo.metalar.size).toBe(1);

    const sonuc = await araziAlVeyaKur(onbellek, g2, () => { hesap++; return araziKur(kure, uretim, g2.islemler); });
    expect(sonuc.onbellekten).toBe(false);
    expect(hesap).toBe(2);
    // Dünya başına en çok 1 kayıt: eski kayıt silinmiş olmalı.
    expect(depo.metalar.size).toBe(1);
    expect(depo.veriler.size).toBe(1);
    expect(await onbellek.al(g1)).toBeNull();
    expect(await onbellek.al(g2)).not.toBeNull();
  });

  it('toplam boyut sınırı aşılırsa en eski erişilen dünya kaydı silinir', async () => {
    const depo = new BellekDeposu();
    const ornek = araziKur(kure, uretim, []);
    const tekBoyut = araziBoyutu(ornek);
    let saat = 1000;
    // En çok 2 dünya sığacak sınır
    const onbellek = new AraziOnbellegi({ depo, sinirBayt: tekBoyut * 2 + 10, simdi: () => ++saat });

    const gA: OnbellekGirdisi = { dunyaId: 'd-A', sekil: kure, uretim, islemler: [] };
    const gB: OnbellekGirdisi = { dunyaId: 'd-B', sekil: kure, uretim, islemler: [] };
    const gC: OnbellekGirdisi = { dunyaId: 'd-C', sekil: kure, uretim, islemler: [] };

    await onbellek.kaydet(gA, ornek);
    await onbellek.kaydet(gB, ornek);
    // d-A'ya yeniden erişilince d-B en eski olur.
    expect(await onbellek.al(gA)).not.toBeNull();
    await onbellek.kaydet(gC, ornek);

    expect(depo.metalar.size).toBe(2);
    expect(await onbellek.al(gB)).toBeNull();
    expect(await onbellek.al(gA)).not.toBeNull();
    expect(await onbellek.al(gC)).not.toBeNull();
  });

  it('IndexedDB yoksa ya da depo hata verirse sessizce önbelleksiz çalışır', async () => {
    // Node ortamında indexedDB yoktur; varsayılan depo sessizce önbelleksiz çalışmalı.
    const varsayilan = new AraziOnbellegi();
    const girdi: OnbellekGirdisi = { dunyaId: 'd-1', sekil: kure, uretim, islemler: [] };
    const r1 = await araziAlVeyaKur(varsayilan, girdi, () => araziKur(kure, uretim, []));
    expect(r1.onbellekten).toBe(false);
    expect(r1.arazi.h.length).toBeGreaterThan(0);

    // Hata fırlatan depo da sessizce atlanmalı.
    const bozukDepo: OnbellekDeposu = {
      oku: async () => { throw new Error('disk dolu'); },
      erisimGuncelle: async () => { throw new Error('disk dolu'); },
      yaz: async () => { throw new Error('kota aşıldı'); },
      sil: async () => { throw new Error('hata'); },
      metaListele: async () => { throw new Error('hata'); },
    };
    const bozuk = new AraziOnbellegi({ depo: bozukDepo });
    const r2 = await araziAlVeyaKur(bozuk, girdi, () => araziKur(kure, uretim, []));
    expect(r2.onbellekten).toBe(false);
    expect(r2.arazi.h.length).toBe(r1.arazi.h.length);
  });
});
