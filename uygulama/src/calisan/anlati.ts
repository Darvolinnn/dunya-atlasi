// Anlatı yapısı (§3.3): eser → bölüm → sahne. Sıra, sahne kodlarına dayanır; bölüm numarası saklanmaz,
// okuma sırasından hesaplanır. Sahne başka bölüme taşınınca evren tarihi değişmez; okura sunulan sıraya bağlı
// şeylerin kısa özeti (anlatı etki özeti) yalnızca açık işaretlere, yani bağlantılara dayanır.
import type { IslemGirdisi } from '../alan/islem';
import { araKonum } from '../alan/sira';
import { yeniKod } from '../alan/kod';
import type { AnlatiEtkisi, AnlatiYeri, EserYapisi, YapiSahnesi } from '../veri/api';
import type { EvrenVt } from './evren-vt';

export interface AnlatiBaglami {
  e: EvrenVt;
  yaz(girdiler: IslemGirdisi[], kayitlar: string[]): void;
  kayitGirdileri(kod: string, v: { ad: string; tur: string; karar: string; ozet: string }): IslemGirdisi[];
}

type Satir = { kod: string; ad: string; tur: string; karar: string; konum: string; tarih: string | null };

export const cocuklar = (e: EvrenVt, ust: string): Satir[] => e.db.selectObjects(
  `SELECT k.kod, k.ad, k.tur, k.karar, a.konum, k.tarih FROM anlati a JOIN kayitlar k ON k.kod=a.kod
   WHERE a.ust=? AND k.silindi IS NULL ORDER BY a.konum, a.kod`, [ust]) as Satir[];

const sahne = (r: Satir, sira: number): YapiSahnesi => ({ kod: r.kod, ad: r.ad, tur: r.tur, karar: r.karar, tarih: r.tarih ? JSON.parse(r.tarih) : null, sira });

/** Bir eserin bölümleri ve sahneleri, okuma sırasıyla. Bölüme yerleşmemiş sahneler eserin başında durur. */
export function eserYapisi(e: EvrenVt, eser: string): EserYapisi {
  const ad = e.db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [eser]) as string;
  const ust = cocuklar(e, eser);
  let n = 0;
  const dogrudan = ust.filter((r) => r.tur !== 'bolum').map((r) => sahne(r, ++n));
  const turler = bolumTurleri(e, ust.filter((r) => r.tur === 'bolum').map((r) => r.kod));
  // Bölüm numarası olağan bölümleri sayar; önsöz ve sonsözün numarası 0'dır (K46).
  let no = 0;
  const bolumler = ust.filter((r) => r.tur === 'bolum').map((b) => ({
    kod: b.kod, ad: b.ad, karar: b.karar, sira: turler.has(b.kod) ? 0 : ++no, bolumTuru: turler.get(b.kod) ?? null, sahneler: cocuklar(e, b.kod).filter((r) => r.tur !== 'bolum').map((r) => sahne(r, ++n)),
  }));
  // Ağaçtaki durum noktası (K39): çalışma durumu ve metnin kelime sayısı (boşluklarla yaklaşık).
  const hepsi = [...dogrudan, ...bolumler.flatMap((b) => b.sahneler)];
  if (hepsi.length) {
    const yer = hepsi.map(() => '?').join(',');
    const kodlar = hepsi.map((s) => s.kod);
    const calisma = new Map(e.db.selectObjects(`SELECT kayit, deger FROM alan_degerleri WHERE alan='calisma' AND kayit IN (${yer})`, kodlar).map((r) => [r.kayit as string, JSON.parse(r.deger as string) as string]));
    const kelime = new Map(e.db.selectObjects(`SELECT kayit, CASE WHEN length(trim(duz))=0 THEN 0 ELSE length(trim(duz)) - length(replace(replace(trim(duz),char(10),' '),' ','')) + 1 END n
      FROM metinler WHERE alan='govde' AND kayit IN (${yer})`, kodlar).map((r) => [r.kayit as string, Number(r.n)]));
    for (const s of hepsi) { s.calisma = calisma.get(s.kod) ?? null; s.kelime = kelime.get(s.kod) ?? 0; }
  }
  return { eser: { kod: eser, ad }, bolumler, dogrudan };
}

