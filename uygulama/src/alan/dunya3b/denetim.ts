// Saklanan 3B dünya verisinin denetimi (§8.8, §18): başka cihazdan ya da eski sürümden gelen değer bozuk olabilir.
// Geçersiz alan atılır, sayılar sınırlanır; işlem bütünüyle anlamsızsa null döner.
import type { AraziIslemi, FircaTuru, KaraSekliTuru, UretimAyari } from './arazi';
import type { Bolge } from './bolge';
import type { Sekil, SekilTuru } from './sekil';

const TURLER: SekilTuru[] = ['kure', 'basik', 'uzamis', 'disk', 'halka'];
const FIRCA: FircaTuru[] = ['yukselt', 'oy', 'duzlestir', 'yumusat', 'denize'];
const KARA: KaraSekliTuru[] = ['kita', 'daglik-kiyi', 'volkanik-ada', 'takimada', 'siradag', 'yarimada', 'ic-deniz'];
export const BICIM_ADLARI = ['dogal', 'boyali', 'parsomen', 'hologram'] as const;
export const bicimTemizle = (x: unknown): (typeof BICIM_ADLARI)[number] => (BICIM_ADLARI.includes(x as never) ? x as (typeof BICIM_ADLARI)[number] : 'dogal');

const sayi = (x: unknown, alt: number, ust: number, yok: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(ust, Math.max(alt, x)) : yok);
const nesne = (x: unknown): Record<string, unknown> | null => (x && typeof x === 'object' && !Array.isArray(x) ? x as Record<string, unknown> : null);
const uv = (x: unknown) => sayi(x, 0, 1, NaN);

/** Altlık resmi (§8.8): evrendeki yüklü bir harita görseli ve resim pikselinden (u, v)'ye oturtma. */
export interface AltlikAyari { gorsel: string; donusum: [number, number, number, number, number, number] | null; saydam: number }

export function altlikTemizle(x: unknown): AltlikAyari | null {
  const o = nesne(x);
  if (!o || typeof o.gorsel !== 'string' || !o.gorsel || o.gorsel.length > 200) return null;
  const d = o.donusum;
  const donusum = Array.isArray(d) && d.length === 6 && d.every((n) => typeof n === 'number' && Number.isFinite(n)) ? d as AltlikAyari['donusum'] : null;
  return { gorsel: o.gorsel, donusum, saydam: sayi(o.saydam, 0, 1, 0.6) };
}

export function sekilTemizle(x: unknown): Sekil | null {
  const o = nesne(x);
  if (!o || !TURLER.includes(o.tur as SekilTuru)) return null;
  const s: Sekil = { tur: o.tur as SekilTuru, yaricap: sayi(o.yaricap, 1, 1_000_000, 6371) };
  if (s.tur === 'basik') s.basiklik = sayi(o.basiklik, 0, 0.5, 0.0034);
  if (s.tur === 'uzamis') { s.oranB = sayi(o.oranB, 0.2, 1, 0.8); s.oranC = sayi(o.oranC, 0.2, 1, 0.6); }
  if (s.tur === 'halka') s.kesit = sayi(o.kesit, 0.05, 0.9, 0.35);
  if (s.tur === 'disk') s.kenar = o.kenar === 'duvar' ? 'duvar' : 'ucurum';
  return s;
}

export function uretimTemizle(x: unknown): UretimAyari | null {
  const o = nesne(x);
  if (!o) return null;
  return { tohum: Math.trunc(sayi(o.tohum, 0, 2 ** 31 - 1, 1)), karaOrani: sayi(o.karaOrani, 0.05, 0.95, 0.3), daglik: sayi(o.daglik, 0, 1, 0.5) };
}

export function araziIslemiTemizle(x: unknown): AraziIslemi | null {
  const o = nesne(x);
  if (!o) return null;
  if (o.tur === 'kara-sekli') {
    const k = nesne(o.sekil);
    if (!k || !KARA.includes(k.tur as KaraSekliTuru)) return null;
    const u = uv(k.u), v = uv(k.v);
    if (Number.isNaN(u) || Number.isNaN(v)) return null;
    return { tur: 'kara-sekli', sekil: { tur: k.tur as KaraSekliTuru, u, v, yaricap: sayi(k.yaricap, 1, 50_000, 500), aci: sayi(k.aci, -360, 360, 0), tohum: Math.trunc(sayi(k.tohum, 0, 2 ** 31 - 1, 1)) } };
  }
  if (o.tur === 'firca') {
    const d = nesne(o.darbe);
    if (!d || !FIRCA.includes(d.tur as FircaTuru) || !Array.isArray(d.noktalar)) return null;
    const noktalar = d.noktalar.slice(0, 4000).filter((p): p is number[] => Array.isArray(p) && p.length >= 2)
      .map((p) => [uv(p[0]), uv(p[1]), sayi(p[2], 0, 1, 1)] as [number, number, number]).filter((p) => !Number.isNaN(p[0]) && !Number.isNaN(p[1]));
    if (!noktalar.length) return null;
    return { tur: 'firca', darbe: { tur: d.tur as FircaTuru, yaricap: sayi(d.yaricap, 0.05, 5000, 50), guc: sayi(d.guc, 0, 1, 0.5), noktalar } };
  }
  if (o.tur === 'nehir') {
    const k = nesne(o.kaynak);
    if (!k) return null;
    const u = uv(k.u), v = uv(k.v);
    if (Number.isNaN(u) || Number.isNaN(v)) return null;
    return { tur: 'nehir', kaynak: { u, v, halic: k.halic === true } };
  }
  if (o.tur === 'gol') {
    const u = uv(o.u), v = uv(o.v);
    if (Number.isNaN(u) || Number.isNaN(v)) return null;
    return { tur: 'gol', u, v, seviye: sayi(o.seviye, -12_000, 12_000, 300) };
  }
  return null;
}

/** Bölgenin adı; boş bırakılabilir (okurken "Bölge N" yazılır). */
export function bolgeAdiTemizle(x: unknown): string {
  return typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
}

/** Ayrıntılı bölge (§8.8). Şekle bağlı sınırlar (sarılma, nokta sayısı) `bolge.ts`'dedir. */
export function bolgeTemizle(x: unknown): Bolge | null {
  const o = nesne(x);
  if (!o) return null;
  const u0 = uv(o.u0), v0 = uv(o.v0);
  const u1 = sayi(o.u1, 0, 1.5, NaN), v1 = sayi(o.v1, 0, 1.5, NaN);
  if (Number.isNaN(u0 + v0 + u1 + v1) || u0 >= 1 || v0 >= 1 || u1 <= u0 || v1 <= v0) return null;
  return { u0, v0, u1: Math.min(u1, u0 + 0.5), v1: Math.min(v1, v0 + 0.5), adim: Math.round(sayi(o.adim, 100, 10_000, 100)) };
}

export interface DunyaYazisiDegeri { metin: string; u: number; v: number; boy: number; aci: number }
export function yaziTemizle(x: unknown): DunyaYazisiDegeri | null {
  const o = nesne(x);
  if (!o) return null;
  const metin = String(o.metin ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const u = uv(o.u), v = uv(o.v);
  if (!metin || Number.isNaN(u) || Number.isNaN(v)) return null;
  return { metin, u, v, boy: sayi(o.boy, 8, 96, 16), aci: sayi(o.aci, -180, 180, 0) };
}
