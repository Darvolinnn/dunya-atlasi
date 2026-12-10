// Üç boyutlu haritada yürüyüş yolculuğu (§8.8, Alhora 23): en kolay yol, süre, gece konaklaması, yükselti profili.
// Hız eğime göre Tobler'in yürüyüş kuralıyla bulunur: 6 · e^(−3,5 · |eğim + 0,05|) km/sa (düzde yaklaşık 5 km/sa).
import type { Arazi } from './arazi';
import { GUN_PARCA, eksenYeri, gunIfadesi, tarihCoz, type Takvim } from '../tarih';
import type { RotaGirdisi } from '../../veri/api';
import { YuzeyTablosu, uSarilir, vSarilir, type Vek } from './sekil';

/** e^x; her cihazda aynı sonuç için kendi hesabımız (x ≤ 0 aralığında kullanılır). */
export function expD(x: number): number {
  let k = 0;
  while (Math.abs(x) > 0.5) { x /= 2; k++; }
  let t = 1, terim = 1;
  for (let n = 1; n < 14; n++) { terim *= x / n; t += terim; }
  for (let i = 0; i < k; i++) t *= t;
  return t;
}

/** Eğime göre yürüyüş hızı (km/sa). Eğim: yükseliş / yatay yol (ikisi de km). */
export const yuruyusHizi = (egim: number) => 6 * expD(-3.5 * Math.abs(egim + 0.05));

export interface YolculukSonucu {
  /** Yol boyunca (u, v) noktaları. */
  yol: [number, number][];
  km: number;
  /** Yürüyüş saati (mola ve gece hariç). */
  saat: number;
  /** Yol boyunca uzaklık (km) ve yükseklik (m). */
  profil: { km: number; m: number }[];
  enYuksek: number; enAlcak: number; tirmanis: number; inis: number;
}

export interface YolculukAyari { gundeSaat: number }

/** Günlere bölme: kaç gün sürer, kaç gece konaklanır. */
export function gunlereBol(saat: number, gundeSaat: number): { gun: number; gece: number; sonGunSaat: number } {
  if (saat <= 0) return { gun: 0, gece: 0, sonGunSaat: 0 };
  const gun = Math.ceil(saat / gundeSaat - 1e-9);
  return { gun, gece: gun - 1, sonGunSaat: saat - (gun - 1) * gundeSaat };
}

/** Yolculuğun her gününde yola çıkılan saat. */
export const CIKIS_SAATI = 8;

/** Saat ondalığını çeyrek saate yuvarlayıp "14.15" diye yazar. */
function saatYaz(saat: number): string {
  const d = Math.round(saat * 4) * 15;
  return `${String(Math.floor(d / 60) % 24).padStart(2, '0')}.${String(d % 60).padStart(2, '0')}`;
}

export interface Varis { cikis: string; varis: string; saat: string; gun: number; gece: number }

/**
 * Evren takvimine göre varış günü ve saati. Çıkış bir gün olarak yazılmalıdır ("4 Hasat 412"); yazılan ifade güne
 * çözülemiyorsa (aylar tanımsız, yalnız yıl, serbest söz) null.
 */
export function varisHesapla(t: Takvim, cikis: string, saat: number, gundeSaat: number): Varis | null {
  const c = tarihCoz(cikis, t);
  if (!c?.eksen || c.eksen.enErken === null || c.bicim !== 'kesin' || (c.hassasiyet !== 'gun' && c.hassasiyet !== 'bolum')) return null;
  const g = gunlereBol(saat, gundeSaat);
  const yaz = (n: number) => { const p = eksenYeri(n, t); return gunIfadesi(t, p.yil, p.ay, p.gun); };
  const bas = yaz(c.eksen.enErken), son = yaz(c.eksen.enErken + Math.max(0, g.gun - 1) * GUN_PARCA);
  if (!bas || !son) return null;
  return { cikis: bas, varis: son, saat: saatYaz(CIKIS_SAATI + g.sonGunSaat), gun: g.gun, gece: g.gece };
}

/** Hesaplanan yolculuktan Rota kaydının içeriği. Süre, kullanıcının gireceklerinden ayrı, "hesaplanan tahmin" diye adlandırılır. */
export function rotaTaslagi(s: Pick<YolculukSonucu, 'km' | 'saat' | 'tirmanis' | 'inis'>, gundeSaat: number, a: string, b: string): { rota: RotaGirdisi; ozet: string } {
  const sayi = (x: number) => x.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  const km = Math.round(s.km * 10) / 10;
  const gun = Math.max(0.1, Math.round((s.saat / gundeSaat) * 10) / 10);
  return {
    rota: { a, b, mesafe: { deger: km, birim: 'km' }, sureler: [{ kosul: `hesaplanan tahmin: yürüyerek, günde ${gundeSaat} saat`, gun }], duraklar: [] },
    ozet: `3B haritada hesaplandı: ${sayi(km)} km, ${sayi(s.saat)} saat yürüyüş. Varsayım: hız eğime göre (düzde yaklaşık 5 km/sa), deniz ve göl geçilmez, nehir geçişi yarım saat ekler.`,
  };
}

const KOMSU: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

