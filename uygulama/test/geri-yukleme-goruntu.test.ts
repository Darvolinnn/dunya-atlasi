// Yedek paketindeki taşınabilir görüntü (anlik-goruntu.ts "Taşınabilir görüntü"): dışarı aktarma, içeri yükleme,
// yedekten geri yüklemede kullanımı. Sonuç her zaman günlükten baştan kurmayla aynı olmalı. Örnek adlar uydurmadır.
import { describe, it, expect, beforeAll } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { Hizmet } from '../src/calisan/hizmet';
import { EvrenVt } from '../src/calisan/evren-vt';
import { IZDUSUM_SURUMU, IZDUSUM_TABLOLARI } from '../src/calisan/izdusum';
import { goruntuDisaAktar, goruntuIceAl, goruntuOzeti } from '../src/calisan/anlik-goruntu';
import { metinSemasi } from '../src/alan/metin-sema';

type Sqlite3 = Awaited<ReturnType<typeof sqlite3InitModule>>;
let sqlite3: Sqlite3;
beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });

export function cihaz(ad: string) {
  const dosyalar = new Map<string, Database>();
  return new Hizmet((d) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; }, ad, 'x',
    undefined, null, null, undefined, undefined, undefined, undefined, sqlite3);
}
export const vt = (h: Hizmet, evren: string) => (h as unknown as { evren(k: string): EvrenVt }).evren(evren);
/** Bütün sonuç tabloları, satır sırasıyla; ikili sütunlar (paketlenmiş belge) yok sayılır. */
const SIRASIZ = new Set(['metin_yazanlari', 'metin_catismalari', 'arama_dizini']);
export const tablolar = (h: Hizmet, evren: string, db: Database = vt(h, evren).db) =>
  Object.fromEntries(IZDUSUM_TABLOLARI.map((t) => {
    const satirlar = db.selectObjects(`SELECT * FROM ${t} ORDER BY rowid`)
      .map((r) => JSON.stringify(Object.fromEntries(Object.entries(r).filter(([, v]) => !(v instanceof Uint8Array)))));
    return [t, SIRASIZ.has(t) ? satirlar.sort() : satirlar];
  }));
const s = metinSemasi.schema;
const metin = (h: Hizmet, evren: string, kayit: string, yazi: string) => h.metinKaydet({ evren, kayit, alan: 'govde',
  spans: pmNodeToSpans(metinSemasi, s.node('doc', null, [s.node('paragraph', null, [s.text(yazi)])])) as never, temel: h.metinAc({ evren, kayit, alan: 'govde' }).basliklar });

/** Çeşitli işlem türlerinden oluşan küçük bir evren. */
export function evrenDoldur(h: Hizmet, ad: string, n = 60) {
  const { kod: evren } = h.evrenOlustur({ ad });
  const kayitlar: string[] = [];
  for (let i = 0; i < n; i++) {
    if (i % 5 === 0 || !kayitlar.length) kayitlar.push(h.kayitOlustur({ evren, ad: `Kayıt ${i}`, tur: i % 2 ? 'karakter' : 'sahne' }).kod);
    const k = kayitlar[i % kayitlar.length];
    if (i % 3 === 0) metin(h, evren, k, `Yazı ${i} ve bir sahne.`);
    else if (i % 7 === 0 && k !== kayitlar[0]) h.iliskiEkle({ evren, a: kayitlar[0], b: k, tur: 'dusman' });
    else h.kayitDegistir({ evren, kod: k, alan: 'ozet', deger: `Özet ${i}` });
  }
  return { evren, kayitlar };
}

