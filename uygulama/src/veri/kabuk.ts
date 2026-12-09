// Windows uygulamasının kabuğu (Tauri, src-tauri/). Tarayıcıda yoktur. Kabuğun istekleri yalnızca sayfadan çağrılabilir;
// veri bölümü (çalışan) bu bilgisayardaki yedek klasörüne istemci üzerinden ulaşır (K31).
type Kabuk = {
  invoke<T>(komut: string, arg?: unknown, secenek?: { headers?: Record<string, string> }): Promise<T>;
  transformCallback?: (cb: (e: unknown) => void, once?: boolean) => number;
  unregisterCallback?: (id: number) => void;
};
export const kabuk = (): Kabuk | undefined => (globalThis as { window?: { __TAURI_INTERNALS__?: Kabuk } }).window?.__TAURI_INTERNALS__;

/** Android SAF günlük yedek köprüsü (MainActivity.kt `@JavascriptInterface` `DunyaYedek`). Windows'ta yoktur. */
export interface AndroidYedekKoprusu {
  durum(): string;
  klasorSec(): string;
  listele(alt: string): string;
  okuBasla(alt: string, ad: string): string;
  okuParca(islem: number, uzunluk: number): string;
  okuBitir(islem: number): string;
  yazBasla(alt: string, ad: string): string;
  yazParca(islem: number, veriB64: string): string;
  yazBitir(islem: number): string;
  yazIptal(islem: number): string;
  sil(alt: string, ad: string): string;
}

export type AndroidYedekDurumu =
  | { durum: 'secilmedi' }
  | { durum: 'hazir'; ad: string }
  | { durum: 'izin_yok'; sonAd?: string };

export const YEDEK_IZIN_YOK_ILETISI = 'Yedek klasörüne erişim yok — yeniden seçin.';
const ANDROID_PARCA_BOYU = 384 * 1024;

export const androidYedek = (): AndroidYedekKoprusu | undefined =>
  (globalThis as { window?: { DunyaYedek?: AndroidYedekKoprusu } }).window?.DunyaYedek;

function base64Kodla(veri: Uint8Array): string {
  let s = '';
  const adim = 0x8000;
  for (let i = 0; i < veri.length; i += adim) {
    s += String.fromCharCode(...veri.subarray(i, Math.min(i + adim, veri.length)));
  }
  return btoa(s);
}

function base64Coz(metin: string): Uint8Array {
  if (!metin) return new Uint8Array(0);
  const ikili = atob(metin);
  const cikis = new Uint8Array(ikili.length);
  for (let i = 0; i < ikili.length; i++) cikis[i] = ikili.charCodeAt(i);
  return cikis;
}

function androidYanit<T extends Record<string, unknown>>(ham: string, yedekMesaj: string): T {
  let j: Record<string, unknown>;
  try { j = JSON.parse(ham) as Record<string, unknown>; } catch { throw new Error(yedekMesaj); }
  if (j.ok === false) {
    if (j.kod === 'IZIN_YOK') throw new Error(YEDEK_IZIN_YOK_ILETISI);
    throw new Error(typeof j.mesaj === 'string' && j.mesaj ? j.mesaj : yedekMesaj);
  }
  return j as T;
}

