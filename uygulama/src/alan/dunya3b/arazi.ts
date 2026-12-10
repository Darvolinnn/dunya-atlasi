// Üç boyutlu dünya haritasının arazisi (§8.8): kendiliğinden üretim, hazır kara şekilleri, fırçalar, nehir ve göl.
// Arazi işlemlerden türetilir: aynı ayarlar ve aynı işlemler her cihazda aynı yükseltileri verir. Bunun için yalnız
// tamsayı karıştırma, toplama, çarpma, bölme ve karekök kullanılır (bkz. sekil.ts).
import { YuzeyTablosu, cosD, sinD, izgaraBoyutu, uSarilir, vSarilir, yerelCati, type Pencere, type Sekil, type Vek } from './sekil';

/** Yükseltiler metre; deniz seviyesi 0. Izgara satır satır (j * en + i), hücre merkezi ((i+0.5)/en, (j+0.5)/boy). */
export interface Arazi {
  sekil: Sekil;
  en: number;
  boy: number;
  h: Float32Array;
  /** 0 kuru, 1 nehir, 2 göl, 3 haliç. */
  su: Uint8Array;
  /** Göl hücrelerinde suyun yüzeyi (m); başka yerde 0. */
  suSeviyesi: Float32Array;
  /** Nehirlerin yolu: kaynaktan ağza (u, v) noktaları. Ekranda yumuşatılmış çizgi olarak çizilir. */
  nehirler: [number, number][][];
  /** Ayrıntılı bölge ızgarası: açılımın yalnız bu dikdörtgenini kaplar, kenarları sarılmaz (bolge.ts). */
  pencere?: Pencere;
}

export interface UretimAyari {
  tohum: number;
  /** Yüzeyin kara olan payı, 0,05–0,95. */
  karaOrani: number;
  /** 0–1: dağ sıralarının gücü. */
  daglik: number;
}

export const VARSAYILAN_URETIM: UretimAyari = { tohum: 1, karaOrani: 0.3, daglik: 0.5 };

// ---------- Gürültü ----------
function karistirI(x: number, y: number, z: number, s: number): number {
  let h = (Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1) ^ Math.imul(z, 0x1b873593) ^ Math.imul(s, 0x68e31da4)) | 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
const egim = (h: number, x: number, y: number, z: number) => {
  const k = h & 15, u = k < 8 ? x : y, v = k < 4 ? y : k === 12 || k === 14 ? x : z;
  return ((k & 1) ? -u : u) + ((k & 2) ? -v : v);
};
/** Eğimli (Perlin) gürültü, yaklaşık −1…1. */
export function gurultu3(x: number, y: number, z: number, s: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10), w = zf * zf * zf * (zf * (zf * 6 - 15) + 10);
  const k = (a: number, b: number, c: number) => egim(karistirI(xi + a, yi + b, zi + c, s), xf - a, yf - b, zf - c);
  const x00 = k(0, 0, 0) + (k(1, 0, 0) - k(0, 0, 0)) * u, x10 = k(0, 1, 0) + (k(1, 1, 0) - k(0, 1, 0)) * u;
  const x01 = k(0, 0, 1) + (k(1, 0, 1) - k(0, 0, 1)) * u, x11 = k(0, 1, 1) + (k(1, 1, 1) - k(0, 1, 1)) * u;
  const y0 = x00 + (x10 - x00) * v, y1 = x01 + (x11 - x01) * v;
  return y0 + (y1 - y0) * w;
}

/** Katmanlı gürültü, yaklaşık −1…1. Katmanlar arasında eksenler döndürülür ki ızgara izi görünmesin. */
export function fbm3(x: number, y: number, z: number, s: number, katman: number, kazanc = 0.5): number {
  let t = 0, a = 1, top = 0;
  for (let i = 0; i < katman; i++) {
    t += a * gurultu3(x, y, z, s + i * 101);
    top += a;
    const nx = 1.6 * y + 1.2 * z, ny = -1.6 * x + 0.72 * y - 0.96 * z, nz = -1.2 * x - 0.96 * y + 1.28 * z;
    x = nx + 0.37; y = ny + 1.13; z = nz - 0.71;
    a *= kazanc;
  }
  return t / top;
}

