// Altlık resminin düz görünüşe oturtulması (§8.8, §8.5). Dönüşüm resim pikselinden (u, v)'yedir; hesap yüzey
// kilometresinde yapılır, çünkü (u, v) iki yönde farklı ölçeklidir.
import { hizala, type Donusum, type Nokta } from '../hizalama';

/** Oturtulmamış resim: oranı bozulmadan açılıma sığdırılıp ortalanır. */
export function sigdirDonusumu(en: number, boy: number, ac: { en: number; boy: number }): Donusum {
  const o = Math.min(ac.en / en, ac.boy / boy);
  return [o / ac.en, 0, 0, o / ac.boy, (1 - (en * o) / ac.en) / 2, (1 - (boy * o) / ac.boy) / 2];
}

/** Resimde ve haritada eşleşen noktalardan dönüşüm; yetmiyorsa null. `sarili`: doğu–batı sarılan dünya. */
export function altlikOturt(ciftler: { resim: Nokta; yer: Nokta }[], ac: { en: number; boy: number }, sarili: boolean): Donusum | null {
  const ilk = ciftler[0]?.yer[0] ?? 0;
  const h = hizala(ciftler.map((c) => {
    let u = c.yer[0];
    if (sarili) u += Math.round(ilk - u);
    return { gorsel: c.resim, uzay: [u * ac.en, c.yer[1] * ac.boy] as Nokta };
  }));
  if (!h) return null;
  const d = h.donusum;
  return [d[0] / ac.en, d[1] / ac.boy, d[2] / ac.en, d[3] / ac.boy, d[4] / ac.en, d[5] / ac.boy];
}
