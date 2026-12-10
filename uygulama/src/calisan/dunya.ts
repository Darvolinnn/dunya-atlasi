// 3B dünya haritası (§8.8): ayarlar, arazi işlemleri ve yazılar. Harita satırı haritalar tablosundadır (uzay 1×1,
// işaret ve çizimler u, v olarak); dünyaya özgü olanlar dunyalar, dunya_islemleri, dunya_yazilari ve dunya_bolgeleri tablolarındadır.
import type { IslemGirdisi } from '../alan/islem';
import { kodGecerliMi, yeniKod } from '../alan/kod';
import { altlikTemizle, araziIslemiTemizle, bicimTemizle, bolgeAdiTemizle, bolgeTemizle, sekilTemizle, uretimTemizle, yaziTemizle, type AltlikAyari, type DunyaYazisiDegeri } from '../alan/dunya3b/denetim';
import type { AraziIslemi, UretimAyari } from '../alan/dunya3b/arazi';
import { bolgeOlcusu, type Bolge } from '../alan/dunya3b/bolge';
import type { Sekil } from '../alan/dunya3b/sekil';
import type { EvrenVt } from './evren-vt';
import type { DunyaVerisi } from '../veri/api';

export interface DunyaBaglami { e: EvrenVt; yaz(girdiler: IslemGirdisi[], kayitlar: string[]): void }

function dunyaSatiri(e: EvrenVt, kod: unknown) {
  const r = typeof kod === 'string' && kodGecerliMi(kod)
    ? e.db.selectObject('SELECT h.ad, h.yer, d.sekil FROM haritalar h JOIN dunyalar d ON d.harita=h.kod WHERE h.kod=? AND h.silindi IS NULL', [kod]) : undefined;
  if (!r) throw new Error('Dünya haritası bulunamadı.');
  return { kod: kod as string, ad: r.ad as string, yer: (r.yer as string) ?? null, sekil: JSON.parse(r.sekil as string) as Sekil };
}
const ilgili = (yer: string | null) => (yer ? [yer] : []);

export function dunyaOlustur(b: DunyaBaglami, a: { ad: string; yer?: string | null; sekil: Sekil; uretim: UretimAyari | null }) {
  const ad = String(a.ad ?? '').replace(/\s+/g, ' ').trim();
  if (!ad) throw new Error('Haritanın bir adı olmalı.');
  if (ad.length > 200) throw new Error('Ad çok uzun.');
  const sekil = sekilTemizle(a.sekil);
  if (!sekil) throw new Error('Dünyanın şekli seçilmeli.');
  const yer = a.yer ?? null;
  if (yer && (!kodGecerliMi(yer) || b.e.db.selectValue('SELECT 1 FROM kayitlar WHERE kod=? AND silindi IS NULL', [yer]) === undefined)) throw new Error('Kayıt bulunamadı.');
  const kod = yeniKod();
  b.yaz([{ tur: 'dunya_olustur', veri: { kod, ad, yer, sekil, uretim: a.uretim ? uretimTemizle(a.uretim) : null, bicim: 'dogal' } }], ilgili(yer));
  return { kod };
}

/** Haritanın dünya verisi; dünya değilse null. */
export function dunyaOku(e: EvrenVt, kod: string): DunyaVerisi | null {
  const r = e.db.selectObject('SELECT * FROM dunyalar WHERE harita=?', [kod]);
  if (!r) return null;
  return {
    sekil: JSON.parse(r.sekil as string) as Sekil,
    uretim: r.uretim ? JSON.parse(r.uretim as string) as UretimAyari : null,
    bicim: bicimTemizle(r.bicim),
    altlik: altlikTemizle(JSON.parse((e.db.selectValue('SELECT altlik FROM dunya_altliklari WHERE harita=?', [kod]) as string | undefined) ?? 'null')),
    islemler: e.db.selectObjects('SELECT kod, islem FROM dunya_islemleri WHERE harita=? AND silindi=0 ORDER BY saat, kurulum, sira', [kod])
      .map((x) => ({ kod: x.kod as string, islem: JSON.parse(x.islem as string) as AraziIslemi })),
    yazilar: e.db.selectObjects('SELECT kod, deger FROM dunya_yazilari WHERE harita=? AND silindi=0 ORDER BY olusturma, kod', [kod])
      .map((x) => ({ kod: x.kod as string, ...(JSON.parse(x.deger as string) as DunyaYazisiDegeri) })),
    // Adsız bölge, açılış sırasındaki yerine göre adlanır (kaldırılanlar da sayılır, numaralar kaymaz).
    bolgeler: e.db.selectObjects('SELECT kod, deger, silindi FROM dunya_bolgeleri WHERE harita=? ORDER BY olusturma, kod', [kod])
      .map((x, n) => { const v = JSON.parse(x.deger as string) as Bolge & { ad?: string }; return { silindi: x.silindi, b: { ...v, kod: x.kod as string, ad: v.ad || `Bölge ${n + 1}` } }; })
      .filter((x) => !x.silindi).map((x) => x.b),
  };
}

