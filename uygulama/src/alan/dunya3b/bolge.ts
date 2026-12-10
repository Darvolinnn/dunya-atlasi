// Üç boyutlu dünyanın "ayrıntılı bölge"si (§8.8): açılımda bir dikdörtgen, kendi ince ızgarasıyla (100 m'ye kadar).
// Yükselti saklanmaz; genel araziden ve aynı arazi işlemlerinden her cihazda aynı biçimde türetilir.
// Burada da yalnız toplama, çarpma, bölme ve karekök kullanılır (bkz. sekil.ts).
import { fircaHedefi, fircaUygula, golKoy, gurultu3, karaSekliUygula, nehirAkit, type Arazi, type AraziIslemi } from './arazi';
import { YuzeyTablosu, uSarilir, vSarilir, yuzeyNoktasi, yuzeyUzakligi, type Pencere, type Sekil, type Vek } from './sekil';

/** `u1` / `v1`, yüzeyin sarıldığı yönde 1'i geçebilir (bölge dikişin üstündedir). `adim` metre. */
export interface Bolge { u0: number; v0: number; u1: number; v1: number; adim: number }

export const BOLGE_EN_COK_NOKTA = 4096;
/** İnce ayrıntının en uzun dalga boyu (km): genel ızgaranın iki hücresi kadar. */
const EN_UZUN_DALGA = 20;
/** Kenarda genel araziye dönülen kuşağın genişliği (km). */
const KUSAK_KM = 20;
/** Nehir yatağı: sığ oyuk; yarı eni en az bu kadar km (kaba ızgarada en az bir buçuk adım). */
const YATAK_KM = 0.25, YATAK_DERINLIK = 8;

const yatakYarisi = (adim: number) => Math.max(YATAK_KM, 1.5 * adim / 1000);

type Yol = [number, number][];