/** Seriler ve altlarındaki eserler (K27), önerilen okuma sırasıyla. Üstü silinmiş ya da serisi olmayan eser
 *  "serisiz" listesinde durur; seri silinince eserlerin yerine dokunulmadığı için seri geri gelince altına döner. */
export function seriler(e: EvrenVt): { seriler: { kod: string; ad: string; eserler: { kod: string; ad: string }[] }[]; serisiz: { kod: string; ad: string }[] } {
  const l = (e.db.selectObjects("SELECT kod, ad FROM kayitlar WHERE tur='seri' AND silindi IS NULL ORDER BY olusturma, rowid") as { kod: string; ad: string }[])
    .map((s) => ({ ...s, eserler: cocuklar(e, s.kod).filter((r) => r.tur === 'eser').map((r) => ({ kod: r.kod, ad: r.ad })) }));
  const seride = new Set(l.flatMap((s) => s.eserler.map((x) => x.kod)));
  const serisiz = (e.db.selectObjects("SELECT kod, ad FROM kayitlar WHERE tur='eser' AND silindi IS NULL ORDER BY olusturma, rowid") as { kod: string; ad: string }[])
    .filter((x) => !seride.has(x.kod));
  return { seriler: l, serisiz };
}

/** Okuma sırası: eserin bütün sahneleri. */
const okumaSirasi = (y: EserYapisi) => [...y.dogrudan, ...y.bolumler.flatMap((b) => b.sahneler)];

function ustBul(e: EvrenVt, kod: string): string | null {
  return (e.db.selectValue('SELECT ust FROM anlati WHERE kod=?', [kod]) as string | undefined) ?? null;
}
const turu = (e: EvrenVt, kod: string) => e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=? AND silindi IS NULL', [kod]) as string | undefined;

/** Bir kaydın (sahne ya da bölüm) eserdeki yeri. */
export function anlatiYeri(e: EvrenVt, kod: string): AnlatiYeri {
  const bos: AnlatiYeri = { seri: null, eser: null, bolum: null, sira: null, onceki: null, sonraki: null };
  const ust = ustBul(e, kod);
  if (!ust) return bos;
  const ustTur = turu(e, ust);
  const eserKod = ustTur === 'bolum' ? ustBul(e, ust) : ust;
  if (!eserKod || turu(e, eserKod) !== 'eser') return bos;
  const y = eserYapisi(e, eserKod);
  const eser = y.eser;
  const seriKod = ustBul(e, eserKod);
  const seri = seriKod && turu(e, seriKod) === 'seri'
    ? { kod: seriKod, ad: e.db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [seriKod]) as string } : null;
  if (turu(e, kod) === 'bolum') {
    const b = y.bolumler.find((x) => x.kod === kod);
    return { ...bos, seri, eser, bolum: b ? { kod: b.kod, ad: b.ad, sira: b.sira, bolumTuru: b.bolumTuru } : null };
  }
  const sira = okumaSirasi(y);
  const i = sira.findIndex((s) => s.kod === kod);
  const b = y.bolumler.find((x) => x.sahneler.some((s) => s.kod === kod));
  return {
    seri, eser, bolum: b ? { kod: b.kod, ad: b.ad, sira: b.sira, bolumTuru: b.bolumTuru } : null, sira: i >= 0 ? i + 1 : null,
    onceki: i > 0 ? { kod: sira[i - 1].kod, ad: sira[i - 1].ad } : null,
    sonraki: i >= 0 && i < sira.length - 1 ? { kod: sira[i + 1].kod, ad: sira[i + 1].ad } : null,
  };
}

