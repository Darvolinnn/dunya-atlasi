// Yazma istatistiği (K46, §5.10): sahne metninin her kaydı işlem günlüğünde zamanıyla durur; iki hâl arasındaki
// fark kelime kelime sayılır. Hedef, puan ve yargı yoktur (K29); sayılar yalnız ne kadar yazıldığını gösterir.

/** Kullanıcı kararı (3 Aralık 2026): istatistik bu günden başlar, daha önceki metin kayıtları sayılmaz. */
export const BASLANGIC_GUNU = '2026-12-03';
export const baslangicZamani = () => { const [y, a, g] = BASLANGIC_GUNU.split('-').map(Number); return new Date(y, a - 1, g).getTime(); };

/** Harf ya da rakam içeren, boşlukla ayrılmış parçalar (kelime sayacıyla aynı kural, `kelime.ts`). */
export const kelimeler = (metin: string) => metin.split(/\s+/).filter((p) => /[\p{L}\p{N}]/u.test(p));

const yakin = (a: string, b: string) => a === b || a.startsWith(b) || b.startsWith(a);
const EN_COK_HUCRE = 250_000;

/**
 * İki hâl arasında yazılan ve silinen kelime. Ortak baş ve son atılır; değişen parçanın kenarındaki kelime yazılırken
 * ya da silinirken kayıt araya girdiyse ("ka" → "kale") aynı kelime sayılır. Ortası en uzun ortak diziyle eşlenir.
 */
export function kelimeFarki(once: string, sonra: string): { yazilan: number; silinen: number } {
  const a = kelimeler(once), b = kelimeler(sonra);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let j = 0;
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  let x = a.slice(i, a.length - j), y = b.slice(i, b.length - j);
  if (x.length && y.length && yakin(x[0], y[0])) { x = x.slice(1); y = y.slice(1); }
  if (x.length && y.length && yakin(x[x.length - 1], y[y.length - 1])) { x = x.slice(0, -1); y = y.slice(0, -1); }
  if (!x.length || !y.length) return { yazilan: y.length, silinen: x.length };
  if (x.length * y.length > EN_COK_HUCRE) {
    // Uzak iki yerde birden değişiklik: kelimeler sayılarıyla eşlenir (yeri değişen kelime yazılmış sayılmaz).
    const say = new Map<string, number>();
    for (const w of x) say.set(w, (say.get(w) ?? 0) + 1);
    let ortak = 0;
    for (const w of y) { const n = say.get(w) ?? 0; if (n) { ortak++; say.set(w, n - 1); } }
    return { yazilan: y.length - ortak, silinen: x.length - ortak };
  }
  let onceki = new Uint32Array(y.length + 1), simdi = new Uint32Array(y.length + 1);
  for (let p = 1; p <= x.length; p++) {
    for (let q = 1; q <= y.length; q++) simdi[q] = x[p - 1] === y[q - 1] ? onceki[q - 1] + 1 : Math.max(onceki[q], simdi[q - 1]);
    [onceki, simdi] = [simdi, onceki];
  }
  const ortak = onceki[y.length];
  return { yazilan: y.length - ortak, silinen: x.length - ortak };
}

export interface YazmaOlcumu { zaman: number; kayit: string; yazilan: number; silinen: number }
export interface YazmaGunu { gun: string; yazilan: number; silinen: number; dakika: number; sahneler: { kayit: string; yazilan: number; silinen: number }[] }

/** İki kayıt arası bu kadar kısaysa yazmaya ara verilmemiş sayılır (kayıt yazarken en geç 8 saniyede bir olur). */
export const OTURUM_ARASI = 5 * 60_000;
/** Tek başına bir kayıt (kısa bir düzeltme) bir dakika sayılır. */
const TEK_KAYIT = 60_000;

const iki = (n: number) => String(n).padStart(2, '0');
/** Cihazın saatine göre gün: "2026-12-03". */
export const gunAdi = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`; };

/** Ölçümleri günlere toplar. Süre: birbirine 5 dakikadan yakın kayıtların arası; tek kalan kayıt bir dakika. */
export function gunlereTopla(l: YazmaOlcumu[]): YazmaGunu[] {
  const gunler = new Map<string, { g: YazmaGunu; zamanlar: number[]; sahne: Map<string, { kayit: string; yazilan: number; silinen: number }> }>();
  for (const o of l) {
    if (!o.yazilan && !o.silinen) continue;
    const ad = gunAdi(o.zaman);
    let k = gunler.get(ad);
    if (!k) gunler.set(ad, k = { g: { gun: ad, yazilan: 0, silinen: 0, dakika: 0, sahneler: [] }, zamanlar: [], sahne: new Map() });
    k.g.yazilan += o.yazilan; k.g.silinen += o.silinen; k.zamanlar.push(o.zaman);
    const s = k.sahne.get(o.kayit) ?? { kayit: o.kayit, yazilan: 0, silinen: 0 };
    s.yazilan += o.yazilan; s.silinen += o.silinen; k.sahne.set(o.kayit, s);
  }
  return [...gunler.values()].map(({ g, zamanlar, sahne }) => {
    zamanlar.sort((x, y) => x - y);
    let ms = 0, oturumBasi = zamanlar[0];
    for (let i = 1; i <= zamanlar.length; i++) {
      if (i === zamanlar.length || zamanlar[i] - zamanlar[i - 1] > OTURUM_ARASI) {
        ms += Math.max(TEK_KAYIT, zamanlar[i - 1] - oturumBasi);
        oturumBasi = zamanlar[i];
      }
    }
    g.dakika = Math.round(ms / 60_000);
    g.sahneler = [...sahne.values()].sort((x, y) => y.yazilan + y.silinen - x.yazilan - x.silinen);
    return g;
  }).sort((x, y) => (x.gun < y.gun ? -1 : 1));
}

const gunEkle = (gun: string, n: number) => { const [y, a, g] = gun.split('-').map(Number); return gunAdi(new Date(y, a - 1, g + n, 12).getTime()); };

/** Art arda yazılan günler. Bugün henüz yazılmadıysa seri dünden sayılır (gün bitmeden bozulmaz). */
export function seriler(gunler: string[], bugun: string): { simdiki: number; enUzun: number } {
  const var_ = new Set(gunler);
  let simdiki = 0;
  for (let g = var_.has(bugun) ? bugun : gunEkle(bugun, -1); var_.has(g); g = gunEkle(g, -1)) simdiki++;
  let enUzun = 0, sayi = 0, onceki = '';
  for (const g of [...var_].sort()) { sayi = onceki && gunEkle(onceki, 1) === g ? sayi + 1 : 1; enUzun = Math.max(enUzun, sayi); onceki = g; }
  return { simdiki, enUzun };
}