function androidKlasorIstegi(a: AndroidYedekKoprusu, komut: string, alt: string, ad: string, veri?: Uint8Array): unknown {
  if (komut === 'yerel_yedek_listele') {
    const r = androidYanit<{ dosyalar?: { ad: string; boy: number }[] }>(a.listele(alt), 'Yedek klasörü listelenemedi.');
    return Array.isArray(r.dosyalar) ? r.dosyalar : [];
  }
  if (komut === 'yerel_yedek_sil') {
    androidYanit(a.sil(alt, ad), 'Yedek dosyası silinemedi.');
    return null;
  }
  if (komut === 'yerel_yedek_oku') {
    const bas = androidYanit<{ islem: number }>(a.okuBasla(alt, ad), 'Yedek dosyası okunamadı.');
    const parcalar: Uint8Array[] = [];
    let toplam = 0;
    try {
      while (true) {
        const p = androidYanit<{ veri?: string; bitti?: boolean }>(a.okuParca(bas.islem, ANDROID_PARCA_BOYU), 'Yedek dosyası okunamadı.');
        if (p.veri) {
          const b = base64Coz(p.veri);
          parcalar.push(b);
          toplam += b.byteLength;
        }
        if (p.bitti) break;
      }
    } finally {
      try { a.okuBitir(bas.islem); } catch { /* yoksay */ }
    }
    const sonuc = new Uint8Array(toplam);
    let yer = 0;
    for (const p of parcalar) { sonuc.set(p, yer); yer += p.byteLength; }
    return sonuc;
  }
  if (komut === 'yerel_yedek_yaz') {
    const icerik = veri ?? new Uint8Array(0);
    const bas = androidYanit<{ islem: number }>(a.yazBasla(alt, ad), 'Yedek dosyası yazılamadı.');
    try {
      for (let i = 0; i < icerik.byteLength; i += ANDROID_PARCA_BOYU) {
        const dilim = icerik.subarray(i, Math.min(i + ANDROID_PARCA_BOYU, icerik.byteLength));
        androidYanit(a.yazParca(bas.islem, base64Kodla(dilim)), 'Yedek dosyasına yazılamadı.');
      }
      androidYanit(a.yazBitir(bas.islem), 'Yedek dosyası tamamlanamadı.');
      return null;
    } catch (e) {
      try { a.yazIptal(bas.islem); } catch { /* yoksay */ }
      throw e;
    }
  }
  throw new Error('Bilinmeyen istek.');
}

/** Android SAF yedek klasörü durumu; Windows'ta ve tarayıcıda null. */
export function yedekKlasoruDurumu(): AndroidYedekDurumu | null {
  const a = androidYedek();
  if (!a) return null;
  try {
    const j = JSON.parse(a.durum()) as Record<string, unknown>;
    if (j.durum === 'hazir' && typeof j.ad === 'string') return { durum: 'hazir', ad: j.ad };
    if (j.durum === 'izin_yok') return { durum: 'izin_yok', ...(typeof j.sonAd === 'string' ? { sonAd: j.sonAd } : {}) };
    return { durum: 'secilmedi' };
  } catch {
    return { durum: 'secilmedi' };
  }
}

/** Android SAF klasör seçiciyi açar ve kullanıcı seçimini ya da iptalini bekler. */
export function yedekKlasoruSec(): Promise<{ durum: 'hazir'; ad: string } | { iptal: true }> {
  const a = androidYedek();
  if (!a) return Promise.reject(new Error('Klasör seçici yalnız tablet uygulamasında kullanılır.'));
  return new Promise((ok, no) => {
    const w = globalThis.window;
    const dinle = (e: Event) => {
      w.removeEventListener('dunya-yedek-secildi', dinle);
      const d = (e as CustomEvent<Record<string, unknown>>).detail ?? {};
      if (d.iptal) { ok({ iptal: true }); return; }
      if (d.durum === 'hazir' && typeof d.ad === 'string') { ok({ durum: 'hazir', ad: d.ad }); return; }
      no(new Error(typeof d.hata === 'string' && d.hata ? d.hata : 'Klasör seçilemedi.'));
    };
    w.addEventListener('dunya-yedek-secildi', dinle);
    try {
      a.klasorSec();
    } catch (e) {
      w.removeEventListener('dunya-yedek-secildi', dinle);
      no(new Error(hataMetni(e, 'Klasör seçici açılamadı.')));
    }
  });
}

/** Kabuktan (`app.emit`) gelen olayı dinler; tarayıcıda ya da olay desteği olmayan kabukta boş işlev döner. */
export function kabukDinle<T>(olay: string, islem: (veri: T) => void): () => void {
  const k = kabuk();
  if (!k?.transformCallback) return () => {};
  let kapali = false;
  let olayNo: number | null = null;
  const cbNo = k.transformCallback((e) => {
    if (kapali) return;
    const veri = e && typeof e === 'object' && 'payload' in e ? (e as { payload: T }).payload : (e as T);
    islem(veri);
  });
  void k.invoke<number>('plugin:event|listen', { event: olay, target: { kind: 'Any' }, handler: cbNo })
    .then((no) => {
      if (kapali) {
        void k.invoke('plugin:event|unlisten', { event: olay, eventId: no }).catch(() => {});
        k.unregisterCallback?.(cbNo);
      } else {
        olayNo = no;
      }
    })
    .catch(() => { k.unregisterCallback?.(cbNo); });
  return () => {
    kapali = true;
    if (olayNo !== null) {
      void k.invoke('plugin:event|unlisten', { event: olay, eventId: olayNo }).catch(() => {});
      k.unregisterCallback?.(cbNo);
    }
  };
}