/** Hiçbir esere yerleşmemiş sahne ve bölümler. */
export function yerlesmemisler(e: EvrenVt): YapiSahnesi[] {
  return (e.db.selectObjects(
    `SELECT k.kod, k.ad, k.tur, k.karar, '' konum, k.tarih FROM kayitlar k
     WHERE k.tur IN ('sahne','bolum') AND k.silindi IS NULL AND k.kod NOT IN (SELECT kod FROM anlati) ORDER BY k.olusturma`) as Satir[])
    .map((r, i) => sahne(r, i + 1));
}

/** İlk tanıtım: eserde bir kayda ilk bağlanan sahne (okuma sırasıyla). */
function ilkTanitimlar(e: EvrenVt, sira: { kod: string; ad: string }[]) {
  const ilk = new Map<string, { kod: string; ad: string }>();
  for (const s of sira) {
    for (const r of e.db.selectObjects('SELECT DISTINCT hedef FROM baglantilar WHERE kaynak=?', [s.kod])) {
      const h = r.hedef as string;
      if (!ilk.has(h)) ilk.set(h, { kod: s.kod, ad: s.ad });
    }
  }
  return ilk;
}

/**
 * Bir sahneyi ya da bölümü yerleştirir: `ust` içinde `sira` numaralı yere (0'dan; kardeşlerin sayısı
 * kadar olabilir). ust null ise yapıdan çıkarır. Taşımadan sonra adların ilk tanıtıldığı sahne değişenler
 * döner (anlatı etki özeti, §3.3).
 */
export function yerlestir(b: AnlatiBaglami, kod: string, ust: string | null, sira: number | null): { etki: AnlatiEtkisi[] } {
  const { e } = b;
  const tur = turu(e, kod);
  if (tur !== 'sahne' && tur !== 'bolum' && tur !== 'eser') throw new Error('Yalnızca sahneler, bölümler ve eserler yerleştirilebilir.');
  if (ust !== null) {
    const ustTur = turu(e, ust);
    if (ustTur === undefined) throw new Error('Kayıt bulunamadı.');
    // Eser bir serinin altına girer (K27); sıra serinin önerilen okuma sırasıdır, evren kronolojisi değildir.
    if (tur === 'eser' && ustTur !== 'seri') throw new Error('Eser yalnızca bir serinin içine yerleştirilebilir.');
    if (tur === 'bolum' && ustTur !== 'eser') throw new Error('Bölüm yalnızca bir eserin içine yerleştirilebilir.');
    if (tur === 'sahne' && ustTur !== 'eser' && ustTur !== 'bolum') throw new Error('Sahne yalnızca bir eserin ya da bölümün içine yerleştirilebilir.');
  }
  const eserOf = (u: string | null) => (u && turu(e, u) === 'bolum' ? ustBul(e, u) : u);
  const etkilenenEserler = [...new Set([eserOf(ustBul(e, kod)), eserOf(ust)].filter((x): x is string => !!x && turu(e, x) === 'eser'))];
  const once = new Map(etkilenenEserler.map((x) => [x, ilkTanitimlar(e, okumaSirasi(eserYapisi(e, x)))]));

  let konum: string | null = null;
  if (ust !== null) {
    const kardes = cocuklar(e, ust).filter((r) => r.kod !== kod && (tur === 'bolum' ? r.tur === 'bolum' : r.tur !== 'bolum'));
    // Bölümler ve sahneler aynı üst altında ayrı sıralanır; sahnenin konumu yalnız sahneler arasında hesaplanır.
    const i = Math.max(0, Math.min(sira ?? kardes.length, kardes.length));
    const sol = i > 0 ? kardes[i - 1].konum : null;
    const sag = i < kardes.length ? kardes[i].konum : null;
    // Komşu anahtarlar eşitse (iki cihaz aynı yeri seçmiş) aradaki yer sağdakinden sonrasına kayar.
    konum = sol !== null && sag !== null && sol >= sag ? araKonum(sol, null) : araKonum(sol, sag);
  }
  const onceki = e.db.selectObject('SELECT ust, konum FROM anlati WHERE kod=?', [kod]);
  if ((onceki?.ust ?? null) === ust && ust === null) return { etki: [] };
  b.yaz([{ tur: 'anlati_yerlestir', veri: { kod, ust, konum, onceki: onceki ? { ust: onceki.ust, konum: onceki.konum } : null } }], [kod, ...(ust ? [ust] : [])]);

  const etki: AnlatiEtkisi[] = [];
  for (const x of etkilenenEserler) {
    const sonra = ilkTanitimlar(e, okumaSirasi(eserYapisi(e, x)));
    const eski = once.get(x)!;
    for (const h of new Set([...eski.keys(), ...sonra.keys()])) {
      const a = eski.get(h) ?? null, c = sonra.get(h) ?? null;
      if (a?.kod === c?.kod) continue;
      const ad = e.db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [h]) as string | undefined;
      if (ad === undefined) continue;
      etki.push({ kayit: { kod: h, ad }, onceki: a, yeni: c });
    }
  }
  return { etki };
}

