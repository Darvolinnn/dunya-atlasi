// Kenar olguları (K46, öneri 29): yazar bir kayda kısa olgular yazar ("göz: yeşil") ve o olguyla çelişen yazılışları
// kendisi verir ("mavi", "ela"). Program anlam çıkarmaz (K1): kaydın adı (ya da lakabı), konunun sözcüğü ve çelişen
// yazılışlardan biri aynı cümlede harfi harfine geçerse bulgu çıkar. Karar yazarındır.
import { katla } from './turkce';
import { cumleler, type Cumle } from './metin-olcumu';
import type { DenetimSahnesi, MetinBulgusu } from './metin-denetimi';

export interface KenarOlgusu { konu: string; dogru: string; celisen: string[] }
export interface OlguluKayit { kod: string; ad: string; tur?: string; adlar: string[]; olgular: KenarOlgusu[] }
export const EN_COK_OLGU = 40;

const yazi = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
/** Bozuk ya da eksik listeyi düzeltir: doğrusu olmayan olgu düşer, çelişenler tekilleşir, doğrunun aynısı çıkarılır. */
export function olgulariDuzelt(v: unknown): KenarOlgusu[] {
  const l: KenarOlgusu[] = [];
  for (const x of Array.isArray(v) ? v : []) {
    if (!x || typeof x !== 'object') continue;
    const o = x as Record<string, unknown>;
    const dogru = yazi(o.dogru, 80);
    if (!dogru) continue;
    const gorulen = new Set([katla(dogru)]);
    const celisen = (Array.isArray(o.celisen) ? o.celisen : typeof o.celisen === 'string' ? o.celisen.split(',') : [])
      .map((c) => yazi(c, 60)).filter((c) => c && !gorulen.has(katla(c)) && (gorulen.add(katla(c)), true)).slice(0, 20);
    l.push({ konu: yazi(o.konu, 60), dogru, celisen });
    if (l.length >= EN_COK_OLGU) break;
  }
  return l;
}

/** Cümledeki sözcükler katlanmış hâlde; kesmeli ek ayrılır ("Ada'nın" → "ada"). */
const sozcukler = (m: string) => [...m.matchAll(/[\p{L}\p{N}]+(?:['’]\p{L}+)?/gu)].map((x) => ({ k: katla(x[0].split(/['’]/)[0]), ham: x[0], bas: x.index! }));
/** Çok kelimeli ifade: katlanmış cümlede, sözcük sınırlarıyla. */
const ifadeVar = (cumle: string, ifade: string) => new RegExp(`(?:^|[^\\p{L}\\p{N}])${katla(ifade).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')}`, 'u').test(katla(cumle));

/** Bir cümlede kayıt anılıyor mu: adın ya da lakabın aynısı (ek kesmeyle ayrılır). */
function aniliyor(c: string, s: ReturnType<typeof sozcukler>, adlar: readonly string[]) {
  return adlar.some((a) => (a.includes(' ') ? ifadeVar(c, a) : s.some((w) => w.k === katla(a))));
}

export function olguDenetimi(sahneler: readonly DenetimSahnesi[], kayitlar: readonly OlguluKayit[]): MetinBulgusu[] {
  const sonuc: MetinBulgusu[] = [];
  const etkin = kayitlar.filter((k) => k.olgular.some((o) => o.celisen.length));
  if (!etkin.length) return sonuc;
  for (const s of sahneler) {
    const cl: Cumle[] = cumleler(s);
    for (const c of cl) {
      const m = s.paragraflar[c.p];
      const metin = m.slice(c.bas, c.son);
      const sw = sozcukler(metin);
      for (const k of etkin) {
        if (!aniliyor(metin, sw, [k.ad, ...k.adlar].filter((a) => a.trim().length >= 2))) continue;
        for (const o of k.olgular) {
          const konu = katla(o.konu).split(' ')[0];
          if (konu && konu.length >= 3 && !sw.some((w) => w.k.startsWith(konu))) continue;
          for (const ce of o.celisen) {
            const kc = katla(ce);
            const w = kc.includes(' ') ? null : sw.find((x) => x.k.startsWith(kc) && x.k.length <= kc.length + 8);
            if (!w && !(kc.includes(' ') && ifadeVar(metin, ce))) continue;
            const bas = c.bas + (w ? w.bas : Math.max(0, katla(metin).indexOf(kc)));
            const son = bas + (w ? w.ham.length : ce.length);
            const a = Math.max(0, bas - 40), z = Math.min(m.length, son + 40);
            sonuc.push({ tur: 'olgu', sahne: { kod: s.kod, ad: s.ad }, paragraf: c.p, once: (a > 0 ? '…' : '') + m.slice(a, bas), isaretli: m.slice(bas, son),
              sonra: m.slice(son, z) + (z < m.length ? '…' : ''), kayit: k.kod, mesaj: `Kenar olgusu: ${k.ad}${o.konu ? `, ${o.konu}` : ''}: ${o.dogru}.` });
            break;
          }
        }
      }
    }
  }
  return sonuc;
}
