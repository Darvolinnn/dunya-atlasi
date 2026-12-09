// Altıncı kapsamlı hata avı (9 Aralık 2026). Her sınama düzeltmeden önce kırılıyordu. Adlar uydurmadır.
import { beforeAll, describe, expect, it } from 'vitest';
import sqlite3InitModule, { type Database } from '@sqlite.org/sqlite-wasm';
import { Hizmet } from '../src/calisan/hizmet';
import { duzMetindenSpans } from '../src/alan/metin-sema';
import { kararDenetimi } from '../src/alan/metin-denetimi';
import { metniOlc } from '../src/alan/metin-olcumu';
import { dosyaDenetle, KANIT_BICIMI } from '../src/alan/yazarlik-kaniti';
import type { Spans } from '../src/veri/api';

let sqlite: Awaited<ReturnType<typeof sqlite3InitModule>>;
beforeAll(async () => { sqlite = await sqlite3InitModule(); });

function kur() {
  const dbler = new Map<string, Database>();
  const h = new Hizmet((d) => { let db = dbler.get(d); if (!db) { db = new sqlite.oo1.DB(':memory:'); dbler.set(d, db); } return db; }, 'Uydurma aygıt', 'x');
  const evren = h.evrenOlustur({ ad: 'Uydurma evren' }).kod;
  return { h, evren };
}

describe('32 sahneden büyük eserde Automerge önbellek tahliyesi', () => {
  it('yazma istatistiği ve yazarlık kanıtı ilk sahnenin sonraki kayıtlarını kaybetmez', async () => {
    const { h, evren } = kur();
    const eser = h.kayitOlustur({ evren, ad: 'Uydurma roman', tur: 'eser' }).kod;
    const sahneler: string[] = [];
    const basliklar = new Map<string, string[]>();
    const yaz = (sahne: string, metin: string) => {
      const temel = basliklar.get(sahne) ?? h.metinAc({ evren, kayit: sahne, alan: 'govde' }).basliklar;
      const r = h.metinKaydet({ evren, kayit: sahne, alan: 'govde', spans: duzMetindenSpans(metin) as Spans, temel });
      basliklar.set(sahne, r.basliklar);
    };
    for (let i = 0; i < 35; i++) {
      const s = h.anlatiOlustur({ evren, ust: eser, ad: `Sahne ${i + 1}`, tur: 'sahne' }).kod;
      sahneler.push(s);
      yaz(s, `ilk metin sahne ${i + 1}`);
    }
    // 35 sahne yüklendikten sonra 1. sahne önbellekten (32 sınır) atıldı; 1. sahneye yeni kayıt ekleyelim.
    yaz(sahneler[0], 'ilk metin sahne 1 ve eklenen yeni kelimeler burada');

    const ist = h.yazmaIstatistigi({ evren });
    const s1 = ist.gunler.flatMap((g) => g.sahneler).find((x) => x.kayit === sahneler[0]);
    expect(s1?.yazilan).toBe(9);

    const kanit = await h.yazarlikKaniti({ evren, eser });
    expect(kanit.halkalar.filter((x) => x.sahne === sahneler[0])).toHaveLength(2);
    const dog = await h.yazarlikKanitiDogrula({ evren, dosya: kanit });
    expect(dog.durum).toBe('dogru');
    if (dog.durum !== 'gecersiz') expect(dog.uyusan).toBe(kanit.halkalar.length);
  });
});

describe('dünya tablosu onay sütunu yapıştırma', () => {
  it('Türkçe "Doğru" / "doğru" değerini onaylı olarak tanır', () => {
    const { h, evren } = kur();
    const s = h.sablon({ evren, tur: 'karakter' }).sablon;
    h.sablonYaz({ evren, tur: 'karakter', sablon: { ...s, alanlar: [...s.alanlar, { kod: 'canli', ad: 'Canlı', tur: 'onay' }] } });
    h.tabloAktar({ evren, tur: 'karakter', satirlar: [['Ad', 'Canlı'], ['Kael', 'Doğru']], guncelle: true, dene: false });
    const t = h.dunyaTablosu({ evren, tur: 'karakter' });
    expect(t.satirlar.find((x) => x.ad === 'Kael')?.degerler.canli).toBe(true);
  });
});

describe('yazım kararları taramasında Türkçe büyük-küçük harf', () => {
  it('İ/i ve I/ı harflerini Türkçe kurala göre eşleştirir', () => {
    const sahneler = [{ kod: 's1', ad: 'Sahne', paragraflar: ['İmparator kapıda bekledi. Işık söndü.'] }];
    const bulgular = kararDenetimi(sahneler, {
      kararlar: [
        { dogru: 'hükümdar', yanlislar: ['imparator'], not: '' },
        { dogru: 'aydınlık', yanlislar: ['ışık'], not: '' },
      ],
      serbest: [],
    });
    expect(bulgular.map((b) => b.isaretli)).toEqual(['İmparator', 'Işık']);
  });
});

describe('çok büyük eserde metin ölçümü', () => {
  it('130 bin cümlede yığın taşması olmadan en uzun cümleyi hesaplar', () => {
    const paragraflar = Array.from({ length: 130_000 }, () => 'Kısa cümle.');
    paragraflar[0] = 'Bu ilk cümle tam yedi kelimeden oluşuyor.';
    const olcum = metniOlc([{ kod: 's1', ad: 'Büyük sahne', paragraflar }]);
    expect(olcum.cumle).toBe(130_000);
    expect(olcum.enUzunCumle).toBe(7);
  });
});

describe('yazarlık kanıtı dosya doğrulaması', () => {
  it('geçersiz oluşturma tarihi veya eksik eser adı olan kanıt dosyasını reddeder', () => {
    const temel = { bicim: KANIT_BICIMI, surum: 1, halkalar: [], son: '0'.repeat(64), eser: { kod: 'e1', ad: 'Roman' } };
    expect(dosyaDenetle({ ...temel, olusturma: 'bozuk-tarih' })).not.toBeNull();
    expect(dosyaDenetle({ ...temel, olusturma: undefined })).not.toBeNull();
    expect(dosyaDenetle({ ...temel, olusturma: '2026-12-09T10:00:00.000Z', eser: { kod: 'e1' } })).not.toBeNull();
    expect(dosyaDenetle({ ...temel, olusturma: '2026-12-09T10:00:00.000Z' })).toBeNull();
  });
});
