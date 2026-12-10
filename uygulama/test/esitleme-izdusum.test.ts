// Kuyruklu görüntü katmanı (Geri yükleme Aşama 2, PR 1): görüntü + ondan sonraki işlemler (kuyruk) ile kurulan
// tablolar, günlüğü baştan uygulamayla aynı olmalıdır. Geç gelen işlemde görüntü bırakılır. Örnek adlar uydurmadır.
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { Hizmet } from '../src/calisan/hizmet';
import { EvrenVt } from '../src/calisan/evren-vt';
import { IZDUSUM_SURUMU, IZDUSUM_TABLOLARI } from '../src/calisan/izdusum';
import { goruntuAl, goruntuDisaAktar, goruntuOzeti } from '../src/calisan/anlik-goruntu';
import { BellekTasiyici } from '../src/calisan/bellek-tasiyici';
import { IZDUSUM_ISLEM_ESIGI, sinirlar, type Tasiyici } from '../src/calisan/esitleme';
import { sikistir, sikistirmaAc } from '../src/alan/paket';
import { metinSemasi } from '../src/alan/metin-sema';
import type { Islem } from '../src/alan/islem';

type Sqlite3 = Awaited<ReturnType<typeof sqlite3InitModule>>;
let sqlite3: Sqlite3;
beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });

function cihaz(ad: string) {
  const dosyalar = new Map<string, Database>();
  return new Hizmet((d) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; }, ad, 'x',
    undefined, null, null, undefined, undefined, undefined, undefined, sqlite3);
}
const vt = (h: Hizmet, evren: string) => (h as unknown as { evren(k: string): EvrenVt }).evren(evren);
const SIRASIZ = new Set(['metin_yazanlari', 'metin_catismalari', 'arama_dizini']);
/** Bütün izdüşüm tabloları (89), satır sırasıyla; ikili sütunlar (paketlenmiş belge) yok sayılır. */
const tablolar = (db: Database) => Object.fromEntries(IZDUSUM_TABLOLARI.map((t) => {
  const satirlar = db.selectObjects(`SELECT * FROM ${t} ORDER BY rowid`)
    .map((r) => JSON.stringify(Object.fromEntries(Object.entries(r).filter(([, v]) => !(v instanceof Uint8Array)))));
  return [t, SIRASIZ.has(t) ? satirlar.sort() : satirlar];
}));
const s = metinSemasi.schema;
const metin = (h: Hizmet, evren: string, kayit: string, yazi: string) => h.metinKaydet({ evren, kayit, alan: 'govde',
  spans: pmNodeToSpans(metinSemasi, s.node('doc', null, [s.node('paragraph', null, [s.text(yazi)])])) as never, temel: h.metinAc({ evren, kayit, alan: 'govde' }).basliklar });

/** Çeşitli işlem türleri; `baslangic`ten `n`e kadar eklenir. */
function doldur(h: Hizmet, evren: string, kayitlar: string[], baslangic: number, n: number) {
  for (let i = baslangic; i < n; i++) {
    if (i % 5 === 0 || !kayitlar.length) kayitlar.push(h.kayitOlustur({ evren, ad: `Kayıt ${i}`, tur: i % 2 ? 'karakter' : 'sahne' }).kod);
    const k = kayitlar[i % kayitlar.length];
    if (i % 3 === 0) metin(h, evren, k, `Yazı ${i} ve bir sahne.`);
    else if (i % 7 === 0 && k !== kayitlar[0]) h.iliskiEkle({ evren, a: kayitlar[0], b: k, tur: 'dusman' });
    else h.kayitDegistir({ evren, kod: k, alan: 'ozet', deger: `Özet ${i}` });
  }
}

const anahtari = (i: Islem): [number, string, number] => [i.saat!, i.kurulum, i.sira];
type Bilgi = { izdusumSurumu: number; anahtar: [number, string, number]; islemSayisi: number };

/** Kaynak evrenden: ilk `once` işlemden sonra görüntü alır, `sonra` işlem daha ekler. */
function kaynak(once: number, sonra: number) {
  const m = cihaz('Masaüstü');
  const { kod: evren } = m.evrenOlustur({ ad: 'Kuzey' });
  const kayitlar: string[] = [];
  doldur(m, evren, kayitlar, 0, once);
  const e = vt(m, evren);
  const son = e.islemler(1, true)[0];
  const bilgi: Bilgi = { izdusumSurumu: IZDUSUM_SURUMU, anahtar: anahtari(son), islemSayisi: e.islemSayisi() };
  const veri = goruntuDisaAktar(sqlite3, e.db, bilgi.anahtar, bilgi.islemSayisi);
  doldur(m, evren, kayitlar, once, once + sonra);
  const hepsi = e.islemler();
  return { m, evren, e, veri, bilgi, hepsi, kuyruk: hepsi.slice(bilgi.islemSayisi) };
}

