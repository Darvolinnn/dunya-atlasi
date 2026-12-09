// Eserin biçimden bağımsız okuma düzeni (§10.11): PDF ve Word (.docx) çıktıları bundan yazılır. Bağlantılar okura
// düz metin olarak görünür; vurgu ve kalın korunur.
import type { Node as PmNode } from 'prosemirror-model';

/** `dipnot`: bu parçanın ardına not numarası gelir; değer notun metnidir (K46). */
export interface Parca { metin: string; kalin?: boolean; egik?: boolean; dipnot?: string }
/** Paragraf, metnin içindeki başlık ya da alıntı paragrafı. */
export interface Blok { tur: 'paragraf' | 'baslik' | 'alinti'; parcalar: Parca[] }
export interface KitapSahnesi { baslik: string | null; bloklar: Blok[]; /** İçindekiler için sahnenin adı. */ ad?: string }
export interface KitapBolumu { baslik: string; sahneler: KitapSahnesi[]; /** "Birinci Bölüm" (bölüm numarası yazıyla seçiliyse). */ numara?: string;
  /** Bölüm kaydının kodu ("Giriş"te yok). */ kod?: string; /** Bölümden önce tam sayfa görsel (K46). */ gorsel?: KitapGorseli | null }
export interface Kitap { ad: string; bolumler: KitapBolumu[]; gorunum?: KitapGorunumu; kapak?: KitapGorseli | null; ekler?: KitapEki[] }

