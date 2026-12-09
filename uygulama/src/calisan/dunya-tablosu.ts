// Dünya tablosu (K46, §7): bir türün kayıtları satır, ad, karar, kısa özet ve şablon alanları sütundur. Hücre
// değişikliği her zamanki istekle (kayitDegistir, kayitAlanYaz) işlem günlüğünden geçer. Hesaplanan sütunlar tür
// başına evren tablosunda saklanır. Yapıştırılan tablo önce önizlenir, onaylanınca tek işlem grubuyla yazılır.
import type { IslemGirdisi } from '../alan/islem';
import { yeniKod } from '../alan/kod';
import { basligiEsle, formulAdla, formulKodla, hesaplarDuzelt, type HesapSutunu } from '../alan/dunya-tablosu';
import { katla } from '../alan/turkce';
import { turGecerli } from '../alan/turler';
import type { DunyaTablosu, TabloAktarimi } from '../veri/api';
import type { EvrenVt } from './evren-vt';
import { degerCoz, sablonOku, type SablonBaglami } from './sablon';

export const EN_COK_SATIR = 500;
const SABIT_SUTUNLAR = [{ kod: 'ad', ad: 'Ad' }, { kod: 'ozet', ad: 'Kısa özet' }];

export function hesaplarOku(e: EvrenVt, tur: string): HesapSutunu[] {
  const ham = e.db.selectValue('SELECT v FROM evren WHERE k=?', [`tablo_hesap:${tur}`]) as string | undefined;
  return ham ? hesaplarDuzelt(JSON.parse(ham)) : [];
}

export function tablo(e: EvrenVt, tur: string): DunyaTablosu {
  if (!turGecerli(tur)) throw new Error('Bilinmeyen tür.');
  const alanlar = sablonOku(e, tur).alanlar;
  const satirlar = e.db.selectObjects('SELECT kod, ad, karar, ozet FROM kayitlar WHERE tur=? AND silindi IS NULL ORDER BY ad COLLATE NOCASE', [tur])
    .map((r) => ({ kod: r.kod as string, ad: r.ad as string, karar: r.karar as string, ozet: r.ozet as string, degerler: {} as Record<string, unknown> }));
  const yer = new Map(satirlar.map((s) => [s.kod, s]));
  for (const r of e.db.selectObjects('SELECT d.kayit, d.alan, d.deger FROM alan_degerleri d JOIN kayitlar k ON k.kod=d.kayit WHERE k.tur=? AND k.silindi IS NULL', [tur])) {
    const s = yer.get(r.kayit as string);
    if (s) s.degerler[r.alan as string] = JSON.parse(r.deger as string);
  }
  return { tur, alanlar, satirlar, hesaplar: hesaplarOku(e, tur).map((h) => ({ ...h, formul: formulAdla(h.formul, alanlar) })) };
}

export function hesaplarYaz(b: SablonBaglami, tur: string, sutunlar: HesapSutunu[]) {
  if (!turGecerli(tur)) throw new Error('Bilinmeyen tür.');
  if (Array.isArray(sutunlar) && sutunlar.length > 10) throw new Error('En çok 10 hesaplanan sütun olabilir.');
  const alanlar = sablonOku(b.e, tur).alanlar;
  const yeni = hesaplarDuzelt((Array.isArray(sutunlar) ? sutunlar : []).map((h) => {
    try { return { ...h, formul: formulKodla(String(h?.formul ?? ''), alanlar) }; } catch (x) { throw new Error(`${String(h?.ad ?? '').trim() || 'Hesaplanan sütun'}: ${(x as Error).message}`); }
  }));
  if (JSON.stringify(yeni) === JSON.stringify(hesaplarOku(b.e, tur))) return;
  b.yaz([{ tur: 'tablo_hesaplari_yaz', veri: { tur, sutunlar: yeni } }], []);
}

/**
 * Yapıştırılan tabloyu kayıtlara çevirir. İlk satır başlıktır; "Ad" sütunu gerekir. Aynı türde aynı adlı kayıt varsa
 * `guncelle` açıkken boş olmayan hücreleri o kayda yazılır, kapalıyken satır atlanır. `dene` yalnız önizler.
 */
