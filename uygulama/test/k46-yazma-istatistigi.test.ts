import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import sqlite3InitModule, { type Database } from '@sqlite.org/sqlite-wasm';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { Hizmet } from '../src/calisan/hizmet';
import { metinSemasi } from '../src/alan/metin-sema';
import { gunlereTopla, kelimeFarki, seriler } from '../src/alan/yazma-istatistigi';

let sqlite: Awaited<ReturnType<typeof sqlite3InitModule>>;
beforeAll(async () => { sqlite = await sqlite3InitModule(); });
afterEach(() => { vi.useRealTimers(); });

describe('kelime farkı (K46 yazma istatistiği)', () => {
  it('eklenen ve silinen kelimeyi sayar', () => {
    expect(kelimeFarki('', 'Uydurma kule yıkıldı.')).toEqual({ yazilan: 3, silinen: 0 });
    expect(kelimeFarki('Uydurma kule yıkıldı.', 'Uydurma yıkıldı.')).toEqual({ yazilan: 0, silinen: 1 });
    expect(kelimeFarki('Uydurma kule yıkıldı.', 'Uydurma eski kule bugün yıkıldı.')).toEqual({ yazilan: 2, silinen: 0 });
    expect(kelimeFarki('bir iki üç dört', 'bir beş üç altı')).toEqual({ yazilan: 2, silinen: 2 });
  });
  it('yazılırken kaydedilen yarım kelime silinmiş sayılmaz', () => {
    expect(kelimeFarki('Uydurma ka', 'Uydurma kale')).toEqual({ yazilan: 0, silinen: 0 });
    expect(kelimeFarki('Uydurma kale', 'Uydurma ka')).toEqual({ yazilan: 0, silinen: 0 });
    expect(kelimeFarki('Uydurma ka', 'Uydurma kale düştü')).toEqual({ yazilan: 1, silinen: 0 });
  });
  it('uzun metinde iki uzak yerdeki değişiklik yalnız değişen kelimeleri sayar', () => {
    const uzun = Array.from({ length: 1200 }, (_, i) => `k${i}`);
    const yeni = [...uzun.slice(0, 5), ...uzun.slice(7), 'son', 'söz'];
    expect(kelimeFarki(uzun.join(' '), yeni.join(' '))).toEqual({ yazilan: 2, silinen: 2 });
  });
  it('noktalama ve boşluk kelime sayılmaz', () => {
    expect(kelimeFarki('Uydurma.', 'Uydurma. — …')).toEqual({ yazilan: 0, silinen: 0 });
  });
});

describe('günler, süre ve seri', () => {
  const t = (gun: number, saat: number, dk = 0) => new Date(2026, 11, gun, saat, dk).getTime();
  it('günlere toplar; yakın kayıtların arası süredir, tek kayıt bir dakika', () => {
    const g = gunlereTopla([
      { zaman: t(1, 10, 0), kayit: 'a', yazilan: 10, silinen: 0 },
      { zaman: t(1, 10, 4), kayit: 'a', yazilan: 5, silinen: 2 },
      { zaman: t(1, 10, 20), kayit: 'b', yazilan: 3, silinen: 0 },
      { zaman: t(2, 9, 0), kayit: 'b', yazilan: 0, silinen: 0 },
    ]);
    expect(g).toHaveLength(1);
    expect(g[0]).toMatchObject({ gun: '2026-12-01', yazilan: 18, silinen: 2, dakika: 5 });
    expect(g[0].sahneler.map((s) => s.kayit)).toEqual(['a', 'b']);
  });
  it('seri bugün yazılmadıysa dünden sayılır; en uzun seri ayrıca', () => {
    const gunler = ['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23', '2026-12-01', '2026-12-02'];
    expect(seriler(gunler, '2026-12-03')).toEqual({ simdiki: 2, enUzun: 4 });
    expect(seriler([...gunler, '2026-12-03'], '2026-12-03')).toEqual({ simdiki: 3, enUzun: 4 });
    expect(seriler(gunler, '2026-12-05')).toEqual({ simdiki: 0, enUzun: 4 });
    expect(seriler(['2026-02-28', '2026-03-01'], '2026-03-01').simdiki).toBe(2);
  });
});

describe('işlem günlüğünden ölçüm', () => {
  function cihaz() {
    const dosyalar = new Map<string, Database>();
    const ac = (ad: string) => { if (!dosyalar.has(ad)) dosyalar.set(ad, new sqlite.oo1.DB(':memory:')); return dosyalar.get(ad)!; };
    return new Hizmet(ac, 'Uydurma aygıt', 'x');
  }
  const s = metinSemasi.schema;
  const yaz = (h: Hizmet, evren: string, kayit: string, metin: string) => {
    const spans = pmNodeToSpans(metinSemasi, s.node('doc', null, [s.node('paragraph', null, metin ? [s.text(metin)] : [])]));
    h.metinKaydet({ evren, kayit, alan: 'govde', spans: spans as never, temel: h.metinAc({ evren, kayit, alan: 'govde' }).basliklar });
  };
  it('sahne metninin kayıtlarından gün gün sayar; not metni sayılmaz', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const h = cihaz();
    vi.setSystemTime(new Date(2026, 11, 2, 10, 0));
    const evren = h.evrenOlustur({ ad: 'Uydurma istatistik evreni' }).kod;
    const sahne = h.kayitOlustur({ evren, ad: 'Uydurma sahne', tur: 'sahne' }).kod;
    const not = h.kayitOlustur({ evren, ad: 'Uydurma not', tur: 'not' }).kod;
    yaz(h, evren, sahne, 'Başlangıçtan önce yazılan sayılmaz');
    vi.setSystemTime(new Date(2026, 11, 3, 10, 0));
    yaz(h, evren, sahne, 'Uydurma kule');
    vi.setSystemTime(new Date(2026, 11, 3, 10, 3));
    yaz(h, evren, sahne, 'Uydurma eski kule yıkıldı');
    yaz(h, evren, not, 'Bu sayılmaz bir iki üç');
    vi.setSystemTime(new Date(2026, 11, 4, 21, 0));
    yaz(h, evren, sahne, 'Uydurma kule yıkıldı');
    vi.setSystemTime(new Date(2026, 11, 5, 8, 0));
    const r = h.yazmaIstatistigi({ evren });
    expect(r.gunler.map((g) => [g.gun, g.yazilan, g.silinen, g.dakika])).toEqual([['2026-12-03', 4, 4, 3], ['2026-12-04', 0, 1, 1]]);
    expect(r.adlar[sahne]).toBe('Uydurma sahne');
    expect(r.seri).toBe(2);
    expect(r.enUzunSeri).toBe(2);
    // Yeniden açılınca aynı sonuç (ölçülenler saklı, yenileri eklenir).
    yaz(h, evren, sahne, 'Uydurma kule yıkıldı gece');
    const r2 = h.yazmaIstatistigi({ evren });
    expect(r2.gunler.at(-1)).toMatchObject({ gun: '2026-12-05', yazilan: 1 });
    expect(r2.seri).toBe(3);
  });
});
