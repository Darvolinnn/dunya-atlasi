import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import sqlite3InitModule, { type Database } from '@sqlite.org/sqlite-wasm';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PDFDocument } from 'pdf-lib';
import { Hizmet } from '../src/calisan/hizmet';
import { metinSemasi } from '../src/alan/metin-sema';
import { kanitOzeti, sha256, zincirBozuklugu, zincirKur, type KanitDosyasi } from '../src/alan/yazarlik-kaniti';
import { yazarlikSertifikasi } from '../src/alan/yazarlik-sertifikasi';

let sqlite: Awaited<ReturnType<typeof sqlite3InitModule>>;
beforeAll(async () => { sqlite = await sqlite3InitModule(); });
afterEach(() => { vi.useRealTimers(); });
const kok = createRequire(import.meta.url).resolve('@expo-google-fonts/literata/package.json').replace(/package\.json$/, '');
const yt = { duz: readFileSync(kok + '400Regular/Literata_400Regular.ttf'), egik: readFileSync(kok + '400Regular_Italic/Literata_400Regular_Italic.ttf'), kalin: readFileSync(kok + '700Bold/Literata_700Bold.ttf') };

describe('zincir (K46 yazarlık kanıtı)', () => {
  it('her halka öncekine bağlı; araya kayıt, sıra ya da zaman değişikliği bozulma olarak görünür', async () => {
    const h = await zincirKur([1, 2, 3].map((i) => ({ islem: `i${i}`, zaman: i * 1000, cihaz: 'c', sahne: 's', tur: 'yazma' as const, kelime: i, metin: '0'.repeat(64) })));
    const d = { halkalar: h, son: h[2].halka };
    expect(await zincirBozuklugu(d)).toBeNull();
    expect(await zincirBozuklugu({ ...d, halkalar: h.map((x, i) => (i === 1 ? { ...x, zaman: 1500 } : x)) })).toBe(2);
    expect(await zincirBozuklugu({ ...d, halkalar: [h[0], h[2]] })).toBe(2);
    expect(await zincirBozuklugu({ ...d, son: h[1].halka })).not.toBeNull();
    expect(await sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

describe('eserden kanıt ve doğrulama', () => {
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
  it('kayıtlar zaman sırasıyla; metin dosyada yok; aynı evrende doğrulanır, değiştirilen dosya bozuk çıkar', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const h = cihaz();
    vi.setSystemTime(new Date(2026, 9, 1, 10, 0));
    const evren = h.evrenOlustur({ ad: 'Uydurma kanıt evreni' }).kod;
    const eser = h.kayitOlustur({ evren, ad: 'Uydurma Eser', tur: 'eser' }).kod;
    const b = h.anlatiOlustur({ evren, ust: eser, ad: 'Bir', tur: 'bolum' }).kod;
    const s1 = h.anlatiOlustur({ evren, ust: b, ad: 'Liman', tur: 'sahne' }).kod;
    const s2 = h.anlatiOlustur({ evren, ust: b, ad: 'Köprü', tur: 'sahne' }).kod;
    const disari = h.kayitOlustur({ evren, ad: 'Başka sahne', tur: 'sahne' }).kod;
    yaz(h, evren, s1, 'Uydurma gizli cümle');
    vi.setSystemTime(new Date(2026, 10, 2, 11, 0));
    yaz(h, evren, s2, 'Köprüde bekçi');
    yaz(h, evren, disari, 'Bu eserde değil');
    vi.setSystemTime(new Date(2026, 10, 3, 9, 0));
    yaz(h, evren, s1, 'Uydurma gizli cümle uzadı');
    const k = await h.yazarlikKaniti({ evren, eser }) as KanitDosyasi;
    expect(k.halkalar.map((x) => [x.sahne, x.kelime])).toEqual([[s1, 3], [s2, 2], [s1, 4]]);
    expect(JSON.stringify(k)).not.toContain('gizli');
    expect(k.bugun.kelime).toBe(6);
    expect(kanitOzeti(k)).toMatchObject({ kayit: 3, gun: 3, sahne: 2, cihaz: 1 });
    const kopya = JSON.parse(JSON.stringify(k));
    expect(await h.yazarlikKanitiDogrula({ evren, dosya: kopya })).toMatchObject({ durum: 'dogru', uyusan: 3, toplam: 3 });
    kopya.halkalar[1].zaman += 60_000;
    expect(await h.yazarlikKanitiDogrula({ evren, dosya: kopya })).toMatchObject({ durum: 'bozuk', bozukHalka: 2 });
    expect(await h.yazarlikKanitiDogrula({ evren, dosya: { bicim: 'baska' } })).toMatchObject({ durum: 'gecersiz' });
    // Başka bir evrende kayıtlar bulunmaz.
    const baska = h.evrenOlustur({ ad: 'Uydurma başka evren' }).kod;
    expect(await h.yazarlikKanitiDogrula({ evren: baska, dosya: k })).toMatchObject({ durum: 'eksik', uyusan: 0, bulunamayan: 3 });
    const pdf = await PDFDocument.load(await yazarlikSertifikasi(k, yt));
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getTitle()).toContain('Uydurma Eser');
  });
});
