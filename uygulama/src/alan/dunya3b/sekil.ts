// Üç boyutlu dünya haritasının şekli ve yüzey açılımı (§8.8).
// Yüzeydeki her yer (u, v) ∈ [0, 1]² ile adlanır; düz görünüş bu açılımdır. Şekil yalnız (u, v)'nin uzaydaki yerini belirler,
// bu yüzden şekil değişince arazi yerinde kalır. Bütün hesaplar her cihazda aynı sonucu versin diye yalnız toplama, çarpma,
// bölme ve karekökle yapılır (tarayıcının sin/cos/exp işlevleri motordan motora değişebilir).

export type SekilTuru = 'kure' | 'basik' | 'uzamis' | 'disk' | 'halka';

export interface Sekil {
  tur: SekilTuru;
  /** km. Küre ve basık kürede ekvator yarıçapı, uzamışta en uzun eksen, diskte disk yarıçapı, halkada merkezden halkanın ortasına. */
  yaricap: number;
  /** Basık küre: 0–0,5 (Dünya ≈ 0,0034). */
  basiklik?: number;
  /** Uzamış şekil: öbür iki eksenin en uzun eksene oranı (0,2–1). */
  oranB?: number;
  oranC?: number;
  /** Halka: kesit yarıçapının halka yarıçapına oranı (0,05–0,9). */
  kesit?: number;
  /** Disk: kenarı uçurum mu duvar mı. */
  kenar?: 'ucurum' | 'duvar';
}

export const SEKILLER: { tur: SekilTuru; ad: string; aciklama: string }[] = [
  { tur: 'kure', ad: 'Küre', aciklama: 'Her yönde aynı yarıçap.' },
  { tur: 'basik', ad: 'Basık küre', aciklama: 'Kutuplardan basık; Dünya gibi.' },
  { tur: 'uzamis', ad: 'Uzamış', aciklama: 'Üç ekseni ayrı uzunlukta; yumurta ya da küçük uydu biçimi.' },
  { tur: 'disk', ad: 'Disk', aciklama: 'Düz dünya; kenarı uçurum ya da duvar.' },
  { tur: 'halka', ad: 'Halka', aciklama: 'Simit biçimi; iki yönde de dolaşılır.' },
];

/** Dünya'nın yarıçapı (km); yeni haritanın varsayılanı. */
export const DUNYA_YARICAPI = 6371;

// ---------- Her cihazda aynı sonucu veren trigonometri ----------
const PI = 3.141592653589793;
export const IKI_PI = 2 * PI;
/** sin(x); [-π/2, π/2]'ye indirilip 13. dereceye kadar seriyle (hata < 1e-9). */
export function sinD(x: number): number {
  x = x - Math.round(x / IKI_PI) * IKI_PI; // [-π, π]
  if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x;
  const x2 = x * x;
  return x * (1 - x2 / 6 * (1 - x2 / 20 * (1 - x2 / 42 * (1 - x2 / 72 * (1 - x2 / 110 * (1 - x2 / 156))))));
}
export const cosD = (x: number) => sinD(x + PI / 2);

/** Eksen uzunlukları (km): x ekseni a, yukarı (y) c, z ekseni b. */
export function eksenler(s: Sekil): { a: number; b: number; c: number } {
  const r = s.yaricap;
  if (s.tur === 'basik') return { a: r, b: r, c: r * (1 - (s.basiklik ?? 0.0034)) };
  if (s.tur === 'uzamis') return { a: r, b: r * (s.oranB ?? 0.7), c: r * (s.oranC ?? 0.55) };
  return { a: r, b: r, c: r };
}

export const kesitYaricapi = (s: Sekil) => s.yaricap * (s.kesit ?? 0.35);

/** Açılımın kilometre olarak eni ve boyu (düz görünüşün ölçüsü). */
export function acilimOlcusu(s: Sekil): { en: number; boy: number } {
  if (s.tur === 'disk') return { en: 2 * s.yaricap, boy: 2 * s.yaricap };
  if (s.tur === 'halka') return { en: IKI_PI * s.yaricap, boy: IKI_PI * kesitYaricapi(s) };
  const { a, b, c } = eksenler(s);
  // Ekvator çevresi yaklaşık (Ramanujan), boy yarım meridyen.
  const ekv = PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  const mer = PI * (3 * (Math.max(a, b) + c) - Math.sqrt((3 * Math.max(a, b) + c) * (Math.max(a, b) + 3 * c))) / 2;
  return { en: ekv, boy: mer };
}

