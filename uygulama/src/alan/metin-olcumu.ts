// Metin ölçümleri (K46): cümle ve paragraf uzunluğu, ritim, cümle başı tekrarı, diyalog oranı, okunabilirlik,
// kelime çeşitliliği, sık kelimeler, dolgu sözcükleri ve kalıp tekrarlar. Hepsi sayıma dayanır; anlam çıkarılmaz (K1).
// Okunabilirlik Ateşman'ın (1997) Türkçe formülüdür: 198,825 − 40,175 × (hece/kelime) − 2,610 × (kelime/cümle);
// hece sayısı ünlü sayısıdır. İngilizceye özgü ölçüler (-ly zarfları, Flesch) yerine Türkçe karşılıkları kullanılır.
import { katla } from './turkce';
import type { DenetimSahnesi, MetinBulgusu } from './metin-denetimi';

export interface SahneOlcumu { kod: string; ad: string; kelime: number; cumle: number; ortCumle: number; diyalog: number; okunabilirlik: number | null }
export interface MetinOlcumu {
  kelime: number; cumle: number; paragraf: number;
  ortCumle: number; ortParagraf: number; enUzunCumle: number;
  /** Cümle uzunluğu dağılımı: 1–5, 6–10, 11–20, 21–30, 31–40, 41+ kelime. */
  dagilim: number[];
  /** Cümle uzunluklarının standart sapması (ritmin çeşitliliği). */
  sapma: number;
  /** Konuşma (diyalog) içindeki kelimelerin oranı, 0–1. */
  diyalog: number;
  okunabilirlik: number | null; okunabilirlikDuzeyi: string;
  /** Her 100 kelimelik pencerede ortalama farklı kelime oranı (0–1); metin uzunluğundan bağımsızdır. */
  cesitlilik: number;
  sikKelimeler: { kelime: string; sayi: number }[];
  dolgu: { kelime: string; sayi: number }[];
  dolguBinde: number;
  sahneler: SahneOlcumu[];
}

