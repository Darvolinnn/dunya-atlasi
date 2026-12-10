// Geri yükleme Aşama 2: iki cihazlı Drive izdüşüm yazma, temizlik, seçim ve geç işlem sınamaları.
// Örnek adlar uydurmadır.
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { Hizmet } from '../src/calisan/hizmet';
import { EvrenVt } from '../src/calisan/evren-vt';
import { IZDUSUM_SURUMU, IZDUSUM_TABLOLARI } from '../src/calisan/izdusum';
import { BellekTasiyici } from '../src/calisan/bellek-tasiyici';
import { IZDUSUM_ISLEM_ESIGI, sinirlar, type Tasiyici } from '../src/calisan/esitleme';
import { metinSemasi } from '../src/alan/metin-sema';

type Sqlite3 = Awaited<ReturnType<typeof sqlite3InitModule>>;
let sqlite3: Sqlite3;
beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });

function cihaz(ad: string) {
  const dosyalar = new Map<string, Database>();
  return new Hizmet(
    (d) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; },
    ad, 'x', undefined, null, null, undefined, undefined, undefined, undefined, sqlite3,
  );
}

function esitCihaz(ad: string, drive: Tasiyici) {
  const h = cihaz(ad);
  h.tasiyiciAyarla(drive);
  return h;
}

const vt = (h: Hizmet, evren: string) => (h as unknown as { evren(k: string): EvrenVt }).evren(evren);
const driveDosyalari = (drive: BellekTasiyici, tur: string, evren?: string) =>
  [...drive.dosyalar.values()].filter((d) => d.ozellikler.tur === tur && (!evren || d.ozellikler.evren === evren));

const SIRASIZ = new Set(['metin_yazanlari', 'metin_catismalari', 'arama_dizini']);
const tablolar = (db: Database) => Object.fromEntries(IZDUSUM_TABLOLARI.map((t) => {
  const satirlar = db.selectObjects(`SELECT * FROM ${t} ORDER BY rowid`)
    .map((r) => JSON.stringify(Object.fromEntries(Object.entries(r).filter(([, v]) => !(v instanceof Uint8Array)))));
  return [t, SIRASIZ.has(t) ? satirlar.sort() : satirlar];
}));

const s = metinSemasi.schema;
const metin = (h: Hizmet, evren: string, kayit: string, yazi: string) => h.metinKaydet({
  evren, kayit, alan: 'govde',
  spans: pmNodeToSpans(metinSemasi, s.node('doc', null, [s.node('paragraph', null, [s.text(yazi)])])) as never,
  temel: h.metinAc({ evren, kayit, alan: 'govde' }).basliklar,
});

function doldur(h: Hizmet, evren: string, kayitlar: string[], baslangic: number, n: number) {
  for (let i = baslangic; i < n; i++) {
    if (i % 5 === 0 || !kayitlar.length) kayitlar.push(h.kayitOlustur({ evren, ad: `Kayıt ${i}`, tur: i % 2 ? 'karakter' : 'sahne' }).kod);
    const k = kayitlar[i % kayitlar.length];
    if (i % 3 === 0) metin(h, evren, k, `Yazı ${i} ve bir sahne.`);
    else if (i % 7 === 0 && k !== kayitlar[0]) h.iliskiEkle({ evren, a: kayitlar[0], b: k, tur: 'dusman' });
    else h.kayitDegistir({ evren, kod: k, alan: 'ozet', deger: `Özet ${i}` });
  }
}