/** u yönünde (ve halkada v yönünde de) yüzey kendine sarılır mı? */
export const uSarilir = (s: Sekil) => s.tur !== 'disk';
export const vSarilir = (s: Sekil) => s.tur === 'halka';

/** Genel ızgaranın nokta sayısı: yaklaşık 10 km'lik adım, en çok 4.096, en az 256; en 256'nın katı. */
export const GENEL_ADIM_KM = 10;
export const EN_COK_IZGARA = 4096;
export function izgaraBoyutu(s: Sekil): { en: number; boy: number } {
  const { en, boy } = acilimOlcusu(s);
  const yuvarla = (km: number) => Math.max(256, Math.min(EN_COK_IZGARA, Math.round(km / GENEL_ADIM_KM / 256) * 256 || 256));
  if (s.tur === 'disk') { const n = yuvarla(en); return { en: n, boy: n }; }
  if (s.tur === 'halka') return { en: yuvarla(en), boy: Math.max(256, Math.min(EN_COK_IZGARA, yuvarla(boy))) };
  const e = yuvarla(en);
  return { en: e, boy: e / 2 };
}

export type Vek = [number, number, number];

/** (u, v)'nin şeklin taban yüzeyindeki yeri (km) ve dışa bakan birim normali. */
export function yuzeyNoktasi(s: Sekil, u: number, v: number): { p: Vek; n: Vek } {
  if (s.tur === 'disk') return { p: [(u - 0.5) * 2 * s.yaricap, 0, (v - 0.5) * 2 * s.yaricap], n: [0, 1, 0] };
  if (s.tur === 'halka') {
    const R = s.yaricap, r = kesitYaricapi(s);
    const t = u * IKI_PI, f = v * IKI_PI;
    const ct = cosD(t), st = sinD(t), cf = cosD(f), sf = sinD(f);
    return { p: [(R + r * cf) * ct, r * sf, (R + r * cf) * st], n: [cf * ct, sf, cf * st] };
  }
  const { a, b, c } = eksenler(s);
  const lon = (u - 0.5) * IKI_PI, lat = (0.5 - v) * PI;
  const cl = cosD(lat), sl = sinD(lat), co = cosD(lon), so = sinD(lon);
  const p: Vek = [a * cl * co, c * sl, b * cl * so];
  const n: Vek = [p[0] / (a * a), p[1] / (c * c), p[2] / (b * b)];
  const l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]);
  return { p, n: [n[0] / l, n[1] / l, n[2] / l] };
}

/** Izgaranın açılımda kapladığı dikdörtgen: u ∈ [u0, u0 + du], v ∈ [v0, v0 + dv] (ayrıntılı bölge). */
export interface Pencere { u0: number; du: number; v0: number; dv: number }
const BUTUN: Pencere = { u0: 0, du: 1, v0: 0, dv: 1 };

/**
 * Izgaranın her sütunu ve satırı için önceden hesaplanmış değerlerle hızlı yüzey noktası.
 * Ellipsoitte (cos lat, sin lat) satıra, (cos lon, sin lon) sütuna bağlıdır; halkada da öyle.
 */
