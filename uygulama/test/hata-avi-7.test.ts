// Yedinci hata avı: kanıt sınamaları. Örnek adlar uydurmadır.
import { describe, it, expect } from 'vitest';
import { tarihCoz, gunIfadesi, yilBasi, yilinGunu, aylarYili, ayAraligi, type Takvim } from '../src/alan/tarih';

const takvim = (artik: Takvim['artik'], caglar: Takvim['caglar'] = []): Takvim => ({
  kod: 'x', surum: 1, ad: 'Yıl', yilGun: 0,
  aylar: [{ ad: 'Hasat', gun: 30 }, { ad: 'Kırağı', gun: 28 }, { ad: 'Kor', gun: 31 }], artik, caglar,
} as Takvim);

describe('tarih: gün ifadesi ↔ çözüm', () => {
  for (const [ad, t] of [
    ['artıksız', takvim(undefined)],
    ['artıklı (4,100,400)', takvim({ ay: 1, her: [4, 100, 400] })],
    ['artıklı + çağlı', takvim({ ay: 1, her: [4, 100, 400] }, [{ ad: 'Birinci Çağ', baslangic: 1 }, { ad: 'Eski Çağ', baslangic: 0, ters: true }])],
  ] as const) {
    it(`${ad}: yıl uzunlukları eksenle tutarlı ve her günün ifadesi aynı güne çözülür`, () => {
      const kotu: string[] = [];
      for (let y = -450; y <= 450; y++) {
        if (yilBasi(t, y + 1) - yilBasi(t, y) !== yilinGunu(t, y) * 1440) kotu.push(`uzunluk ${y}`);
        const aylar = aylarYili(t, y);
        for (let a = 0; a < aylar.length; a++) {
          const [bas] = ayAraligi(t, y, a);
          for (const g of [1, aylar[a].gun]) {
            const s = gunIfadesi(t, y, a, g)!;
            const c = tarihCoz(s, t);
            const beklenen = bas + (g - 1) * 1440;
            if (c?.bicim !== 'kesin' || c.eksen?.enErken !== beklenen || c.eksen?.enGec !== beklenen + 1439) kotu.push(`${s} → ${JSON.stringify(c?.eksen)} (beklenen ${beklenen})`);
          }
        }
      }
      expect(kotu.slice(0, 8)).toEqual([]);
    });
  }
});

// ---- 2. tur: izdusum (silme/geri alma/birleştirme), Türkçe harf kuralları, formül ----
import { beforeAll } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { Hizmet } from '../src/calisan/hizmet';
import { BellekDeposu, type GorselIsleyici } from '../src/calisan/medya';
import { katla, kelimeler, turkceKarsilastir } from '../src/alan/turkce';
import { adDegistir, ayrilmaYazisi } from '../src/alan/turkce-ek';

let sqlite3: Awaited<ReturnType<typeof sqlite3InitModule>>;
beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });
const sahteIsleyici: GorselIsleyici = async (veri, tur) => ({ veri, tur, en: 800, boy: 500, onizleme: null });
function cihaz(ad = 'Deneme') {
  const dosyalar = new Map<string, Database>();
  const ac = (d: string) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; };
  return new Hizmet(ac, ad, 'x', () => {}, new BellekDeposu(), sahteIsleyici);
}