/** Sırt gürültüsü: dağ sıraları için, 0–1. */
function sirt3(x: number, y: number, z: number, s: number, katman: number): number {
  let t = 0, a = 1, top = 0, agirlik = 1;
  for (let i = 0; i < katman; i++) {
    let n = 1 - Math.abs(gurultu3(x, y, z, s + 7000 + i * 131));
    n *= n;
    t += a * n * agirlik; top += a;
    agirlik = Math.max(0, Math.min(1, n * 1.6));
    const nx = 1.6 * y + 1.2 * z, ny = -1.6 * x + 0.72 * y - 0.96 * z, nz = -1.2 * x - 0.96 * y + 1.28 * z;
    x = nx; y = ny; z = nz;
    a *= 0.55;
  }
  return t / top;
}

const yumusakBasamak = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Şeklin büyüklüğüne göre kıtaların ölçüsü (km). */
function anaOlcek(s: Sekil): number {
  if (s.tur === 'disk') return s.yaricap * 0.45;
  if (s.tur === 'halka') return s.yaricap * (s.kesit ?? 0.35) * 0.9;
  return s.yaricap * 0.55;
}

/** Boş arazi: her yer okyanus (-3.000 m). */
export function bosArazi(s: Sekil): Arazi {
  const { en, boy } = izgaraBoyutu(s);
  const h = new Float32Array(en * boy).fill(-3000);
  return { sekil: s, en, boy, h, su: new Uint8Array(en * boy), suSeviyesi: new Float32Array(en * boy), nehirler: [] };
}

/** Üretimin ölçüleri: kaç katman, hangi ölçek. */
function uretimOlculeri(s: Sekil, en: number, boy: number) {
  const t = new YuzeyTablosu(s, en, boy);
  const L = anaOlcek(s);
  const k = t.hucreKm(boy >> 1);
  const hucre = Math.min(k.du, k.dv);
  const kat = (olcek: number) => { let n = 0; while (n < 12 && 2 ** n < olcek / (2.5 * hucre)) n++; return Math.max(2, n); };
  return { t, L, kat };
}

/** fbm3'ün [k0, k1) katmanları (bölünmemiş toplam); bütün katmanların bölüneni ayrıca döner. */
function fbmParca(x: number, y: number, z: number, s: number, k0: number, k1: number, kazanc: number): number {
  let t = 0, a = 1;
  for (let i = 0; i < k1; i++) {
    if (i >= k0) t += a * gurultu3(x, y, z, s + i * 101);
    const nx = 1.6 * y + 1.2 * z, ny = -1.6 * x + 0.72 * y - 0.96 * z, nz = -1.2 * x - 0.96 * y + 1.28 * z;
    x = nx + 0.37; y = ny + 1.13; z = nz - 0.71;
    a *= kazanc;
  }
  return t;
}
const bolen = (k: number, kazanc: number) => { let t = 0, a = 1; for (let i = 0; i < k; i++) { t += a; a *= kazanc; } return t; };

const KABA = 4;       // kaba ızgara: her 4×4 hücreye bir değer
const KITA_KABA = 4;  // kıtanın ilk 4 katmanı kaba ızgarada
const KITA_KAZANC = 0.42;

/**
 * Üretimin ilk adımı, satır satır (birden çok çalışana bölünebilir; sonuç bölünmeden bağımsızdır):
 * her hücre için kıta değeri `e` ve dağ değeri `d`. Yavaş değişen alanlar (bükülme, kıtanın kaba katmanları, dağ kuşakları)
 * 4 kat kaba ızgarada hesaplanıp aradeğerlenir; ince katmanlar her hücrede.
 */