/**
 * İki yer arasında en kısa süreli yürüyüş yolu (A*). Deniz ve göl geçilmez; nehir geçilir ama yarım saat ekler.
 * Yol bulunamazsa null.
 */
export function yolBul(a: Arazi, bas: [number, number], son: [number, number]): YolculukSonucu | null {
  const { en, boy, h, su } = a;
  const t = new YuzeyTablosu(a.sekil, en, boy);
  const hucre = (u: number, v: number) => Math.min(boy - 1, Math.max(0, Math.floor(v * boy))) * en + Math.min(en - 1, Math.max(0, Math.floor(u * en)));
  const kaynak = hucre(...bas), hedef = hucre(...son);
  const gecilmez = (q: number) => h[q] < 0 || su[q] === 2 || su[q] === 3;
  if (gecilmez(kaynak) || gecilmez(hedef)) return null;
  const N = en * boy;
  const g = new Float64Array(N).fill(Infinity);
  const once = new Int32Array(N).fill(-1);
  const kapali = new Uint8Array(N);
  const p: Vek = [0, 0, 0], r: Vek = [0, 0, 0], hp: Vek = [0, 0, 0];
  const hi = hedef % en, hj = (hedef - hi) / en;
  t.nokta(hi, hj, hp);
  const tahmin = (i: number, j: number) => { t.nokta(i, j, p); return Math.sqrt((p[0] - hp[0]) ** 2 + (p[1] - hp[1]) ** 2 + (p[2] - hp[2]) ** 2) / 6; };
  // İkili yığın
  const yk: number[] = [], yd: number[] = [];
  const ekle = (q: number, d: number) => { let i = yk.length; yk.push(q); yd.push(d); while (i > 0) { const pa = (i - 1) >> 1; if (yd[pa] <= d) break; yk[i] = yk[pa]; yd[i] = yd[pa]; i = pa; } yk[i] = q; yd[i] = d; };
  const al = () => { const q = yk[0]; const sq = yk.pop()!, sd = yd.pop()!; if (yk.length) { let i = 0; for (;;) { const l = 2 * i + 1, rr = l + 1; let m = i, md = sd; if (l < yk.length && yd[l] < md) { m = l; md = yd[l]; } if (rr < yk.length && yd[rr] < md) m = rr; if (m === i) break; yk[i] = yk[m]; yd[i] = yd[m]; i = m; } yk[i] = sq; yd[i] = sd; } return q; };
  g[kaynak] = 0; ekle(kaynak, tahmin(kaynak % en, (kaynak - (kaynak % en)) / en));
  const sarU = uSarilir(a.sekil), sarV = vSarilir(a.sekil);
  let bulundu = false;
  while (yk.length) {
    const q = al();
    if (kapali[q]) continue;
    if (q === hedef) { bulundu = true; break; }
    kapali[q] = 1;
    const i = q % en, j = (q - i) / en;
    t.nokta(i, j, r);
    for (const [di, dj] of KOMSU) {
      let ni = i + di, nj = j + dj;
      if (ni < 0 || ni >= en) { if (!sarU) continue; ni = (ni + en) % en; }
      if (nj < 0 || nj >= boy) { if (!sarV) continue; nj = (nj + boy) % boy; }
      const n = nj * en + ni;
      if (kapali[n] || gecilmez(n)) continue;
      t.nokta(ni, nj, p);
      const yatay = Math.sqrt((p[0] - r[0]) ** 2 + (p[1] - r[1]) ** 2 + (p[2] - r[2]) ** 2);
      const egim = (h[n] - h[q]) / 1000 / Math.max(yatay, 1e-6);
      const sure = yatay / yuruyusHizi(egim) + (su[n] === 1 && su[q] !== 1 ? 0.5 : 0);
      const d = g[q] + sure;
      if (d < g[n]) { g[n] = d; once[n] = q; ekle(n, d + tahmin(ni, nj)); }
    }
  }
  if (!bulundu) return null;
  const hucreler: number[] = [];
  for (let q = hedef; q >= 0; q = once[q]) hucreler.push(q);
  hucreler.reverse();
  const yol: [number, number][] = [], profil: { km: number; m: number }[] = [];
  let km = 0, tirmanis = 0, inis = 0, enYuksek = -Infinity, enAlcak = Infinity;
  for (let k = 0; k < hucreler.length; k++) {
    const q = hucreler[k], i = q % en, j = (q - i) / en;
    t.nokta(i, j, p);
    if (k > 0) {
      km += Math.sqrt((p[0] - r[0]) ** 2 + (p[1] - r[1]) ** 2 + (p[2] - r[2]) ** 2);
      const fark = h[q] - h[hucreler[k - 1]];
      if (fark > 0) tirmanis += fark; else inis -= fark;
    }
    r[0] = p[0]; r[1] = p[1]; r[2] = p[2];
    yol.push([(i + 0.5) / en, (j + 0.5) / boy]);
    profil.push({ km, m: h[q] });
    enYuksek = Math.max(enYuksek, h[q]); enAlcak = Math.min(enAlcak, h[q]);
  }
  // Uçlar tam seçilen yere otursun.
  yol[0] = bas; yol[yol.length - 1] = son;
  return { yol, km, saat: g[hedef], profil, enYuksek, enAlcak, tirmanis, inis };
}