/** Günlüğü `uygulamasiz` alınmış (tabloları boş) yeni evren. */
function gunlukOlarak(islemler: Islem[]) {
  const db = new sqlite3.oo1.DB(':memory:');
  const e = new EvrenVt(db, 'baska');
  e.disaridanAl(islemler, true);
  return { db, e };
}

/** Başka bir cihazın geçerli kurulum kodu (geç gelen işlemin kaynağı). */
const yabanciKurulum = () => { const h = cihaz('Gezgin'); const { kod } = h.evrenOlustur({ ad: 'Öteki' }); return vt(h, kod).islemler(1, true)[0].kurulum; };

/** Görüntüden `gorulen` satırını siler: eski (Aşama 1) görüntü. */
function gorulensiz(veri: Uint8Array): Uint8Array {
  const d = new sqlite3.oo1.DB(':memory:');
  try {
    const p = sqlite3.wasm.allocFromTypedArray(veri);
    d.checkRc(sqlite3.capi.sqlite3_deserialize(d.pointer!, 'main', p, veri.byteLength, veri.byteLength,
      sqlite3.capi.SQLITE_DESERIALIZE_FREEONCLOSE | sqlite3.capi.SQLITE_DESERIALIZE_RESIZEABLE));
    d.exec("DELETE FROM tg_bilgi WHERE k='gorulen'");
    return sqlite3.capi.sqlite3_js_db_export(d);
  } finally { d.close(); }
}

describe('kuyruklu görüntü: tablolar günlüğü baştan uygulamayla aynı', () => {
  it('kuyruksuz: görüntü kullanılır, 89 tablo satır satır aynıdır', () => {
    const k = kaynak(60, 0);
    expect(k.kuyruk).toHaveLength(0);
    const { db, e } = gunlukOlarak(k.hepsi);
    expect(e.goruntudenKur(sqlite3, k.veri, k.bilgi, [])).toBe(true);
    expect(e.sonKurma).toEqual({ goruntudenMi: true, uygulanan: 0 });
    expect(tablolar(db)).toEqual(tablolar(k.e.db));
    expect(Object.keys(tablolar(db))).toHaveLength(IZDUSUM_TABLOLARI.length);
  });

  it('kuyruklu: görüntü + kuyruk uygulanır; sonuç hem kaynakla hem baştan kurmayla aynıdır', () => {
    const k = kaynak(60, 45);
    expect(k.kuyruk.length).toBeGreaterThanOrEqual(45);
    const a = gunlukOlarak(k.hepsi);
    expect(a.e.goruntudenKur(sqlite3, k.veri, k.bilgi, k.kuyruk)).toBe(true);
    expect(a.e.sonKurma).toEqual({ goruntudenMi: true, uygulanan: k.kuyruk.length });
    const b = gunlukOlarak(k.hepsi);
    b.e.yenidenKur('kurulum');
    expect(tablolar(a.db)).toEqual(tablolar(k.e.db));
    expect(tablolar(a.db)).toEqual(tablolar(b.db));
  });

  it('geç gelen işlem (görüntünün anahtarından önce) varsa görüntü bırakılır, günlükten baştan kurulur', () => {
    const k = kaynak(60, 20);
    const gec: Islem = { ...k.kuyruk[0], saat: k.bilgi.anahtar[0] - 5000, kurulum: yabanciKurulum(), sira: 1 };
    const hepsi = [...k.hepsi, gec];
    const a = gunlukOlarak(hepsi);
    expect(a.e.goruntudenKur(sqlite3, k.veri, k.bilgi, [gec, ...k.kuyruk])).toBe(false);
    expect(a.e.sonKurma?.goruntudenMi).toBe(false);
    const b = gunlukOlarak(hepsi);
    b.e.yenidenKur('kurulum');
    expect(tablolar(a.db)).toEqual(tablolar(b.db));
    // Görüntüden sonra gelen ama aynı anahtarlı (eşit) işlem de geç sayılır.
    const esit: Islem = { ...k.kuyruk[0], saat: k.bilgi.anahtar[0], kurulum: k.bilgi.anahtar[1], sira: k.bilgi.anahtar[2] };
    expect(esit && gunlukOlarak(k.hepsi.slice(0, k.bilgi.islemSayisi)).e.goruntudenKur(sqlite3, k.veri, k.bilgi, [esit])).toBe(false);
  });

  it('kuyruk günlükle tutmuyorsa (eksik işlem) görüntü bırakılır, hata fırlatılmaz', () => {
    const k = kaynak(60, 10);
    const a = gunlukOlarak(k.hepsi);
    expect(a.e.goruntudenKur(sqlite3, k.veri, k.bilgi, k.kuyruk.slice(1))).toBe(false);
    const b = gunlukOlarak(k.hepsi);
    b.e.yenidenKur('kurulum');
    expect(tablolar(a.db)).toEqual(tablolar(b.db));
  });

  it('gorulen\'siz eski görüntü: kuyruksuzken eski gibi kullanılır, kuyruklu iken günlükten kurulur', () => {
    const k0 = kaynak(60, 0);
    const eski0 = gorulensiz(k0.veri);
    const a = gunlukOlarak(k0.hepsi);
    expect(a.e.goruntudenKur(sqlite3, eski0, k0.bilgi)).toBe(true);
    expect(tablolar(a.db)).toEqual(tablolar(k0.e.db));

    const k = kaynak(60, 12);
    const eski = gorulensiz(k.veri);
    const c = gunlukOlarak(k.hepsi);
    expect(c.e.goruntudenKur(sqlite3, eski, k.bilgi, k.kuyruk)).toBe(false);
    expect(tablolar(c.db)).toEqual(tablolar(k.e.db));
  });

  it('bozuk görüntü baytı: hata fırlatmadan günlükten kurulur', () => {
    const k = kaynak(40, 8);
    const a = gunlukOlarak(k.hepsi);
    expect(a.e.goruntudenKur(sqlite3, new Uint8Array(k.veri.length).fill(7), k.bilgi, k.kuyruk)).toBe(false);
    expect(tablolar(a.db)).toEqual(tablolar(k.e.db));
  });
});