export function uretimSatirlari(s: Sekil, ayar: UretimAyari, en: number, boy: number, j0: number, j1: number): { e: Float32Array; d: Float32Array } {
  const { t, L, kat } = uretimOlculeri(s, en, boy);
  const tohum = ayar.tohum | 0;
  const kEn = Math.ceil(en / KABA), kBoy = Math.ceil(boy / KABA);
  const kt = new YuzeyTablosu(s, kEn, kBoy);
  const sarU = uSarilir(s), sarV = vSarilir(s);
  const kKita = Math.min(kat(L), 8), kDag = Math.min(kat(L / 6), 8), kTepe = Math.min(kat(L / 30), 5);
  const kitaBolen = bolen(kKita, KITA_KAZANC);
  // Gereken kaba satırlar
  const cj0 = Math.floor((j0 + 0.5) / KABA - 0.5) - 1, cj1 = Math.floor((j1 - 0.5 + 0.5) / KABA - 0.5) + 2;
  const satir = cj1 - cj0 + 1;
  const WX = new Float32Array(satir * kEn), WY = new Float32Array(satir * kEn), KI = new Float32Array(satir * kEn), KU = new Float32Array(satir * kEn);
  const p: Vek = [0, 0, 0];
  for (let r = 0; r < satir; r++) {
    let cj = cj0 + r;
    if (cj < 0 || cj >= kBoy) cj = sarV ? ((cj % kBoy) + kBoy) % kBoy : Math.max(0, Math.min(kBoy - 1, cj));
    for (let ci = 0; ci < kEn; ci++) {
      kt.nokta(ci, cj, p);
      const x = p[0] / L, y = p[1] / L, z = p[2] / L;
      const wx = fbm3(x * 0.9 + 3.1, y * 0.9, z * 0.9, tohum + 11, 3), wy = fbm3(x * 0.9, y * 0.9 + 7.7, z * 0.9, tohum + 23, 3);
      const q = r * kEn + ci;
      WX[q] = wx; WY[q] = wy;
      KI[q] = fbmParca(x + wx * 0.55, y + wy * 0.55, z - wx * 0.4, tohum, 0, KITA_KABA, KITA_KAZANC);
      KU[q] = yumusakBasamak(-0.05, 0.35, fbm3(x * 1.4 - 2.3, y * 1.4, z * 1.4 + 4.1, tohum + 51, 3));
    }
  }
  const n = (j1 - j0) * en;
  const e = new Float32Array(n), d = new Float32Array(n);
  for (let j = j0; j < j1; j++) {
    const fy = (j + 0.5) / KABA - 0.5, cy = Math.floor(fy), ty = fy - cy;
    const r0 = (cy - cj0) * kEn, r1 = (cy + 1 - cj0) * kEn;
    for (let i = 0; i < en; i++) {
      const fx = (i + 0.5) / KABA - 0.5;
      let c0 = Math.floor(fx); const tx = fx - c0;
      let c1 = c0 + 1;
      if (sarU) { c0 = (c0 + kEn) % kEn; c1 = c1 % kEn; } else { c0 = Math.max(0, c0); c1 = Math.min(kEn - 1, c1); }
      const ara = (A: Float32Array) => { const a = A[r0 + c0] + (A[r0 + c1] - A[r0 + c0]) * tx, b = A[r1 + c0] + (A[r1 + c1] - A[r1 + c0]) * tx; return a + (b - a) * ty; };
      const wx = ara(WX), wy = ara(WY), kusak = ara(KU);
      t.nokta(i, j, p);
      const x = p[0] / L, y = p[1] / L, z = p[2] / L;
      const q = (j - j0) * en + i;
      e[q] = (ara(KI) + fbmParca(x + wx * 0.55, y + wy * 0.55, z - wx * 0.4, tohum, KITA_KABA, kKita, KITA_KAZANC)) / kitaBolen;
      const dag = kusak > 0.01 ? sirt3(x * 6 + wy * 1.2, y * 6 + wx * 1.2, z * 6, tohum, kDag) : 0;
      const tepe = fbm3(x * 30, y * 30, z * 30, tohum + 77, kTepe, 0.55);
      d[q] = kusak * dag * dag + 0.08 * tepe;
    }
  }
  return { e, d };
}

/** Üretimin son adımı: kara payını alanla tartarak tutturur ve yükseltileri (m) yazar. */
export function uretimBitir(s: Sekil, ayar: UretimAyari, e: Float32Array, d: Float32Array): Arazi {
  const a = bosArazi(s);
  const { en, boy, h } = a;
  const t = new YuzeyTablosu(s, en, boy);
  const alan = new Float32Array(boy);
  for (let j = 0; j < boy; j++) { const k = t.hucreKm(j); alan[j] = k.du * k.dv; }
  let enAz = Infinity, enCok = -Infinity;
  for (let q = 0; q < e.length; q++) { if (e[q] < enAz) enAz = e[q]; if (e[q] > enCok) enCok = e[q]; }
  const KUTU = 4096, kutu = new Float64Array(KUTU);
  const olc = (KUTU - 1) / (enCok - enAz || 1);
  let toplam = 0;
  for (let j = 0; j < boy; j++) for (let i = 0; i < en; i++) { kutu[Math.floor((e[j * en + i] - enAz) * olc)] += alan[j]; toplam += alan[j]; }
  const hedef = toplam * (1 - Math.max(0.05, Math.min(0.95, ayar.karaOrani)));
  let birikim = 0, esik = enCok;
  for (let b = 0; b < KUTU; b++) { birikim += kutu[b]; if (birikim >= hedef) { esik = enAz + (b + 1) / olc; break; } }
  const daglik = Math.max(0, Math.min(1, ayar.daglik));
  for (let q = 0; q < h.length; q++) {
    const c = e[q];
    if (c >= esik) {
      const x = (c - esik) / (enCok - esik || 1);
      const ic = yumusakBasamak(0, 0.12, x); // kıyıda dağ yükselmez
      h[q] = 8 + 900 * x * Math.sqrt(Math.sqrt(x)) + ic * (daglik * 8000 * d[q] + 900 * Math.max(-0.3, d[q]));
    } else {
      const y = (esik - c) / (esik - enAz || 1);
      h[q] = y < 0.05 ? -8 - 160 * (y / 0.05) : -170 - 5200 * Math.sqrt((y - 0.05) / 0.95);
    }
  }
  kucukCukurlariDoldur(a);
  return a;
}

