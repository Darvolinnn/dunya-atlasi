import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { deflateSync } from 'node:zlib';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { PDFDocument } from 'pdf-lib';
import { Hizmet } from '../src/calisan/hizmet';
import { BellekDeposu, type GorselIsleyici } from '../src/calisan/medya';
import { metinSemasi } from '../src/alan/metin-sema';
import { gorunumDuzelt, VARSAYILAN_GORUNUM, type BaslikYeri } from '../src/alan/kitap';
import { zipOku } from '../src/alan/zip';
import { pdfYaz, type YaziTipleri } from '../src/alan/pdf';

let sqlite3: Awaited<ReturnType<typeof sqlite3InitModule>>;
beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });
const kok = createRequire(import.meta.url).resolve('@expo-google-fonts/literata/package.json').replace(/package\.json$/, '');
const yt: YaziTipleri = {
  duz: readFileSync(kok + '400Regular/Literata_400Regular.ttf'), egik: readFileSync(kok + '400Regular_Italic/Literata_400Regular_Italic.ttf'),
  kalin: readFileSync(kok + '700Bold/Literata_700Bold.ttf'), kalinEgik: readFileSync(kok + '700Bold_Italic/Literata_700Bold_Italic.ttf'),
};
function png(en: number, boy: number, [r, g, b]: number[]) {
  const crc = (v: Uint8Array) => { let c = ~0; for (const x of v) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
  const parca = (tur: string, veri: Uint8Array) => {
    const t = new Uint8Array([...tur].map((c) => c.charCodeAt(0)));
    const v = new Uint8Array(12 + veri.length); const d = new DataView(v.buffer);
    d.setUint32(0, veri.length); v.set(t, 4); v.set(veri, 8); d.setUint32(8 + veri.length, crc(v.subarray(4, 8 + veri.length)));
    return v;
  };
  const ihdr = new Uint8Array(13); const d = new DataView(ihdr.buffer); d.setUint32(0, en); d.setUint32(4, boy); ihdr.set([8, 2, 0, 0, 0], 8);
  const satir = new Uint8Array(1 + en * 3); for (let i = 0; i < en; i++) satir.set([r, g, b], 1 + i * 3);
  const ham = new Uint8Array(satir.length * boy); for (let j = 0; j < boy; j++) ham.set(satir, j * satir.length);
  return new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, ...parca('IHDR', ihdr), ...parca('IDAT', deflateSync(ham)), ...parca('IEND', new Uint8Array())]);
}
const isleyici: GorselIsleyici = async (veri, tur) => ({ veri, tur, en: 40, boy: 60, onizleme: null });
const metin = (m: Map<string, Uint8Array>, ad: string) => new TextDecoder().decode(m.get(ad)!);

async function kur(baslikYeri: BaslikYeri) {
  const dosyalar = new Map<string, Database>();
  const ac = (d: string) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; };
  const h = new Hizmet(ac, 'Deneme', 'x', () => {}, new BellekDeposu(), isleyici);
  const { kod: evren } = h.evrenOlustur({ ad: 'Uydurma' });
  const eser = h.kayitOlustur({ evren, ad: 'Tuzlu Koy', tur: 'eser' }).kod;
  const sm = metinSemasi.schema;
  const b = ['Liman', 'Deniz'].map((ad) => h.anlatiOlustur({ evren, ust: eser, ad, tur: 'bolum' }).kod);
  for (const [i, k] of b.entries()) {
    const s = h.anlatiOlustur({ evren, ust: k, ad: `s${i}`, tur: 'sahne' }).kod;
    h.metinKaydet({ evren, kayit: s, alan: 'govde', temel: h.metinAc({ evren, kayit: s, alan: 'govde' }).basliklar,
      spans: pmNodeToSpans(metinSemasi, sm.node('doc', null, [sm.node('paragraph', null, [sm.text('Gemi limana yanaştı. '.repeat(20))])])) as never });
  }
  const { ad: gorsel } = await h.gorselEkle({ evren, kod: eser, dosyaAdi: 'harita.png', tur: 'image/png', veri: png(40, 60, [90, 120, 150]) });
  h.kitapGorunumuYaz({ evren, eser, gorunum: { ...gorunumDuzelt(null), baslikYeri, bolumGorselleri: { [b[1]]: gorsel } } });
  return { h, evren, eser };
}

describe('bölüm açılışı ve tam sayfa görsel (K46)', () => {
  it('bozuk ayar varsayılana döner', () => {
    expect(gorunumDuzelt({ baslikYeri: 'yan', bolumGorselleri: { 'Kötü kod': 'a'.repeat(64), abc: '../x' } })).toEqual(VARSAYILAN_GORUNUM);
    expect(gorunumDuzelt({ baslikYeri: 'ayri', bolumGorselleri: { abc: 'a'.repeat(64) } })).toMatchObject({ baslikYeri: 'ayri', bolumGorselleri: { abc: 'a'.repeat(64) } });
  });

  it('EPUB ve Word: görsel yalnız seçilen bölümün önünde; başlığın yeri', async () => {
    const { h, evren, eser } = await kur('ayri');
    const m = await zipOku((await h.epubYaz({ evren, eser })).veri);
    expect(metin(m, 'OEBPS/bolum-001.xhtml')).not.toContain('bolum-gorseli');
    expect(metin(m, 'OEBPS/bolum-002.xhtml')).toContain('<div class="bolum-gorseli"><img src="bolum-002.png" alt=""/></div>');
    expect(metin(m, 'OEBPS/bolum-002.xhtml')).toContain('<div class="bolum-basi baslik-ayri">');
    expect(m.has('OEBPS/bolum-002.png')).toBe(true);
    expect(metin(m, 'OEBPS/icerik.opf')).toContain('href="bolum-002.png" media-type="image/png"');
    const w = await zipOku((await h.docxYaz({ evren, eser })).veri);
    const d = metin(w, 'word/document.xml');
    expect(d).toContain('<w:pageBreakBefore/><w:ind w:firstLine="0"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing>');
    expect(d).toContain('<w:spacing w:before="5200"/>');
    expect([...w.keys()].filter((x) => x.startsWith('word/media/'))).toHaveLength(1);
  });

  it('PDF: görsel sayfası ve ayrı başlık sayfası sayfa ekler', async () => {
    const sayfa = async (y: BaslikYeri) => { const r = await kur(y); const k = (await r.h.eserKitabi({ evren: r.evren, eser: r.eser })).kitap; const v = await pdfYaz(k, yt); if (process.env.PDF_KLASORU) writeFileSync(`${process.env.PDF_KLASORU}/acilis-${y}.pdf`, v); return (await PDFDocument.load(v)).getPageCount(); };
    const ust = await sayfa('ust'), ayri = await sayfa('ayri');
    expect(ayri).toBe(ust + 2);
  });
});