describe('izdusum: silme / geri yükleme / birleştirme tutarlılığı', () => {
  it('zincirleme birleştirme (A→B, B→C): geri alma sırası ne olursa olsun ilişki yetim kalmaz', () => {
    for (const sira of [['a', 'b'], ['b', 'a']]) {
      const h = cihaz();
      const { kod: evren } = h.evrenOlustur({ ad: 'Kuzey' });
      const A = h.kayitOlustur({ evren, ad: 'Aa', tur: 'karakter' }).kod;
      const B = h.kayitOlustur({ evren, ad: 'Bb', tur: 'karakter' }).kod;
      const C = h.kayitOlustur({ evren, ad: 'Cc', tur: 'karakter' }).kod;
      const K = h.kayitOlustur({ evren, ad: 'Kale', tur: 'mekan' }).kod;
      h.iliskiEkle({ evren, tur: 'yasar', a: A, b: K });
      h.birlestir({ evren, kaynak: A, hedef: B, secimler: {} });
      h.birlestir({ evren, kaynak: B, hedef: C, secimler: {} });
      expect(h.iliskiler({ evren, kod: C }).map((i) => i.karsi.ad)).toEqual(['Kale']);
      for (const x of sira) h.birlesmeyiGeriAl({ evren, kod: x === 'a' ? A : B });
      const hepsi = [A, B, C].flatMap((k) => h.iliskiler({ evren, kod: k }).map((i) => `${k}:${i.karsi.ad}`));
      // İlişki tam bir kayıtta görünmeli (çifte ya da kayıp olmamalı).
      expect(hepsi.filter((x) => x.endsWith('Kale')).length).toBe(1);
      expect(h.kayitlar({ evren }).map((k) => k.kod).sort()).toEqual([A, B, C, K].sort());
    }
  });

  it('kayıt silinip geri yüklenince ilişkisi ve bağlantıları geri gelir; silinmişken kimsede görünmez', () => {
    const h = cihaz();
    const { kod: evren } = h.evrenOlustur({ ad: 'Kuzey' });
    const A = h.kayitOlustur({ evren, ad: 'Aa', tur: 'karakter' }).kod;
    const K = h.kayitOlustur({ evren, ad: 'Kale', tur: 'mekan' }).kod;
    h.iliskiEkle({ evren, tur: 'yasar', a: A, b: K });
    h.kayitSil({ evren, kod: A });
    expect(h.iliskiler({ evren, kod: K })).toEqual([]);
    h.kayitGeriYukle({ evren, kod: A });
    expect(h.iliskiler({ evren, kod: K }).map((i) => i.karsi.ad)).toEqual(['Aa']);
  });
});

describe('Türkçe harf kuralları', () => {
  it('katla: İ/I/ı/i büyük-küçük harf', () => {
    expect(katla('İSTANBUL')).toBe('istanbul');
    expect(katla('ISPARTA')).toBe('isparta');
    expect(katla('Iğdır')).toBe('igdir');
    expect(katla('ığ')).toBe('ig');
    expect(katla('Kılıç')).toBe(katla('KILIÇ'));
    expect(katla('İ')).toBe('i');
    expect(katla('Şİşli')).toBe('sisli');
    expect(kelimeler("Velkar'dan Ela’yla")).toEqual(['velkar', 'dan', 'ela', 'yla']);
  });
  it('sıralama: Türkçe alfabe', () => {
    const l = ['Zeki', 'Çınar', 'Cem', 'Işık', 'İpek', 'Ilgaz', 'Şule', 'Sait', 'Ömer', 'Oya', 'Üzeyir', 'Umut', 'Ğ', 'Gül'];
    expect([...l].sort(turkceKarsilastir)).toEqual(['Cem', 'Çınar', 'Gül', 'Ğ', 'Ilgaz', 'Işık', 'İpek', 'Oya', 'Ömer', 'Sait', 'Şule', 'Umut', 'Üzeyir', 'Zeki'].filter((x) => l.includes(x)));
    expect(['b10', 'b9', 'b2'].sort(turkceKarsilastir)).toEqual(['b2', 'b9', 'b10']);
  });
  it('ek: büyük harfli ve İ/I ile biten adlar', () => {
    expect(adDegistir("Velkar'dan", 'Velkar', 'Elin')).toBe("Elin'den");
    expect(adDegistir("İSMET'e", 'İsmet', 'Kemal')).toBe("Kemal'a");
    expect(adDegistir("Işık'ı", 'Işık', 'Elin')).toBe("Elin'i");
    expect(ayrilmaYazisi('Tufan')).toBe("Tufan'dan");
    expect(ayrilmaYazisi('IRMAK')).toBe("IRMAK'tan");
  });
});

import { formulOku, formulYazisi, type FormulCozucu } from '../src/alan/formul';
import { xmlKacis } from '../src/alan/cikti';
import { docxDosyalari } from '../src/alan/docx';
import { VARSAYILAN_GORUNUM, type Kitap } from '../src/alan/kitap';

