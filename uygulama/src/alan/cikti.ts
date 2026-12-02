// Okunabilir dışa aktarma için metin dönüştürücüler (§10.11): kayıt metni (Automerge parçaları) Markdown'a ve
// XHTML'e çevrilir. Bağlantılar Markdown'da Obsidian biçiminde ([[Ad|görünen]]) korunur; kitap çıktısında düz metindir.
import type { Node as PmNode } from 'prosemirror-model';
import { pmDocFromSpans } from '@automerge/prosemirror';
import { metinSemasi } from './metin-sema';

export const belgeyeCevir = (spans: unknown[]): PmNode => pmDocFromSpans(metinSemasi, spans as never);

const mdKacis = (s: string) => s.replace(/([\\*_`[\]#<>|])/g, '\\$1');
/** Satır başında liste, yatay çizgi ya da kod bloğu sanılacak işaret kaçışlanır: "- Gel, dedi." konuşma çizgisi
 *  Obsidian'da madde, içe aktarımda "• " olmasın. */
const satirBasiKacis = (s: string) => s
  .replace(/^(\s*)([-+])(?=\s|$)/, '$1\\$2')
  .replace(/^(\s*)(-{3,}|~{3,})/, '$1\\$2')
  .replace(/^(\s*)(\d+)([.)])(?=\s|$)/, '$1$2\\$3');
/** XML'de bulunamayan karakterler (denetim karakterleri, eşsiz vekil yarımlar) atılır; yoksa okuyucu kitabı açamaz. */
const XML_DISI = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
export const xmlKacis = (s: string) => s.replace(XML_DISI, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Satır içi Markdown. Kalın ve eğik, ardışık parçalar boyunca açık kalır (bağlantı ya da öbür biçim değişince
 * kapanıp yeniden açılmaz: "**a [[Ela]] b**", "**çok *uzun***"); işaretin içinde kalan baştaki ve sondaki boşluk
 * dışarı alınır ("**kalın **" Markdown'da kalın değildir).
 */
function satirIciMd(n: PmNode, hedefAdi: (kod: string) => string | null, notMd?: NotYazici): string {
  let s = '';
  const sonrakiler = new Map<PmNode, PmNode>();
  let onceki: PmNode | null = null, son: PmNode | null = null;
  n.forEach((c) => { if (!c.isText) return; if (onceki) sonrakiler.set(onceki, c); onceki = c; son = c; });
  const acik: { tur: 'k' | 'e'; isaret: string }[] = [];
  let kapandi = -1; // boşluksuz kapanan işaretlerin bittiği yer
  const kapat = (kalan: number) => {
    if (acik.length <= kalan) return;
    const bosluk = /\s*$/.exec(s)![0];
    s = s.slice(0, s.length - bosluk.length);
    while (acik.length > kalan) s += acik.pop()!.isaret;
    if (!bosluk) kapandi = s.length;
    s += bosluk;
  };
  n.forEach((c) => {
    if (!c.isText) return;
    let t = mdKacis(c.text ?? '');
    const bag = c.marks.find((m) => m.type.name === 'bag');
    if (bag) {
      const ad = hedefAdi(String(bag.attrs.hedef));
      if (ad) t = ad === c.text ? `[[${ad}]]` : `[[${ad}|${(c.text ?? '').replace(/[|\]]/g, '')}]]`;
    }
    const istenen = new Set<'k' | 'e'>();
    if (c.marks.some((m) => m.type.name === 'strong')) istenen.add('k');
    if (c.marks.some((m) => m.type.name === 'em')) istenen.add('e');
    if (!t.trim()) { s += t; return; } // yalnız boşluk: biçim değiştirmez
    let k = 0;
    while (k < acik.length && istenen.has(acik[k].tur)) k++;
    kapat(k);
    const yeni = (['k', 'e'] as const).filter((x) => istenen.has(x) && !acik.some((a) => a.tur === x));
    if (yeni.length) {
      const bas = /^\s*/.exec(t)![0];
      s += bas;
      for (const x of yeni) {
        // Kapanan bir işaretin hemen ardından açılan "_" ya da "__" ile yazılır: "**a***b*" ve "*a**b*****c**"
        // birden çok türlü okunabilir.
        const yapisik = s.length === kapandi;
        const isaret = x === 'k' ? (yapisik ? '__' : '**') : yapisik ? '_' : '*';
        s += isaret;
        acik.push({ tur: x, isaret });
      }
      t = t.slice(bas.length);
    }
    s += t;
    const d = dipnotu(c);
    if (d && notMd) { const sonraki = c === son ? null : sonrakiler.get(c); if (!sonraki || dipnotu(sonraki) !== d) { kapat(0); s += notMd(d); } }
  });
  kapat(0);
  return s;
}

/** Belgeyi Markdown'a çevirir. Her blok ayrı paragraftır. */
export function markdownYaz(doc: PmNode, hedefAdi: (kod: string) => string | null, onek = '', notlar?: string[]): string {
  // Dipnotlar (K46) Markdown dipnotu olur: metinde [^1], sonda "[^1]: not".
  const ust = !notlar;
  const l = notlar ?? [];
  const notMd: NotYazici = (m) => { l.push(m); return `[^${l.length}]`; };
  const parcalar: string[] = [];
  doc.forEach((b) => {
    if (b.type.name === 'heading') parcalar.push(`${onek}${'#'.repeat(Math.min(6, Number(b.attrs.level) || 2))} ${satirIciMd(b, hedefAdi, notMd)}`);
    else if (b.type.name === 'blockquote' || b.type.name === 'unknownBlock') parcalar.push(markdownYaz(b, hedefAdi, `${onek}> `, l));
    else {
      const t = satirBasiKacis(satirIciMd(b, hedefAdi, notMd));
      parcalar.push(t ? `${onek}${t}` : onek.trim());
    }
  });
  const govde = parcalar.join(onek ? `\n${onek.trim()}\n` : '\n\n');
  return ust && l.length ? `${govde}\n\n${l.map((m, i) => `[^${i + 1}]: ${m.replace(/\s*\n\s*/g, ' ')}`).join('\n')}` : govde;
}

/** Not numarası yazıcısı (K46): notun metnini alır, metne konacak gönderme işaretini döndürür. */
export type NotYazici = (metin: string) => string;
const dipnotu = (c: PmNode) => { const m = c.marks.find((x) => x.type.name === 'dipnot'); return m ? String(m.attrs.metin).trim() || null : null; };

function satirIciXhtml(n: PmNode, not?: NotYazici): string {
  let s = '';
  const cocuklar: PmNode[] = [];
  n.forEach((c) => { if (c.isText) cocuklar.push(c); });
  cocuklar.forEach((c, i) => {
    let t = xmlKacis(c.text ?? '');
    if (c.marks.some((m) => m.type.name === 'strong')) t = `<strong>${t}</strong>`;
    if (c.marks.some((m) => m.type.name === 'em')) t = `<em>${t}</em>`;
    s += t;
    // Aynı notlu ardışık parçalar tek nottur; numara sonuncusunun ardına gelir.
    const d = dipnotu(c);
    if (d && not && dipnotu(cocuklar[i + 1] ?? c.type.schema.text(' ')) !== d) s += not(d);
  });
  return s;
}

/** Belgeyi kitap çıktısı için XHTML'e çevirir; bağlantılar okura düz metin olarak görünür. */
export function xhtmlYaz(doc: PmNode, not?: NotYazici): string {
  const parcalar: string[] = [];
  doc.forEach((b) => {
    if (b.type.name === 'heading') { const l = Math.min(6, (Number(b.attrs.level) || 2) + 1); parcalar.push(`<h${l}>${satirIciXhtml(b, not)}</h${l}>`); }
    else if (b.type.name === 'blockquote' || b.type.name === 'unknownBlock') parcalar.push(`<blockquote>${xhtmlYaz(b, not)}</blockquote>`);
    else { const t = satirIciXhtml(b, not); if (t.trim()) parcalar.push(`<p>${t}</p>`); }
  });
  return parcalar.join('\n');
}

/** Dosya adı olarak güvenli ad (Obsidian bağlantılarıyla aynı kalsın diye Türkçe harfler korunur). */
export function dosyaAdi(ad: string): string {
  const a = ad.replace(/[\u0000-\u001F\u007F]/g, '').replace(/[\\/:*?"<>|#^[\]]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  // Windows bu adları aygıt adı sayar ("Con.md" açılamaz); sona bir alt çizgi eklenir.
  return /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(a) ? `${a}_` : a || 'Adsız';
}

/** YAML ön bilgisi için değer. */
export function yamlDeger(v: unknown): string {
  if (Array.isArray(v)) return v.length ? `\n${v.map((x) => `  - ${yamlDeger(x)}`).join('\n')}` : '[]';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  const s = String(v ?? '');
  // Tırnakla ya da çizgiyle başlayan değer tırnaklanır: okurken tırnak silinir, baştaki çizgi liste sanılır.
  return /^[\p{L}\p{N} .,'()-]+$/u.test(s) && !/^(true|false|null|yes|no|on|off|[\d.-]+)$/i.test(s) && !/^['-]/.test(s) && s.trim() === s && s ? s : JSON.stringify(s);
}