// ---------- Drive'a izdusum yazma ve temizlik (Geri yükleme Aşama 2, PR 2) ----------

function esitCihaz(ad: string, drive: Tasiyici) {
  const h = cihaz(ad);
  h.tasiyiciAyarla(drive);
  return h;
}

const driveDosyalari = (drive: BellekTasiyici, tur: string, evren?: string) =>
  [...drive.dosyalar.values()].filter((d) => d.ozellikler.tur === tur && (!evren || d.ozellikler.evren === evren));

describe('Drive\'a izdusum yazma ve temizlik (PR 2)', () => {
  const varsayilanParca = sinirlar.parca;
  afterEach(() => {
    sinirlar.parca = varsayilanParca;
    sinirlar.izdusumEsigi = IZDUSUM_ISLEM_ESIGI;
    vi.restoreAllMocks();
  });

  it('eşik altı evrende goruntu yazılsa bile izdusum yazılmaz', async () => {
    expect(IZDUSUM_ISLEM_ESIGI).toBe(1000);
    expect(sinirlar.izdusumEsigi).toBe(1000);
    sinirlar.parca = 5; // goruntu yazılmasını tetikle
    const drive = new BellekTasiyici();
    const m = esitCihaz('Masaüstü', drive);
    const { kod: evren } = m.evrenOlustur({ ad: 'Küçük' });
    doldur(m, evren, [], 0, 12);
    await m.esitle();
    expect(driveDosyalari(drive, 'goruntu', evren).length).toBeGreaterThanOrEqual(1);
    expect(driveDosyalari(drive, 'izdusum', evren)).toHaveLength(0);
  });

  it('eşik üstünde goruntu ile gzip izdusum yükler; meta tutar ve sonraki eşitlemede gereksiz yere yeniden yazmaz', async () => {
    sinirlar.izdusumEsigi = 20;
    sinirlar.parca = 15;
    const drive = new BellekTasiyici();
    const m = esitCihaz('Masaüstü', drive);
    const { kod: evren } = m.evrenOlustur({ ad: 'Büyük' });
    const kayitlar: string[] = [];
    doldur(m, evren, kayitlar, 0, 25);
    await m.esitle();

    expect(driveDosyalari(drive, 'goruntu', evren)).toHaveLength(1);
    const izler = driveDosyalari(drive, 'izdusum', evren);
    expect(izler).toHaveLength(1);
    const d = izler[0];
    const e = vt(m, evren);
    const son = e.islemler(1, true)[0];
    expect(d.ad).toMatch(new RegExp(`^dunya-atlasi-${evren}-izdusum-[a-z0-9]+-\\d+$`));
    expect(d.ozellikler).toMatchObject({
      uygulama: 'dunya-atlasi',
      evren,
      tur: 'izdusum',
      izdusumSurumu: String(IZDUSUM_SURUMU),
      saat: String(son.saat),
      aKurulum: son.kurulum,
      sira: String(son.sira),
      islem: String(e.islemSayisi()),
    });
    expect(d.ozellikler.ozet).toMatch(/^[0-9a-f]{64}$/);

    // İçerik gzip ile açılır, SHA-256 özeti tutar ve goruntudenKur ile 89 tabloyu kurar.
    const acik = await sikistirmaAc(d.veri);
    expect(await goruntuOzeti(acik)).toBe(d.ozellikler.ozet);
    const kurulan = gunlukOlarak(e.islemler());
    expect(kurulan.e.goruntudenKur(sqlite3, acik, {
      izdusumSurumu: Number(d.ozellikler.izdusumSurumu),
      anahtar: [Number(d.ozellikler.saat), d.ozellikler.aKurulum, Number(d.ozellikler.sira)],
      islemSayisi: Number(d.ozellikler.islem),
    })).toBe(true);
    expect(tablolar(kurulan.db)).toEqual(tablolar(e.db));

    // Az değişiklikle (yeni goruntu yazılmadan) tekrar eşitlemede izdusum yeniden yazılmaz.
    const ilkId = d.id;
    m.kayitDegistir({ evren, kod: kayitlar[0], alan: 'ozet', deger: 'Ufak değişim' });
    await m.esitle();
    expect(driveDosyalari(drive, 'izdusum', evren).map((x) => x.id)).toEqual([ilkId]);
  });

  it('izdüşüm sürümü değişince (uyumlu izdusum yoksa) goruntu olmadan da bir kez yazar', async () => {
    sinirlar.izdusumEsigi = 20;
    const drive = new BellekTasiyici();
    const m = esitCihaz('Masaüstü', drive);
    const { kod: evren } = m.evrenOlustur({ ad: 'Sürüm' });
    const kayitlar: string[] = [];
    doldur(m, evren, kayitlar, 0, 25);
    await m.esitle();

    // İlk eşitlemede uyumlu izdusum olmadığı için bir kez yazıldı.
    const ilk = driveDosyalari(drive, 'izdusum', evren);
    expect(ilk).toHaveLength(1);
    const ilkId = ilk[0].id;

    // Drive'daki izdusum dosyasının sürümünü eski sürümmüş gibi değiştir (sürüm yükseldi benzetimi).
    drive.dosyalar.get(ilkId)!.ozellikler.izdusumSurumu = String(IZDUSUM_SURUMU - 1);
    await m.esitle();

    // Eski kendi dosyası silinmiş, yerine güncel sürümlü yeni izdusum yazılmış olmalı.
    const ikinci = driveDosyalari(drive, 'izdusum', evren);
    expect(ikinci).toHaveLength(1);
    expect(ikinci[0].id).not.toBe(ilkId);
    expect(Number(ikinci[0].ozellikler.izdusumSurumu)).toBe(IZDUSUM_SURUMU);

    // Bir kez daha eşitlemede artık uyumlu olduğu için tekrar yazılmaz.
    const ikinciId = ikinci[0].id;
    await m.esitle();
    expect(driveDosyalari(drive, 'izdusum', evren).map((x) => x.id)).toEqual([ikinciId]);
  });

  it('deneme kopyası da aynı eşikle izdusum yazar (ana özelliğiyle); eşik altı yazmaz', async () => {
    sinirlar.izdusumEsigi = 20;
    const drive = new BellekTasiyici();
    const m = esitCihaz('Masaüstü', drive);
    const { kod: evren } = m.evrenOlustur({ ad: 'Ana' });
    const kayitlar: string[] = [];
    doldur(m, evren, kayitlar, 0, 5); // ana evren eşik altında
    const { kod: kucukDal } = m.dalOlustur({ evren, ad: 'Küçük dal' });
    const { kod: buyukDal } = m.dalOlustur({ evren, ad: 'Büyük dal' });
    doldur(m, buyukDal, [], 0, 25);
    await m.esitle();

    expect(driveDosyalari(drive, 'izdusum', evren)).toHaveLength(0);
    expect(driveDosyalari(drive, 'izdusum', kucukDal)).toHaveLength(0);
    const dalIz = driveDosyalari(drive, 'izdusum', buyukDal);
    expect(dalIz).toHaveLength(1);
    expect(dalIz[0].ozellikler.ana).toBe(evren);
    expect(Number(dalIz[0].ozellikler.izdusumSurumu)).toBe(IZDUSUM_SURUMU);
  });

  it('izdusum yükleme hatası eşitlemeyi durdurmaz: günlüğe 1 satır yazar, eski izdusumu silmez', async () => {
    sinirlar.izdusumEsigi = 20;
    sinirlar.parca = 15;
    const drive = new BellekTasiyici();
    const m = esitCihaz('Masaüstü', drive);
    const { kod: evren } = m.evrenOlustur({ ad: 'Hata' });
    const kayitlar: string[] = [];
    doldur(m, evren, kayitlar, 0, 25);
    await m.esitle();
    const ilkId = driveDosyalari(drive, 'izdusum', evren)[0].id;

    // Yeni goruntu + izdusum tetikleyecek kadar işlem ekle, ama izdusum yüklemesi hata versin.
    doldur(m, evren, kayitlar, 25, 45);
    const gercekYukle = drive.yukle.bind(drive);
    vi.spyOn(drive, 'yukle').mockImplementation(async (ad, ozellikler, veri, id) => {
      if (ozellikler.tur === 'izdusum') throw new Error('Geçici ağ hatası');
      return gercekYukle(ad, ozellikler, veri, id);
    });
    const uyari = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const durum = await m.esitle();
    expect(durum.hata).toBeNull();
    expect(uyari).toHaveBeenCalledTimes(1);
    expect(String(uyari.mock.calls[0][0])).toContain('Geçici ağ hatası');
    // Eşitleme normal tamamlandı (yalnizBuCihazda = 0) ve eski izdusum silinmedi.
    expect(m.esitlemeDurumu().evrenler[0].yalnizBuCihazda).toBe(0);
    expect(driveDosyalari(drive, 'izdusum', evren).map((x) => x.id)).toEqual([ilkId]);
  });

  it('temizlik yalnızca bu cihazın eski izdusum dosyasını siler; başka cihazınkine dokunmaz', async () => {
    sinirlar.izdusumEsigi = 20;
    sinirlar.parca = 15;
    const drive = new BellekTasiyici();
    const m = esitCihaz('Masaüstü', drive);
    const t = esitCihaz('Tablet', drive);
    const { kod: evren } = m.evrenOlustur({ ad: 'İkili' });
    const kayitlar: string[] = [];
    doldur(m, evren, kayitlar, 0, 25);
    await m.esitle();
    const mIlkId = driveDosyalari(drive, 'izdusum', evren)[0].id;

    await t.evreniIndir({ kod: evren });
    // Tablet yeni goruntu + kendi izdusumunu yazsın.
    doldur(t, evren, [...kayitlar], 25, 45);
    await t.esitle();
    const tIzler = driveDosyalari(drive, 'izdusum', evren);
    expect(tIzler).toHaveLength(2);
    const tId = tIzler.find((d) => d.id !== mIlkId)!.id;

    // Masaüstü yeni goruntu + yeni izdusum yazınca kendi eskisini siler, tabletinkine dokunmaz.
    doldur(m, evren, kayitlar, 45, 70);
    await m.esitle();
    const sonIzler = driveDosyalari(drive, 'izdusum', evren);
    expect(sonIzler).toHaveLength(2);
    expect(sonIzler.some((d) => d.id === tId)).toBe(true);
    expect(sonIzler.some((d) => d.id === mIlkId)).toBe(false);
  });
});

