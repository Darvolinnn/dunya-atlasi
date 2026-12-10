// K46 Paket F (§8.8): 3B dünyanın saklanması. Ayar, arazi işlemleri ve yazılar günlükten türetilir; işaretler 1×1
// uzayda (u, v) durur; arazi işlemleri hangi sırayla gelirse gelsin her cihazda aynı sırada uygulanır. Adlar uydurmadır.
import { describe, it, expect, beforeAll } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { Hizmet } from '../src/calisan/hizmet';
import { EvrenVt } from '../src/calisan/evren-vt';
import { BellekDeposu, type GorselIsleyici } from '../src/calisan/medya';
import { yeniKod } from '../src/alan/kod';
import { islemAciklamasi } from '../src/alan/islem-metni';

let sqlite3: Awaited<ReturnType<typeof sqlite3InitModule>>;
beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });
const isleyici: GorselIsleyici = async (veri, tur) => ({ veri, tur, en: 10, boy: 10, onizleme: new Uint8Array([1]) });
function cihaz() {
  const d = new Map<string, Database>();
  return new Hizmet((ad) => { let x = d.get(ad); if (!x) { x = new sqlite3.oo1.DB(':memory:'); d.set(ad, x); } return x; }, 'A', 'A', () => {}, new BellekDeposu(), isleyici);
}
const firca = (u: number) => ({ tur: 'firca' as const, darbe: { tur: 'yukselt' as const, yaricap: 100, guc: 0.5, noktalar: [[u, 0.5, 1]] as [number, number, number][] } });

