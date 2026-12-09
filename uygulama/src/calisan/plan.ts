// Plan araçları (K46): sahnenin elle verilen gerilim puanı (0–10) ve amacı, bölümün amacı ve çalışma durumu,
// bölüm nabzı ve mantar pano, plan belgeleri. Puan ve amaç yazarın kendi yazdığıdır; metinden çıkarılmaz (K1).
// Değerler kaydın alanlarında durur (`kayit_alan`), böylece kayıt sayfasında da görünür ve geri alınır.
import type { IslemGirdisi } from '../alan/islem';
import { yeniKod } from '../alan/kod';
import { metinSemasi } from '../alan/metin-sema';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { SAHNE_CALISMA } from '../alan/sablon';
import type { EserPanosu, KisaKayit, Spans } from '../veri/api';
import type { EvrenVt } from './evren-vt';
import { eserYapisi } from './anlati';

export type PlanAlani = 'gerilim' | 'amac' | 'calisma';
const ADLAR: Record<PlanAlani, string> = { gerilim: 'Gerilim', amac: 'Amacı', calisma: 'Çalışma durumu' };
export const AMAC_SINIRI = 300;

export interface PlanBaglami {
  e: EvrenVt;
  yaz(girdiler: IslemGirdisi[], kayitlar: string[]): void;
  kayitGirdileri(kod: string, v: { ad: string; tur: string; karar: string; ozet: string; spans?: Spans }): IslemGirdisi[];
}

const turu = (e: EvrenVt, kod: string) => e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=? AND silindi IS NULL', [kod]) as string | undefined;
const alanOku = (e: EvrenVt, kod: string, alan: string): unknown => {
  const ham = e.db.selectValue('SELECT deger FROM alan_degerleri WHERE kayit=? AND alan=?', [kod, alan]) as string | undefined;
  return ham === undefined ? null : JSON.parse(ham);
};

/** Sahnenin ya da bölümün plan alanını yazar. Gerilim yalnız sahnede, 0–10 tam sayı; boş değer alanı siler. */
export function planAlaniYaz(b: PlanBaglami, kod: string, alan: PlanAlani, girdi: unknown) {
  const tur = turu(b.e, kod);
  if (tur !== 'sahne' && tur !== 'bolum') throw new Error('Yalnızca sahne ya da bölüm için yazılır.');
  if (!(alan in ADLAR) || (alan === 'gerilim' && tur !== 'sahne')) throw new Error('Bu alan burada yok.');
  let deger: string | null;
  if (girdi === null || girdi === '') deger = null;
  else if (alan === 'gerilim') {
    const n = Number(girdi);
    if (!Number.isInteger(n) || n < 0 || n > 10) throw new Error('Gerilim 0 ile 10 arasında bir tam sayıdır.');
    deger = String(n);
  } else if (alan === 'calisma') {
    if (!SAHNE_CALISMA.some((x) => x.kod === girdi)) throw new Error('Geçersiz çalışma durumu.');
    deger = girdi as string;
  } else {
    const m = String(girdi).replace(/\s+/g, ' ').trim();
    if (m.length > AMAC_SINIRI) throw new Error(`Amaç en çok ${AMAC_SINIRI} karakter olabilir (boşluklar dahil).`);
    deger = m || null;
  }
  const onceki = alanOku(b.e, kod, alan);
  if (onceki === deger) return;
  b.yaz([{ tur: 'kayit_alan', veri: { kod, alan, ad: ADLAR[alan], deger, onceki } }], [kod]);
}

const gerilimSayi = (v: unknown) => (typeof v === 'string' && /^(10|\d)$/.test(v) ? Number(v) : null);

/** Bir sahne listesinin gerilim, amaç ve bakış açısı karakterleri (birden çok kayıt için tek sorguyla). */
export function sahnePlanlari(e: EvrenVt, kodlar: string[]) {
  const gerilim = new Map<string, number | null>(), amac = new Map<string, string>(), bakis = new Map<string, KisaKayit[]>();
  if (!kodlar.length) return { gerilim, amac, bakis };
  const yer = kodlar.map(() => '?').join(',');
  for (const r of e.db.selectObjects(`SELECT kayit, alan, deger FROM alan_degerleri WHERE alan IN ('gerilim','amac') AND kayit IN (${yer})`, kodlar)) {
    const v = JSON.parse(r.deger as string);
    if (r.alan === 'gerilim') gerilim.set(r.kayit as string, gerilimSayi(v));
    else if (typeof v === 'string') amac.set(r.kayit as string, v);
  }
  for (const r of e.db.selectObjects(`SELECT i.b, k.kod, k.ad, k.tur FROM iliskiler i JOIN kayitlar k ON k.kod=i.a
      WHERE i.tur='bakis' AND i.silindi IS NULL AND i.karar!='vazgecildi' AND k.silindi IS NULL AND i.b IN (${yer}) ORDER BY k.ad`, kodlar)) {
    const l = bakis.get(r.b as string) ?? [];
    l.push({ kod: r.kod as string, ad: r.ad as string, tur: r.tur as string });
    bakis.set(r.b as string, l);
  }
  return { gerilim, amac, bakis };
}

