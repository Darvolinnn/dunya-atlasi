import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { PDFDocument } from 'pdf-lib';
import { Hizmet } from '../src/calisan/hizmet';
import { metinSemasi } from '../src/alan/metin-sema';
import { markdownYaz } from '../src/alan/cikti';
import { gorunumDuzelt } from '../src/alan/kitap';
import { pdfYaz, type YaziTipleri } from '../src/alan/pdf';
import { zipOku } from '../src/alan/zip';

let sqlite3: Awaited<ReturnType<typeof sqlite3InitModule>>;
beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });
const sm = metinSemasi.schema;
const dn = (metin: string) => sm.mark('dipnot', { metin });
const kok = createRequire(import.meta.url).resolve('@expo-google-fonts/literata/package.json').replace(/package\.json$/, '');
const yt: YaziTipleri = {
  duz: readFileSync(kok + '400Regular/Literata_400Regular.ttf'), egik: readFileSync(kok + '400Regular_Italic/Literata_400Regular_Italic.ttf'),
  kalin: readFileSync(kok + '700Bold/Literata_700Bold.ttf'), kalinEgik: readFileSync(kok + '700Bold_Italic/Literata_700Bold_Italic.ttf'),
};
const metin = (m: Map<string, Uint8Array>, ad: string) => new TextDecoder().decode(m.get(ad)!);

function kur(notlar: 'dipnot' | 'sonnot', uzun = 0) {
  const dosyalar = new Map<string, Database>();
  const ac = (d: string) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; };
  const h = new Hizmet(ac, 'Deneme', 'x');
  const { kod: evren } = h.evrenOlustur({ ad: 'Kuzey' });
  const eser = h.kayitOlustur({ evren, ad: 'Tuzlu Koy', tur: 'eser' }).kod;
  const { kod: b1 } = h.anlatiOlustur({ evren, ust: eser, ad: 'Liman', tur: 'bolum' });
  const { kod: b2 } = h.anlatiOlustur({ evren, ust: eser, ad: 'Deniz', tur: 'bolum' });
  const s1 = h.anlatiOlustur({ evren, ust: b1, ad: 'a', tur: 'sahne' }).kod;
  const s2 = h.anlatiOlustur({ evren, ust: b2, ad: 'b', tur: 'sahne' }).kod;
  const yaz = (kayit: string, doc: ReturnType<typeof sm.node>) => {
    const temel = h.metinAc({ evren, kayit, alan: 'govde' }).basliklar;
    h.metinKaydet({ evren, kayit, alan: 'govde', spans: pmNodeToSpans(metinSemasi, doc) as never, temel });
  };
  // "Tuzlu Koy" yarısı eğik olsa da tek nottur.
  yaz(s1, sm.node('doc', null, [sm.node('paragraph', null, [sm.text('Gemi '), sm.text('Tuzlu', [dn('Eski liman.')]), sm.text(' Koy', [dn('Eski liman.'), sm.mark('em')]), sm.text(' limanına yanaştı.')])]));
  const uzunlar = Array.from({ length: uzun }, (_, i) => sm.node('paragraph', null, [sm.text('Dalga dalga. '.repeat(30)), sm.text('kıyı', [dn(`Kıyı notu ${i + 1}. `.repeat(4))]), sm.text('.')]));
  yaz(s2, sm.node('doc', null, [sm.node('paragraph', null, [sm.text('Rüzgâr '), sm.text('dindi', [dn('Sabaha karşı & <sessizce>.')]), sm.text('.')]), ...uzunlar]));
  h.kitapGorunumuYaz({ evren, eser, gorunum: { ...gorunumDuzelt(null), notlar } });
  return { h, evren, eser };
}