/** Kitap görünümü (K38, §10.11): PDF, Word ve EPUB aynı ayarları kullanır; eser başına saklanır. */
export type SahneAyraci = 'yildizlar' | 'uc-yildiz' | 'sus' | 'bos';
export type IcindekilerDerinligi = 'bolumler' | 'sahneler' | 'yok';
export interface KitapGorunumu {
  /** Kapak görselinin içerik adı; yoksa sade kapak. */
  kapak: string | null;
  basHarf: boolean; sus: boolean; bolumYaziyla: boolean;
  ayrac: SahneAyraci; icindekiler: IcindekilerDerinligi;
  kisiler: boolean; terimler: boolean; takvim: boolean;
  /** Notlar sayfa altında mı (dipnot), kitabın sonunda mı (son not) çıkar (K46). */
  notlar: NotYeri;
  /** Bölüm başlığının sayfadaki yeri (K46). */
  baslikYeri: BaslikYeri;
  /** Bölümden önce tam sayfa görsel: bölüm kodu → görselin içerik adı (K46). */
  bolumGorselleri: Record<string, string>;
  /** Kitabın sonuna konacak haritanın kodu. */
  harita: string | null;
  /** Kapakta, başlık sayfasında ve kitap bilgisinde yazar adı (K46). */
  yazar: string;
  /** Görsellerin alternatif metni: görselin içerik adı → metin (K46). Boşsa kapakta eser adı, haritada harita adı kullanılır; bölüm görseli süs sayılır. */
  altMetinler: Record<string, string>;
  /** Künye (telif) sayfası: başlık sayfasının ardında (K46). Hepsi boşsa sayfa çıkmaz. */
  kunye: Kunye;
  /** Kitabın sonunda "Yazar Hakkında" sayfası (K46); boşsa çıkmaz. */
  yazarHakkinda: string;
  /** Basılı kitabın kapak açılımı (K46): arka kapak yazısı, arka kapak ve sırt rengi, kâğıt türü. */
  arkaKapak: string;
  kapakRengi: string;
  kagit: KagitTuru;
  /** Basılı kitap modeli (K46): cilt, yaldız, kurdele ayraç, kutu. Modelde görünür, kapak açılımında yazılır. */
  ozelBaski: OzelBaski;
  /** Kitabın son sayfasında QR kod (K46): adres boşsa sayfa çıkmaz. */
  qr: { adres: string; aciklama: string };
}
export interface OzelBaski { cilt: 'karton' | 'sert'; yaldiz: boolean; kurdele: boolean; kutu: boolean }
export interface Kunye { yayinevi: string; isbn: string; baski: string; telif: string }
export type KagitTuru = 'kitap-60' | 'hamur-70' | 'hamur-80' | 'kuse-90';
/** Kâğıt türleri ve bir yaprağın (iki sayfa) yaklaşık kalınlığı, mm. Matbaanın verdiği ölçü esastır. */
export const KAGITLAR: [KagitTuru, string, number][] = [
  ['kitap-60', 'Kitap kâğıdı 60 g (krem, kabarık)', 0.1], ['hamur-70', '2. hamur 70 g', 0.085], ['hamur-80', '1. hamur 80 g', 0.1], ['kuse-90', 'Kuşe 90 g', 0.075],
];
/** Kapağın sırta eklediği pay (iki kapak), mm: karton kapak ve sert cilt mukavvası. */
export const KAPAK_KARTONU = 0.6, SERT_CILT = 4;
/** Sırt kalınlığı (mm): yaprak sayısı × kâğıt kalınlığı + kapak payı. */
export function sirtKalinligi(sayfa: number, kagit: KagitTuru, cilt: OzelBaski['cilt'] = 'karton'): number {
  const k = KAGITLAR.find((x) => x[0] === kagit)?.[2] ?? 0.1;
  return Math.round((Math.ceil(sayfa / 2) * k + (cilt === 'sert' ? SERT_CILT : KAPAK_KARTONU)) * 10) / 10;
}
/** Matbaada sayfa sayısı çift olur; tek sayıda bir boş sayfa eklenir. */
export const baskiSayfaSayisi = (n: number) => n + (n % 2);
const RAKAMLAR = (s: string) => s.replace(/[^0-9Xx]/g, '').toUpperCase();
/** ISBN-10 ya da ISBN-13 denetim basamağıyla doğru mu? Boşsa null. */
export function isbnGecerli(s: string): boolean | null {
  const r = RAKAMLAR(s);
  if (!r) return null;
  if (r.length === 13 && /^\d{13}$/.test(r)) return [...r].reduce((t, c, i) => t + Number(c) * (i % 2 ? 3 : 1), 0) % 10 === 0;
  if (r.length === 10 && /^\d{9}[\dX]$/.test(r)) return [...r].reduce((t, c, i) => t + (c === 'X' ? 10 : Number(c)) * (10 - i), 0) % 11 === 0;
  return false;
}
/** ISBN-13 rakamları (ISBN-10 ise 978 ile çevrilir); geçersizse null. Barkod için. */
export function isbn13(s: string): string | null {
  if (!isbnGecerli(s)) return null;
  const r = RAKAMLAR(s);
  if (r.length === 13) return r;
  const g = '978' + r.slice(0, 9);
  const d = (10 - ([...g].reduce((t, c, i) => t + Number(c) * (i % 2 ? 3 : 1), 0) % 10)) % 10;
  return g + d;
}
/** Künye sayfasının satırları; hiçbiri yoksa boş. */
export function kunyeSatirlari(k: { ad: string; gorunum?: KitapGorunumu }): string[] {
  const g = k.gorunum; if (!g) return [];
  const u = g.kunye;
  if (!u.yayinevi && !u.isbn && !u.baski && !u.telif) return [];
  return [k.ad + (g.yazar ? ` · ${g.yazar}` : ''), u.telif, u.baski, u.yayinevi, u.isbn ? `ISBN ${u.isbn}` : ''].filter(Boolean);
}
const RENK = /^#[0-9a-f]{6}$/;
export type NotYeri = 'dipnot' | 'sonnot';
/** ust: sayfanın üst kısmında (olağan); asagi: sayfanın üçte biri aşağıda, metin altında başlar; ayri: kendi sayfasında ortada, metin sonraki sayfada. */
export type BaslikYeri = 'ust' | 'asagi' | 'ayri';
export const VARSAYILAN_GORUNUM: KitapGorunumu = {
  notlar: 'dipnot', baslikYeri: 'ust', bolumGorselleri: {}, yazar: '', altMetinler: {},
  kunye: { yayinevi: '', isbn: '', baski: '', telif: '' }, yazarHakkinda: '', arkaKapak: '', kapakRengi: '#2f3b4a', kagit: 'kitap-60', ozelBaski: { cilt: 'karton', yaldiz: false, kurdele: false, kutu: false }, qr: { adres: '', aciklama: '' }, kapak: null, basHarf: false, sus: false, bolumYaziyla: false, ayrac: 'uc-yildiz', icindekiler: 'yok', kisiler: false, terimler: false, takvim: false, harita: null,
};
export const AYRAC_METNI: Record<SahneAyraci, string> = { yildizlar: '⁂', 'uc-yildiz': '*   *   *', sus: '❦', bos: '' };
export const SUS = '❦';
export interface KitapGorseli { veri: Uint8Array; tur: 'image/png' | 'image/jpeg' | 'image/gif'; en: number; boy: number; /** Alternatif metin (K46). */ alt?: string }
/** Kitap sonu eki: dizin, sözlük ya da takvim satırları; harita için görsel. */
export interface KitapEki { baslik: string; girdiler: { ad: string; aciklama: string }[]; gorsel?: KitapGorseli | null; not?: string; /** Düz paragraflar ("Yazar Hakkında", K46). */ paragraflar?: string[] }

