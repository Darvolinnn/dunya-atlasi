// Üç boyutlu dünyanın "ayrıntılı bölge"si (§8.8): açılımda bir dikdörtgen, kendi ince ızgarasıyla (100 m'ye kadar).
// Yükselti saklanmaz; genel araziden ve aynı arazi işlemlerinden her cihazda aynı biçimde türetilir.
// Burada da yalnız toplama, çarpma, bölme ve karekök kullanılır (bkz. sekil.ts).
import { fircaHedefi, fircaUygula, golKoy, gurultu3, karaSekliUygula, nehirAkit, type Arazi, type AraziIslemi } from './arazi';
import { YuzeyTablosu, uSarilir, vSarilir, type Pencere, type Sekil, type Vek } from './sekil';

/** `u1` / `v1`, yüzeyin sarıldığı yönde 1'i geçebilir (bölge dikişin üstündedir). `adim` metre. */
export interface Bolge { u0: number; v0: number; u1: number; v1: number; adim: number }

export const BOLGE_EN_COK_NOKTA = 4096;
/** İnce ayrıntının en uzun dalga boyu (km): genel ızgaranın iki hücresi kadar. */
const EN_UZUN_DALGA = 20;
/** Kenarda genel araziye dönülen kuşağın genişliği (km). */
const KUSAK_KM = 20;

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

/** Genel ızgarada (u, v)'deki değer: hücre merkezleri arasında çift doğrusal. */
export function genelOrnek(a: Arazi, dizi: Float32Array, u: number, v: number): number {
  const { en, boy } = a;
  const fx = u * en - 0.5, fy = v * boy - 0.5;
  let i0 = Math.floor(fx), j0 = Math.floor(fy);
  const tx = fx - i0, ty = fy - j0;
  let i1 = i0 + 1, j1 = j0 + 1;
  if (uSarilir(a.sekil)) { i0 = ((i0 % en) + en) % en; i1 = ((i1 % en) + en) % en; }
  else { i0 = Math.max(0, Math.min(en - 1, i0)); i1 = Math.max(0, Math.min(en - 1, i1)); }
  if (vSarilir(a.sekil)) { j0 = ((j0 % boy) + boy) % boy; j1 = ((j1 % boy) + boy) % boy; }
  else { j0 = Math.max(0, Math.min(boy - 1, j0)); j1 = Math.max(0, Math.min(boy - 1, j1)); }
  const p = dizi[j0 * en + i0] + (dizi[j0 * en + i1] - dizi[j0 * en + i0]) * tx;
  const q = dizi[j1 * en + i0] + (dizi[j1 * en + i1] - dizi[j1 * en + i0]) * tx;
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

/**
 * Bölgenin ızgarasını kurar. `taban` yalnız üretimi yapılmış genel arazidir (`araziKur(sekil, uretim, [])`); değiştirilmez.
 * Kara şekli ve fırçalar hem genel kopyaya hem bölgeye sırayla uygulanır. Su yalnız genel arazide hesaplanır; göl ve haliç
 * bölgeye ince kıyıyla aktarılır. Kenarda bölge genel arazinin kendisine döner (dikiş olmaz).
 */
export function bolgeKur(taban: Arazi, bolge: Bolge, islemler: AraziIslemi[], tohum: number): Arazi {
  const s = taban.sekil;
  const olcu = bolgeOlcusu(s, bolge);
  if (!olcu) throw new Error('Bölge yüzeyin dışında.');
  const { pencere: w, en, boy } = olcu;
  const n = en * boy;
  const a: Arazi = { sekil: s, en, boy, h: new Float32Array(n), su: new Uint8Array(n), suSeviyesi: new Float32Array(n), nehirler: [], pencere: w };
  const t = new YuzeyTablosu(s, en, boy, w);
  const U = (i: number) => w.u0 + (i + 0.5) / en * w.du, V = (j: number) => w.v0 + (j + 0.5) / boy * w.dv;
  const orta = t.hucreKm(boy >> 1);
  const enKisa = 2 * Math.max(bolge.adim / 1000, orta.dv);
  const p: Vek = [0, 0, 0];
  for (let j = 0; j < boy; j++) for (let i = 0; i < en; i++) {
    const h = genelOrnek(taban, taban.h, U(i), V(j));
    a.h[j * en + i] = h + inceAyrinti(t.nokta(i, j, p), h, tohum | 0, enKisa);
  }

  const genel = kopyala(taban);
  for (const x of islemler) {
    if (x.tur === 'kara-sekli') { karaSekliUygula(genel, x.sekil); karaSekliUygula(a, x.sekil); }
    else if (x.tur === 'firca') {
      const ilk = x.darbe.noktalar[0];
      const hedef = x.darbe.tur === 'duzlestir' && ilk ? fircaHedefi(genel, ilk[0], ilk[1]) : 0;
      fircaUygula(genel, x.darbe, hedef);
      fircaUygula(a, x.darbe, hedef);
    }
  }
  const susuz = genel.h.slice();
  for (const x of islemler) if (x.tur === 'gol') golKoy(genel, x.u, x.v, x.seviye);
  for (const x of islemler) if (x.tur === 'nehir') nehirAkit(genel, x.kaynak);
  a.nehirler = genel.nehirler;
  const oyma = genel.h.map((h, q) => h - susuz[q]);

  // Kenar kuşağı: en dıştaki noktada ağırlık 0 (genel arazi), kuşağın içinde 1 (bölge hesabı).
  const kisaKenar = Math.min(orta.du * en, orta.dv * boy);
  const kusak = Math.max(1e-9, Math.min(KUSAK_KM, kisaKenar / 4));
  for (let j = 0; j < boy; j++) {
    const km = t.hucreKm(j);
    const dy = Math.min(j, boy - 1 - j) * km.dv;
    const v = V(j);
    for (let i = 0; i < en; i++) {
      const q = j * en + i, u = U(i);
      const x = Math.max(0, Math.min(1, Math.min(dy, Math.min(i, en - 1 - i) * km.du) / kusak));
      const agirlik = x * x * (3 - 2 * x);
      const G = genelOrnek(genel, genel.h, u, v);
      a.h[q] = G + (a.h[q] + genelOrnek(genel, oyma, u, v) - G) * agirlik;
      suAktar(genel, a, q, u, v);
    }
  }
  return a;
}

/** Noktayı çevreleyen dört genel hücreden biri göl ya da haliçse ve nokta o suyun altındaysa su sayılır. */
function suAktar(genel: Arazi, a: Arazi, q: number, u: number, v: number): void {
  const { en, boy } = genel;
  const i0 = Math.floor(u * en - 0.5), j0 = Math.floor(v * boy - 0.5);
  for (let dj = 0; dj < 2; dj++) for (let di = 0; di < 2; di++) {
    let i = i0 + di, j = j0 + dj;
    i = uSarilir(genel.sekil) ? ((i % en) + en) % en : Math.max(0, Math.min(en - 1, i));
    j = vSarilir(genel.sekil) ? ((j % boy) + boy) % boy : Math.max(0, Math.min(boy - 1, j));
    const g = j * en + i, tur = genel.su[g];
    if (tur === 2 && a.h[q] < genel.suSeviyesi[g]) {
      if (a.su[q] !== 2 || genel.suSeviyesi[g] > a.suSeviyesi[q]) { a.su[q] = 2; a.suSeviyesi[q] = genel.suSeviyesi[g]; }
    } else if (tur === 3 && a.su[q] === 0 && a.h[q] < 0) a.su[q] = 3;
  }
}