export function dunyaYaz(b: DunyaBaglami, kod: string, a: { sekil?: Sekil; uretim?: UretimAyari | null; bicim?: string; altlik?: AltlikAyari | null }) {
  const d = dunyaSatiri(b.e, kod);
  const veri: Record<string, unknown> = { kod, haritaAd: d.ad };
  if (a.sekil !== undefined) { const s = sekilTemizle(a.sekil); if (!s) throw new Error('Geçersiz şekil.'); veri.sekil = s; }
  if (a.uretim !== undefined) veri.uretim = a.uretim ? uretimTemizle(a.uretim) : null;
  if (a.bicim !== undefined) veri.bicim = bicimTemizle(a.bicim);
  if (a.altlik !== undefined) veri.altlik = a.altlik ? altlikTemizle(a.altlik) : null;
  if (Object.keys(veri).length === 2) return;
  b.yaz([{ tur: 'dunya_yaz', veri }], ilgili(d.yer));
}

export function dunyaIslemi(b: DunyaBaglami, harita: string, islem: AraziIslemi) {
  const d = dunyaSatiri(b.e, harita);
  const temiz = araziIslemiTemizle(islem);
  if (!temiz) throw new Error('Arazi değişikliği okunamadı.');
  const kod = yeniKod();
  b.yaz([{ tur: 'dunya_islemi', veri: { kod, harita, haritaAd: d.ad, islem: temiz } }], ilgili(d.yer));
  return { kod };
}

/** Arazi işlemini geri alır ya da geri getirir; kod verilmezse bu haritanın son işlemi geri alınır. */
export function dunyaIslemiSil(b: DunyaBaglami, harita: string, kod: string | null, geriYukle = false) {
  const d = dunyaSatiri(b.e, harita);
  const k = kod ?? (b.e.db.selectValue('SELECT kod FROM dunya_islemleri WHERE harita=? AND silindi=0 ORDER BY saat DESC, kurulum DESC, sira DESC LIMIT 1', [harita]) as string | undefined);
  if (!k || b.e.db.selectValue('SELECT 1 FROM dunya_islemleri WHERE kod=? AND harita=?', [k, harita]) === undefined) throw new Error('Geri alınacak arazi değişikliği yok.');
  b.yaz([{ tur: 'dunya_islemi_sil', veri: { kod: k, harita, haritaAd: d.ad, silindi: !geriYukle } }], ilgili(d.yer));
  return { kod: k };
}

export function dunyaYazisiYaz(b: DunyaBaglami, harita: string, kod: string | null, deger: DunyaYazisiDegeri | null) {
  const d = dunyaSatiri(b.e, harita);
  if (deger === null) {
    if (!kod || b.e.db.selectValue('SELECT 1 FROM dunya_yazilari WHERE kod=? AND harita=?', [kod, harita]) === undefined) throw new Error('Yazı bulunamadı.');
    b.yaz([{ tur: 'dunya_yazisi_sil', veri: { kod, harita, haritaAd: d.ad, silindi: true } }], ilgili(d.yer));
    return { kod };
  }
  const temiz = yaziTemizle(deger);
  if (!temiz) throw new Error('Yazının metni boş olamaz.');
  const k = kod && kodGecerliMi(kod) ? kod : yeniKod();
  b.yaz([{ tur: 'dunya_yazisi_yaz', veri: { kod: k, harita, haritaAd: d.ad, deger: temiz } }], ilgili(d.yer));
  return { kod: k };
}

export function dunyaBolgesiAc(b: DunyaBaglami, harita: string, bolge: Bolge, ad = '') {
  const d = dunyaSatiri(b.e, harita);
  const temiz = bolgeTemizle(bolge);
  const olcu = temiz && bolgeOlcusu(d.sekil, temiz);
  if (!temiz || !olcu) throw new Error('Ayrıntılı bölgenin yeri okunamadı.');
  if (olcu.sigmadi) throw new Error('Bölge bu ayrıntıda çok büyük. Daha küçük bir yer seçin ya da ayrıntıyı azaltın.');
  const kod = yeniKod();
  b.yaz([{ tur: 'dunya_bolgesi_ac', veri: { kod, harita, haritaAd: d.ad, bolge: temiz, ad: bolgeAdiTemizle(ad) } }], ilgili(d.yer));
  return { kod };
}

/** Ayrıntılı bölgenin adını değiştirir; boş ad "Bölge N"e döner. */
export function dunyaBolgesiAdla(b: DunyaBaglami, harita: string, kod: string, ad: string) {
  const d = dunyaSatiri(b.e, harita);
  if (b.e.db.selectValue('SELECT 1 FROM dunya_bolgeleri WHERE kod=? AND harita=?', [kod, harita]) === undefined) throw new Error('Ayrıntılı bölge bulunamadı.');
  b.yaz([{ tur: 'dunya_bolgesi_adla', veri: { kod, harita, haritaAd: d.ad, ad: bolgeAdiTemizle(ad) } }], ilgili(d.yer));
}

/** Ayrıntılı bölgeyi kaldırır ya da geri getirir; arazi işlemleri kalır. */
export function dunyaBolgesiSil(b: DunyaBaglami, harita: string, kod: string, geriYukle = false) {
  const d = dunyaSatiri(b.e, harita);
  if (b.e.db.selectValue('SELECT 1 FROM dunya_bolgeleri WHERE kod=? AND harita=?', [kod, harita]) === undefined) throw new Error('Ayrıntılı bölge bulunamadı.');
  b.yaz([{ tur: 'dunya_bolgesi_sil', veri: { kod, harita, haritaAd: d.ad, silindi: !geriYukle } }], ilgili(d.yer));
}