/** Gelen ayarı doğrular; tanınmayan değerler varsayılana döner. */
export function gorunumDuzelt(v: unknown): KitapGorunumu {
  const x = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const b = (k: keyof KitapGorunumu) => (typeof x[k] === 'boolean' ? x[k] as boolean : VARSAYILAN_GORUNUM[k] as boolean);
  const kod = (k: string) => (typeof x[k] === 'string' && /^[0-9a-z]{1,64}$/.test(x[k] as string) ? x[k] as string : null);
  return {
    kapak: typeof x.kapak === 'string' && /^[0-9a-f]{64}$/.test(x.kapak) ? x.kapak : null,
    basHarf: b('basHarf'), sus: b('sus'), bolumYaziyla: b('bolumYaziyla'),
    ayrac: (['yildizlar', 'uc-yildiz', 'sus', 'bos'] as const).includes(x.ayrac as SahneAyraci) ? x.ayrac as SahneAyraci : VARSAYILAN_GORUNUM.ayrac,
    icindekiler: (['bolumler', 'sahneler', 'yok'] as const).includes(x.icindekiler as IcindekilerDerinligi) ? x.icindekiler as IcindekilerDerinligi : VARSAYILAN_GORUNUM.icindekiler,
    kisiler: b('kisiler'), terimler: b('terimler'), takvim: b('takvim'), harita: kod('harita'),
    notlar: x.notlar === 'sonnot' ? 'sonnot' : 'dipnot',
    baslikYeri: x.baslikYeri === 'asagi' || x.baslikYeri === 'ayri' ? x.baslikYeri : 'ust',
    bolumGorselleri: Object.fromEntries(Object.entries(x.bolumGorselleri && typeof x.bolumGorselleri === 'object' ? x.bolumGorselleri as Record<string, unknown> : {})
      .filter(([k, v]) => /^[0-9a-z]{1,64}$/.test(k) && typeof v === 'string' && /^[0-9a-f]{64}$/.test(v)).slice(0, 500)) as Record<string, string>,
    yazar: typeof x.yazar === 'string' ? x.yazar.replace(/\s+/g, ' ').trim().slice(0, 120) : '',
    altMetinler: Object.fromEntries(Object.entries(x.altMetinler && typeof x.altMetinler === 'object' ? x.altMetinler as Record<string, unknown> : {})
      .filter(([k, v]) => /^[0-9a-f]{64}$/.test(k) && typeof v === 'string' && v.trim())
      .map(([k, v]) => [k, (v as string).replace(/\s+/g, ' ').trim().slice(0, 300)]).slice(0, 500)),
    kunye: (() => {
      const u = (x.kunye && typeof x.kunye === 'object' ? x.kunye : {}) as Record<string, unknown>;
      const t = (v: unknown, n: number) => (typeof v === 'string' ? temizMetin(v).replace(/\s+/g, ' ').trim().slice(0, n) : '');
      return { yayinevi: t(u.yayinevi, 120), isbn: t(u.isbn, 20), baski: t(u.baski, 120), telif: t(u.telif, 300) };
    })(),
    yazarHakkinda: typeof x.yazarHakkinda === 'string' ? temizMetin(x.yazarHakkinda).trim().slice(0, 3000) : '',
    arkaKapak: typeof x.arkaKapak === 'string' ? temizMetin(x.arkaKapak).trim().slice(0, 1500) : '',
    kapakRengi: typeof x.kapakRengi === 'string' && RENK.test(x.kapakRengi) ? x.kapakRengi : VARSAYILAN_GORUNUM.kapakRengi,
    kagit: KAGITLAR.some(([k]) => k === x.kagit) ? x.kagit as KagitTuru : VARSAYILAN_GORUNUM.kagit,
    ozelBaski: (() => {
      const o = (x.ozelBaski && typeof x.ozelBaski === 'object' ? x.ozelBaski : {}) as Record<string, unknown>;
      return { cilt: o.cilt === 'sert' ? 'sert' : 'karton', yaldiz: o.yaldiz === true, kurdele: o.kurdele === true, kutu: o.kutu === true } as OzelBaski;
    })(),
    qr: (() => {
      const q = (x.qr && typeof x.qr === 'object' ? x.qr : {}) as Record<string, unknown>;
      return { adres: typeof q.adres === 'string' ? q.adres.replace(/\s+/g, '').slice(0, 500) : '', aciklama: typeof q.aciklama === 'string' ? temizMetin(q.aciklama).replace(/\s+/g, ' ').trim().slice(0, 200) : '' };
    })(),
  };
}

