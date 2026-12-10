// 3B dünya haritasının yükselti ızgarası için cihaz içi önbellek (§8.8).
// Arazi işlemlerden türetilir; bu önbellek yalnız bu cihazda hız içindir, eşitlenmez.
// IndexedDB yoksa ya da hata verirse sessizce önbelleksiz çalışır.
import type { Arazi, AraziIslemi, UretimAyari } from '../../alan/dunya3b/arazi';
import { bolgeGirdileri, type Bolge, type BolgeGeneli } from '../../alan/dunya3b/bolge';
import type { Sekil } from '../../alan/dunya3b/sekil';

export const ONBELLEK_VT = 'dunya3b-onbellek';
/** Arazi ya da bölge hesabı değişirse artar. */
const ONBELLEK_SURUM = 1;
const META_DEPO = 'meta';
const VERI_DEPO = 'veri';
/** Varsayılan toplam önbellek sınırı: 512 MB. */
export const VARSAYILAN_SINIR_BAYT = 512 * 1024 * 1024;

export interface OnbellekGirdisi {
  dunyaId: string;
  sekil: Sekil;
  uretim: UretimAyari | null;
  islemler: AraziIslemi[];
  /** İşlemlerin kayıt kimlikleri (sırayla). */
  islemKodlari?: string[];
}

export interface BolgeOnbellekGirdisi {
  dunyaId: string;
  bolgeKodu: string;
  sekil: Sekil;
  uretim: UretimAyari | null;
  bolge: Bolge;
  /** İşlemleri uygulanmış genel arazi (`bolgeGeneli`). */
  genel: BolgeGeneli;
}

export interface OnbellekMetasi {
  anahtar: string;
  dunyaId: string;
  ozet: string;
  boyut: number;
  sonErisim: number;
}

export interface OnbellekVerisi {
  anahtar: string;
  sekil: Sekil;
  en: number;
  boy: number;
  h: Float32Array;
  su: Uint8Array;
  suSeviyesi: Float32Array;
  nehirler: [number, number][][];
  pencere?: Arazi['pencere'];
}

/** Testlerde IndexedDB olmadan sınanabilmesi için soyut depo arayüzü. */
export interface OnbellekDeposu {
  oku(anahtar: string): Promise<OnbellekVerisi | null>;
  erisimGuncelle(anahtar: string, zaman: number): Promise<void>;
  yaz(meta: OnbellekMetasi, veri: OnbellekVerisi): Promise<void>;
  sil(anahtarlar: string[]): Promise<void>;
  metaListele(): Promise<OnbellekMetasi[]>;
}

/** Nesne anahtarlarını sıralayarak kararlı JSON metni üretir. */
function kararliJson(d: unknown): string {
  if (d === null || typeof d !== 'object') return JSON.stringify(d);
  if (Array.isArray(d)) return '[' + d.map(kararliJson).join(',') + ']';
  const anahtarlar = Object.keys(d as Record<string, unknown>).sort();
  return '{' + anahtarlar.map((k) => JSON.stringify(k) + ':' + kararliJson((d as Record<string, unknown>)[k])).join(',') + '}';
}

