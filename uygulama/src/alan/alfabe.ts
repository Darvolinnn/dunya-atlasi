// Elle çizilen alfabe (K46, §15-4): bir dilin her harfi için yazarın kalemle çizdiği işaret. Çizim 1000×1000'lik
// bir karede çizgiler (nokta dizileri) olarak saklanır; taban çizgisi 800'dedir, altı harfin kuyruğuna kalır.
// Harf eşlemesi yalnız harf harf yapılır (K1): yazılan sözcüğün her harfi, o harfin işaretiyle gösterilir.

export type Nokta = [number, number];
export interface AlfabeIsareti { harf: string; cizgiler: Nokta[][] }
export interface Alfabe { kalinlik: number; isaretler: AlfabeIsareti[] }

export const KARE = 1000;
export const TABAN = 800;
export const KALINLIK = { enAz: 30, enCok: 160, varsayilan: 70 };
export const EN_COK_CIZGI = 40;
export const EN_COK_NOKTA = 600;
export const EN_COK_ISARET = 120;
/** Türk alfabesi; harf kutuları bu sırayla açılır. Başka işaretler (q, x, rakam, noktalama) ayrıca eklenebilir. */
export const TURK_ALFABESI = [...'abcçdefgğhıijklmnoöprsştuüvyz'];

/** Harfin işaretteki karşılığı küçük harfle tutulur; büyük harf aynı işareti kullanır (I → ı, İ → i). */
export const harfAnahtari = (c: string) => c.toLocaleLowerCase('tr-TR');

/** Tek harf ya da tek işaret mi? Boşluk ve denetim karakterleri alınmaz. */
export function harfGecerli(h: unknown): h is string {
  if (typeof h !== 'string') return false;
  const l = [...h];
  return l.length === 1 && !/[\s\p{C}]/u.test(h);
}

/** Ramer–Douglas–Peucker: elle çizilen çizgide göze görünmeyen ara noktalar atılır. */
export function sadelestir(l: Nokta[], pay = 4): Nokta[] {
  if (l.length < 3) return l;
  const [ax, ay] = l[0], [bx, by] = l[l.length - 1];
  const dx = bx - ax, dy = by - ay, uz = Math.hypot(dx, dy);
  let enUzak = 0, yer = 0;
  for (let i = 1; i < l.length - 1; i++) {
    const [px, py] = l[i];
    const d = uz ? Math.abs(dy * px - dx * py + bx * ay - by * ax) / uz : Math.hypot(px - ax, py - ay);
    if (d > enUzak) { enUzak = d; yer = i; }
  }
  if (enUzak <= pay) return [l[0], l[l.length - 1]];
  return [...sadelestir(l.slice(0, yer + 1), pay).slice(0, -1), ...sadelestir(l.slice(yer), pay)];
}

/** Gelen çizgileri doğrular: tam sayıya yuvarlar, kareye sığdırır, sadeleştirir. Bozuk çizgi atılır. */
export function cizgileriTemizle(x: unknown): Nokta[][] {
  if (!Array.isArray(x)) throw new Error('Çizim okunamadı.');
  if (x.length > EN_COK_CIZGI) throw new Error(`Bir işarette en çok ${EN_COK_CIZGI} çizgi olabilir.`);
  const sonuc: Nokta[][] = [];
  for (const c of x) {
    if (!Array.isArray(c)) continue;
    const l: Nokta[] = [];
    for (const n of c.slice(0, EN_COK_NOKTA)) {
      if (!Array.isArray(n) || n.length !== 2 || !n.every((v) => typeof v === 'number' && Number.isFinite(v))) continue;
      const p: Nokta = [Math.round(Math.min(KARE, Math.max(0, n[0]))), Math.round(Math.min(KARE, Math.max(0, n[1])))];
      const o = l[l.length - 1];
      if (!o || o[0] !== p[0] || o[1] !== p[1]) l.push(p);
    }
    if (l.length) sonuc.push(sadelestir(l));
  }
  return sonuc;
}

export const kalinlikDuzelt = (x: unknown) => {
  const n = Math.round(Number(x));
  return Number.isFinite(n) ? Math.min(KALINLIK.enCok, Math.max(KALINLIK.enAz, n)) : KALINLIK.varsayilan;
};

/** Kayıtlı alfabe: Türk alfabesindeki harfler kendi sırasıyla, öbür işaretler eklendikleri sırayla. */
export function alfabeSirala(l: AlfabeIsareti[]): AlfabeIsareti[] {
  const sira = (h: string) => { const i = TURK_ALFABESI.indexOf(h); return i < 0 ? TURK_ALFABESI.length : i; };
  return l.map((x, i) => ({ x, i })).sort((a, b) => sira(a.x.harf) - sira(b.x.harf) || a.i - b.i).map((a) => a.x);
}

/** Metni işaretlere böler: işareti olan harf işaretiyle, olmayan harf olduğu gibi, boşluk boşluk olarak döner. */
export function yaziyaCevir(metin: string, alfabe: Alfabe): ({ isaret: AlfabeIsareti } | { harf: string })[] {
  const harita = new Map(alfabe.isaretler.map((x) => [x.harf, x]));
  return [...metin].map((c) => {
    const x = harita.get(harfAnahtari(c)) ?? harita.get(c);
    return x ? { isaret: x } : { harf: c };
  });
}

/** İşaretin yatay sınırları (kalınlık dahil); boş işarette null. */
export function yataySinir(x: AlfabeIsareti, kalinlik: number): [number, number] | null {
  const xs = x.cizgiler.flat().map((n) => n[0]);
  if (!xs.length) return null;
  return [Math.min(...xs) - kalinlik / 2, Math.max(...xs) + kalinlik / 2];
}