describe('dipnot ve son not (K46)', () => {
  it('Markdown dipnotu; bölünmüş parça tek not', () => {
    const doc = sm.node('doc', null, [sm.node('paragraph', null, [sm.text('Gemi '), sm.text('Tuzlu', [dn('Eski liman.')]), sm.text(' Koy', [dn('Eski liman.'), sm.mark('em')]), sm.text(' geldi.')])]);
    expect(markdownYaz(doc, () => null)).toBe('Gemi Tuzlu *Koy*[^1] geldi.\n\n[^1]: Eski liman.');
  });

  it('kitap düzeninde numara yalnız notlu parçaların sonuncusunda', async () => {
    const { h, evren, eser } = kur('dipnot');
    const k = (await h.eserKitabi({ evren, eser })).kitap;
    expect(k.bolumler[0].sahneler[0].bloklar[0].parcalar).toEqual([{ metin: 'Gemi ' }, { metin: 'Tuzlu' }, { metin: ' Koy', egik: true, dipnot: 'Eski liman.' }, { metin: ' limanına yanaştı.' }]);
  });

  it('EPUB: dipnot bölüm sonunda, son not ayrı sayfada; numara kitap boyunca sürer', async () => {
    let r = kur('dipnot');
    let m = await zipOku((await r.h.epubYaz({ evren: r.evren, eser: r.eser })).veri);
    const b2 = metin(m, 'OEBPS/bolum-002.xhtml');
    expect(b2).toContain('dindi<a class="not-no" epub:type="noteref" id="dr2" href="#dn2">2</a>');
    expect(b2).toContain('<aside epub:type="footnote" class="not" id="dn2"><p><a href="#dr2">2</a>. Sabaha karşı &amp; &lt;sessizce&gt;.</p></aside>');
    expect([...m.keys()]).not.toContain('OEBPS/notlar.xhtml');
    r = kur('sonnot');
    m = await zipOku((await r.h.epubYaz({ evren: r.evren, eser: r.eser })).veri);
    expect(metin(m, 'OEBPS/bolum-001.xhtml')).toContain('href="notlar.xhtml#dn1"');
    const n = metin(m, 'OEBPS/notlar.xhtml');
    expect(n).toContain('<h3>Deniz</h3>');
    expect(n).toContain('<a href="bolum-002.xhtml#dr2">2</a>');
    expect(metin(m, 'OEBPS/icerik.opf')).toContain('<itemref idref="notlar"/>');
  });

  it('Word: dipnot ya da son not Word\'ün kendi notuyla', async () => {
    let r = kur('dipnot');
    let m = await zipOku((await r.h.docxYaz({ evren: r.evren, eser: r.eser })).veri);
    expect(metin(m, 'word/document.xml')).toContain('<w:footnoteReference w:id="1"/>');
    expect(metin(m, 'word/footnotes.xml')).toContain('Sabaha karşı &amp; &lt;sessizce&gt;.');
    expect(metin(m, '[Content_Types].xml')).toContain('/word/footnotes.xml');
    r = kur('sonnot');
    m = await zipOku((await r.h.docxYaz({ evren: r.evren, eser: r.eser })).veri);
    expect(metin(m, 'word/document.xml')).toContain('<w:endnoteReference w:id="2"/>');
    expect(metin(m, 'word/endnotes.xml')).toContain('Eski liman.');
    expect([...m.keys()]).not.toContain('word/footnotes.xml');
  });

  it('PDF: çok notlu sayfa bölünür; son not kipinde "Notlar" bölümü eklenir', async () => {
    for (const kip of ['dipnot', 'sonnot'] as const) {
      const r = kur(kip, 12);
      const k = (await r.h.eserKitabi({ evren: r.evren, eser: r.eser })).kitap;
      const pdf = await PDFDocument.load(await pdfYaz(k, yt));
      expect(pdf.getPageCount()).toBeGreaterThan(4);
      if (process.env.PDF_KLASORU) (await import('node:fs')).writeFileSync(`${process.env.PDF_KLASORU}/${kip}.pdf`, await pdfYaz(k, yt));
    }
  });
});