/** Yeni bölüm ya da sahne oluşturup aynı işlem grubunda sonuna yerleştirir. */
export function olusturVeYerlestir(b: AnlatiBaglami, ust: string, ad: string, tur: 'bolum' | 'sahne') {
  const { e } = b;
  const ustTur = turu(e, ust);
  if (!ustTur) throw new Error('Kayıt bulunamadı.');
  if (tur === 'bolum' && ustTur !== 'eser') throw new Error('Bölüm yalnızca bir esere eklenebilir.');
  if (tur === 'sahne' && ustTur !== 'eser' && ustTur !== 'bolum') throw new Error('Sahne yalnızca bir esere ya da bölüme eklenebilir.');
  const kardes = cocuklar(e, ust).filter((r) => (tur === 'bolum' ? r.tur === 'bolum' : r.tur !== 'bolum'));
  const kod = yeniKod();
  const konum = araKonum(kardes.length ? kardes[kardes.length - 1].konum : null, null);
  b.yaz([...b.kayitGirdileri(kod, { ad, tur, karar: 'kesin', ozet: '' }), { tur: 'anlati_yerlestir', veri: { kod, ust, konum, onceki: null } }], [kod, ust]);
  return { kod };
}

/** Bölümlerin türü (K46): önsöz ya da sonsöz; olağan bölüm listede yoktur. */
function bolumTurleri(e: EvrenVt, kodlar: string[]): Map<string, 'onsoz' | 'sonsoz'> {
  if (!kodlar.length) return new Map();
  return new Map(e.db.selectObjects(`SELECT kayit, deger FROM alan_degerleri WHERE alan='bolum_turu' AND kayit IN (${kodlar.map(() => '?').join(',')})`, kodlar)
    .map((r): [string, 'onsoz' | 'sonsoz'] => [r.kayit as string, JSON.parse(r.deger as string)]).filter(([, t]) => t === 'onsoz' || t === 'sonsoz'));
}

/** Bölümü buradan böl (K46): sahne ve bölümde ondan sonra gelen sahneler, hemen ardından gelen yeni bölüme taşınır.
 *  Yeni bölüm ve taşımalar tek işlem grubudur; geri alma hepsini birden geri alır. */
export function bolumBol(b: AnlatiBaglami, sahneKod: string, ad: string) {
  const { e } = b;
  if (turu(e, sahneKod) !== 'sahne') throw new Error('Yalnızca bir sahneden bölünebilir.');
  const bolum = ustBul(e, sahneKod);
  if (!bolum || turu(e, bolum) !== 'bolum') throw new Error('Sahne bir bölümün içinde değil.');
  const eser = ustBul(e, bolum);
  if (!eser) throw new Error('Bölüm bir eserin içinde değil.');
  const sahneler = cocuklar(e, bolum).filter((r) => r.tur !== 'bolum');
  const i = sahneler.findIndex((r) => r.kod === sahneKod);
  if (i <= 0) throw new Error('Bu sahne bölümün ilk sahnesi; bölmeye gerek yok.');
  const kardes = cocuklar(e, eser).filter((r) => r.tur === 'bolum');
  const j = kardes.findIndex((r) => r.kod === bolum);
  const sol = kardes[j].konum, sag = j + 1 < kardes.length ? kardes[j + 1].konum : null;
  const kod = yeniKod();
  const girdiler: IslemGirdisi[] = [...b.kayitGirdileri(kod, { ad: ad || 'Yeni bölüm', tur: 'bolum', karar: 'kesin', ozet: '' }),
    { tur: 'anlati_yerlestir', veri: { kod, ust: eser, konum: sag !== null && sol >= sag ? araKonum(sol, null) : araKonum(sol, sag), onceki: null } }];
  let onceki: string | null = null;
  for (const s of sahneler.slice(i)) {
    const konum = araKonum(onceki, null); onceki = konum;
    girdiler.push({ tur: 'anlati_yerlestir', veri: { kod: s.kod, ust: kod, konum, onceki: { ust: bolum, konum: s.konum } } });
  }
  b.yaz(girdiler, [kod, bolum, ...sahneler.slice(i).map((s) => s.kod)]);
  return { kod };
}

