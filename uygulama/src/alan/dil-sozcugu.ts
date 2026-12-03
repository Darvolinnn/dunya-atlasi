// Dil sözlüğündeki sözcük (§15-4, K46): kelime türü, birden çok anlam, örnek cümle ve çevirisi. Program anlam
// çıkarmaz; yalnız yazarın yazdığı saklanır ve gösterilir (K1).
import type { DilSozcugu, SozcukSinifi } from '../veri/api';

const temiz = (x: unknown, n = 200) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

export const SOZCUK_SINIFLARI: { kod: SozcukSinifi; ad: string }[] = [
  { kod: 'ad', ad: 'ad' }, { kod: 'eylem', ad: 'eylem' }, { kod: 'sifat', ad: 'sıfat' }, { kod: 'zarf', ad: 'zarf' }, { kod: 'zamir', ad: 'zamir' },
  { kod: 'sayi', ad: 'sayı' }, { kod: 'edat', ad: 'edat' }, { kod: 'baglac', ad: 'bağlaç' }, { kod: 'unlem', ad: 'ünlem' },
];
/** Sözcüğün yalnız bilinen alanları saklanır; boş isteğe bağlı alan yazılmaz (eski kayıtlar aynı kalır). */
export function sozcukTemizle(s: DilSozcugu): DilSozcugu {
  const r: DilSozcugu = { bicim: temiz(s?.bicim, 40), anlam: temiz(s?.anlam), tur: (['kok', 'onek', 'sonek'] as const).includes(s?.tur) ? s.tur : 'kok' };
  if (SOZCUK_SINIFLARI.some((x) => x.kod === s?.sinif)) r.sinif = s.sinif;
  const anlamlar = (Array.isArray(s?.anlamlar) ? s.anlamlar : []).map((a) => temiz(a)).filter(Boolean).slice(0, 12);
  if (!r.anlam && anlamlar.length) r.anlam = anlamlar.shift()!;
  if (anlamlar.length) r.anlamlar = anlamlar;
  const ornek = temiz(s?.ornek, 300), ceviri = temiz(s?.ceviri, 300);
  if (ornek) r.ornek = ornek;
  if (ceviri) r.ceviri = ceviri;
  return r;
}
/** Bütün anlamlar sırayla (ilk anlam başta). */
export const anlamlari = (s: DilSozcugu) => [s.anlam, ...(s.anlamlar ?? [])].filter(Boolean);