/** Karada kalan, okyanusa bağlı olmayan küçük deniz altı çukurlarını alçak ova yapar (kara içinde benek kalmasın). */
function kucukCukurlariDoldur(a: Arazi): void {
  const { en, boy, h } = a;
  const etiket = new Int32Array(en * boy).fill(-1);
  const boyutlar: number[] = [];
  const yigin: number[] = [];
  for (let q0 = 0; q0 < h.length; q0++) {
    if (h[q0] >= 0 || etiket[q0] >= 0) continue;
    const no = boyutlar.length; let say = 0;
    etiket[q0] = no; yigin.push(q0);
    while (yigin.length) {
      const q = yigin.pop()!; say++;
      const i = q % en, j = (q - i) / en;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = komsu(a, i + di, j + dj);
        if (n >= 0 && h[n] < 0 && etiket[n] < 0) { etiket[n] = no; yigin.push(n); }
      }
    }
    boyutlar.push(say);
  }
  const sinir = Math.max(64, Math.floor(h.length / 20000));
  for (let q = 0; q < h.length; q++) if (etiket[q] >= 0 && boyutlar[etiket[q]] < sinir) h[q] = 70 + Math.min(80, -h[q] * 0.05);
}

/** Kendiliğinden üretim, tek çalışanda. */
export function araziUret(s: Sekil, ayar: UretimAyari, ilerleme?: (oran: number) => void): Arazi {
  const { en, boy } = izgaraBoyutu(s);
  const e = new Float32Array(en * boy), d = new Float32Array(en * boy);
  const ADIM = 64;
  for (let j = 0; j < boy; j += ADIM) {
    const r = uretimSatirlari(s, ayar, en, boy, j, Math.min(boy, j + ADIM));
    e.set(r.e, j * en); d.set(r.d, j * en);
    ilerleme?.(0.95 * Math.min(boy, j + ADIM) / boy);
  }
  const a = uretimBitir(s, ayar, e, d);
  ilerleme?.(1);
  return a;
}

// ---------- Yerel bölge: fırça ve kara şekli için ----------
/** Merkezi (u, v), yarıçapı km olan dairenin içindeki her hücre için `f(q, x, y)` çağırır; x doğuya, y kuzeye km. */
export function daireIcinde(a: Arazi, u: number, v: number, yaricap: number, f: (q: number, x: number, y: number, d: number) => void): void {
  if (a.pencere) return pencereDairesi(a, a.pencere, u, v, yaricap, f);
  const { en, boy } = a;
  const t = tabloAl(a);
  const c = yerelCati(a.sekil, u, v);
  const j0 = Math.floor(v * boy), i0 = Math.floor(u * en);
  const km = t.hucreKm(Math.max(0, Math.min(boy - 1, j0)));
  const dj = Math.ceil(yaricap / km.dv) + 1;
  const sarU = uSarilir(a.sekil), sarV = vSarilir(a.sekil);
  const p: Vek = [0, 0, 0];
  const r2 = yaricap * yaricap;
  for (let jj = j0 - dj; jj <= j0 + dj; jj++) {
    let j = jj;
    if (j < 0 || j >= boy) { if (!sarV) continue; j = ((j % boy) + boy) % boy; }
    const kmj = t.hucreKm(j);
    const di = Math.ceil(yaricap / Math.max(kmj.du, 1e-9)) + 1;
    const tum = 2 * di + 1 >= en;
    const ilk = tum ? 0 : i0 - di, son = tum ? en - 1 : i0 + di;
    for (let ii = ilk; ii <= son; ii++) {
      let i = ii;
      if (i < 0 || i >= en) { if (!sarU) continue; i = ((i % en) + en) % en; }
      t.nokta(i, j, p);
      const dx = p[0] - c.p[0], dy = p[1] - c.p[1], dz = p[2] - c.p[2];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > r2) continue;
      f(j * en + i, dx * c.dogu[0] + dy * c.dogu[1] + dz * c.dogu[2], dx * c.kuzey[0] + dy * c.kuzey[1] + dz * c.kuzey[2], Math.sqrt(d2));
    }
  }
}