/** Genel ızgaradaki nehir yolu, haritadaki çizgi gibi köşeleri yumuşatılır; sarılan yönde kesintisiz yazılır. */
function yatakYolu(s: Sekil, yol: Yol): Yol {
  if (!yol.length) return [];
  let y: Yol = [yol[0]];
  for (let i = 1; i < yol.length; i++) {
    let [u, v] = yol[i];
    const [pu, pv] = y[i - 1];
    if (uSarilir(s)) u += Math.round(pu - u);
    if (vSarilir(s)) v += Math.round(pv - v);
    y.push([u, v]);
  }
  for (let k = 0; k < 3; k++) { // Chaikin
    const z: Yol = [y[0]];
    for (let i = 0; i < y.length - 1; i++) {
      const [a, b] = [y[i], y[i + 1]];
      z.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    z.push(y[y.length - 1]);
    y = z;
  }
  return y;
}

/** [j0, j1) satırlarında her noktanın yatağa yakınlığı (0 yatak dışı, 1 yatağın ortası). */
function yatakAgirligi(s: Sekil, olcu: BolgeOlcusu, t: YuzeyTablosu, yollar: Yol[], yari: number, j0: number, j1: number): Float32Array | null {
  const { pencere: w, en, boy } = olcu;
  let cikti: Float32Array | null = null;
  const p: Vek = [0, 0, 0];
  const turlarU = uSarilir(s) ? [-1, 0, 1] : [0], turlarV = vSarilir(s) ? [-1, 0, 1] : [0];
  for (const yol of yollar) {
    const y = yatakYolu(s, yol);
    for (let n = 1; n < y.length; n++) {
      const [au, av] = y[n - 1], [bu, bv] = y[n];
      const a = yuzeyNoktasi(s, au, av).p, b = yuzeyNoktasi(s, bu, bv).p;
      const d: Vek = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const boy2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
      for (const tv of turlarV) {
        // Satır aralığı: parçanın v aralığı, yatak payıyla.
        const orta = t.hucreKm(boy >> 1);
        const pv = 2 + yari / Math.max(1e-9, orta.dv);
        const jx = (v: number) => (v + tv - w.v0) / w.dv * boy - 0.5;
        const ilkJ = Math.max(j0, Math.floor(jx(Math.min(av, bv)) - pv)), sonJ = Math.min(j1 - 1, Math.ceil(jx(Math.max(av, bv)) + pv));
        for (let j = ilkJ; j <= sonJ; j++) {
          const pu = 2 + yari / Math.max(1e-9, t.hucreKm(j).du);
          for (const tu of turlarU) {
            const ix = (u: number) => (u + tu - w.u0) / w.du * en - 0.5;
            const ilkI = Math.max(0, Math.floor(ix(Math.min(au, bu)) - pu)), sonI = Math.min(en - 1, Math.ceil(ix(Math.max(au, bu)) + pu));
            for (let i = ilkI; i <= sonI; i++) {
              t.nokta(i, j, p);
              const x = p[0] - a[0], yy = p[1] - a[1], z = p[2] - a[2];
              const k = boy2 > 0 ? Math.max(0, Math.min(1, (x * d[0] + yy * d[1] + z * d[2]) / boy2)) : 0;
              const ex = x - k * d[0], ey = yy - k * d[1], ez = z - k * d[2];
              const o = 1 - (ex * ex + ey * ey + ez * ez) / (yari * yari);
              if (o <= 0) continue;
              cikti ??= new Float32Array((j1 - j0) * en);
              const q = (j - j0) * en + i;
              if (o > cikti[q]) cikti[q] = o;
            }
          }
        }
      }
    }
  }
  return cikti;
}

export interface BolgeOlcusu {
  pencere: Pencere;
  en: number;
  boy: number;
  /** İstenen adım bu büyüklükte 4.096 noktaya sığmıyorsa true (ızgara kabalaşır). */
  sigmadi: boolean;
}

/** Bölgenin ızgarası; sarılmayan yönde yüzeyin kenarında kırpılır. Bölge yüzeyin dışında kalıyorsa null. */
export function bolgeOlcusu(s: Sekil, b: Bolge): BolgeOlcusu | null {
  const u1 = uSarilir(s) ? b.u1 : Math.min(1, b.u1), v1 = vSarilir(s) ? b.v1 : Math.min(1, b.v1);
  const pencere: Pencere = { u0: b.u0, du: u1 - b.u0, v0: b.v0, dv: v1 - b.v0 };
  if (!(pencere.du > 0 && pencere.dv > 0)) return null;
  const SATIR = 64;
  const t = new YuzeyTablosu(s, 1, SATIR, pencere);
  let enKm = 0, boyKm = 0;
  for (let j = 0; j < SATIR; j++) { const k = t.hucreKm(j); enKm = Math.max(enKm, k.du); boyKm += k.dv; }
  const say = (km: number) => Math.max(2, Math.ceil(km * 1000 / b.adim - 1e-6));
  const en = say(enKm), boy = say(boyKm);
  return { pencere, en: Math.min(en, BOLGE_EN_COK_NOKTA), boy: Math.min(boy, BOLGE_EN_COK_NOKTA), sigmadi: en > BOLGE_EN_COK_NOKTA || boy > BOLGE_EN_COK_NOKTA };
}

/** Genel ızgaradan kesilmiş dikdörtgen (yardımcı çalışana yalnız gereken parça gider). `en`/`boy` kesitin kendi ölçüsü. */
export interface Kesit { i0: number; j0: number; en: number; boy: number }
/** Genel arazinin ya bütünü ya da bir kesiti; `en` ve `boy` her zaman bütün ızgaranınkidir. */
export interface GenelGorunum { sekil: Sekil; en: number; boy: number; kesit?: Kesit }

/** Bütün ızgaradaki (i, j)'nin dizideki yeri. */
function yer(a: GenelGorunum, i: number, j: number): number {
  const k = a.kesit;
  if (!k) return j * a.en + i;
  let x = i - k.i0, y = j - k.j0;
  if (x < 0) x += a.en;
  if (y < 0) y += a.boy;
  return y * k.en + x;
}

/** Genel ızgarada (u, v)'deki değer: hücre merkezleri arasında çift doğrusal. */
export function genelOrnek(a: GenelGorunum, dizi: Float32Array, u: number, v: number): number {
  const { en, boy } = a;
  const fx = u * en - 0.5, fy = v * boy - 0.5;
  let i0 = Math.floor(fx), j0 = Math.floor(fy);
  const tx = fx - i0, ty = fy - j0;
  let i1 = i0 + 1, j1 = j0 + 1;
  if (uSarilir(a.sekil)) { i0 = ((i0 % en) + en) % en; i1 = ((i1 % en) + en) % en; }
  else { i0 = Math.max(0, Math.min(en - 1, i0)); i1 = Math.max(0, Math.min(en - 1, i1)); }
  if (vSarilir(a.sekil)) { j0 = ((j0 % boy) + boy) % boy; j1 = ((j1 % boy) + boy) % boy; }
  else { j0 = Math.max(0, Math.min(boy - 1, j0)); j1 = Math.max(0, Math.min(boy - 1, j1)); }
  const a00 = dizi[yer(a, i0, j0)], a01 = dizi[yer(a, i0, j1)];
  const p = a00 + (dizi[yer(a, i1, j0)] - a00) * tx;
  const q = a01 + (dizi[yer(a, i1, j1)] - a01) * tx;
  return p + (q - p) * ty;
}

/**
 * İnce ayrıntı: yüzeydeki yere ve tohuma bağlıdır, bölgeye değil (örtüşen bölgeler uyuşur).
 * Genlik dalga boyuyla orantılıdır; yükseklerde engebe artar, ovada ve denizde az kalır.
 */
function inceAyrinti(p: Vek, taban: number, tohum: number, enKisa: number): number {
  const engebe = 0.25 + 0.75 * Math.max(0, Math.min(1, taban / 1500));
  let t = 0, k = 0;
  for (let dalga = EN_UZUN_DALGA; dalga >= enKisa; dalga /= 2, k++) {
    t += dalga * gurultu3(p[0] / dalga + 0.37 * k, p[1] / dalga + 1.13, p[2] / dalga - 0.71, tohum + 9001 + k * 101);
  }
  return 10 * engebe * t;
}

const kopyala = (a: Arazi): Arazi => ({ sekil: a.sekil, en: a.en, boy: a.boy, h: a.h.slice(), su: a.su.slice(), suSeviyesi: a.suSeviyesi.slice(), nehirler: [] });

/** Kara şekli ya da fırça; `hedef` düzleştirmenin genel araziden alınan yüksekliği. */
export type BolgeIslemi = Extract<AraziIslemi, { tur: 'kara-sekli' | 'firca' }> & { hedef?: number };

function islemUygula(a: Arazi, x: BolgeIslemi): void {
  if (x.tur === 'kara-sekli') karaSekliUygula(a, x.sekil);
  else fircaUygula(a, x.darbe, x.hedef);
}

/** Bölge hesabının genel arazi tarafı: işlemleri uygulanmış genel arazi, haliç oyması ve bölgeye sırayla uygulanacaklar. */
export interface BolgeGeneli { genel: Arazi; oyma: Float32Array; islemler: BolgeIslemi[] }

export function bolgeGeneli(taban: Arazi, islemler: AraziIslemi[]): BolgeGeneli {
  const genel = kopyala(taban);
  const bolgeye: BolgeIslemi[] = [];
  for (const x of islemler) {
    if (x.tur !== 'kara-sekli' && x.tur !== 'firca') continue;
    let y: BolgeIslemi = x;
    if (x.tur === 'firca') {
      const ilk = x.darbe.noktalar[0];
      y = { ...x, hedef: x.darbe.tur === 'duzlestir' && ilk ? fircaHedefi(genel, ilk[0], ilk[1]) : 0 };
    }
    islemUygula(genel, y);
    bolgeye.push(y);
  }
  const susuz = genel.h.slice();
  for (const x of islemler) if (x.tur === 'gol') golKoy(genel, x.u, x.v, x.seviye);
  for (const x of islemler) if (x.tur === 'nehir') nehirAkit(genel, x.kaynak);
  return { genel, oyma: genel.h.map((h, q) => h - susuz[q]), islemler: bolgeye };
}

/** Bölgenin [j0, j1) satırlarının genel ızgarada okuduğu hücreler. */
function kesitOlcusu(s: Sekil, gen: { en: number; boy: number }, w: Pencere, boy: number, j0: number, j1: number): Kesit {
  const eksen = (ilk: number, son: number, n: number, sarilir: boolean): [number, number] => {
    const a = Math.floor(ilk * n - 0.5), b = Math.floor(son * n - 0.5) + 1;
    if (sarilir) return b - a + 1 >= n ? [0, n] : [((a % n) + n) % n, b - a + 1];
    const x = Math.max(0, Math.min(n - 1, a)), y = Math.max(0, Math.min(n - 1, b));
    return [x, y - x + 1];
  };
  const [i0, en] = eksen(w.u0, w.u0 + w.du, gen.en, uSarilir(s));
  const [kj0, kboy] = eksen(w.v0 + (j0 + 0.5) / boy * w.dv, w.v0 + (j1 - 0.5) / boy * w.dv, gen.boy, vSarilir(s));
  return { i0, j0: kj0, en, boy: kboy };
}

function kes<T extends Float32Array | Uint8Array>(dizi: T, gen: { en: number; boy: number }, k: Kesit): T {
  const y = new (dizi.constructor as new (n: number) => T)(k.en * k.boy);
  const ilk = Math.min(k.en, gen.en - k.i0);
  for (let j = 0; j < k.boy; j++) {
    const o = ((k.j0 + j) % gen.boy) * gen.en;
    y.set(dizi.subarray(o + k.i0, o + k.i0 + ilk), j * k.en);
    if (ilk < k.en) y.set(dizi.subarray(o, o + k.en - ilk), j * k.en + ilk);
  }
  return y;
}

interface IsTemeli { sekil: Sekil; olcu: BolgeOlcusu; j0: number; j1: number }
/** Bir satır öbeğinin ilk adımı: genel araziden örnek + ince ayrıntı. */
export interface TabanIsi extends IsTemeli { tur: 'bolge-taban'; gen: GenelGorunum; h: Float32Array; adim: number; tohum: number }
/** Son adımı: kenar dikişi ve su. `h` öbeğin işlemleri uygulanmış yükseltisi. */
export interface DikisIsi extends IsTemeli { tur: 'bolge-dikis'; gen: GenelGorunum; genelH: Float32Array; su: Uint8Array; suSeviyesi: Float32Array; oyma: Float32Array; h: Float32Array; adim: number; nehirler: [number, number][][] }
export type BolgeIsi = TabanIsi | DikisIsi;
export interface BolgeParcasi { h: Float32Array; su?: Uint8Array; suSeviyesi?: Float32Array }

/** Bir satır öbeğini hesaplar (yardımcı çalışanda ya da yerinde). Her nokta yalnız kendi yerine bağlıdır. */
export function bolgeIsiYap(is: BolgeIsi): BolgeParcasi {
  const { sekil: s, olcu, j0, j1, gen } = is;
  const { pencere: w, en, boy } = olcu;
  const t = new YuzeyTablosu(s, en, boy, w);
  const U = (i: number) => w.u0 + (i + 0.5) / en * w.du, V = (j: number) => w.v0 + (j + 0.5) / boy * w.dv;
  const n = (j1 - j0) * en;
  if (is.tur === 'bolge-taban') {
    const enKisa = 2 * Math.max(is.adim / 1000, t.hucreKm(boy >> 1).dv);
    const cikti = new Float32Array(n);
    const p: Vek = [0, 0, 0];
    for (let j = j0; j < j1; j++) for (let i = 0; i < en; i++) {
      const h = genelOrnek(gen, is.h, U(i), V(j));
      cikti[(j - j0) * en + i] = h + inceAyrinti(t.nokta(i, j, p), h, is.tohum | 0, enKisa);
    }
    return { h: cikti };
  }
  const h = is.h;
  const su = new Uint8Array(n), suSeviyesi = new Float32Array(n);
  // Kenar kuşağı: en dıştaki noktada ağırlık 0 (genel arazi), kuşağın içinde 1 (bölge hesabı).
  const orta = t.hucreKm(boy >> 1);
  const kisaKenar = Math.min(orta.du * en, orta.dv * boy);
  const kusak = Math.max(1e-9, Math.min(KUSAK_KM, kisaKenar / 4));
  for (let j = j0; j < j1; j++) {
    const km = t.hucreKm(j);
    const dy = Math.min(j, boy - 1 - j) * km.dv;
    const v = V(j);
    for (let i = 0; i < en; i++) {
      const q = (j - j0) * en + i, u = U(i);
      const x = Math.max(0, Math.min(1, Math.min(dy, Math.min(i, en - 1 - i) * km.du) / kusak));
      const agirlik = x * x * (3 - 2 * x);
      const G = genelOrnek(gen, is.genelH, u, v);
      h[q] = G + (h[q] + genelOrnek(gen, is.oyma, u, v) - G) * agirlik;
      suAktar(is, h, su, suSeviyesi, q, u, v);
    }
  }
  const yatak = yatakAgirligi(s, olcu, t, is.nehirler, yatakYarisi(is.adim), j0, j1);
  if (yatak) for (let j = j0; j < j1; j++) {
    const km = t.hucreKm(j);
    const dy = Math.min(j, boy - 1 - j) * km.dv;
    for (let i = 0; i < en; i++) {
      const q = (j - j0) * en + i;
      // Yalnız kuru karada; deniz seviyesinin altına inmez, kenarda söner.
      if (!yatak[q] || su[q] || h[q] <= 0.5) continue;
      const x = Math.max(0, Math.min(1, Math.min(dy, Math.min(i, en - 1 - i) * km.du) / kusak));
      h[q] = Math.max(0.5, h[q] - YATAK_DERINLIK * yatak[q] * x);
    }
  }
  return { h, su, suSeviyesi };
}

/** Noktayı çevreleyen dört genel hücreden biri göl ya da haliçse ve nokta o suyun altındaysa su sayılır. */
function suAktar(is: DikisIsi, h: Float32Array, su: Uint8Array, suSeviyesi: Float32Array, q: number, u: number, v: number): void {
  const gen = is.gen;
  const { en, boy } = gen;
  const i0 = Math.floor(u * en - 0.5), j0 = Math.floor(v * boy - 0.5);
  for (let dj = 0; dj < 2; dj++) for (let di = 0; di < 2; di++) {
    let i = i0 + di, j = j0 + dj;
    i = uSarilir(gen.sekil) ? ((i % en) + en) % en : Math.max(0, Math.min(en - 1, i));
    j = vSarilir(gen.sekil) ? ((j % boy) + boy) % boy : Math.max(0, Math.min(boy - 1, j));
    const g = yer(gen, i, j), tur = is.su[g];
    if (tur === 2 && h[q] < is.suSeviyesi[g]) {
      if (su[q] !== 2 || is.suSeviyesi[g] > suSeviyesi[q]) { su[q] = 2; suSeviyesi[q] = is.suSeviyesi[g]; }
    } else if (tur === 3 && su[q] === 0 && h[q] < 0) su[q] = 3;
  }
}

/** Bölgenin satırlarını öbek öbek kuran adımlar. */
export interface BolgeBolumu {
  /** Öbekteki satır sayısı. */
  parca: number;
  /** Aynı anda dağıtılan öbek sayısı. */
  esZamanli: number;
  yap: (is: BolgeIsi) => Promise<BolgeParcasi>;
  ilerleme?: (oran: number) => void;
  /** true dönerse hesap bırakılır. */
  iptal?: () => boolean;
}

/** Bölgenin ölçüsü; bölge yüzeyin dışındaysa hata. */
function olcuAl(s: Sekil, bolge: Bolge): BolgeOlcusu {
  const olcu = bolgeOlcusu(s, bolge);
  if (!olcu) throw new Error('Bölge yüzeyin dışında.');
  return olcu;
}

const tabanIsi = (taban: Arazi, olcu: BolgeOlcusu, adim: number, tohum: number, j0: number, j1: number): TabanIsi => {
  const k = kesitOlcusu(taban.sekil, taban, olcu.pencere, olcu.boy, j0, j1);
  return { tur: 'bolge-taban', sekil: taban.sekil, olcu, j0, j1, adim, tohum, gen: { sekil: taban.sekil, en: taban.en, boy: taban.boy, kesit: k }, h: kes(taban.h, taban, k) };
};

const dikisIsi = (g: BolgeGeneli, olcu: BolgeOlcusu, adim: number, h: Float32Array, nehirler: Yol[], j0: number, j1: number): DikisIsi => {
  const { genel, oyma } = g;
  const k = kesitOlcusu(genel.sekil, genel, olcu.pencere, olcu.boy, j0, j1);
  return {
    tur: 'bolge-dikis', sekil: genel.sekil, olcu, j0, j1, gen: { sekil: genel.sekil, en: genel.en, boy: genel.boy, kesit: k },
    genelH: kes(genel.h, genel, k), su: kes(genel.su, genel, k), suSeviyesi: kes(genel.suSeviyesi, genel, k), oyma: kes(oyma, genel, k),
    h: h.slice(j0 * olcu.en, j1 * olcu.en), adim, nehirler,
  };
};

const bosBolge = (s: Sekil, o: BolgeOlcusu): Arazi => {
  const n = o.en * o.boy;
  return { sekil: s, en: o.en, boy: o.boy, h: new Float32Array(n), su: new Uint8Array(n), suSeviyesi: new Float32Array(n), nehirler: [], pencere: o.pencere };
};

/**
 * Bölgenin ızgarasını kurar. `taban` yalnız üretimi yapılmış genel arazidir (`araziKur(sekil, uretim, [])`); değiştirilmez.
 * Kara şekli ve fırçalar hem genel kopyaya hem bölgeye sırayla uygulanır. Su yalnız genel arazide hesaplanır; göl ve haliç
 * bölgeye ince kıyıyla aktarılır. Kenarda bölge genel arazinin kendisine döner (dikiş olmaz).
 */
export function bolgeKur(taban: Arazi, bolge: Bolge, islemler: AraziIslemi[], tohum: number): Arazi {
  const olcu = olcuAl(taban.sekil, bolge);
  const a = bosBolge(taban.sekil, olcu);
  a.h = bolgeIsiYap(tabanIsi(taban, olcu, bolge.adim, tohum, 0, olcu.boy)).h;
  const g = bolgeGeneli(taban, islemler);
  for (const x of g.islemler) islemUygula(a, x);
  const son = bolgeIsiYap(dikisIsi(g, olcu, bolge.adim, a.h, yakinNehirler(g, olcu, bolge.adim), 0, olcu.boy));
  a.h = son.h; a.su = son.su!; a.suSeviyesi = son.suSeviyesi!; a.nehirler = g.genel.nehirler;
  return a;
}

/**
 * `bolgeKur` ile bit bit aynı sonuç; noktaların birbirinden bağımsız olduğu iki adım satır öbeklerine dağıtılır.
 * Kara şekli ve fırçalar (yumuşatma komşuya bakar) burada, tek elde uygulanır. İptal edilirse null.
 */
export async function bolgeKurParcali(taban: Arazi, g: BolgeGeneli, bolge: Bolge, tohum: number, bolum: BolgeBolumu): Promise<Arazi | null> {
  const olcu = olcuAl(taban.sekil, bolge);
  const a = bosBolge(taban.sekil, olcu);
  const { en, boy } = olcu;
  const obek = Math.ceil(boy / bolum.parca);
  let biten = 0;
  const dagit = async (is: (j0: number, j1: number) => BolgeIsi, koy: (r: BolgeParcasi, o: number) => void) => {
    let sira = 0;
    const kol = async () => {
      while (sira < obek && !bolum.iptal?.()) {
        const j0 = sira++ * bolum.parca, j1 = Math.min(boy, j0 + bolum.parca);
        const r = await bolum.yap(is(j0, j1));
        koy(r, j0 * en);
        bolum.ilerleme?.(++biten / (2 * obek));
      }
    };
    await Promise.all(Array.from({ length: Math.min(obek, Math.max(1, bolum.esZamanli)) }, kol));
    return !bolum.iptal?.();
  };
  if (!await dagit((j0, j1) => tabanIsi(taban, olcu, bolge.adim, tohum, j0, j1), (r, o) => a.h.set(r.h, o))) return null;
  for (const x of g.islemler) islemUygula(a, x);
  const nehirler = yakinNehirler(g, olcu, bolge.adim);
  if (!await dagit((j0, j1) => dikisIsi(g, olcu, bolge.adim, a.h, nehirler, j0, j1), (r, o) => { a.h.set(r.h, o); a.su.set(r.su!, o); a.suSeviyesi.set(r.suSeviyesi!, o); })) return null;
  a.nehirler = g.genel.nehirler;
  return a;
}

/** Daire (merkez (u, v), yarıçap km) pencereye değiyor mu? Kuşkuda "değiyor" der. */
function daireDegerMi(s: Sekil, w: Pencere): (u: number, v: number, yaricap: number) => boolean {
  const N = 64;
  const p: Vek[] = [];
  for (let b = 0; b <= N; b++) for (let a = 0; a <= N; a++) p.push(yuzeyNoktasi(s, w.u0 + a / N * w.du, w.v0 + b / N * w.dv).p);
  const uzaklik = (x: Vek, y: Vek) => Math.sqrt((x[0] - y[0]) ** 2 + (x[1] - y[1]) ** 2 + (x[2] - y[2]) ** 2);
  // Penceredeki her yer bir örneğe en çok bir örnek gözünün köşegeni kadar uzaktır.
  let pay = 0;
  for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
    const q = b * (N + 1) + a;
    pay = Math.max(pay, uzaklik(p[q], p[q + N + 2]), uzaklik(p[q + 1], p[q + N + 1]));
  }
  return (u, v, yaricap) => { const c = yuzeyNoktasi(s, u, v).p; return p.some((x) => uzaklik(x, c) <= yaricap + pay); };
}