/** Mantar pano ve bölüm nabzı: bölümler okuma sırasıyla, sahneleriyle. Bölüme girmemiş sahneler `dogrudan`dadır. */
export function eserPanosu(e: EvrenVt, eser: string): EserPanosu {
  if (turu(e, eser) !== 'eser') throw new Error('Bir eser seçin.');
  const y = eserYapisi(e, eser);
  const hepsi = [...y.dogrudan, ...y.bolumler.flatMap((x) => x.sahneler)];
  const p = sahnePlanlari(e, hepsi.map((s) => s.kod));
  const sahne = (s: typeof hepsi[number]) => ({
    kod: s.kod, ad: s.ad, sira: s.sira, kelime: s.kelime ?? 0, calisma: s.calisma ?? null,
    gerilim: p.gerilim.get(s.kod) ?? null, amac: p.amac.get(s.kod) ?? '', bakis: p.bakis.get(s.kod) ?? [],
  });
  /** Bölümün bakış açısı karakterleri, kelime ağırlığına göre (en çok yazılan önce). */
  const bakisSirasi = (l: ReturnType<typeof sahne>[]) => {
    const t = new Map<string, { k: KisaKayit; n: number }>();
    for (const s of l) for (const k of s.bakis) { const x = t.get(k.kod) ?? { k, n: 0 }; x.n += Math.max(1, s.kelime); t.set(k.kod, x); }
    return [...t.values()].sort((a, b) => b.n - a.n || a.k.ad.localeCompare(b.k.ad, 'tr')).map((x) => x.k);
  };
  return {
    eser: y.eser,
    dogrudan: y.dogrudan.map(sahne),
    bolumler: y.bolumler.map((b) => {
      const sahneler = b.sahneler.map(sahne);
      const calisma = alanOku(e, b.kod, 'calisma'), amac = alanOku(e, b.kod, 'amac');
      return {
        kod: b.kod, ad: b.ad, sira: b.sira, bolumTuru: b.bolumTuru ?? null, sahneler,
        amac: typeof amac === 'string' ? amac : '', calisma: typeof calisma === 'string' ? calisma : null,
        kelime: sahneler.reduce((t, s) => t + s.kelime, 0), bakis: bakisSirasi(sahneler),
      };
    }),
  };
}

/** Plan belgeleri (K46): başlıkları hazır, gövdesi boş not kayıtları. Türü "Plan belgesi"dir. */
export const PLAN_BELGELERI: { kod: string; ad: string; basliklar: string[] }[] = [
  { kod: 'roman', ad: 'Roman taslağı', basliklar: ['Bir cümlede hikâye', 'Başlangıçtaki denge', 'Dengeyi bozan olay', 'Ortadaki dönüş', 'Doruk', 'Son', 'Açık kalanlar'] },
  { kod: 'sahne', ad: 'Sahne planı', basliklar: ['Sahnenin amacı', 'Kim ne istiyor?', 'Engel', 'Sahne sonunda ne değişiyor?', 'Yer ve zaman', 'Notlar'] },
  { kod: 'bolum', ad: 'Bölüm özeti', basliklar: ['Bölümde neler oluyor?', 'Bakış açısı', 'Bölüm sonunda ne değişti?', 'Sonraki bölüme taşınanlar'] },
  { kod: 'karakter', ad: 'Karakter profili', basliklar: ['Görünüşü', 'Geçmişi', 'İstediği', 'Korktuğu', 'Konuşma biçimi', 'İlişkileri', 'Hikâye boyunca değişimi'] },
  { kod: 'duzeltme', ad: 'Düzeltme planı', basliklar: ['Büyük sorunlar', 'Karakter tutarlılığı', 'Kurgu hatları', 'Tempo', 'Dil ve üslup', 'Sıradaki işler'] },
];

export function planBelgesiOlustur(b: PlanBaglami, sablon: string, ad?: string) {
  const s = PLAN_BELGELERI.find((x) => x.kod === sablon);
  if (!s) throw new Error('Böyle bir plan belgesi yok.');
  const temizAd = String(ad ?? '').replace(/\s+/g, ' ').trim().slice(0, 200) || s.ad;
  const sm = metinSemasi.schema;
  const belge = sm.node('doc', null, s.basliklar.flatMap((x) => [sm.node('heading', { level: 2 }, [sm.text(x)]), sm.node('paragraph')]));
  const kod = yeniKod();
  b.yaz([
    ...b.kayitGirdileri(kod, { ad: temizAd, tur: 'not', karar: 'fikir', ozet: '', spans: pmNodeToSpans(metinSemasi, belge) as Spans }),
    { tur: 'kayit_alan', veri: { kod, alan: 'not_turu', ad: 'Notun türü', deger: 'plan', onceki: null } },
    { tur: 'kayit_alan', veri: { kod, alan: 'not_durumu', ad: 'Notun durumu', deger: 'gelisiyor', onceki: null } },
  ], [kod]);
  return { kod };
}
