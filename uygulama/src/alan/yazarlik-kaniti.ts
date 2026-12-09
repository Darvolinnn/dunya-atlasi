// Yazarlık kanıtı (K46, §10.11): bir eserin sahne metinlerinin her kaydı, kaydın zamanı ve o andaki metnin SHA-256
// özetiyle bir zincirin halkası olur; her halka bir öncekinin özetini içerir, araya kayıt sokulamaz, sırası ve zamanı
// değiştirilemez. Kanıt dosyası metni içermez: doğrulama eserin kendi kayıt geçmişiyle yapılır. Program kendi kaydını
// tutar; noter ya da resmî zaman damgası yerine geçmez.

/** Kaydın türü: yazarın yazdığı, ya da yazarın elinden doğrudan çıkmayan bir hâl. */
export type HalkaTuru = 'yazma' | 'ilk' | 'geri-yukleme' | 'toplu-degistirme' | 'ad-duzeltme' | 'kopyadan';
export interface Halka {
  sira: number;
  /** İşlem günlüğündeki kaydın kimliği. */
  islem: string;
  /** Kaydın zamanı (ms, UTC). */
  zaman: number;
  /** Kaydı yapan kurulum (cihaz) kimliği. */
  cihaz: string;
  sahne: string;
  tur: HalkaTuru;
  /** Kayıttan sonraki metnin kelime sayısı. */
  kelime: number;
  /** Kayıttan sonraki metnin SHA-256 özeti. */
  metin: string;
  /** Bu halkanın özeti: önceki halkanın özeti ve yukarıdakilerin hepsi. */
  halka: string;
}
export interface KanitDosyasi {
  bicim: 'dunya-atlasi-yazarlik-kaniti'; surum: 1;
  olusturma: string;
  eser: { kod: string; ad: string };
  yazar: string;
  sahneler: Record<string, string>;
  halkalar: Halka[];
  /** Zincirin son halkasının özeti (sertifikada yazan). */
  son: string;
  /** Eserin bugünkü metni: sahneler okuma sırasıyla birleştirilmiş metnin özeti ve kelime sayısı. */
  bugun: { metin: string; kelime: number };
}
export const KANIT_BICIMI = 'dunya-atlasi-yazarlik-kaniti';
/** Zincirin ilk halkasından önceki "önceki özet". */
export const BASLANGIC = '0'.repeat(64);

export async function sha256(metin: string): Promise<string> {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(metin)));
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

/** Halkanın özetlenen biçimi; alan sırası sabittir. */
const halkaMetni = (onceki: string, h: Omit<Halka, 'halka'>) => [onceki, h.sira, h.islem, h.zaman, h.cihaz, h.sahne, h.tur, h.kelime, h.metin].join('|');

export async function zincirKur(l: Omit<Halka, 'halka' | 'sira'>[]): Promise<Halka[]> {
  const z: Halka[] = [];
  let onceki = BASLANGIC;
  for (const [i, x] of l.entries()) {
    const h = { ...x, sira: i + 1 };
    onceki = await sha256(halkaMetni(onceki, h));
    z.push({ ...h, halka: onceki });
  }
  return z;
}

/** Zincirin kendi içinde tutarlı olup olmadığı: bozulan ilk halkanın sırası, sağlamsa null. */
export async function zincirBozuklugu(d: Pick<KanitDosyasi, 'halkalar' | 'son'>): Promise<number | null> {
  let onceki = BASLANGIC;
  for (const [i, h] of d.halkalar.entries()) {
    if (h.sira !== i + 1 || (i && h.zaman < d.halkalar[i - 1].zaman)) return i + 1;
    if (await sha256(halkaMetni(onceki, h)) !== h.halka) return h.sira;
    onceki = h.halka;
  }
  return onceki === (d.son || BASLANGIC) ? null : d.halkalar.length || 1;
}

/** Gelen dosyanın biçimi doğru mu (alan türleri); değilse açıklama. */
export function dosyaDenetle(v: unknown): string | null {
  const d = v as Partial<KanitDosyasi> | null;
  if (!d || typeof d !== 'object' || d.bicim !== KANIT_BICIMI) return 'Bu dosya bir yazarlık kanıtı dosyası değil.';
  if (d.surum !== 1) return 'Bu kanıt dosyası programın daha yeni bir sürümüyle yapılmış.';
  if (!Array.isArray(d.halkalar) || typeof d.son !== 'string' || !d.eser || typeof d.eser.kod !== 'string' || typeof d.eser.ad !== 'string'
    || typeof d.olusturma !== 'string' || !Number.isFinite(Date.parse(d.olusturma))) return 'Kanıt dosyası eksik ya da bozuk.';
  const hex = (x: unknown) => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x);
  if (!d.halkalar.every((h) => h && typeof h.sira === 'number' && typeof h.islem === 'string' && typeof h.zaman === 'number' && typeof h.cihaz === 'string'
    && typeof h.sahne === 'string' && typeof h.tur === 'string' && typeof h.kelime === 'number' && hex(h.metin) && hex(h.halka))) return 'Kanıt dosyası eksik ya da bozuk.';
  return null;
}

/** Özet bilgileri (sertifika ve ekran için). */
export function kanitOzeti(d: KanitDosyasi) {
  const h = d.halkalar, iki = (n: number) => String(n).padStart(2, '0');
  const gun = (t: number) => { const x = new Date(t); return `${x.getFullYear()}-${iki(x.getMonth() + 1)}-${iki(x.getDate())}`; };
  const aylar = new Map<string, { kayit: number; gunler: Set<string> }>();
  for (const x of h) {
    const g = gun(x.zaman), a = g.slice(0, 7);
    const k = aylar.get(a) ?? { kayit: 0, gunler: new Set() };
    k.kayit++; k.gunler.add(g); aylar.set(a, k);
  }
  return {
    kayit: h.length, yazma: h.filter((x) => x.tur === 'yazma').length,
    ilk: h[0]?.zaman ?? null, son: h.at(-1)?.zaman ?? null,
    gun: new Set(h.map((x) => gun(x.zaman))).size, cihaz: new Set(h.map((x) => x.cihaz)).size, sahne: new Set(h.map((x) => x.sahne)).size,
    aylar: [...aylar].map(([ay, k]) => ({ ay, kayit: k.kayit, gun: k.gunler.size })),
  };
}

/** Özeti okunur gruplara böler: "3f2a 9c01 …". */
export const ozetGruplari = (s: string, n = 4) => s.match(new RegExp(`.{1,${n}}`, 'g'))?.join(' ') ?? '';