describe('taşınabilir görüntü: dışarı aktarma ve içeri yükleme', () => {
  it('dışarı aktarılan görüntü boş bir evrene yüklenince tablolar satır satır aynıdır; çalışan veritabanında iz kalmaz', () => {
    const m = cihaz('Masaüstü');
    const { evren } = evrenDoldur(m, 'Kuzey');
    const e = vt(m, evren);
    const son = e.islemler(1, true)[0];
    const gizliOnce = Number(e.db.selectValue("SELECT count(*) FROM sqlite_temp_master"));
    const veri = goruntuDisaAktar(sqlite3, e.db, [son.saat!, son.kurulum, son.sira], e.islemSayisi());
    expect(veri.byteLength).toBeGreaterThan(0);
    expect(Number(e.db.selectValue("SELECT count(*) FROM sqlite_temp_master"))).toBe(gizliOnce); // geçici tablolar silindi
    const bos = new sqlite3.oo1.DB(':memory:');
    new EvrenVt(bos, 'baska'); // boş evren şeması
    bos.exec('BEGIN');
    goruntuIceAl(sqlite3, bos, veri, { izdusumSurumu: IZDUSUM_SURUMU, anahtar: [son.saat!, son.kurulum, son.sira], islemSayisi: e.islemSayisi() });
    bos.exec('COMMIT');
    expect(tablolar(m, evren, bos)).toEqual(tablolar(m, evren));
  });

  it('bilgi tutmuyorsa, sürüm uymuyorsa ya da bayt bozuksa içeri yükleme hata verir (hiçbir tablo değişmez)', () => {
    const m = cihaz('Masaüstü');
    const { evren } = evrenDoldur(m, 'Doğu', 20);
    const e = vt(m, evren);
    const son = e.islemler(1, true)[0];
    const anahtar: [number, string, number] = [son.saat!, son.kurulum, son.sira];
    const veri = goruntuDisaAktar(sqlite3, e.db, anahtar, e.islemSayisi());
    const dene = (v: Uint8Array, b: { izdusumSurumu: number; anahtar: [number, string, number]; islemSayisi: number }) => {
      const bos = new sqlite3.oo1.DB(':memory:');
      new EvrenVt(bos, 'baska');
      bos.exec('BEGIN');
      try { goruntuIceAl(sqlite3, bos, v, b); return Number(bos.selectValue('SELECT count(*) FROM kayitlar')); } finally { bos.exec('ROLLBACK'); }
    };
    const iyi = { izdusumSurumu: IZDUSUM_SURUMU, anahtar, islemSayisi: e.islemSayisi() };
    expect(dene(veri, iyi)).toBeGreaterThan(0);
    expect(() => dene(veri, { ...iyi, islemSayisi: iyi.islemSayisi - 1 })).toThrow();
    expect(() => dene(veri, { ...iyi, anahtar: [anahtar[0], anahtar[1], anahtar[2] + 1] })).toThrow();
    expect(() => dene(veri, { ...iyi, izdusumSurumu: IZDUSUM_SURUMU - 1 })).toThrow();
    expect(() => dene(new Uint8Array(veri.length).fill(7), iyi)).toThrow(); // sqlite dosyası değil
    expect(() => dene(veri.slice(0, 5000), iyi)).toThrow(); // yarım dosya
  });

  it('özet aynı baytlar için aynı, değişen bayt için farklıdır', async () => {
    const a = new Uint8Array([1, 2, 3]), b = new Uint8Array([1, 2, 4]);
    expect(await goruntuOzeti(a)).toBe(await goruntuOzeti(new Uint8Array([1, 2, 3])));
    expect(await goruntuOzeti(a)).not.toBe(await goruntuOzeti(b));
  });
});

// ---------- Yedekten geri yükleme ----------
import { zipOku, zipYaz } from '../src/alan/zip';

type Paket = Record<string, unknown> & { goruntu?: Record<string, unknown> };
/** Paketi açıp değiştirir: dosyalar ve paket.json üzerinde işlem yapılır, yeniden zip'lenir. */
async function degistir(zip: Uint8Array | Blob, f: (d: Map<string, Uint8Array>, p: Paket) => void): Promise<Uint8Array> {
  const d = await zipOku(zip);
  const p = JSON.parse(new TextDecoder().decode(d.get('paket.json'))) as Paket;
  f(d, p);
  d.set('paket.json', new TextEncoder().encode(JSON.stringify(p)));
  return zipYaz([...d].map(([ad, veri]) => ({ ad, veri })));
}
const veriBlob = (v: Uint8Array | Blob) => v;
/** Eski biçim: görüntüsüz paket. */
const goruntusuz = (zip: Uint8Array | Blob) => degistir(zip, (d, p) => { d.delete('goruntu.sqlite'); delete p.goruntu; });
const goruntudenMi = (h: Hizmet, evren: string) => vt(h, evren).sonKurma?.goruntudenMi === true;