describe('3B dünya haritasının saklanması (§8.8)', () => {
  it('oluşturulur, listede şekliyle görünür; işaret u, v olarak saklanır; arazi işlemi geri alınır ve geri gelir', () => {
    const h = cihaz();
    const { kod: evren } = h.evrenOlustur({ ad: 'Atlas' });
    const { kod } = h.dunyaOlustur({ evren, ad: 'Erdemar', sekil: { tur: 'basik', yaricap: 6371, basiklik: 0.0034 }, uretim: { tohum: 7, karaOrani: 0.3, daglik: 0.5 } });
    const l = h.haritalar({ evren });
    expect(l[0].dunya?.sekil.tur).toBe('basik');
    const { kod: yer } = h.kayitOlustur({ evren, tur: 'yer', ad: 'Kuzey Kalesi' });
    h.isaretKoy({ evren, harita: kod, kayit: yer, konum: { kesinlik: 'kesin', x: 0.25, y: 0.4, yaricap: null } });
    const a = h.dunyaIslemi({ evren, harita: kod, islem: firca(0.3) });
    h.dunyaIslemi({ evren, harita: kod, islem: { tur: 'nehir', kaynak: { u: 0.31, v: 0.5, halic: true } } });
    h.dunyaYaz({ evren, kod, bicim: 'parsomen' });
    h.dunyaYazisiYaz({ evren, harita: kod, deger: { metin: 'Gümüş Deniz', u: 0.6, v: 0.5, boy: 20, aci: 0 } });
    let d = h.harita({ evren, kod });
    expect(d.en).toBe(1);
    expect(d.isaretler[0].konum).toMatchObject({ x: 0.25, y: 0.4 });
    expect(d.dunya?.bicim).toBe('parsomen');
    expect(d.dunya?.islemler.map((x) => x.islem.tur)).toEqual(['firca', 'nehir']);
    expect(d.dunya?.yazilar[0].metin).toBe('Gümüş Deniz');
    // Son değişiklik geri alınır, sonra adıyla geri getirilir.
    const g = h.dunyaIslemiSil({ evren, harita: kod });
    expect(h.harita({ evren, kod }).dunya?.islemler.map((x) => x.kod)).toEqual([a.kod]);
    h.dunyaIslemiSil({ evren, harita: kod, kod: g.kod, geriYukle: true });
    d = h.harita({ evren, kod });
    expect(d.dunya?.islemler).toHaveLength(2);
    // Resimli haritada dünya verisi yoktur.
    expect(() => h.dunyaIslemi({ evren, harita: yeniKod(), islem: firca(0.1) })).toThrow(/bulunamadı/);
  });

  it('altlık resmi künyede saklanır, öbür cihaza gider ve kaldırılır', () => {
    const h = cihaz();
    const { kod: evren } = h.evrenOlustur({ ad: 'Atlas' });
    const { kod } = h.dunyaOlustur({ evren, ad: 'X', sekil: { tur: 'kure', yaricap: 3000 }, uretim: null });
    h.dunyaYaz({ evren, kod, altlik: { gorsel: 'abc.png', donusum: null, saydam: 7 } });
    expect(h.harita({ evren, kod }).dunya?.altlik).toEqual({ gorsel: 'abc.png', donusum: null, saydam: 1 });
    h.dunyaYaz({ evren, kod, altlik: null });
    expect(h.harita({ evren, kod }).dunya?.altlik).toBeNull();
  });

  it('bozuk değerler atılır; sayılar sınırlanır', () => {
    const h = cihaz();
    const { kod: evren } = h.evrenOlustur({ ad: 'Atlas' });
    expect(() => h.dunyaOlustur({ evren, ad: 'X', sekil: { tur: 'kup' } as never, uretim: null })).toThrow(/şekli/);
    const { kod } = h.dunyaOlustur({ evren, ad: 'X', sekil: { tur: 'kure', yaricap: -5 }, uretim: null });
    expect(h.harita({ evren, kod }).dunya?.sekil.yaricap).toBe(1);
    expect(() => h.dunyaIslemi({ evren, harita: kod, islem: { tur: 'firca', darbe: { tur: 'yukselt', yaricap: 1, guc: 1, noktalar: [] } } })).toThrow(/okunamadı/);
    h.dunyaIslemi({ evren, harita: kod, islem: { tur: 'gol', u: 2, v: 0.5, seviye: 99999 } });
    expect(h.harita({ evren, kod }).dunya?.islemler[0].islem).toEqual({ tur: 'gol', u: 1, v: 0.5, seviye: 12000 });
  });

  it('iki cihazın arazi işlemleri hangi sırayla gelirse gelsin aynı sırada uygulanır', () => {
    const ac = () => new sqlite3.oo1.DB(':memory:');
    const a = new EvrenVt(ac(), yeniKod()), b = new EvrenVt(ac(), yeniKod());
    const harita = yeniKod();
    a.islemYap([{ tur: 'dunya_olustur', veri: { kod: harita, ad: 'Ortak', yer: null, sekil: { tur: 'kure', yaricap: 3000 }, uretim: null, bicim: 'dogal' } }]);
    b.disaridanAl(a.gorulmeyenler({}));
    for (let i = 0; i < 3; i++) {
      a.islemYap([{ tur: 'dunya_islemi', veri: { kod: yeniKod(), harita, islem: firca(0.1 + i / 10) } }]);
      b.islemYap([{ tur: 'dunya_islemi', veri: { kod: yeniKod(), harita, islem: firca(0.6 + i / 10) } }]);
    }
    const aGor = a.gorulmeyenler({}), bGor = b.gorulmeyenler({});
    a.disaridanAl(bGor); b.disaridanAl(aGor);
    const sira = (e: EvrenVt) => e.db.selectValues('SELECT kod FROM dunya_islemleri ORDER BY saat, kurulum, sira');
    expect(sira(a)).toHaveLength(6);
    expect(sira(a)).toEqual(sira(b));
  });

  it('eski sürümden geçişte (61 → 62) düşmüş dünya işlemleri ve dünyaya konmuş işaretler tabloları silmeden geri gelir', () => {
    const dosyalar = new Map<string, Database>();
    const ac = (ad: string) => { let x = dosyalar.get(ad); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(ad, x); } return x; };
    const h = new Hizmet(ac, 'A', 'A', () => {}, new BellekDeposu(), isleyici);
    const { kod: evren } = h.evrenOlustur({ ad: 'Atlas' });
    const { kod } = h.dunyaOlustur({ evren, ad: 'Erdemar', sekil: { tur: 'kure', yaricap: 3000 }, uretim: null });
    const { kod: yer } = h.kayitOlustur({ evren, tur: 'yer', ad: 'Kuzey Kalesi' });
    h.isaretKoy({ evren, harita: kod, kayit: yer, konum: { kesinlik: 'kesin', x: 0.2, y: 0.3, yaricap: null } });
    h.dunyaIslemi({ evren, harita: kod, islem: firca(0.3) });
    const db = ac(`/evren-${evren}.db`);
    // Eski program bu işlemleri anlamamış: dünya satırı, işaret ve arazi işlemi yok.
    db.exec("UPDATE meta SET v='61' WHERE k='izdusum_surumu'");
    db.exec(`DELETE FROM dunyalar; DELETE FROM dunya_islemleri; DELETE FROM isaretler; DELETE FROM haritalar WHERE kod='${kod}'`);
    db.exec("INSERT INTO meta VALUES('k46_iz', '1') ON CONFLICT(k) DO NOTHING");
    const h2 = new Hizmet(ac, 'A', 'A', () => {}, new BellekDeposu(), isleyici);
    const d = h2.harita({ evren, kod });
    expect(d.isaretler).toHaveLength(1);
    expect(d.dunya?.islemler).toHaveLength(1);
    expect(db.selectValue("SELECT v FROM meta WHERE k='k46_iz'")).toBe('1');
  });

  it('her yeni işlemin değişiklik geçmişinde okunur bir adı vardır', () => {
    for (const [tur, veri] of [['dunya_olustur', { ad: 'Erdemar' }], ['dunya_islemi', { haritaAd: 'Erdemar', islem: { tur: 'nehir' } }], ['dunya_islemi_sil', { haritaAd: 'Erdemar' }],
      ['dunya_yaz', { haritaAd: 'Erdemar', bicim: 'hologram' }], ['dunya_yazisi_yaz', { haritaAd: 'Erdemar', deger: { metin: 'Gümüş Deniz' } }], ['dunya_yazisi_sil', { haritaAd: 'Erdemar' }]] as const) {
      expect(islemAciklamasi(tur, veri as never)).toMatch(/Erdemar/);
    }
  });
});