describe('İki cihazlı Drive izdüşüm yazma, temizlik ve indirme (Geri yükleme A2)', () => {
  const varsayilanParca = sinirlar.parca;
  const varsayilanAralik = EvrenVt.goruntuAraligi;

  afterEach(() => {
    sinirlar.parca = varsayilanParca;
    sinirlar.izdusumEsigi = IZDUSUM_ISLEM_ESIGI;
    EvrenVt.goruntuAraligi = varsayilanAralik;
    vi.restoreAllMocks();
  });

  it('A ve B eşiği aşıp izdüşüm yükler: A temizliği B\'nin izdüşümünü silmez, yalnız kendi kurulumunu siler', async () => {
    sinirlar.izdusumEsigi = 20;
    sinirlar.parca = 15;
    const drive = new BellekTasiyici();
    const a = esitCihaz('Cihaz A', drive);
    const b = esitCihaz('Cihaz B', drive);
    const { kod: evren } = a.evrenOlustur({ ad: 'İki Cihaz' });
    const kayitlar: string[] = [];

    // A eşiği aşıp ilk izdüşümünü yükler.
    doldur(a, evren, kayitlar, 0, 25);
    await a.esitle();
    const aIlk = driveDosyalari(drive, 'izdusum', evren);
    expect(aIlk).toHaveLength(1);
    const aIlkId = aIlk[0].id;
    const aKurulum = aIlk[0].ozellikler.kurulum;

    // B evreni indirir, kendi işlemlerini yapıp ikinci izdüşümü yükler.
    await b.evreniIndir({ kod: evren });
    doldur(b, evren, [...kayitlar], 25, 45);
    await b.esitle();
    const ikiIz = driveDosyalari(drive, 'izdusum', evren);
    expect(ikiIz).toHaveLength(2);
    const bDosya = ikiIz.find((d) => d.id !== aIlkId)!;
    expect(bDosya.ozellikler.kurulum).not.toBe(aKurulum);

    // A yeni görüntü + izdüşüm yükler; kendi eski izdüşümü silinir, B'ninki kalır.
    doldur(a, evren, kayitlar, 45, 70);
    await a.esitle();
    const sonIz = driveDosyalari(drive, 'izdusum', evren);
    expect(sonIz).toHaveLength(2);
    expect(sonIz.some((d) => d.id === bDosya.id)).toBe(true);
    expect(sonIz.some((d) => d.id === aIlkId)).toBe(false);
    expect(sonIz.filter((d) => d.ozellikler.kurulum === aKurulum)).toHaveLength(1);
    expect(sonIz.filter((d) => d.ozellikler.kurulum === bDosya.ozellikler.kurulum)).toHaveLength(1);
  });

  it('A sürüm N, B sürüm N+1 izdüşüm yükler: yeni cihaz yalnız uyumlu olanı seçer; uyumlu yoksa tam günlükten kurar', async () => {
    sinirlar.izdusumEsigi = 20;
    sinirlar.parca = 15;
    const drive = new BellekTasiyici();
    const a = esitCihaz('Cihaz A', drive);
    const b = esitCihaz('Cihaz B', drive);
    const { kod: evren } = a.evrenOlustur({ ad: 'Sürüm Seçimi' });
    const kayitlar: string[] = [];

    doldur(a, evren, kayitlar, 0, 25);
    await a.esitle();
    const aIz = driveDosyalari(drive, 'izdusum', evren)[0];

    await b.evreniIndir({ kod: evren });
    doldur(b, evren, [...kayitlar], 25, 45);
    await b.esitle();
    const bIz = driveDosyalari(drive, 'izdusum', evren).find((d) => d.id !== aIz.id)!;

    // B'nin izdüşümü daha çok işlemli ama sürüm N+1 (uyumsuz).
    drive.dosyalar.get(bIz.id)!.ozellikler.izdusumSurumu = String(IZDUSUM_SURUMU + 1);
    expect(Number(bIz.ozellikler.islem)).toBeGreaterThan(Number(aIz.ozellikler.islem));

    const indirCasus = vi.spyOn(drive, 'indir');
    const c = esitCihaz('Yeni C', drive);
    await c.evreniIndir({ kod: evren });

    expect(indirCasus.mock.calls.some(([id]) => id === aIz.id)).toBe(true);
    expect(indirCasus.mock.calls.some(([id]) => id === bIz.id)).toBe(false);
    expect(vt(c, evren).sonKurma?.goruntudenMi).toBe(true);
    expect(tablolar(vt(c, evren).db)).toEqual(tablolar(vt(b, evren).db));

    // A'nın izdüşümü de uyumsuz (N-1) yapılırsa hiçbir izdüşüm indirilmez, tam günlükten kurulur.
    drive.dosyalar.get(aIz.id)!.ozellikler.izdusumSurumu = String(IZDUSUM_SURUMU - 1);
    indirCasus.mockClear();

    const d = esitCihaz('Yeni D', drive);
    await d.evreniIndir({ kod: evren });

    expect(indirCasus.mock.calls.some(([id]) => id === aIz.id || id === bIz.id)).toBe(false);
    expect(vt(d, evren).sonKurma).toBeNull();
    expect(tablolar(vt(d, evren).db)).toEqual(tablolar(vt(b, evren).db));
  });

  it('iki uyumlu izdüşümde işlem sayısı büyük olan seçilir; eşitse zamanı yeni olan seçilir', async () => {
    sinirlar.izdusumEsigi = 20;
    sinirlar.parca = 15;
    const drive = new BellekTasiyici();
    const a = esitCihaz('Cihaz A', drive);
    const b = esitCihaz('Cihaz B', drive);
    const { kod: evren } = a.evrenOlustur({ ad: 'Öncelik' });
    const kayitlar: string[] = [];

    doldur(a, evren, kayitlar, 0, 25);
    await a.esitle();
    const aIz = driveDosyalari(drive, 'izdusum', evren)[0];

    await b.evreniIndir({ kod: evren });
    doldur(b, evren, [...kayitlar], 25, 45);
    await b.esitle();
    const bIz = driveDosyalari(drive, 'izdusum', evren).find((d) => d.id !== aIz.id)!;

    // 1) A'nın zamanı daha yeni olsa bile işlem sayısı büyük olan B seçilmeli.
    const simdi = Date.now();
    drive.dosyalar.get(aIz.id)!.ozellikler.zaman = String(simdi + 60_000);
    drive.dosyalar.get(bIz.id)!.ozellikler.zaman = String(simdi);
    expect(Number(bIz.ozellikler.islem)).toBeGreaterThan(Number(aIz.ozellikler.islem));

    const indirCasus = vi.spyOn(drive, 'indir');
    const c1 = esitCihaz('Yeni Büyük İşlem', drive);
    await c1.evreniIndir({ kod: evren });
    expect(indirCasus.mock.calls.some(([id]) => id === bIz.id)).toBe(true);
    expect(indirCasus.mock.calls.some(([id]) => id === aIz.id)).toBe(false);
    expect(vt(c1, evren).sonKurma?.goruntudenMi).toBe(true);

    // 2) İşlem sayıları eşitken zamanı yeni olan seçilmeli.
    const eskiKopya = await drive.yukle(
      `dunya-atlasi-${evren}-izdusum-eski-1`,
      { ...bIz.ozellikler, zaman: String(simdi - 10_000) },
      bIz.veri,
    );
    drive.dosyalar.get(bIz.id)!.ozellikler.zaman = String(simdi + 10_000);
    // A'yı eşitleme dışına çıkarmak için daha küçük islemde bırakıyoruz; bIz ile eskiKopya eşit islemde.
    indirCasus.mockClear();

    const c2 = esitCihaz('Yeni Eşit İşlem', drive);
    await c2.evreniIndir({ kod: evren });
    expect(indirCasus.mock.calls.some(([id]) => id === bIz.id)).toBe(true);
    expect(indirCasus.mock.calls.some(([id]) => id === eskiKopya.id)).toBe(false);
    expect(vt(c2, evren).sonKurma?.goruntudenMi).toBe(true);
    expect(tablolar(vt(c2, evren).db)).toEqual(tablolar(vt(b, evren).db));
  });

  it('yeni cihaz A\'nın izdüşümüyle kurulduktan sonra B\'den izdüşüm anahtarından önce saatli geç işlem gelir', async () => {
    EvrenVt.goruntuAraligi = 15;
    sinirlar.izdusumEsigi = 20;
    sinirlar.parca = 200;
    vi.spyOn(console, 'info').mockImplementation(() => {});

    const drive = new BellekTasiyici();
    const a = esitCihaz('Cihaz A', drive);
    const b = esitCihaz('Cihaz B', drive);
    const { kod: evren } = a.evrenOlustur({ ad: 'Geç İşlem' });
    const kayitlar: string[] = [];

    doldur(a, evren, kayitlar, 0, 5);
    await a.esitle();
    await b.evreniIndir({ kod: evren });

    // B çevrimdışıyken erken saatli bir kayıt oluşturur (A'nın izdüşüm anahtarından önce).
    const gecKod = b.kayitOlustur({ evren, ad: 'Geç Gelen Erken Kayıt', tur: 'karakter' }).kod;
    const gecSaat = vt(b, evren).islemler(1, true)[0].saat!;
    await new Promise((r) => setTimeout(r, 10));

    // A eşiği ve goruntuAraligi'ni aşacak kadar işlem yapıp izdüşüm yükler.
    doldur(a, evren, kayitlar, 5, 55);
    await a.esitle();
    const aIz = driveDosyalari(drive, 'izdusum', evren)[0];
    expect(aIz).toBeDefined();
    expect(gecSaat).toBeLessThan(Number(aIz.ozellikler.saat));

    // Yeni cihaz C, A'nın izdüşümüyle kurulur.
    const c = esitCihaz('Yeni C', drive);
    await c.evreniIndir({ kod: evren });
    expect(vt(c, evren).sonKurma?.goruntudenMi).toBe(true);

    // B sonradan eşitler: izdüşüm anahtarından önce saatli geç işlem Drive'a girer.
    await b.esitle();
    const cDurum = await c.esitle();
    expect(cDurum.hata).toBeNull();
    await a.esitle();

    expect(vt(c, evren).db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [gecKod])).toBe('Geç Gelen Erken Kayıt');
    expect(vt(c, evren).db.selectValue('SELECT count(*) FROM kayitlar'))
      .toBe(vt(a, evren).db.selectValue('SELECT count(*) FROM kayitlar'));
    expect(tablolar(vt(c, evren).db)).toEqual(tablolar(vt(a, evren).db));
  });
});