/** Windows uygulamasında kapat düğmesine basılınca kabuğun sayfaya gönderdiği olay (K38). */
export const KAPANIS_OLAYI = 'dunya-atlasi:kapanis';

/** Sayfa işini bitirdi; kabuk pencereyi kapatır. */
export async function pencereyiKapat(): Promise<void> {
  await kabuk()?.invoke('pencereyi_kapat').catch(() => {});
}

/** Çalışanın isteyebildiği klasör istekleri; başkası iletilmez. */
const KLASOR_ISTEKLERI = new Set(['yerel_yedek_listele', 'yerel_yedek_oku', 'yerel_yedek_yaz', 'yerel_yedek_sil']);

const hataMetni = (e: unknown, yedek: string) => (typeof e === 'string' ? e : e instanceof Error ? e.message : yedek);

/** Kabuk baytları doğrudan (ArrayBuffer) ya da yedek yolda sayı dizisi olarak döndürür. */
function baytlar(r: unknown): Uint8Array {
  if (r instanceof ArrayBuffer) return new Uint8Array(r);
  if (ArrayBuffer.isView(r)) return new Uint8Array(r.buffer, r.byteOffset, r.byteLength);
  if (Array.isArray(r)) return Uint8Array.from(r as number[]);
  throw new Error('Yedek dosyası okunamadı.');
}

/** Çalışandan gelen bir klasör isteğini kabuğa iletir. */
export async function klasorIstegi(komut: string, arg: { alt?: unknown; ad?: unknown } | undefined, veri?: Uint8Array): Promise<unknown> {
  const ay = androidYedek();
  if (ay) {
    if (!KLASOR_ISTEKLERI.has(komut)) throw new Error('Bilinmeyen istek.');
    const alt = typeof arg?.alt === 'string' ? arg.alt : '';
    const ad = typeof arg?.ad === 'string' ? arg.ad : '';
    return androidKlasorIstegi(ay, komut, alt, ad, veri);
  }
  const k = kabuk();
  if (!k) throw new Error('Bu bilgisayardaki yedek klasörüne yalnız Windows uygulaması ulaşabilir.');
  if (!KLASOR_ISTEKLERI.has(komut)) throw new Error('Bilinmeyen istek.');
  const alt = typeof arg?.alt === 'string' ? arg.alt : '';
  const ad = typeof arg?.ad === 'string' ? arg.ad : '';
  try {
    if (komut === 'yerel_yedek_yaz') {
      // Baytlar isteğin gövdesinde, yer ve ad başlıkta (Türkçe harfler için yüzde kodlu).
      await k.invoke(komut, veri ?? new Uint8Array(), { headers: { alt: encodeURIComponent(alt), ad: encodeURIComponent(ad) } });
      return null;
    }
    const r = await k.invoke<unknown>(komut, komut === 'yerel_yedek_listele' ? { alt } : { alt, ad });
    return komut === 'yerel_yedek_oku' ? baytlar(r) : r;
  } catch (e) { throw new Error(hataMetni(e, 'Yedek klasörüne ulaşılamadı.')); }
}

/** Windows uygulamasındaysa yedek klasörünün yeri; tarayıcıda ya da bu isteği bilmeyen eski kabukta null. */
export async function yedekKlasoruYeri(): Promise<string | null> {
  if (androidYedek()) {
    const d = yedekKlasoruDurumu();
    return d?.durum === 'hazir' ? d.ad : null;
  }
  const k = kabuk();
  if (!k) return null;
  try { return await k.invoke<string>('yerel_yedek_yeri'); } catch { return null; }
}

/** Yedek klasörünü Dosya Gezgini'nde açar. */
export async function yedekKlasorunuAc(): Promise<void> {
  const k = kabuk();
  if (!k) throw new Error('Klasör yalnız Windows uygulamasında açılabilir.');
  try { await k.invoke('yerel_yedek_klasoru_ac'); } catch (e) { throw new Error(hataMetni(e, 'Klasör açılamadı.')); }
}