/** `daireIcinde`, bölge ızgarasında: daire pencerenin dışından (dikişin öbür yanından da) uzanabilir. */
function pencereDairesi(a: Arazi, w: Pencere, u: number, v: number, yaricap: number, f: (q: number, x: number, y: number, d: number) => void): void {
  const { en, boy } = a;
  const t = tabloAl(a);
  const c = yerelCati(a.sekil, u, v);
  const p: Vek = [0, 0, 0];
  const r2 = yaricap * yaricap;
  // Merkezin sarılmış kopyalarının çevresindeki sıra aralıkları, pencereye kırpılmış ve üst üste binmeyecek biçimde.
  const araliklar = (merkez: number, yari: number, n: number, kopyalar: number[], periyot: number): [number, number][] => {
    if (2 * yari + 1 >= periyot) return [[0, n - 1]];
    const l: [number, number][] = [];
    let son = -1;
    for (const k of kopyalar) {
      const m = Math.floor(merkez + k * periyot);
      const ilk = Math.max(son + 1, m - yari), bitis = Math.min(n - 1, m + yari);
      if (ilk <= bitis) { l.push([ilk, bitis]); son = bitis; }
    }
    return l;
  };
  const jm = (v - w.v0) / w.dv * boy, im = (u - w.u0) / w.du * en;
  const dj = Math.ceil(yaricap / t.hucreKm(boy >> 1).dv) + 1;
  for (const [ja, jb] of araliklar(jm, dj, boy, vSarilir(a.sekil) ? [-1, 0, 1] : [0], boy / w.dv)) {
    for (let j = ja; j <= jb; j++) {
      const di = Math.ceil(yaricap / Math.max(t.hucreKm(j).du, 1e-9)) + 1;
      for (const [ia, ib] of araliklar(im, di, en, uSarilir(a.sekil) ? [-1, 0, 1] : [0], en / w.du)) {
        for (let i = ia; i <= ib; i++) {
          t.nokta(i, j, p);
          const dx = p[0] - c.p[0], dy = p[1] - c.p[1], dz = p[2] - c.p[2];
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > r2) continue;
          f(j * en + i, dx * c.dogu[0] + dy * c.dogu[1] + dz * c.dogu[2], dx * c.kuzey[0] + dy * c.kuzey[1] + dz * c.kuzey[2], Math.sqrt(d2));
        }
      }
    }
  }
}

const tablolar = new WeakMap<Arazi, YuzeyTablosu>();
function tabloAl(a: Arazi): YuzeyTablosu {
  let t = tablolar.get(a);
  if (!t) { t = new YuzeyTablosu(a.sekil, a.en, a.boy, a.pencere); tablolar.set(a, t); }
  return t;
}

// ---------- Hazır kara şekilleri ----------
export type KaraSekliTuru = 'kita' | 'daglik-kiyi' | 'volkanik-ada' | 'takimada' | 'siradag' | 'yarimada' | 'ic-deniz';
export const KARA_SEKILLERI: { tur: KaraSekliTuru; ad: string; yaricap: number }[] = [
  { tur: 'kita', ad: 'Kıta', yaricap: 2500 },
  { tur: 'daglik-kiyi', ad: 'Dağlık kıyı', yaricap: 600 },
  { tur: 'volkanik-ada', ad: 'Volkanik ada', yaricap: 120 },
  { tur: 'takimada', ad: 'Takımada', yaricap: 500 },
  { tur: 'siradag', ad: 'Sıradağ', yaricap: 900 },
  { tur: 'yarimada', ad: 'Yarımada', yaricap: 700 },
  { tur: 'ic-deniz', ad: 'İç deniz', yaricap: 800 },
];

export interface KaraSekli { tur: KaraSekliTuru; u: number; v: number; yaricap: number; /** derece */ aci: number; tohum: number }