// ---------- Yeni cihazda görüntüden kurma (Geri yükleme Aşama 2, PR 3) ----------

function silinebilirCihaz(ad: string, drive: Tasiyici) {
  const dosyalar = new Map<string, Database>();
  const h = new Hizmet(
    (d) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; },
    ad, 'x', undefined, null, null, undefined, undefined,
    (d) => { dosyalar.delete(d); },
    () => [...dosyalar.keys()],
    sqlite3,
  );
  h.tasiyiciAyarla(drive);
  return { h, dosyalar };
}

function goruntusuzCihaz(ad: string, drive: Tasiyici) {
  const dosyalar = new Map<string, Database>();
  const h = new Hizmet((d) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; }, ad, 'x');
  h.tasiyiciAyarla(drive);
  return h;
}

describe('Yeni cihazda görüntüden kurma (PR 3)', () => {
  const varsayilanParca = sinirlar.parca;
  afterEach(() => {
    sinirlar.parca = varsayilanParca;
    sinirlar.izdusumEsigi = IZDUSUM_ISLEM_ESIGI;
    vi.restoreAllMocks();
  });

  it('görüntülü indirme (0 kuyruk ve kuyruklu) 89 tabloda tam günlükten kurmayla satır satır aynıdır; en büyük izdusum seçilir', async () => {
    sinirlar.izdusumEsigi = 20;
    sinirlar.parca = 200; // sonraki eklemelerde yeni goruntu/izdusum yazılmasın, kuyruk oluşsun
    const drive = new BellekTasiyici();
    const m = esitCihaz('Masaüstü', drive);
    const { kod: evren } = m.evrenOlustur({ ad: 'Atlas' });
    const kayitlar: string[] = [];
    doldur(m, evren, kayitlar, 0, 25);
    await m.esitle();
    expect(driveDosyalari(drive, 'izdusum', evren)).toHaveLength(1);

    // 0 kuyruk: yeni cihaz doğrudan görüntüden kurar.
    const y0 = esitCihaz('Yeni 0', drive);
    await y0.evreniIndir({ kod: evren });
    expect(vt(y0, evren).sonKurma).toEqual({ goruntudenMi: true, uygulanan: 0 });
    expect(vt(y0, evren).meta('yarim')).toBeUndefined();
    expect(tablolar(vt(y0, evren).db)).toEqual(tablolar(vt(m, evren).db));

    // Daha az işlemli ikinci bir izdusum dosyası ekle; en yüksek islem sayılı olan seçilmeli.
    const asilIz = driveDosyalari(drive, 'izdusum', evren)[0];
    await drive.yukle('dunya-atlasi-eski-kucuk', { ...asilIz.ozellikler, islem: '10', zaman: String(Date.now() + 99_999) }, asilIz.veri);

    // Kuyruklu: Masaüstü yeni işlemler ekleyip parça olarak eşitler (yeni izdusum yazılmaz).
    const oncekiSayi = vt(m, evren).islemSayisi();
    doldur(m, evren, kayitlar, 25, 37);
    await m.esitle();
    const kuyrukSayisi = vt(m, evren).islemSayisi() - oncekiSayi;
    expect(kuyrukSayisi).toBeGreaterThan(0);

    const yKuyruk = esitCihaz('Yeni Kuyruklu', drive);
    await yKuyruk.evreniIndir({ kod: evren });
    expect(vt(yKuyruk, evren).sonKurma).toEqual({ goruntudenMi: true, uygulanan: kuyrukSayisi });
    expect(vt(yKuyruk, evren).meta('yarim')).toBeUndefined();

    // Tam günlükten kuran (sqlite3'süz) cihazla 89 tablo tam eşdeğerlik.
    const yEski = goruntusuzCihaz('Eski', drive);
    await yEski.evreniIndir({ kod: evren });
    expect(vt(yEski, evren).sonKurma).toBeNull();
    expect(tablolar(vt(yKuyruk, evren).db)).toEqual(tablolar(vt(yEski, evren).db));
    expect(tablolar(vt(yKuyruk, evren).db)).toEqual(tablolar(vt(m, evren).db));
    expect(Object.keys(tablolar(vt(yKuyruk, evren).db))).toHaveLength(IZDUSUM_TABLOLARI.length);

    // İndirilen evrene yazılabilmeli ve geri eşitlenebilmeli.
    const yeniKayit = yKuyruk.kayitOlustur({ evren, ad: 'Yeni Cihazdan', tur: 'karakter' }).kod;
    await yKuyruk.esitle();
    await m.esitle();
    expect(vt(m, evren).db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [yeniKayit])).toBe('Yeni Cihazdan');
  });

  it('uyumsuz izdusum sürümü: indirilmeden yok sayılır, eski yolla tam günlükten kurulur', async () => {
    sinirlar.izdusumEsigi = 20;
    const drive = new BellekTasiyici();
    const m = esitCihaz('Masaüstü', drive);
    const { kod: evren } = m.evrenOlustur({ ad: 'Sürüm Farkı' });
    doldur(m, evren, [], 0, 25);
    await m.esitle();

    const iz = driveDosyalari(drive, 'izdusum', evren)[0];
    drive.dosyalar.get(iz.id)!.ozellikler.izdusumSurumu = String(IZDUSUM_SURUMU - 1);
    const indirCasus = vi.spyOn(drive, 'indir');

    const y = esitCihaz('Yeni', drive);
    await y.evreniIndir({ kod: evren });
    expect(indirCasus.mock.calls.some(([id]) => id === iz.id)).toBe(false);
    expect(vt(y, evren).sonKurma).toBeNull();
    expect(tablolar(vt(y, evren).db)).toEqual(tablolar(vt(m, evren).db));
  });

  it('bozuk görüntü (gzip hatası, özet uyuşmazlığı, bozuk sqlite baytı, indirme hatası): sessizce eski yola döner', async () => {
    sinirlar.izdusumEsigi = 20;
    const drive = new BellekTasiyici();
    const m = esitCihaz('Masaüstü', drive);
    const { kod: evren } = m.evrenOlustur({ ad: 'Bozuk' });
    doldur(m, evren, [], 0, 25);
    await m.esitle();
    const beklenen = tablolar(vt(m, evren).db);
    const iz = driveDosyalari(drive, 'izdusum', evren)[0];
    const asilVeri = iz.veri;
    const asilOzet = iz.ozellikler.ozet;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});

    // 1. Gzip açma hatası (geçersiz baytlar)
    drive.dosyalar.get(iz.id)!.veri = new Uint8Array([1, 2, 3, 4, 5]);
    const y1 = esitCihaz('Bozuk Gzip', drive);
    await y1.evreniIndir({ kod: evren });
    expect(vt(y1, evren).sonKurma).toBeNull();
    expect(tablolar(vt(y1, evren).db)).toEqual(beklenen);

    // 2. Geçerli gzip ama SHA-256 özeti tutmuyor
    drive.dosyalar.get(iz.id)!.veri = asilVeri;
    drive.dosyalar.get(iz.id)!.ozellikler.ozet = '0'.repeat(64);
    const y2 = esitCihaz('Yanlış Özet', drive);
    await y2.evreniIndir({ kod: evren });
    expect(vt(y2, evren).sonKurma).toBeNull();
    expect(tablolar(vt(y2, evren).db)).toEqual(beklenen);

    // 3. Geçerli gzip + tutan SHA-256, ama içi SQLite değil → goruntudenKur yenidenKur'a düşer
    const cop = new Uint8Array(4096).fill(9);
    drive.dosyalar.get(iz.id)!.veri = await sikistir(cop);
    drive.dosyalar.get(iz.id)!.ozellikler.ozet = await goruntuOzeti(cop);
    const y3 = esitCihaz('Bozuk SQLite', drive);
    await y3.evreniIndir({ kod: evren });
    expect(vt(y3, evren).sonKurma?.goruntudenMi).toBe(false);
    expect(vt(y3, evren).meta('yarim')).toBeUndefined();
    expect(tablolar(vt(y3, evren).db)).toEqual(beklenen);

    // 4. İndirme hatası → eski yol
    drive.dosyalar.get(iz.id)!.veri = asilVeri;
    drive.dosyalar.get(iz.id)!.ozellikler.ozet = asilOzet;
    const gercekIndir = drive.indir.bind(drive);
    vi.spyOn(drive, 'indir').mockImplementation(async (id) => {
      if (id === iz.id) throw new Error('İndirme koptu');
      return gercekIndir(id);
    });
    const y4 = esitCihaz('İndirme Hatası', drive);
    await y4.evreniIndir({ kod: evren });
    expect(vt(y4, evren).sonKurma).toBeNull();
    expect(tablolar(vt(y4, evren).db)).toEqual(beklenen);
  });

  it('geç gelen işlem (görüntünün anahtarından önce saatli): görüntü bırakılır, tam günlükten eksiksiz kurulur', async () => {
    sinirlar.izdusumEsigi = 20;
    sinirlar.parca = 200;
    const drive = new BellekTasiyici();
    const m = esitCihaz('Masaüstü', drive);
    const t = esitCihaz('Tablet', drive);
    const { kod: evren } = m.evrenOlustur({ ad: 'Geç Gelen' });
    const kayitlar: string[] = [];
    doldur(m, evren, kayitlar, 0, 5);
    await m.esitle();
    await t.evreniIndir({ kod: evren });

    // Tablet çevrimdışıyken erken saatli bir işlem yapar; Masaüstü sonra 25 işlem yapıp izdusum yükler.
    const gecKod = t.kayitOlustur({ evren, ad: 'Çevrimdışı Erken Kayıt', tur: 'karakter' }).kod;
    doldur(m, evren, kayitlar, 5, 30);
    await m.esitle();
    expect(driveDosyalari(drive, 'izdusum', evren)).toHaveLength(1);

    // Tablet sonradan eşitler: geç gelen parça Drive'a girer, uyumlu izdusum zaten olduğu için yeni izdusum yazılmaz.
    await t.esitle();
    await m.esitle();

    vi.spyOn(console, 'info').mockImplementation(() => {});
    const y = esitCihaz('Yeni', drive);
    await y.evreniIndir({ kod: evren });
    expect(vt(y, evren).sonKurma?.goruntudenMi).toBe(false);
    expect(vt(y, evren).db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [gecKod])).toBe('Çevrimdışı Erken Kayıt');
    expect(tablolar(vt(y, evren).db)).toEqual(tablolar(vt(m, evren).db));
  });

  it('meta=yarim ile yarıda kalma: açılışta yenidenKur ile tam kurulur (veri kaybı yok); yeniden indirme yarımı temizler', async () => {
    sinirlar.izdusumEsigi = 20;
    const drive = new BellekTasiyici();
    const m = esitCihaz('Masaüstü', drive);
    const { kod: evren } = m.evrenOlustur({ ad: 'Yarım Kalan' });
    doldur(m, evren, [], 0, 25);
    await m.esitle();
    const beklenen = tablolar(vt(m, evren).db);

    // 1. Günlük uygulamasiz yazılıp meta='yarim' kalmış bir veritabanı açıldığında EvrenVt tam kurulum yapar.
    const yarimDb = new sqlite3.oo1.DB(':memory:');
    const ilk = new EvrenVt(yarimDb, 'yeni1');
    yarimDb.exec("INSERT INTO meta VALUES('yarim', '1') ON CONFLICT(k) DO UPDATE SET v=excluded.v");
    ilk.disaridanAl(vt(m, evren).islemler(), true);
    expect(Number(yarimDb.selectValue('SELECT count(*) FROM kayitlar'))).toBe(0); // tablolar henüz boş

    const acilan = new EvrenVt(yarimDb, 'yeni1');
    expect(acilan.meta('yarim')).toBeUndefined();
    expect(acilan.sonKurma?.goruntudenMi).toBe(false);
    expect(tablolar(yarimDb)).toEqual(beklenen);

    // 2. Yarım kalmış dosya diskte dururken yeniden evreniIndir çağrıldığında yarım temizlenip görüntüden kurulur.
    const { h: y, dosyalar } = silinebilirCihaz('Yeniden İndir', drive);
    const eskiYarim = new sqlite3.oo1.DB(':memory:');
    new EvrenVt(eskiYarim, 'eski');
    eskiYarim.exec("INSERT INTO meta VALUES('yarim', '1') ON CONFLICT(k) DO UPDATE SET v=excluded.v");
    dosyalar.set(`/evren-${evren}.db`, eskiYarim);

    await y.evreniIndir({ kod: evren });
    expect(vt(y, evren).sonKurma?.goruntudenMi).toBe(true);
    expect(vt(y, evren).meta('yarim')).toBeUndefined();
    expect(tablolar(vt(y, evren).db)).toEqual(beklenen);
  });

  it('görüntü yokken eski yolla tam günlükten eksiksiz kurulur', async () => {
    sinirlar.izdusumEsigi = 20;
    const drive = new BellekTasiyici();
    const m = esitCihaz('Masaüstü', drive);
    const { kod: evren } = m.evrenOlustur({ ad: 'Görüntüsüz' });
    doldur(m, evren, [], 0, 10); // eşik altında → izdusum yok
    await m.esitle();
    expect(driveDosyalari(drive, 'izdusum', evren)).toHaveLength(0);

    const y = esitCihaz('Yeni', drive);
    await y.evreniIndir({ kod: evren });
    expect(vt(y, evren).sonKurma).toBeNull();
    expect(tablolar(vt(y, evren).db)).toEqual(tablolar(vt(m, evren).db));
  });
});