/**
 * Bölge hesabının okuduğu her şey (önbellek anahtarı için): ölçü, genel arazinin bölgenin altındaki parçası ve
 * bölgeye değen kara şekli / fırçalar. Üretim ayarları ve şekil ayrıca eklenir.
 */
export function bolgeGirdileri(g: BolgeGeneli, bolge: Bolge): { olcu: BolgeOlcusu; diziler: (Float32Array | Uint8Array)[]; islemler: BolgeIslemi[]; nehirler: [number, number][][] } {
  const { genel, oyma } = g;
  const olcu = olcuAl(genel.sekil, bolge);
  const k = kesitOlcusu(genel.sekil, genel, olcu.pencere, olcu.boy, 0, olcu.boy);
  const deger = daireDegerMi(genel.sekil, olcu.pencere);
  const islemler = g.islemler.filter((x) => x.tur === 'kara-sekli'
    ? deger(x.sekil.u, x.sekil.v, x.sekil.yaricap)
    : x.darbe.noktalar.some(([u, v]) => deger(u, v, x.darbe.yaricap)));
  const nehirler = yakinNehirler(g, olcu, bolge.adim, deger);
  return { olcu, diziler: [kes(genel.h, genel, k), kes(genel.su, genel, k), kes(genel.suSeviyesi, genel, k), kes(oyma, genel, k)], islemler, nehirler };
}