export const DAGILIM_ETIKETLERI = ['1–5', '6–10', '11–20', '21–30', '31–40', '41+'];
const KELIME = /[\p{L}\p{N}]+(?:['’]\p{L}+)?/gu;
const UNLU = /[aeıioöuüâîû]/giu;
const SON = /[.!?…]+["”’»)]*/gu;
const DIYALOG_BASI = /^\s*[—–-]\s/u;
const BAGLAM = 40;
export const UZUN_CUMLE = 40;

/** Görev sözcükleri: sık kelimeler listesine girmez, kalıbı tek başına oluşturamaz. Katlanmış yazılır. */
const GOREV = new Set(('ve veya ile ama ancak fakat de da ki mi mu mı mü bir bu su o ne ya ise icin gibi kadar daha cok en hem '
  + 'ben sen biz siz onlar onu ona ondan onun bana beni sana seni bize bizi size sizi bunu buna bundan bunun suna sunu '
  + 'diye dedi degil degildi var vardi yok yoktu olan olarak oldu olur olmak sonra once simdi artik bile belki her hic '
  + 'kendi kendini kendine butun tum sey seyi seyler nasil neden niye nerede gene yine zaten sadece iste hala hemen').split(' '));
/** Dolgu ve pekiştirme sözcükleri (çoğu kez çıkarılınca cümle güçlenir; karar yazarındır). */
const DOLGU = ['çok', 'biraz', 'gerçekten', 'aslında', 'sadece', 'sanki', 'adeta', 'oldukça', 'tamamen', 'kesinlikle', 'birden', 'aniden',
  'yavaşça', 'hafifçe', 'neredeyse', 'resmen', 'öylesine', 'son derece'];

export type Cumle = { p: number; bas: number; son: number; kelimeler: string[]; diyalog: boolean };

export function cumleler(s: DenetimSahnesi): Cumle[] {
  const l: Cumle[] = [];
  s.paragraflar.forEach((m, p) => {
    const diyalogParagrafi = DIYALOG_BASI.test(m);
    // Cümle sonu: nokta, soru, ünlem ya da üç nokta; ardından büyük harf, konuşma çizgisi, tırnak ya da paragraf sonu
    // gelirse. "Gidiyor muyuz? dedi Ada." tek cümledir.
    let bas = 0;
    const kapat = (son: number) => {
      const parca = m.slice(bas, son);
      const kelimeler = parca.match(KELIME) ?? [];
      if (kelimeler.length) l.push({ p, bas: bas + (parca.length - parca.trimStart().length), son: bas + parca.trimEnd().length, kelimeler, diyalog: diyalogParagrafi });
      bas = son;
    };
    for (const x of m.matchAll(SON)) {
      const son = x.index! + x[0].length;
      if (son >= m.length || /^\s+[\p{Lu}—–"“«(]/u.test(m.slice(son, son + 3))) kapat(son);
    }
    if (bas < m.length) kapat(m.length);
  });
  return l;
}

/** Tırnak içindeki kelimeler (konuşma çizgisiyle başlamayan paragraflarda). */
function tirnakKelimeleri(m: string): number {
  let n = 0;
  for (const x of m.matchAll(/[“"«]([^”"»]*)[”"»]/gu)) n += (x[1].match(KELIME) ?? []).length;
  return n;
}

const hece = (k: string) => (k.match(UNLU) ?? []).length;
export function atesman(kelime: number, cumle: number, heceSayisi: number): number | null {
  if (!kelime || !cumle) return null;
  return Math.round(198.825 - 40.175 * (heceSayisi / kelime) - 2.61 * (kelime / cumle));
}
export function okunabilirlikDuzeyi(o: number | null): string {
  if (o === null) return 'ölçülemedi';
  return o >= 90 ? 'çok kolay' : o >= 70 ? 'kolay' : o >= 50 ? 'orta güçlükte' : o >= 30 ? 'zor' : 'çok zor';
}

const yuvarla = (n: number, b = 1) => Math.round(n * 10 ** b) / 10 ** b;

export function metniOlc(sahneler: readonly DenetimSahnesi[]): MetinOlcumu {
  let kelime = 0, heceT = 0, diyalogK = 0, paragraf = 0;
  const uzunluklar: number[] = [];
  const parUzunluk: number[] = [];
  const sayac = new Map<string, number>();
  const katlilar: string[] = [];
  const sahneOlcumleri: SahneOlcumu[] = [];
  const dolgu = new Map<string, number>();
  const dolguKatli = DOLGU.map((d) => ({ d, k: katla(d) }));
  for (const s of sahneler) {
    const c = cumleler(s);
    let sk = 0, sh = 0, sd = 0;
    for (const x of c) { uzunluklar.push(x.kelimeler.length); if (x.diyalog) sd += x.kelimeler.length; }
    for (const m of s.paragraflar) {
      const kl = m.match(KELIME) ?? [];
      if (!kl.length) continue;
      paragraf++; parUzunluk.push(kl.length);
      sk += kl.length;
      if (!DIYALOG_BASI.test(m)) sd += tirnakKelimeleri(m);
      for (const k of kl) {
        sh += hece(k);
        const kk = katla(k.replace(/['’].*$/u, ''));
        katlilar.push(kk);
        if (/\p{L}/u.test(kk) && kk.length > 2 && !GOREV.has(kk)) sayac.set(k.toLocaleLowerCase('tr-TR').replace(/['’].*$/u, ''), (sayac.get(k.toLocaleLowerCase('tr-TR').replace(/['’].*$/u, '')) ?? 0) + 1);
      }
      const km = ` ${katla(m).replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
      for (const { d, k } of dolguKatli) {
        const n = km.split(` ${k} `).length - 1;
        if (n) dolgu.set(d, (dolgu.get(d) ?? 0) + n);
      }
    }
    kelime += sk; heceT += sh; diyalogK += sd;
    sahneOlcumleri.push({ kod: s.kod, ad: s.ad, kelime: sk, cumle: c.length, ortCumle: c.length ? yuvarla(sk / c.length) : 0, diyalog: sk ? yuvarla(Math.min(1, sd / sk), 2) : 0,
      okunabilirlik: atesman(sk, c.length, sh) });
  }
  const cumle = uzunluklar.length;
  const ort = cumle ? kelime / cumle : 0;
  const sapma = cumle ? Math.sqrt(uzunluklar.reduce((t, n) => t + (n - ort) ** 2, 0) / cumle) : 0;
  const sinirlar = [5, 10, 20, 30, 40, Infinity];
  const dagilim = sinirlar.map(() => 0);
  for (const n of uzunluklar) dagilim[sinirlar.findIndex((x) => n <= x)]++;
  // Kelime çeşitliliği: 100 kelimelik kayan pencerelerde farklı kelime oranının ortalaması (MATTR).
  const P = 100;
  let cesitlilik = 0;
  if (katlilar.length >= P) {
    const say = new Map<string, number>();
    for (let i = 0; i < P; i++) say.set(katlilar[i], (say.get(katlilar[i]) ?? 0) + 1);
    let toplam = say.size, adet = 1;
    for (let i = P; i < katlilar.length; i++) {
      const cik = katlilar[i - P], gir = katlilar[i];
      const n = say.get(cik)! - 1; if (n) say.set(cik, n); else say.delete(cik);
      say.set(gir, (say.get(gir) ?? 0) + 1);
      toplam += say.size; adet++;
    }
    cesitlilik = toplam / adet / P;
  } else if (katlilar.length) cesitlilik = new Set(katlilar).size / katlilar.length;
  const okunabilirlik = atesman(kelime, cumle, heceT);
  const dolguToplam = [...dolgu.values()].reduce((t, n) => t + n, 0);
  return {
    kelime, cumle, paragraf, ortCumle: yuvarla(ort), ortParagraf: paragraf ? yuvarla(kelime / paragraf) : 0, enUzunCumle: uzunluklar.reduce((a, b) => (b > a ? b : a), 0),
    dagilim, sapma: yuvarla(sapma), diyalog: kelime ? yuvarla(Math.min(1, diyalogK / kelime), 2) : 0,
    okunabilirlik, okunabilirlikDuzeyi: okunabilirlikDuzeyi(okunabilirlik), cesitlilik: yuvarla(cesitlilik, 2),
    sikKelimeler: [...sayac].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr')).slice(0, 25).map(([k, n]) => ({ kelime: k, sayi: n })),
    dolgu: [...dolgu].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr')).map(([k, n]) => ({ kelime: k, sayi: n })),
    dolguBinde: kelime ? yuvarla((dolguToplam / kelime) * 1000) : 0,
    sahneler: sahneOlcumleri,
  };
}

function bulgu(tur: MetinBulgusu['tur'], s: DenetimSahnesi, p: number, bas: number, son: number, mesaj: string): MetinBulgusu {
  const m = s.paragraflar[p];
  const a = Math.max(0, bas - BAGLAM), z = Math.min(m.length, son + BAGLAM);
  return { tur, sahne: { kod: s.kod, ad: s.ad }, paragraf: p, once: (a > 0 ? '…' : '') + m.slice(a, bas), isaretli: m.slice(bas, son),
    sonra: m.slice(son, z) + (z < m.length ? '…' : ''), mesaj };
}
/** Uzun cümlenin işaretli parçası: baştan 120 harf (bütünü listede taşmasın). */
const kisalt = (c: Cumle) => ({ bas: c.bas, son: Math.min(c.son, c.bas + 120) });

/** Cümle bulguları: çok uzun cümle, art arda aynı sözcükle başlayan cümleler, art arda aynı uzunlukta cümleler. */
export function cumleDenetimi(sahneler: readonly DenetimSahnesi[], uzun = UZUN_CUMLE): MetinBulgusu[] {
  const l: MetinBulgusu[] = [];
  for (const s of sahneler) {
    const c = cumleler(s);
    for (const x of c) if (x.kelimeler.length > uzun) { const k = kisalt(x); l.push(bulgu('uzun', s, x.p, k.bas, k.son, `${x.kelimeler.length} kelimelik cümle.`)); }
    // Art arda aynı sözcükle başlayan üç ya da daha çok cümle.
    const ilk = (x: Cumle) => katla(x.kelimeler[0].replace(/['’].*$/u, ''));
    for (let i = 0; i < c.length;) {
      let j = i;
      while (j + 1 < c.length && ilk(c[j + 1]) === ilk(c[i])) j++;
      if (j - i + 1 >= 3) l.push(bulgu('bas', s, c[i].p, c[i].bas, c[i].bas + c[i].kelimeler[0].length, `Art arda ${j - i + 1} cümle “${c[i].kelimeler[0]}” ile başlıyor.`));
      i = j + 1;
    }
    // Art arda beş ya da daha çok cümle aşağı yukarı aynı uzunlukta (en kısası ile en uzunu arasında en çok 3 kelime).
    for (let i = 0; i < c.length;) {
      let j = i, en = c[i].kelimeler.length, ek = en;
      if (en < 4) { i++; continue; }
      while (j + 1 < c.length) {
        const n = c[j + 1].kelimeler.length;
        if (n < 4 || Math.max(en, n) - Math.min(ek, n) > 3) break;
        en = Math.max(en, n); ek = Math.min(ek, n); j++;
      }
      if (j - i + 1 >= 5) l.push(bulgu('ritim', s, c[i].p, c[i].bas, Math.min(c[i].son, c[i].bas + 80), `Art arda ${j - i + 1} cümle ${ek}–${en} kelime uzunluğunda; ritim tekdüze olabilir.`));
      i = j + 1;
    }
  }
  return l;
}

/** Kalıp tekrarlar: üç–beş kelimelik aynı söz öbeği kapsam boyunca üç ya da daha çok kez. En uzun öbek gösterilir. */
export function kalipDenetimi(sahneler: readonly DenetimSahnesi[], enAz = 3, enCok = 40, serbest: readonly string[] = []): MetinBulgusu[] {
  // "Tekrarı sorun değil" listesindeki sözcüğü içeren öbek sayılmaz (K46).
  const serbestK = new Set(serbest.map((x) => katla(x)));
  type Yer = { s: DenetimSahnesi; p: number; bas: number; son: number };
  const obekler = new Map<string, Yer[]>();
  for (const s of sahneler) {
    s.paragraflar.forEach((m, p) => {
      const k = [...m.matchAll(KELIME)].map((x) => ({ k: katla(x[0].replace(/['’].*$/u, '')), bas: x.index!, son: x.index! + x[0].length }));
      for (let n = 3; n <= 5; n++) {
        for (let i = 0; i + n <= k.length; i++) {
          const parca = k.slice(i, i + n);
          if (parca.every((x) => GOREV.has(x.k) || x.k.length < 3) || parca.some((x) => serbestK.has(x.k))) continue;
          const anahtar = parca.map((x) => x.k).join(' ');
          const l = obekler.get(anahtar) ?? [];
          l.push({ s, p, bas: parca[0].bas, son: parca[n - 1].son });
          obekler.set(anahtar, l);
        }
      }
    });
  }
  const adaylar = [...obekler].filter(([, l]) => l.length >= enAz).sort((a, b) => b[0].split(' ').length - a[0].split(' ').length || b[1].length - a[1].length);
  const secilen: [string, Yer[]][] = [];
  for (const [a, l] of adaylar) {
    // Daha uzun ve en az o kadar geçen bir öbeğin parçasıysa gösterilmez.
    if (secilen.some(([b, m]) => ` ${b} `.includes(` ${a} `) && m.length >= l.length)) continue;
    secilen.push([a, l]);
    if (secilen.length >= enCok) break;
  }
  return secilen.map(([, l]) => {
    const y = l[0];
    const sahneSayisi = new Set(l.map((x) => x.s.kod)).size;
    return bulgu('kalip', y.s, y.p, y.bas, y.son, `Bu söz öbeği ${l.length} kez geçiyor${sahneSayisi > 1 ? ` (${sahneSayisi} sahnede)` : ''}.`);
  });
}