export function karaSekliUygula(a: Arazi, k: KaraSekli): void {
  const R = k.yaricap, s = k.tohum | 0;
  const aciR = k.aci / 57.29577951308232;
  const sn = sinD(aciR), co = cosD(aciR);
  const h = a.h;
  daireIcinde(a, k.u, k.v, R, (q, x0, y0, d) => {
    const x = (x0 * co + y0 * sn) / R, y = (-x0 * sn + y0 * co) / R;
    const n = fbm3(x * 2.2 + 5, y * 2.2, 0.5, s, 6) * 0.5;
    const kenar = 1 - yumusakBasamak(0.75, 1, d / R); // dışa doğru etkisi söner
    let hedef: number, birles: 'max' | 'min' = 'max';
    switch (k.tur) {
      case 'kita': { const m = 1 - Math.sqrt(x * x + y * y) - n * 0.7; hedef = m > 0 ? 80 + 1600 * m + 1800 * Math.max(0, fbm3(x * 4, y * 4, 2, s + 3, 6) * 0.5 - 0.05) * 2 : -200 + 2000 * m; break; }
      case 'daglik-kiyi': { const m = 0.25 - y - n * 0.6; const sirt = Math.max(0, 1 - Math.abs(y - 0.45 + n * 0.3) * 4); hedef = m > 0 ? 100 + 2600 * sirt * (1 - x * x) + 600 * m : -150 + 1500 * m; break; }
      case 'volkanik-ada': { const rr = Math.sqrt(x * x + y * y) + n * 0.25; hedef = rr < 0.12 ? 2300 - 900 * (1 - rr / 0.12) : 2800 * Math.max(0, 1 - rr) * Math.sqrt(Math.max(0, 1 - rr)) - 300 * rr; break; }
      case 'takimada': { const m = fbm3(x * 6, y * 6, 1.5, s + 5, 5) * 0.5 - 0.1 + 0.25 * (1 - Math.sqrt(x * x + y * y)); hedef = m > 0 ? 30 + 3500 * m : -60 + 900 * m; break; }
      case 'siradag': { const sirt = Math.max(0, 1 - Math.abs(y * 3 + n * 1.2)); hedef = 3800 * sirt * sirt * (1 - x * x) + 200; break; }
      case 'yarimada': { const gen = 0.3 * (1 - (x + 1) / 2) + 0.05; const m = gen - Math.abs(y + n * 0.3); hedef = m > 0 ? 60 + 1500 * m + 400 * Math.max(0, n) : -100 + 1200 * m; break; }
      case 'ic-deniz': { const rr = Math.sqrt(x * x + y * y) + n * 0.5; hedef = -60 - 1800 * Math.max(0, 1 - rr); birles = 'min'; break; }
    }
    const yeni = birles === 'max' ? Math.max(h[q], hedef) : Math.min(h[q], hedef);
    h[q] = h[q] + (yeni - h[q]) * kenar;
  });
}


// ---------- Fırçalar ----------
export type FircaTuru = 'yukselt' | 'oy' | 'duzlestir' | 'yumusat' | 'denize';
export const FIRCALAR: { tur: FircaTuru; ad: string }[] = [
  { tur: 'yukselt', ad: 'Yükselt' }, { tur: 'oy', ad: 'Oy' }, { tur: 'duzlestir', ad: 'Düzleştir' },
  { tur: 'yumusat', ad: 'Yumuşat' }, { tur: 'denize', ad: 'Denize indir' },
];

/** Bir fırça darbesi: art arda noktalar (u, v, basınç 0–1). */
export interface FircaDarbesi { tur: FircaTuru; yaricap: number; guc: number; noktalar: [number, number, number][] }

/** Düzleştirmenin hedefi: darbenin başladığı yerin yüksekliği. */
export function fircaHedefi(a: Arazi, u: number, v: number): number {
  const i = Math.min(a.en - 1, Math.floor(u * a.en)), j = Math.min(a.boy - 1, Math.floor(v * a.boy));
  return a.h[j * a.en + i];
}