/** Yatağı bölgeye değebilecek nehirler (yol noktaları arası bir genel hücre kadardır). */
function yakinNehirler(g: BolgeGeneli, olcu: BolgeOlcusu, adim: number, deger = daireDegerMi(g.genel.sekil, olcu.pencere)): Yol[] {
  const yakin = yatakYarisi(adim) + 30;
  return g.genel.nehirler.filter((y) => y.some(([u, v]) => deger(u, v, yakin)));
}

// ---------- Ekranın bölge açma ve seçme hesapları ----------
/** Yazarın seçebildiği ayrıntı basamakları (metre). */
export const BOLGE_BASAMAKLARI = [100, 250, 1000];
export type BolgeYeri = Pick<Bolge, 'u0' | 'v0' | 'u1' | 'v1'>;

/** (u, v) çevresinde u ve v'nin bir biriminin km karşılığı. */
function kmBirim(s: Sekil, u: number, v: number): { u: number; v: number } {
  const e = 5e-4, y = Math.max(e, Math.min(1 - e, v));
  return { u: yuzeyUzakligi(s, [u - e, y], [u + e, y], 2) / (2 * e), v: yuzeyUzakligi(s, [u, y - e], [u, y + e], 2) / (2 * e) };
}

/** Bölgenin ortası ve kenarları (km, ortadaki ölçüyle). */
export function bolgeBoyu(s: Sekil, b: BolgeYeri): { u: number; v: number; en: number; boy: number } {
  const u = (b.u0 + b.u1) / 2, v = (b.v0 + b.v1) / 2, k = kmBirim(s, u, v);
  return { u: ((u % 1) + 1) % 1, v: ((v % 1) + 1) % 1, en: (b.u1 - b.u0) * k.u, boy: (b.v1 - b.v0) * k.v };
}