describe('yedekten geri yükleme: taşınabilir görüntü', () => {
  it('yedeğe görüntü girer; görüntüyle geri yükleme ile tam günlükle geri yükleme bütün tablolarda satır satır aynıdır', async () => {
    const m = cihaz('Masaüstü');
    const { evren } = evrenDoldur(m, 'Kuzey', 80);
    const { veri } = await m.yedekAl({ evren });
    const d = await zipOku(veri);
    expect(d.has('goruntu.sqlite')).toBe(true);
    const p = JSON.parse(new TextDecoder().decode(d.get('paket.json'))) as Paket;
    expect(p.goruntu).toMatchObject({ izdusumSurumu: IZDUSUM_SURUMU, islemSayisi: vt(m, evren).islemSayisi() });
    expect(p.goruntu!.ozet).toMatch(/^[0-9a-f]{64}$/);

    const a = cihaz('Yeni 1');
    await a.yedektenYukle({ veri: veriBlob(veri) });
    const b = cihaz('Yeni 2');
    await b.yedektenYukle({ veri: await goruntusuz(veri) });
    expect(goruntudenMi(a, evren)).toBe(true);
    expect(goruntudenMi(b, evren)).toBe(false); // eski yol
    expect(tablolar(a, evren)).toEqual(tablolar(b, evren));
    expect(tablolar(a, evren)).toEqual(tablolar(m, evren));
    // Geri yüklenen evrene yazılabilir ve sıra numaraları sürer.
    const k = a.kayitOlustur({ evren, ad: 'Sonradan', tur: 'sahne' }).kod;
    expect(a.kayitListesi?.({ evren }) ?? true).toBeTruthy();
    expect(vt(a, evren).db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [k])).toBe('Sonradan');
  });

  it('eski yedek (goruntu.sqlite yok) açılır', async () => {
    const m = cihaz('Masaüstü');
    const { evren } = evrenDoldur(m, 'Doğu', 30);
    const { veri } = await m.yedekAl({ evren });
    const y = cihaz('Yeni');
    const r = await y.yedektenYukle({ veri: await goruntusuz(veri) });
    expect(r.kod).toBe(evren);
    expect(tablolar(y, evren)).toEqual(tablolar(m, evren));
    // SQLite modülü olmayan cihaz (görüntüsüz çalışan eski kurulum) yeni yedeği günlükten açar.
    const { Hizmet: H } = await import('../src/calisan/hizmet');
    const dosyalar = new Map<string, Database>();
    const eski = new H((x) => { let o = dosyalar.get(x); if (!o) { o = new sqlite3.oo1.DB(':memory:'); dosyalar.set(x, o); } return o; }, 'Eski', 'x');
    await eski.yedektenYukle({ veri: veriBlob(veri) });
    expect(tablolar(eski, evren)).toEqual(tablolar(m, evren));
  });

  it('sürümü farklı, özeti tutmayan, bozuk baytlı, sayısı ya da anahtarı tutmayan görüntü yok sayılır; evren günlükten eksiksiz açılır', async () => {
    const m = cihaz('Masaüstü');
    const { evren } = evrenDoldur(m, 'Batı', 40);
    const { veri } = await m.yedekAl({ evren });
    const beklenen = tablolar(m, evren);
    const bozulmus: Record<string, (d: Map<string, Uint8Array>, p: Paket) => void> = {
      'sürüm farklı': (_d, p) => { p.goruntu!.izdusumSurumu = IZDUSUM_SURUMU - 1; },
      'bayt değişmiş (özet tutmaz)': (d) => { const v = d.get('goruntu.sqlite')!.slice(); v[v.length >> 1] ^= 0xff; d.set('goruntu.sqlite', v); },
      'sqlite olmayan bayt, özeti doğru': (d, p) => { const v = new Uint8Array(4096).fill(9); d.set('goruntu.sqlite', v); p.goruntu!.ozet = ''; },
      'işlem sayısı tutmaz': (_d, p) => { p.goruntu!.islemSayisi = Number(p.goruntu!.islemSayisi) - 1; },
      'anahtar tutmaz': (_d, p) => { const a = p.goruntu!.anahtar as number[]; p.goruntu!.anahtar = [a[0], a[1], Number(a[2]) + 1]; },
      'dosya yok, alan var': (d) => { d.delete('goruntu.sqlite'); },
      'alan bozuk': (_d, p) => { p.goruntu = { izdusumSurumu: 'x', anahtar: 5 } as never; },
    };
    for (const [ad, f] of Object.entries(bozulmus)) {
      const y = cihaz('Yeni');
      await y.yedektenYukle({ veri: await degistir(veri, f) });
      expect(tablolar(y, evren), ad).toEqual(beklenen);
      expect(goruntudenMi(y, evren), ad).toBe(false);
    }
    // Özeti doğru ama içi sqlite değil: görüntü yüklenirken anlaşılır, tablolar günlükten kurulur.
    const { goruntuOzeti: oz } = await import('../src/calisan/anlik-goruntu');
    const cop = new Uint8Array(4096).fill(9);
    const y = cihaz('Yeni');
    await y.yedektenYukle({ veri: await degistir(veri, (d, p) => { d.set('goruntu.sqlite', cop); p.goruntu!.ozet = ''; }) });
    expect(tablolar(y, evren)).toEqual(beklenen);
    const yy = cihaz('Yeni 2');
    const ozet = await oz(cop);
    await yy.yedektenYukle({ veri: await degistir(veri, (d, p) => { d.set('goruntu.sqlite', cop); p.goruntu!.ozet = ozet; }) });
    expect(tablolar(yy, evren)).toEqual(beklenen);
    expect(goruntudenMi(yy, evren)).toBe(false);
  });

  it('ayrı evren olarak açılan yedek (aynı cihaz): deneme kopyası yoksa görüntüyle, varsa güvenli yolla (tam günlük) kurulur', async () => {
    const m = cihaz('Masaüstü');
    const { evren } = evrenDoldur(m, 'Güney', 40);
    const a = await m.yedekAl({ evren });
    const r1 = await m.yedektenYukle({ veri: veriBlob(a.veri) });
    expect(r1.ayri).toBe(true);
    expect(goruntudenMi(m, r1.kod)).toBe(true);
    const r2 = await m.yedektenYukle({ veri: await goruntusuz(a.veri) });
    expect(r2.ayri).toBe(true);
    // Ayrı açılışta sonradan yazılan "evren adı" işleminin kodu ve zamanı her seferinde yeni olur; yalnız o satır normalleştirilir.
    const norm = (t: Record<string, string[]>) => JSON.parse(JSON.stringify(t).replace(/(nesne\\":\\"evren\\",\\"alan\\":\\"ad\\",\\"islem\\":\\")[0-9a-z]+(.*?zaman\\":)\d+/g, '$1X$2Y')) as Record<string, string[]>;
    expect(norm(tablolar(m, r1.kod))).toEqual(norm(tablolar(m, r2.kod)));

    // Deneme kopyalı evren
    const { evren: e2, kayitlar } = evrenDoldur(m, 'Kuzey', 20);
    const { kod: dal } = m.dalOlustur({ evren: e2, ad: 'Deneme' });
    m.kayitDegistir({ evren: dal, kod: kayitlar[0], alan: 'ozet', deger: 'Dalda yazıldı' });
    const b = await m.yedekAl({ evren: e2 });
    const r3 = await m.yedektenYukle({ veri: veriBlob(b.veri) });
    expect(r3.ayri).toBe(true);
    expect(goruntudenMi(m, r3.kod)).toBe(false);
    expect(m.dallar({ evren: r3.kod }).length).toBe(1);
    const yeniDal = m.dallar({ evren: r3.kod })[0].kod;
    expect(yeniDal).not.toBe(dal);
    expect(vt(m, yeniDal).db.selectValue('SELECT ozet FROM kayitlar WHERE kod=?', [kayitlar[0]])).toBe('Dalda yazıldı');
    // Asıl evren ve onun denemesi etkilenmedi.
    expect(vt(m, dal).db.selectValue('SELECT ozet FROM kayitlar WHERE kod=?', [kayitlar[0]])).toBe('Dalda yazıldı');
  });
});