/** Darbeyi uygular. `hedef` yalnız darbe parça parça çizilirken verilir: düzleştirme ilk noktanın yüksekliğinde kalır. */
export function fircaUygula(a: Arazi, f: FircaDarbesi, hedef?: number): void {
  const h = a.h;
  const ilk = f.noktalar[0];
  const duz = hedef ?? (f.tur === 'duzlestir' && ilk ? fircaHedefi(a, ilk[0], ilk[1]) : 0);
  // Bölge ızgarasında dairede milyonlarca nokta olabilir: yumuşatmanın "önceki hâl"i sözlük yerine dizi kopyasıdır.
  const kopya = a.pencere && f.tur === 'yumusat' ? h.slice() : null;
  for (const [u, v, b] of f.noktalar) {
    const g = Math.max(0, Math.min(1, f.guc)) * (0.25 + 0.75 * Math.max(0, Math.min(1, b)));
    const once = f.tur === 'yumusat' && !kopya ? new Map<number, number>() : null;
    if (once) daireIcinde(a, u, v, f.yaricap, (q) => once.set(q, h[q]));
    daireIcinde(a, u, v, f.yaricap, (q, _x, _y, d) => {
      const t = 1 - (d * d) / (f.yaricap * f.yaricap);
      const w = t * t * g;
      switch (f.tur) {
        case 'yukselt': h[q] += 350 * w; break;
        case 'oy': h[q] -= 350 * w; break;
        case 'duzlestir': h[q] += (duz - h[q]) * w; break;
        case 'denize': h[q] += (Math.min(h[q], -40) - h[q]) * w; break;
        case 'yumusat': {
          const i = q % a.en, j = (q - i) / a.en;
          let top = 0, say = 0;
          for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const k = komsu(a, i + di, j + dj);
            if (k >= 0) { top += kopya ? kopya[k] : once!.get(k) ?? h[k]; say++; }
          }
          if (say) h[q] += (top / say - h[q]) * w;
          break;
        }
      }
    });
    if (kopya) daireIcinde(a, u, v, f.yaricap, (q) => { kopya[q] = h[q]; });
  }
}

function komsu(a: Arazi, i: number, j: number): number {
  if (a.pencere) return i < 0 || i >= a.en || j < 0 || j >= a.boy ? -1 : j * a.en + i;
  if (i < 0 || i >= a.en) { if (!uSarilir(a.sekil)) return -1; i = ((i % a.en) + a.en) % a.en; }
  if (j < 0 || j >= a.boy) { if (!vSarilir(a.sekil)) return -1; j = ((j % a.boy) + a.boy) % a.boy; }
  return j * a.en + i;
}

// ---------- Nehir ve göl ----------
export interface NehirKaynagi { u: number; v: number; halic: boolean }
export interface NehirSonucu { yol: number[]; goller: number; denizeUlasti: boolean }

class Yigin {
  private k: number[] = []; private d: number[] = [];
  get bos() { return this.k.length === 0; }
  ekle(q: number, h: number) {
    const k = this.k, d = this.d; let i = k.length; k.push(q); d.push(h);
    while (i > 0) { const p = (i - 1) >> 1; if (d[p] < h || (d[p] === h && k[p] < q)) break; k[i] = k[p]; d[i] = d[p]; i = p; }
    k[i] = q; d[i] = h;
  }
  al(): [number, number] {
    const k = this.k, d = this.d; const q = k[0], h = d[0];
    const sq = k.pop()!, sh = d.pop()!;
    if (k.length) {
      let i = 0; const n = k.length;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i, mh = sh, mq = sq;
        if (l < n && (d[l] < mh || (d[l] === mh && k[l] < mq))) { m = l; mh = d[l]; mq = k[l]; }
        if (r < n && (d[r] < mh || (d[r] === mh && k[r] < mq))) { m = r; }
        if (m === i) break;
        k[i] = k[m]; d[i] = d[m]; i = m;
      }
      k[i] = sq; d[i] = sh;
    }
    return [q, h];
  }
}

const KOMSULAR: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const EN_BUYUK_GOL = 400_000;