const BIRLER = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const ONLAR = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
/** Sıra sayısı yazıyla ("birinci", "yirmi üçüncü"); 1–999. Büyük harfle başlar. */
export function siraSayisi(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 999) return `${n}.`;
  const y = Math.floor(n / 100), o = Math.floor((n % 100) / 10), b = n % 10;
  const sozler = [y ? (y === 1 ? 'yüz' : `${BIRLER[y]} yüz`) : '', ONLAR[o], BIRLER[b]].filter(Boolean).join(' ');
  const son = sozler.slice(-1);
  // Ünlü uyumu: son ünlüye göre -(i)nci/-(ı)ncı/-(u)ncu/-(ü)ncü; ünlüyle bitende ekin ilk ünlüsü düşer; dört → dördüncü.
  const unluler = sozler.match(/[aeıioöuü]/g)!;
  const u = unluler[unluler.length - 1];
  const ek = { a: 'ıncı', ı: 'ıncı', e: 'inci', i: 'inci', o: 'uncu', u: 'uncu', ö: 'üncü', ü: 'üncü' }[u]!;
  const yazi = /[aeıioöuü]/.test(son) ? sozler + ek.slice(1) : sozler.replace(/dört$/, 'dörd') + ek;
  return yazi.charAt(0).toLocaleUpperCase('tr-TR') + yazi.slice(1);
}

/** Denetim karakterleri (sekme ve satır sonu dışında) çıktıyı bozar; atılır. Satır başı (CR) da atılır: CR LF → LF. */
const DENETIM = /[\u0000-\u0008\u000B-\u001F\u007F￾￿]/g;
export const temizMetin = (s: string) => s.replace(DENETIM, '');

function parcalar(n: PmNode): Parca[] {
  const l: Parca[] = [];
  n.forEach((c) => {
    if (!c.isText || !c.text) return;
    const kalin = c.marks.some((m) => m.type.name === 'strong'), egik = c.marks.some((m) => m.type.name === 'em');
    const dm = c.marks.find((m) => m.type.name === 'dipnot');
    const dipnot = dm ? temizMetin(String(dm.attrs.metin)).trim() || undefined : undefined;
    const metin = temizMetin(c.text);
    if (!metin) return;
    const son = l[l.length - 1];
    if (son && !!son.kalin === kalin && !!son.egik === egik && son.dipnot === dipnot) son.metin += metin;
    else l.push({ metin, ...(kalin ? { kalin } : {}), ...(egik ? { egik } : {}), ...(dipnot ? { dipnot } : {}) });
  });
  // Aynı notlu ardışık parçalar (kalın ya da eğikle bölünmüş) tek nottur: numara yalnız sonuncusunun ardındadır.
  l.forEach((p, i) => { if (p.dipnot && l[i + 1]?.dipnot === p.dipnot) delete p.dipnot; });
  return l;
}

/** Sahne metnini bloklara çevirir; boş paragraflar atılır (EPUB çıktısıyla aynı). */
export function bloklaraCevir(doc: PmNode, alintida = false): Blok[] {
  const l: Blok[] = [];
  doc.forEach((b) => {
    if (b.type.name === 'blockquote' || b.type.name === 'unknownBlock') { l.push(...bloklaraCevir(b, true)); return; }
    const p = parcalar(b);
    if (!p.some((x) => x.metin.trim())) return;
    l.push({ tur: alintida ? 'alinti' : b.type.name === 'heading' ? 'baslik' : 'paragraf', parcalar: p });
  });
  return l;
}