export function aktar(b: SablonBaglami, tur: string, satirlar: string[][], guncelle: boolean, dene: boolean): TabloAktarimi {
  if (!turGecerli(tur)) throw new Error('Bilinmeyen tür.');
  if (!Array.isArray(satirlar) || satirlar.length < 2) throw new Error('İlk satırı başlık olan, en az iki satırlık bir tablo yapıştırın.');
  if (satirlar.length - 1 > EN_COK_SATIR) throw new Error(`Bir seferde en çok ${EN_COK_SATIR} satır alınır.`);
  const e = b.e, alanlar = sablonOku(e, tur).alanlar;
  const sutunlar = [...SABIT_SUTUNLAR, ...alanlar.map((a) => ({ kod: a.kod, ad: a.ad }))];
  const basliklar = satirlar[0].map((x) => String(x ?? ''));
  const eslesme = basliklar.map((x) => basligiEsle(x, sutunlar));
  const adYeri = eslesme.indexOf('ad');
  if (adYeri < 0) throw new Error('Başlık satırında “Ad” sütunu bulunamadı.');
  const varolan = new Map<string, string>();
  for (const r of e.db.selectObjects('SELECT kod, ad FROM kayitlar WHERE tur=? AND silindi IS NULL', [tur])) varolan.set(katla(r.ad as string), r.kod as string);
  const sonuc: TabloAktarimi = { sutunlar: basliklar.map((baslik, i) => ({ baslik, alan: eslesme[i], ad: sutunlar.find((s) => s.kod === eslesme[i])?.ad ?? null })), satirlar: [], yeni: 0, guncellenen: 0, atlanan: 0, hatali: 0 };
  const girdiler: IslemGirdisi[] = [], kodlar: string[] = [], gorulen = new Set<string>();
  satirlar.slice(1).forEach((r, n) => {
    const ad = String(r[adYeri] ?? '').replace(/\s+/g, ' ').trim();
    const satir = { sira: n + 2, ad, durum: 'yeni' as TabloAktarimi['satirlar'][number]['durum'], hata: null as string | null };
    sonuc.satirlar.push(satir);
    if (!ad) { satir.durum = 'hatali'; satir.hata = 'Adı boş.'; sonuc.hatali++; return; }
    if (ad.length > 200) { satir.durum = 'hatali'; satir.hata = 'Ad çok uzun.'; sonuc.hatali++; return; }
    if (gorulen.has(katla(ad))) { satir.durum = 'hatali'; satir.hata = 'Bu ad tabloda iki kez geçiyor.'; sonuc.hatali++; return; }
    gorulen.add(katla(ad));
    const eski = varolan.get(katla(ad));
    if (eski && !guncelle) { satir.durum = 'atlandi'; sonuc.atlanan++; return; }
    const kod = eski ?? yeniKod();
    const ek: IslemGirdisi[] = [];
    try {
      let ozet = '';
      eslesme.forEach((alan, i) => {
        const v = String(r[i] ?? '').trim();
        if (!alan || alan === 'ad' || !v) return;
        if (alan === 'ozet') { ozet = v.replace(/\s+/g, ' ').slice(0, 500); return; }
        const a = alanlar.find((x) => x.kod === alan)!;
        // Seçim alanında seçeneğin adı da yazılabilir.
        const girdi = a.tur === 'secim' ? (a.secenekler?.find((s) => katla(s.ad) === katla(v) || s.kod === v)?.kod ?? v)
          : a.tur === 'onay' ? ['evet', 'var', 'dogru', '1', 'x', '✓'].includes(katla(v)) || null : v;
        let deger: unknown;
        try { deger = degerCoz(e, a, girdi); } catch (x) { throw new Error(`${a.ad}: ${(x as Error).message}`); }
        const hamOnceki = eski ? e.db.selectValue('SELECT deger FROM alan_degerleri WHERE kayit=? AND alan=?', [kod, a.kod]) as string | undefined : undefined;
        const onceki = hamOnceki === undefined ? null : JSON.parse(hamOnceki);
        if (JSON.stringify(onceki) !== JSON.stringify(deger)) ek.push({ tur: 'kayit_alan', veri: { kod, alan: a.kod, ad: a.ad, deger, onceki } });
      });
      if (eski) {
        const oncekiOzet = e.db.selectValue('SELECT ozet FROM kayitlar WHERE kod=?', [kod]) as string;
        if (ozet && ozet !== oncekiOzet) ek.unshift({ tur: 'kayit_degistir', veri: { kod, alan: 'ozet', deger: ozet, onceki: oncekiOzet } });
        if (!ek.length) { satir.durum = 'atlandi'; sonuc.atlanan++; return; }
        satir.durum = 'guncellenecek'; sonuc.guncellenen++;
      } else {
        ek.unshift(...b.kayitGirdileri(kod, { ad, tur, karar: 'kesin', ozet }));
        sonuc.yeni++;
      }
    } catch (x) { satir.durum = 'hatali'; satir.hata = (x as Error).message; sonuc.hatali++; return; }
    girdiler.push(...ek); kodlar.push(kod);
  });
  if (!dene && girdiler.length) b.yaz(girdiler, kodlar);
  return sonuc;
}