// ---------- Uygulamasız alımda boş yerel görüntü ----------

describe('uygulamasız alım ve yerel görüntü', () => {
  const varsayilanAralik = EvrenVt.goruntuAraligi, varsayilanParca = sinirlar.parca;
  afterEach(() => {
    EvrenVt.goruntuAraligi = varsayilanAralik;
    sinirlar.parca = varsayilanParca;
    sinirlar.izdusumEsigi = IZDUSUM_ISLEM_ESIGI;
    vi.restoreAllMocks();
  });
  const yerelGoruntuler = (db: Database) => db.selectObjects('SELECT * FROM goruntuler');

  it('görüntüyle indirilen cihazda boş görüntü kalmaz; arada kalan geç işlem uygulanır', async () => {
    EvrenVt.goruntuAraligi = 20;
    sinirlar.izdusumEsigi = 20; sinirlar.parca = 200;
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const drive = new BellekTasiyici();
    const m = esitCihaz('Masaüstü', drive);
    const t = esitCihaz('Tablet', drive);
    const { kod: evren } = m.evrenOlustur({ ad: 'Kuzey' });
    const kayitlar: string[] = [];
    doldur(m, evren, kayitlar, 0, 5);
    await m.esitle();
    await t.evreniIndir({ kod: evren });
    doldur(m, evren, kayitlar, 5, 60);
    await m.esitle();

    const y = esitCihaz('Yeni', drive);
    await y.evreniIndir({ kod: evren });
    expect(vt(y, evren).sonKurma?.goruntudenMi).toBe(true);
    for (const g of yerelGoruntuler(vt(y, evren).db)) {
      expect(vt(y, evren).db.selectValue(`SELECT count(*) FROM goruntu${g.yuva}_kayitlar`)).toBeGreaterThan(0);
    }

    // Tabletin işlemi indirmeden sonra, ama masaüstünün son işlemlerinden önceye düşer.
    await t.esitle();
    const gec = t.kayitOlustur({ evren, ad: 'Erken', tur: 'karakter' }).kod;
    await new Promise((r) => setTimeout(r, 5));
    doldur(m, evren, kayitlar, 60, 75);
    await m.esitle();
    await y.esitle();
    await t.esitle();
    await y.esitle();
    await m.esitle();
    expect(vt(y, evren).db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [gec])).toBe('Erken');
    expect(tablolar(vt(y, evren).db)).toEqual(tablolar(vt(m, evren).db));
  });

  it('diskte boş görüntüsü kalmış evren açılışta düzelir (bozulmuş tablolar dahil)', () => {
    const k = kaynak(60, 10);
    const { db, e } = gunlukOlarak(k.hepsi);
    // Eski sürümün bıraktığı hâl: boş tablolardan alınmış görüntü, tablolar da eksik.
    const son = e.islemler(1, true)[0];
    db.exec('BEGIN');
    goruntuAl(db, anahtari(son), e.islemSayisi());
    db.exec('COMMIT');
    const acilan = new EvrenVt(db, 'baska');
    expect(yerelGoruntuler(db)).toHaveLength(0);
    expect(acilan.sonKurma?.goruntudenMi).toBe(false);
    expect(tablolar(db)).toEqual(tablolar(k.e.db));
  });

  it('sağlam görüntü açılışta korunur', () => {
    EvrenVt.goruntuAraligi = 20;
    const k = kaynak(60, 0);
    const onceki = yerelGoruntuler(k.e.db);
    expect(onceki.length).toBeGreaterThan(0);
    const acilan = new EvrenVt(k.e.db, 'baska');
    expect(yerelGoruntuler(k.e.db)).toEqual(onceki);
    expect(acilan.sonKurma).toBeNull();
  });
});