async function ozetle(veri: string | Uint8Array<ArrayBuffer>): Promise<string> {
  const bayt = typeof veri === 'string' ? new TextEncoder().encode(veri) : veri;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const ham = await crypto.subtle.digest('SHA-256', bayt);
      return Array.from(new Uint8Array(ham), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch { /* güvenli bağlam yoksa yedek karma */ }
  }
  let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
  for (let i = 0; i < bayt.length; i++) {
    h1 = Math.imul(h1 ^ bayt[i], 0x01000193);
    h2 = Math.imul(h2 ^ bayt[i] ^ (i & 255), 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

/** Şekil, üretim ayarları ve işlemlerin sırası + kimliklerinden kararlı özet üretir. */
export async function araziOzeti(girdi: Omit<OnbellekGirdisi, 'dunyaId'>): Promise<string> {
  const metin = kararliJson([ONBELLEK_SURUM, girdi.sekil, girdi.uretim, girdi.islemKodlari ?? null, girdi.islemler]);
  return ozetle(metin);
}

/** Önbellek anahtarı: dünya kimliği + işlem özeti. */
export async function onbellekAnahtari(girdi: OnbellekGirdisi): Promise<{ anahtar: string; ozet: string }> {
  const ozet = await araziOzeti(girdi);
  return { anahtar: `${girdi.dunyaId}:${ozet}`, ozet };
}

/**
 * Bölge anahtarı: dünya + bölge kodu + (genel arazinin bölgenin altındaki parçasının özeti + bölgeye değen işlemler).
 * Bölgeyi değiştirmeyen işlem kaydı eskitmez.
 */
export async function bolgeAnahtari(girdi: BolgeOnbellekGirdisi): Promise<{ grup: string; anahtar: string; ozet: string }> {
  const { olcu, diziler, islemler, nehirler } = bolgeGirdileri(girdi.genel, girdi.bolge);
  const parcalar: string[] = [];
  for (const d of diziler) parcalar.push(await ozetle(new Uint8Array(d.buffer as ArrayBuffer, d.byteOffset, d.byteLength)));
  const ozet = await ozetle(kararliJson([ONBELLEK_SURUM, 'bolge', girdi.sekil, girdi.uretim, girdi.bolge.adim, olcu, parcalar, islemler, nehirler]));
  const grup = `${girdi.dunyaId}/bolge/${girdi.bolgeKodu}`;
  return { grup, anahtar: `${grup}:${ozet}`, ozet };
}

export function araziBoyutu(a: Pick<Arazi, 'h' | 'su' | 'suSeviyesi'>): number {
  return a.h.byteLength + a.su.byteLength + a.suSeviyesi.byteLength;
}

function istekSozu<T>(istek: IDBRequest<T>): Promise<T> {
  return new Promise((tamam, hata) => {
    istek.onsuccess = () => tamam(istek.result);
    istek.onerror = () => hata(istek.error);
  });
}

function islemSozu(tx: IDBTransaction): Promise<void> {
  return new Promise((tamam, hata) => {
    tx.oncomplete = () => tamam();
    tx.onerror = () => hata(tx.error);
    tx.onabort = () => hata(tx.error ?? new Error('İptal edildi'));
  });
}

/** Tarayıcı ve Web Worker için IndexedDB tabanlı depo ("dunya3b-onbellek"). */
export class IndexedDbDeposu implements OnbellekDeposu {
  private vtSozu: Promise<IDBDatabase | null> | null = null;
  private readonly ad: string;

  constructor(ad = ONBELLEK_VT) { this.ad = ad; }

  private ac(): Promise<IDBDatabase | null> {
    if (this.vtSozu) return this.vtSozu;
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    this.vtSozu = new Promise<IDBDatabase | null>((tamam) => {
      try {
        const acma = indexedDB.open(this.ad, ONBELLEK_SURUM);
        acma.onupgradeneeded = () => {
          const vt = acma.result;
          if (!vt.objectStoreNames.contains(META_DEPO)) vt.createObjectStore(META_DEPO, { keyPath: 'anahtar' });
          if (!vt.objectStoreNames.contains(VERI_DEPO)) vt.createObjectStore(VERI_DEPO, { keyPath: 'anahtar' });
        };
        acma.onsuccess = () => tamam(acma.result);
        acma.onerror = () => { this.vtSozu = null; tamam(null); };
        acma.onblocked = () => { this.vtSozu = null; tamam(null); };
      } catch {
        this.vtSozu = null;
        tamam(null);
      }
    });
    return this.vtSozu;
  }

  async oku(anahtar: string): Promise<OnbellekVerisi | null> {
    const vt = await this.ac();
    if (!vt) return null;
    const tx = vt.transaction(VERI_DEPO, 'readonly');
    const sonuc = await istekSozu<OnbellekVerisi | undefined>(tx.objectStore(VERI_DEPO).get(anahtar));
    return sonuc ?? null;
  }

  async erisimGuncelle(anahtar: string, zaman: number): Promise<void> {
    const vt = await this.ac();
    if (!vt) return;
    const tx = vt.transaction(META_DEPO, 'readwrite');
    const depo = tx.objectStore(META_DEPO);
    const meta = await istekSozu<OnbellekMetasi | undefined>(depo.get(anahtar));
    if (meta) { meta.sonErisim = zaman; depo.put(meta); }
    await islemSozu(tx);
  }

  async yaz(meta: OnbellekMetasi, veri: OnbellekVerisi): Promise<void> {
    const vt = await this.ac();
    if (!vt) return;
    const tx = vt.transaction([META_DEPO, VERI_DEPO], 'readwrite');
    tx.objectStore(META_DEPO).put(meta);
    tx.objectStore(VERI_DEPO).put(veri);
    await islemSozu(tx);
  }

  async sil(anahtarlar: string[]): Promise<void> {
    if (anahtarlar.length === 0) return;
    const vt = await this.ac();
    if (!vt) return;
    const tx = vt.transaction([META_DEPO, VERI_DEPO], 'readwrite');
    const m = tx.objectStore(META_DEPO);
    const v = tx.objectStore(VERI_DEPO);
    for (const k of anahtarlar) { m.delete(k); v.delete(k); }
    await islemSozu(tx);
  }

  async metaListele(): Promise<OnbellekMetasi[]> {
    const vt = await this.ac();
    if (!vt) return [];
    const tx = vt.transaction(META_DEPO, 'readonly');
    return istekSozu<OnbellekMetasi[]>(tx.objectStore(META_DEPO).getAll());
  }
}

export interface OnbellekSecenekleri {
  depo?: OnbellekDeposu;
  sinirBayt?: number;
  simdi?: () => number;
}

/**
 * 3B arazi önbelleği:
 * - Anahtar = dünya kimliği + (şekil, üretim ayarları, işlem sırası ve kimlikleri) özeti
 * - Dünya başına en çok 1 genel kayıt, bölge başına en çok 1 bölge kaydı (değişince eskisi silinir)
 * - Toplam boyut sınırı aşılırsa en eski erişilen kayıtlar silinir
 * - Depo yoksa ya da hata verirse sessizce önbelleksiz çalışır
 */
export class AraziOnbellegi {
  private readonly depo: OnbellekDeposu;
  private readonly sinirBayt: number;
  private readonly simdi: () => number;

  constructor(secenek: OnbellekSecenekleri = {}) {
    this.depo = secenek.depo ?? new IndexedDbDeposu();
    this.sinirBayt = secenek.sinirBayt ?? VARSAYILAN_SINIR_BAYT;
    this.simdi = secenek.simdi ?? (() => Date.now());
  }

  async al(girdi: OnbellekGirdisi): Promise<Arazi | null> {
    if (!girdi.dunyaId) return null;
    try {
      return await this.oku((await onbellekAnahtari(girdi)).anahtar);
    } catch {
      return null;
    }
  }

  /** Kayıtlı bölge; nehir yolları bütün dünyaya ait olduğundan şimdiki genel araziden alınır. */
  async bolgeAl(girdi: BolgeOnbellekGirdisi): Promise<Arazi | null> {
    if (!girdi.dunyaId) return null;
    try {
      const a = await this.oku((await bolgeAnahtari(girdi)).anahtar);
      return a && { ...a, nehirler: girdi.genel.genel.nehirler };
    } catch {
      return null;
    }
  }

  async bolgeKaydet(girdi: BolgeOnbellekGirdisi, bolge: Arazi): Promise<void> {
    if (!girdi.dunyaId) return;
    try {
      const { grup, anahtar, ozet } = await bolgeAnahtari(girdi);
      await this.yaz(grup, anahtar, ozet, bolge);
    } catch { /* sessiz */ }
  }

  private async oku(anahtar: string): Promise<Arazi | null> {
    const veri = await this.depo.oku(anahtar);
    if (!veri) return null;
    const hucre = veri.en * veri.boy;
    if (hucre <= 0 || !(veri.h instanceof Float32Array) || veri.h.length !== hucre) return null;
    if (!(veri.su instanceof Uint8Array) || veri.su.length !== hucre) return null;
    if (!(veri.suSeviyesi instanceof Float32Array) || veri.suSeviyesi.length !== hucre) return null;
    try { await this.depo.erisimGuncelle(anahtar, this.simdi()); } catch { /* sessiz */ }
    return {
      sekil: veri.sekil,
      en: veri.en,
      boy: veri.boy,
      h: veri.h,
      su: veri.su,
      suSeviyesi: veri.suSeviyesi,
      nehirler: veri.nehirler,
      ...(veri.pencere && { pencere: veri.pencere }),
    };
  }

  async kaydet(girdi: OnbellekGirdisi, arazi: Arazi): Promise<void> {
    if (!girdi.dunyaId) return;
    try {
      const { anahtar, ozet } = await onbellekAnahtari(girdi);
      await this.yaz(girdi.dunyaId, anahtar, ozet, arazi);
    } catch {
      // Depo hatası ya da kota aşımı: sessizce önbelleksiz sürdür.
    }
  }

  /** `grup` başına en çok bir kayıt; toplam boyut sınırı bütün kayıtlarda ortaktır. */
  private async yaz(grup: string, anahtar: string, ozet: string, arazi: Arazi): Promise<void> {
    const boyut = araziBoyutu(arazi);
    const tumu = await this.depo.metaListele();

    // Aynı grubun (dünya ya da bölge) eski kayıtlarını sil.
    const silinecek: string[] = [];
    const kalan: OnbellekMetasi[] = [];
    for (const m of tumu) {
      if (m.dunyaId === grup && m.anahtar !== anahtar) silinecek.push(m.anahtar);
      else if (m.anahtar !== anahtar) kalan.push(m);
    }

    // Tek kayıt sınırdan büyükse yalnız eski kaydı temizle ve yazma.
    if (boyut > this.sinirBayt) {
      if (silinecek.length > 0) await this.depo.sil(silinecek);
      return;
    }

    // Toplam boyut sınırı aşılırsa en eski kayıtları sil.
    kalan.sort((a, b) => a.sonErisim - b.sonErisim);
    let toplam = kalan.reduce((t, m) => t + m.boyut, 0);
    for (const m of kalan) {
      if (toplam + boyut <= this.sinirBayt) break;
      silinecek.push(m.anahtar);
      toplam -= m.boyut;
    }

    if (silinecek.length > 0) await this.depo.sil(silinecek);

    const meta: OnbellekMetasi = { anahtar, dunyaId: grup, ozet, boyut, sonErisim: this.simdi() };
    const veri: OnbellekVerisi = {
      anahtar,
      sekil: arazi.sekil,
      en: arazi.en,
      boy: arazi.boy,
      h: arazi.h,
      su: arazi.su,
      suSeviyesi: arazi.suSeviyesi,
      nehirler: arazi.nehirler,
      ...(arazi.pencere && { pencere: arazi.pencere }),
    };
    await this.depo.yaz(meta, veri);
  }
}

/** Önce önbelleğe bakar; varsa hesabı atlar, yoksa kurar ve önbelleğe yazar. */
export async function araziAlVeyaKur(
  onbellek: AraziOnbellegi,
  girdi: OnbellekGirdisi,
  kur: () => Promise<Arazi> | Arazi,
): Promise<{ arazi: Arazi; onbellekten: boolean }> {
  const hazir = await onbellek.al(girdi);
  if (hazir) return { arazi: hazir, onbellekten: true };
  const arazi = await kur();
  await onbellek.kaydet(girdi, arazi);
  return { arazi, onbellekten: false };
}

/** Bölge için `araziAlVeyaKur`; `kur` hesap bırakılırsa null döner ve bir şey yazılmaz. */
export async function bolgeAlVeyaKur(
  onbellek: AraziOnbellegi,
  girdi: BolgeOnbellekGirdisi,
  kur: () => Promise<Arazi | null> | Arazi,
): Promise<{ arazi: Arazi | null; onbellekten: boolean }> {
  const hazir = await onbellek.bolgeAl(girdi);
  if (hazir) return { arazi: hazir, onbellekten: true };
  const arazi = await kur();
  if (arazi) await onbellek.bolgeKaydet(girdi, arazi);
  return { arazi, onbellekten: false };
}