export class YuzeyTablosu {
  readonly en: number; readonly boy: number;
  private su: Float64Array; private cu: Float64Array; private sv: Float64Array; private cv: Float64Array;
  constructor(readonly s: Sekil, en: number, boy: number, readonly pencere: Pencere = BUTUN) {
    this.en = en; this.boy = boy;
    this.su = new Float64Array(en); this.cu = new Float64Array(en); this.sv = new Float64Array(boy); this.cv = new Float64Array(boy);
    for (let i = 0; i < en; i++) {
      const u = pencere.u0 + (i + 0.5) / en * pencere.du;
      const a = s.tur === 'halka' ? u * IKI_PI : (u - 0.5) * IKI_PI;
      this.su[i] = sinD(a); this.cu[i] = cosD(a);
    }
    for (let j = 0; j < boy; j++) {
      const v = pencere.v0 + (j + 0.5) / boy * pencere.dv;
      const a = s.tur === 'halka' ? v * IKI_PI : (0.5 - v) * PI;
      this.sv[j] = sinD(a); this.cv[j] = cosD(a);
    }
  }
  /** Hücre merkezinin taban yüzeydeki yeri; sonucu `o`'ya yazar. */
  nokta(i: number, j: number, o: Vek): Vek {
    const s = this.s, w = this.pencere;
    if (s.tur === 'disk') { o[0] = (w.u0 + (i + 0.5) / this.en * w.du - 0.5) * 2 * s.yaricap; o[1] = 0; o[2] = (w.v0 + (j + 0.5) / this.boy * w.dv - 0.5) * 2 * s.yaricap; return o; }
    if (s.tur === 'halka') {
      const R = s.yaricap, r = kesitYaricapi(s), q = R + r * this.cv[j];
      o[0] = q * this.cu[i]; o[1] = r * this.sv[j]; o[2] = q * this.su[i]; return o;
    }
    const { a, b, c } = eksenler(s);
    o[0] = a * this.cv[j] * this.cu[i]; o[1] = c * this.sv[j]; o[2] = b * this.cv[j] * this.su[i]; return o;
  }
  /** Bir hücrenin u ve v yönündeki genişliği (km), yaklaşık. */
  hucreKm(j: number): { du: number; dv: number } {
    const s = this.s, w = this.pencere;
    if (s.tur === 'disk') return { du: 2 * s.yaricap * w.du / this.en, dv: 2 * s.yaricap * w.dv / this.boy };
    if (s.tur === 'halka') { const r = kesitYaricapi(s); return { du: IKI_PI * (s.yaricap + r * this.cv[j]) * w.du / this.en, dv: IKI_PI * r * w.dv / this.boy }; }
    const { a, c } = eksenler(s);
    return { du: IKI_PI * a * Math.max(this.cv[j], 1e-6) * w.du / this.en, dv: PI * c * w.dv / this.boy };
  }
}

/** Yüzeyde bir noktanın çevresinde doğu ve kuzey yönleri (birim), yerel düzlem hesapları için. */
export function yerelCati(s: Sekil, u: number, v: number): { p: Vek; dogu: Vek; kuzey: Vek; n: Vek } {
  const e = 1e-4;
  const a = yuzeyNoktasi(s, u - e, v).p, b = yuzeyNoktasi(s, u + e, v).p;
  const c = yuzeyNoktasi(s, u, v - e).p, d = yuzeyNoktasi(s, u, v + e).p;
  const birim = (x: Vek): Vek => { const l = Math.sqrt(x[0] * x[0] + x[1] * x[1] + x[2] * x[2]) || 1; return [x[0] / l, x[1] / l, x[2] / l]; };
  const { p, n } = yuzeyNoktasi(s, u, v);
  return { p, n, dogu: birim([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), kuzey: birim([c[0] - d[0], c[1] - d[1], c[2] - d[2]]) };
}

/** Yüzey boyunca iki nokta arası uzaklık (km): kısa adımlarla doğru üstünde toplanır (§8.8, uzaklık yüzeyde ölçülür). */
export function yuzeyUzakligi(s: Sekil, a: [number, number], b: [number, number], adim = 64): number {
  let du = b[0] - a[0], dv = b[1] - a[1];
  if (uSarilir(s)) du -= Math.round(du);
  if (vSarilir(s)) dv -= Math.round(dv);
  let top = 0, onceki = yuzeyNoktasi(s, a[0], a[1]).p;
  for (let k = 1; k <= adim; k++) {
    const t = k / adim;
    const q = yuzeyNoktasi(s, a[0] + du * t, a[1] + dv * t).p;
    top += Math.sqrt((q[0] - onceki[0]) ** 2 + (q[1] - onceki[1]) ** 2 + (q[2] - onceki[2]) ** 2);
    onceki = q;
  }
  return top;
}