/** Bir eksende iki yerin arası; sarılan yönde kısa taraf alınır. */
function aralik(a: number, b: number, sarilir: boolean): [number, number] {
  const x = Math.min(a, b), y = Math.max(a, b);
  return sarilir && y - x > 0.5 ? [y, x + 1] : [x, y];
}

/** İki köşeden bölge; köşeler aynı hizadaysa null. */
export function iKoseden(s: Sekil, a: [number, number], b: [number, number]): BolgeYeri | null {
  const [u0, u1] = aralik(a[0], b[0], uSarilir(s)), [v0, v1] = aralik(a[1], b[1], vSarilir(s));
  return u1 - u0 > 1e-7 && v1 - v0 > 1e-7 ? { u0: u0 % 1, v0: v0 % 1, u1: u1 - (u0 >= 1 ? 1 : 0), v1: v1 - (v0 >= 1 ? 1 : 0) } : null;
}

/** Merkez ve kenar uzunluğundan (km) bölge. */
export function merkezden(s: Sekil, u: number, v: number, km: number): BolgeYeri | null {
  const k = kmBirim(s, u, v);
  const eksen = (orta: number, birim: number, sarilir: boolean): [number, number] => {
    const du = Math.min(0.5, km / Math.max(1e-9, birim));
    let ilk = orta - du / 2;
    if (sarilir) ilk = ((ilk % 1) + 1) % 1;
    else ilk = Math.max(0, Math.min(1 - du, ilk));
    return [ilk, ilk + du];
  };
  const [u0, u1] = eksen(u, k.u, uSarilir(s)), [v0, v1] = eksen(v, k.v, vSarilir(s));
  return km > 0 && u1 > u0 && v1 > v0 ? { u0, v0, u1, v1 } : null;
}

/** Bölgeye 4.096 noktayla sığan en ince basamak; hiçbiri sığmıyorsa null. */
export function enInceBasamak(s: Sekil, b: BolgeYeri): number | null {
  return BOLGE_BASAMAKLARI.find((adim) => bolgeOlcusu(s, { ...b, adim })?.sigmadi === false) ?? null;
}

/** Kameranın yakından baktığı bölge (ayrıntılı çizilecek olan); uzaktaysa null. */
export function yakinBolge<T extends BolgeYeri>(s: Sekil, bolgeler: T[], u: number, v: number, uzaklik: number): T | null {
  let en: T | null = null, enKm = Infinity;
  for (const b of bolgeler) {
    const o = bolgeBoyu(s, b), kenar = Math.max(o.en, o.boy);
    if (uzaklik > Math.max(150, kenar * 3)) continue;
    const km = yuzeyUzakligi(s, [u, v], [o.u, o.v], 16);
    if (km <= kenar && km < enKm) { en = b; enKm = km; }
  }
  return en;
}