/** Bölmeyi geri alır: yeni bölümün sahneleri, sırası korunarak eski bölümün sonuna döner; yeni bölüm çöp kutusuna gider.
 *  Hepsi tek işlem grubudur. */
export function bolumBolGeriAl(b: AnlatiBaglami, yeni: string, eski: string) {
  const { e } = b;
  if (turu(e, yeni) !== 'bolum' || turu(e, eski) !== 'bolum') throw new Error('Bölüm bulunamadı.');
  const eskiSahneler = cocuklar(e, eski).filter((r) => r.tur !== 'bolum');
  let onceki = eskiSahneler.length ? eskiSahneler[eskiSahneler.length - 1].konum : null;
  const tasinan = cocuklar(e, yeni).filter((r) => r.tur !== 'bolum');
  const girdiler: IslemGirdisi[] = tasinan.map((s) => {
    const konum = araKonum(onceki, null); onceki = konum;
    return { tur: 'anlati_yerlestir', veri: { kod: s.kod, ust: eski, konum, onceki: { ust: yeni, konum: s.konum } } };
  });
  girdiler.push({ tur: 'kayit_sil', veri: { kod: yeni } });
  b.yaz(girdiler, [yeni, eski, ...tasinan.map((s) => s.kod)]);
}

/** Bölümü önsöz ya da sonsöz yapar (K46): tür yazılır, bölüm eserin başına ya da sonuna taşınır. null olağan bölüme
 *  döndürür ve yerine dokunmaz. */
export function bolumTuruYap(b: AnlatiBaglami, bolum: string, tur: 'onsoz' | 'sonsoz' | null) {
  const { e } = b;
  if (turu(e, bolum) !== 'bolum') throw new Error('Yalnızca bir bölüm ön söz ya da son söz olabilir.');
  const eser = ustBul(e, bolum);
  const ham = e.db.selectValue("SELECT deger FROM alan_degerleri WHERE kayit=? AND alan='bolum_turu'", [bolum]);
  const eski = typeof ham === 'string' ? JSON.parse(ham) as string : null;
  const girdiler: IslemGirdisi[] = [];
  if (eski !== tur) girdiler.push({ tur: 'kayit_alan', veri: { kod: bolum, alan: 'bolum_turu', ad: 'Bölümün türü', deger: tur, onceki: eski } });
  if (tur && eser) {
    const kardes = cocuklar(e, eser).filter((r) => r.tur === 'bolum' && r.kod !== bolum);
    const yer = e.db.selectObject('SELECT ust, konum FROM anlati WHERE kod=?', [bolum]);
    const konum = !kardes.length ? (yer?.konum as string) : tur === 'onsoz' ? araKonum(null, kardes[0].konum) : araKonum(kardes[kardes.length - 1].konum, null);
    if (konum !== yer?.konum) girdiler.push({ tur: 'anlati_yerlestir', veri: { kod: bolum, ust: eser, konum, onceki: yer ? { ust: yer.ust, konum: yer.konum } : null } });
  }
  if (girdiler.length) b.yaz(girdiler, [bolum, ...(eser ? [eser] : [])]);
}