describe('formül: yazı ↔ okuma gidiş-dönüş', () => {
  const KAYITLAR = [{ kod: 'k1', ad: 'Kuzey Loncası', turAdi: 'Topluluk' }, { kod: 'k2', ad: 'Kral [Eski]', turAdi: 'Karakter' }];
  const ALANLAR = [
    { kod: 'a', ad: 'Mühürlü', tur: 'onay', turAdi: 'K' }, { kod: 'b', ad: 'Sağlam', tur: 'onay', turAdi: 'K' }, { kod: 'cc', ad: 'Gizli', tur: 'onay', turAdi: 'K' },
    { kod: 'r', ad: 'Rütbe', tur: 'secim', secenekler: [{ kod: 's1', ad: 'Subay' }, { kod: 's2', ad: 'Er "Yeni"' }], turAdi: 'K' },
  ] as never[];
  const c: FormulCozucu = {
    kayitlar: (ad) => KAYITLAR.filter((k) => k.ad === ad), alanlar: (ad) => (ALANLAR as { ad: string }[]).filter((a) => a.ad === ad) as never,
    tarih: (s) => tarihCoz(s),
  };
  const adlar = { kayit: (k: string) => KAYITLAR.find((x) => x.kod === k)!.ad, alan: (k: string) => (ALANLAR as { kod: string; ad: string }[]).find((x) => x.kod === k)!.ad,
    secenek: (a: string, s: string) => (ALANLAR as { kod: string; secenekler?: { kod: string; ad: string }[] }[]).find((x) => x.kod === a)!.secenekler!.find((y) => y.kod === s)!.ad };
  it('öncelik: değil / ve / veya parantezleri korunur', () => {
    for (const y of ['{Mühürlü} veya {Sağlam} ve {Gizli}', '({Mühürlü} veya {Sağlam}) ve {Gizli}', 'değil ({Mühürlü} veya {Sağlam})', 'değil {Mühürlü} ve değil ({Sağlam} ve ({Gizli} veya {Mühürlü}))']) {
      const f = formulOku(y, c);
      const g = formulOku(formulYazisi(f, adlar), c);
      expect(JSON.stringify(g.agac)).toBe(JSON.stringify(f.agac));
    }
  });
});
describe('formül: adında özel işaret olan seçenek / kayıt', () => {
  const ALAN = { kod: 'r', ad: 'Rütbe', tur: 'secim', secenekler: [{ kod: 's2', ad: 'Er "Yeni"' }], turAdi: 'K' } as never;
  const K = { kod: 'k2', ad: 'Kral [Eski]', turAdi: 'Karakter' };
  const c: FormulCozucu = { kayitlar: (ad) => (ad === K.ad ? [K] : []), alanlar: (ad) => (ad === 'Rütbe' ? [ALAN] : []), tarih: (s) => tarihCoz(s) };
  const f = { dil: 1, agac: { t: 'secim', alan: 'r', op: '=', secenek: 's2' } } as never;
  const f2 = { dil: 1, agac: { t: 'iliski', iliski: 'uye', kayit: 'k2' } } as never;
  const adlar = { kayit: () => K.ad, alan: () => 'Rütbe', secenek: () => 'Er "Yeni"' };
  it('seçenek adında tırnak: yazılan formül geri okunur ve aynı seçeneğe varır', () => {
    expect(formulOku(formulYazisi(f, adlar), c).agac).toEqual((f as { agac: unknown }).agac);
  });
  it('kayıt adında köşeli parantez: yazılan formül geri okunur', () => {
    expect(formulOku(formulYazisi(f2, adlar), c).agac).toEqual((f2 as { agac: unknown }).agac);
  });
  it('eski yazım aynen okunur; ikili kapanış yalnızca yeni kaçıştır', () => {
    expect(formulOku('üyesi [Kral [Eski]', { ...c, kayitlar: (ad) => (ad === 'Kral [Eski' ? [K] : []) }).agac).toEqual({ t: 'iliski', iliski: 'uye', kayit: 'k2' });
    expect(() => formulOku('{Rütbe} = ""', c)).toThrow();
  });
  it('gidiş-dönüş özelliği: rastgele (Türkçe harfli, işaretli) adlar', () => {
    let tohum = 12345;
    const rnd = (n: number) => { tohum = (tohum * 1103515245 + 12345) & 0x7fffffff; return tohum % n; };
    const HARF = [...'abcçdefgğhıijklmnoöprsştuüvyzİŞĞÜÖÇ AB09[]{}()"“”\'’-.,!=<>'];
    const ad = () => { let r = ''; for (let n = 1 + rnd(12); n > 0; n--) r += HARF[rnd(HARF.length)]; return r.replace(/\s+/g, ' ').trim() || 'x'; };
    for (let n = 0; n < 400; n++) {
      const kad = ad(), sad = ad(), aad = ad();
      const kay = { kod: 'k9', ad: kad, turAdi: 'Karakter' };
      const alan = { kod: 'r', ad: aad, tur: 'secim', secenekler: [{ kod: 's9', ad: sad }], turAdi: 'K' } as never;
      const cz: FormulCozucu = { kayitlar: (x) => (x === kad ? [kay] : []), alanlar: (x) => (x === aad ? [alan] : []), tarih: (z) => tarihCoz(z) };
      const ad2 = { kayit: () => kad, alan: () => aad, secenek: () => sad };
      const g = { dil: 1, agac: { t: 've', l: [{ t: 'iliski', iliski: 'uye', kayit: 'k9' }, { t: 'secim', alan: 'r', op: '!=', secenek: 's9' }] } } as never;
      const yazi = formulYazisi(g, ad2);
      expect(formulOku(yazi, cz).agac, yazi).toEqual((g as { agac: unknown }).agac);
    }
  });
});