/** Kaynaktan en dik inişle denize akıt; çukurda göl doldur, taşınca sür; isterse ağızda haliç aç. */
export function nehirAkit(a: Arazi, k: NehirKaynagi): NehirSonucu {
  const { en, boy, h, su, suSeviyesi } = a;
  const yuk = (q: number) => (su[q] === 2 ? Math.max(h[q], suSeviyesi[q]) : h[q]);
  let q = Math.min(boy - 1, Math.floor(k.v * boy)) * en + Math.min(en - 1, Math.floor(k.u * en));
  const yol: number[] = [];
  const gorulen = new Set<number>();
  let goller = 0, denizeUlasti = false;
  for (let adim = 0; adim < en * 4; adim++) {
    if (h[q] < 0 && su[q] !== 2) { denizeUlasti = true; break; }
    yol.push(q); gorulen.add(q);
    const i = q % en, j = (q - i) / en;
    let en_ = -1, eh = yuk(q);
    for (const [di, dj] of KOMSULAR) {
      const n = komsu(a, i + di, j + dj);
      if (n < 0 || gorulen.has(n)) continue;
      const y = yuk(n);
      if (y < eh) { eh = y; en_ = n; }
    }
    if (en_ >= 0) { q = en_; continue; }
    // Çukur: göl dolar, en alçak taşma yerinden sürer.
    const gol: number[] = [];
    const sirada = new Set<number>([q]);
    const yig = new Yigin(); yig.ekle(q, yuk(q));
    let seviye = -Infinity, tasma = -1;
    while (!yig.bos && gol.length < EN_BUYUK_GOL) {
      const [c, ch] = yig.al();
      if (ch < seviye) { tasma = c; break; }
      seviye = ch; gol.push(c);
      const ci = c % en, cj = (c - ci) / en;
      for (const [di, dj] of KOMSULAR) {
        const n = komsu(a, ci + di, cj + dj);
        if (n < 0 || sirada.has(n)) continue;
        sirada.add(n); yig.ekle(n, yuk(n));
      }
    }
    if (tasma < 0 || gol.length < 1) break; // göl çok büyüdü ya da kenara dayandı: nehir gölde biter
    if (gol.length > 1) {
      goller++;
      for (const c of gol) { if (h[c] < seviye) { su[c] = 2; suSeviyesi[c] = seviye; } gorulen.add(c); }
    }
    q = tasma;
  }
  for (const c of yol) if (su[c] === 0) su[c] = 1;
  if (yol.length > 1) a.nehirler.push(yol.map((c) => { const ci = c % en; return [(ci + 0.5) / en, ((c - ci) / en + 0.5) / boy] as [number, number]; }));
  if (k.halic && denizeUlasti && yol.length > 2) {
    const n = Math.min(yol.length, Math.max(3, Math.round(yol.length * 0.06)));
    for (let t = 0; t < n; t++) {
      const c = yol[yol.length - 1 - t];
      const derin = -40 * (1 - t / n) - 2;
      if (h[c] > derin) h[c] = derin;
      su[c] = 3;
      const ci = c % en, cj = (c - ci) / en;
      if (t < n * 0.6) for (const [di, dj] of KOMSULAR) { const m = komsu(a, ci + di, cj + dj); if (m >= 0 && h[m] > 0 && h[m] < 150) { h[m] = Math.min(h[m], derin * 0.5); su[m] = 3; } }
    }
  }
  return { yol, goller, denizeUlasti };
}

/** Elle göl: noktadan başlayıp verilen yüzey yüksekliğinin altında kalan bağlı alanı doldurur. */
export function golKoy(a: Arazi, u: number, v: number, seviye: number): number {
  const { en, boy, h, su, suSeviyesi } = a;
  const bas = Math.min(boy - 1, Math.floor(v * boy)) * en + Math.min(en - 1, Math.floor(u * en));
  if (h[bas] >= seviye) return 0;
  const sira = [bas]; const gorulen = new Set([bas]);
  let say = 0;
  while (sira.length && say < EN_BUYUK_GOL) {
    const c = sira.pop()!;
    su[c] = 2; suSeviyesi[c] = seviye; say++;
    const ci = c % en, cj = (c - ci) / en;
    for (const [di, dj] of KOMSULAR.slice(0, 4)) {
      const n = komsu(a, ci + di, cj + dj);
      if (n < 0 || gorulen.has(n) || h[n] >= seviye) continue;
      gorulen.add(n); sira.push(n);
    }
  }
  return say;
}

// ---------- İşlemlerden arazi ----------
export type AraziIslemi =
  | { tur: 'kara-sekli'; sekil: KaraSekli }
  | { tur: 'firca'; darbe: FircaDarbesi }
  | { tur: 'nehir'; kaynak: NehirKaynagi }
  | { tur: 'gol'; u: number; v: number; seviye: number };

/** Ayar ve işlemlerden araziyi kurar: önce üretim, sonra kara şekilleri ve fırçalar sırayla, en son su (§8.8). */
export function araziKur(s: Sekil, uretim: UretimAyari | null, islemler: AraziIslemi[], ilerleme?: (o: number) => void, hazir?: Arazi): Arazi {
  const a = hazir ?? (uretim ? araziUret(s, uretim, (o) => ilerleme?.(o * 0.8)) : bosArazi(s));
  for (const i of islemler) {
    if (i.tur === 'kara-sekli') karaSekliUygula(a, i.sekil);
    else if (i.tur === 'firca') fircaUygula(a, i.darbe);
  }
  ilerleme?.(0.9);
  for (const i of islemler) if (i.tur === 'gol') golKoy(a, i.u, i.v, i.seviye);
  for (const i of islemler) if (i.tur === 'nehir') nehirAkit(a, i.kaynak);
  ilerleme?.(1);
  return a;
}
