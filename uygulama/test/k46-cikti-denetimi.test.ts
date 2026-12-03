import { describe, it, expect, beforeAll } from 'vitest';
import { deflateSync } from 'node:zlib';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { Hizmet } from '../src/calisan/hizmet';
import { BellekDeposu, type GorselIsleyici } from '../src/calisan/medya';
import { metinSemasi } from '../src/alan/metin-sema';
import { zipOku } from '../src/alan/zip';
import { gorunumDuzelt } from '../src/alan/kitap';

let sqlite3: Awaited<ReturnType<typeof sqlite3InitModule>>;
beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });
function png(en: number, boy: number) {
  const crc = (v: Uint8Array) => { let c = ~0; for (const x of v) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
  const parca = (tur: string, veri: Uint8Array) => {
    const t = new Uint8Array([...tur].map((c) => c.charCodeAt(0)));
    const v = new Uint8Array(12 + veri.length); const d = new DataView(v.buffer);
    d.setUint32(0, veri.length); v.set(t, 4); v.set(veri, 8); d.setUint32(8 + veri.length, crc(v.subarray(4, 8 + veri.length)));
    return v;
  };
  const ihdr = new Uint8Array(13); const d = new DataView(ihdr.buffer); d.setUint32(0, en); d.setUint32(4, boy); ihdr.set([8, 2, 0, 0, 0], 8);
  const ham = new Uint8Array((1 + en * 3) * boy);
  return new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, ...parca('IHDR', ihdr), ...parca('IDAT', deflateSync(ham)), ...parca('IEND', new Uint8Array())]);
}
const isleyici: GorselIsleyici = async (veri, tur) => ({ veri, tur, en: 40, boy: 60, onizleme: null });
const sm = metinSemasi.schema;

describe('K46: alternatif metin, yazar adı ve çıktı öncesi denetim (19)', () => {
  it('denetim eksikleri söyler; yazar ve alternatif metin çıktılara girer', async () => {
    const dosyalar = new Map<string, Database>();
    const ac = (d: string) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; };
    const h = new Hizmet(ac, 'Deneme', 'x', () => {}, new BellekDeposu(), isleyici);
    const { kod: evren } = h.evrenOlustur({ ad: 'Uydurma evren' });
    const eser = h.kayitOlustur({ evren, ad: 'Unutulanlar', tur: 'eser' }).kod;
    const b1 = h.anlatiOlustur({ evren, ust: eser, ad: 'Vergi Günü', tur: 'bolum' }).kod;
    const b2 = h.anlatiOlustur({ evren, ust: eser, ad: 'Boş Bölüm', tur: 'bolum' }).kod;
    const s1 = h.anlatiOlustur({ evren, ust: b1, ad: 'Arşiv', tur: 'sahne' }).kod;
    h.anlatiOlustur({ evren, ust: b2, ad: 'Taslak', tur: 'sahne' });
    h.metinKaydet({ evren, kayit: s1, alan: 'govde', temel: h.metinAc({ evren, kayit: s1, alan: 'govde' }).basliklar,
      spans: pmNodeToSpans(metinSemasi, sm.node('doc', null, [sm.node('paragraph', null, [sm.text('Arşiv  soğuktu. Lale bekledi.')])])) as never });

    let l = h.ciktiDenetimi({ evren, eser });
    const bul = (s: string) => l.find((x) => x.baslik.includes(s));
    expect(bul('Yazar adı yok')?.tur).toBe('uyari');
    expect(bul('Kapak görseli yok')?.tur).toBe('uyari');
    expect(bul('1 bölümün metni yok')?.aciklama).toContain('Boş Bölüm');
    expect(bul('1 sahnenin metni yok')?.tur).toBe('bilgi');
    expect(bul('dizgi ve yazım bulgusu')).toMatchObject({ tur: 'uyari', bag: 'metin-denetimi' });
    expect(bul('Gözden geçirildi')?.aciklama).toContain('Arşiv');

    const { ad: kapak } = await h.gorselEkle({ evren, kod: eser, dosyaAdi: 'kapak.png', tur: 'image/png', veri: png(40, 60) });
    const g = h.kitapGorunumu({ evren, eser }).gorunum;
    h.kitapGorunumuYaz({ evren, eser, gorunum: { ...g, kapak, bolumGorselleri: { [b1]: kapak }, yazar: '  Ada   Kaya ' } });
    l = h.ciktiDenetimi({ evren, eser });
    expect(bul('Yazar adı: Ada Kaya')?.tur).toBe('tamam');
    expect(bul('Kapak 40 × 60 piksel')?.tur).toBe('uyari');
    expect(bul('alternatif metni yok')?.aciklama).toContain('Kapak');
    expect(bul('1000 pikselden dar')?.aciklama).toContain('Vergi Günü');

    h.kitapGorunumuYaz({ evren, eser, gorunum: { ...h.kitapGorunumu({ evren, eser }).gorunum, altMetinler: { [kapak]: 'Sisli bir arşiv kapısı' } } });
    l = h.ciktiDenetimi({ evren, eser });
    expect(bul('alternatif metni')?.tur).toBe('tamam');

    const e = await zipOku((await h.epubYaz({ evren, eser })).veri);
    const metin = (ad: string) => new TextDecoder().decode(e.get(ad));
    expect(metin('OEBPS/icerik.opf')).toContain('<dc:creator>Ada Kaya</dc:creator>');
    expect(metin('OEBPS/kapak.xhtml')).toContain('alt="Sisli bir arşiv kapısı"');
    expect(metin('OEBPS/kapak.xhtml')).toContain('<p class="yazar">Ada Kaya</p>');
    expect(metin('OEBPS/bolum-001.xhtml')).toContain('alt="Sisli bir arşiv kapısı"');
    const w = await zipOku((await h.docxYaz({ evren, eser })).veri);
    expect(new TextDecoder().decode(w.get('word/document.xml'))).toContain('descr="Sisli bir arşiv kapısı"');
    expect(new TextDecoder().decode(w.get('docProps/core.xml'))).toContain('<dc:creator>Ada Kaya</dc:creator>');
  });

  it('bozuk alternatif metin ve yazar düzeltilir', () => {
    const g = gorunumDuzelt({ yazar: 5, altMetinler: { kisa: 'x', ['a'.repeat(64)]: '  ', ['b'.repeat(64)]: ' Bir   kapı ' } });
    expect(g.yazar).toBe('');
    expect(g.altMetinler).toEqual({ ['b'.repeat(64)]: 'Bir kapı' });
  });
});