describe('dışa aktarma: XML kaçışı ve Word', () => {
  it('xmlKacis: eşsiz vekil yarım, denetim karakteri atılır; çift vekil korunur', () => {
    expect(xmlKacis('a\uD800b')).toBe('ab');
    expect(xmlKacis('a\uDC00b')).toBe('ab');
    expect(xmlKacis('😀')).toBe('😀');
    expect(xmlKacis('a\u0001b&<>"')).toBe('ab&amp;&lt;&gt;&quot;');
  });
  it('docx: başlık/ad/ek alanlarında özel karakterler belge XML’ini bozmaz', () => {
    const k: Kitap = {
      ad: 'A & B <c> "d" \uD800 \u0001', gorunum: { ...VARSAYILAN_GORUNUM, icindekiler: 'sahneler', yazar: 'Y\u0002 <z>', qr: { adres: '', aciklama: '' } },
      bolumler: [{ baslik: 'Bölüm "1" & <x>\u0003', numara: 'Birinci', sahneler: [{ baslik: null, ad: 'Sahne "q"\uDC00', bloklar: [{ tur: 'paragraf', parcalar: [{ metin: 'Merhaba\tdünya\n&\u0004<>', kalin: true, dipnot: 'not "1" <b>\u0005' }] }] }] }],
      ekler: [{ baslik: 'Ek & <1>', girdiler: [{ ad: 'ad\u0006', aciklama: '<açıklama>' }], not: 'n & m', paragraflar: ['p <1>'] }],
    };
    const d = docxDosyalari(k).filter((x) => x.ad.endsWith('.xml') || x.ad.endsWith('.rels'));
    for (const x of d) {
      if (!(x.veri instanceof Uint8Array)) continue;
      const s = new TextDecoder().decode(x.veri);
      // eslint-disable-next-line no-control-regex
      expect(s, x.ad).not.toMatch(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/);
      expect(s, x.ad).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/);
      expect(s, x.ad).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;|#)/);
    }
  });
});

describe('temizMetin ve içindekiler', () => {
  it('temizMetin \r atar, \n ve sekmeyi korur', async () => {
    const { temizMetin } = await import('../src/alan/kitap');
    expect(temizMetin('a\r\nb\rc\td\u0001')).toBe('a\nbc\td');
  });
  it('docx içindekiler "sahneler" kipinde adsız sahne boş satır üretmez', () => {
    const k: Kitap = {
      ad: 'K', gorunum: { ...VARSAYILAN_GORUNUM, icindekiler: 'sahneler', qr: { adres: '', aciklama: '' } },
      bolumler: [{ baslik: 'B1', numara: '', sahneler: [{ baslik: null, ad: null, bloklar: [] }, { baslik: null, ad: 'Adlı', bloklar: [] }] }], ekler: [],
    } as never;
    const doc = new TextDecoder().decode(docxDosyalari(k).find((x) => x.ad.endsWith('document.xml'))!.veri as Uint8Array);
    expect((doc.match(/w:val="TOC2"/g) ?? []).length).toBe(1);
  });
});
