// Yazım kararları (K46): yazarın kendi yazım listesi. Her karar bir doğru yazılış ve kaçınılan yazılışlardır
// ("e-posta" ← "eposta", "e posta"). Metin denetimi kaçınılan yazılışları harf eşleşmesiyle bulur (K1).
// "Tekrarı sorun değil" listesindeki sözcükler yakın tekrar ve kalıp taramasında sayılmaz.
export interface YazimKarari { dogru: string; yanlislar: string[]; not: string }
export interface YazimKararlari { kararlar: YazimKarari[]; serbest: string[] }
export const BOS_KARARLAR: YazimKararlari = { kararlar: [], serbest: [] };

const temiz = (s: unknown, n: number) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, n) : '');

/** Gelen listeyi doğrular: boş, yinelenen ve aşırı uzun girdiler atılır. */
export function kararlarDuzelt(v: unknown): YazimKararlari {
  if (!v || typeof v !== 'object') return { kararlar: [], serbest: [] };
  const o = v as { kararlar?: unknown; serbest?: unknown };
  const kararlar: YazimKarari[] = [];
  const gorulen = new Set<string>();
  for (const k of Array.isArray(o.kararlar) ? o.kararlar.slice(0, 500) : []) {
    const dogru = temiz((k as YazimKarari)?.dogru, 80);
    if (!dogru) continue;
    const yanlislar = [...new Set((Array.isArray((k as YazimKarari).yanlislar) ? (k as YazimKarari).yanlislar : []).map((x) => temiz(x, 80))
      .filter((x) => x && x.toLocaleLowerCase('tr-TR') !== dogru.toLocaleLowerCase('tr-TR')))].slice(0, 20);
    const a = dogru.toLocaleLowerCase('tr-TR');
    if (gorulen.has(a)) continue;
    gorulen.add(a);
    kararlar.push({ dogru, yanlislar, not: temiz((k as YazimKarari).not, 300) });
  }
  const serbest = [...new Set((Array.isArray(o.serbest) ? o.serbest : []).map((x) => temiz(x, 40).toLocaleLowerCase('tr-TR')).filter(Boolean))].slice(0, 500);
  return { kararlar, serbest };
}
