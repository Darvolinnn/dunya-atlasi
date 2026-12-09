// Kapak açılımı (K46, §10.11): basılı kitabın arka kapağı, sırtı ve ön kapağı tek PDF sayfasında; 3 mm taşma payı,
// kesim ve sırt işaretleri. Ölçü PDF iç sayfalarıyla aynıdır (13,5 × 21 cm); sırt kalınlığı sayfa sayısı ve kâğıttan.
import { PDFDocument, clip, endPath, popGraphicsState, pushGraphicsState, rectangle, rgb, degrees, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { baskiSayfaSayisi, isbn13, sirtKalinligi, VARSAYILAN_GORUNUM, type KagitTuru, type Kitap, type OzelBaski } from './kitap';
import type { YaziTipleri } from './pdf';

const MM = 72 / 25.4;
/** Kitap ölçüsü (mm), taşma payı ve kesim işaretleri için kenar. */
export const KITAP_ENI = 135, KITAP_BOYU = 210, TASMA = 3, KENAR = 10;
/** Baskı için kapak görselinin en az çözünürlüğü (nokta/inç). */
export const BASKI_DPI = 300;

export interface KapakOlcusu { sayfa: number; sirt: number; /** Taşma payı dahil açılımın eni ve boyu (mm). */ en: number; boy: number; /** Ön kapağın taşma payıyla piksel olarak en az boyu. */ onPiksel: [number, number] }
export function kapakOlcusu(icSayfa: number, kagit: KagitTuru, cilt: OzelBaski['cilt'] = 'karton'): KapakOlcusu {
  const sayfa = baskiSayfaSayisi(icSayfa), sirt = sirtKalinligi(sayfa, kagit, cilt);
  const px = (mm: number) => Math.ceil(mm / 25.4 * BASKI_DPI);
  return { sayfa, sirt, en: 2 * KITAP_ENI + sirt + 2 * TASMA, boy: KITAP_BOYU + 2 * TASMA, onPiksel: [px(KITAP_ENI + TASMA), px(KITAP_BOYU + 2 * TASMA)] };
}

const renk = (h: string): RGB => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
/** Zemin rengine göre okunur yazı rengi. */
function yaziRengi(h: string): RGB {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.35 ? rgb(0.1, 0.1, 0.1) : rgb(0.97, 0.96, 0.93);
}

function satirlar(metin: string, yt: PDFFont, boy: number, gen: number): string[] {
  const l: string[] = [];
  for (const p of metin.split(/\n/)) {
    let s = '';
    for (const k of p.split(/\s+/).filter(Boolean)) {
      const d = s ? `${s} ${k}` : k;
      if (s && yt.widthOfTextAtSize(d, boy) > gen) { l.push(s); s = k; } else s = d;
    }
    l.push(s);
  }
  return l;
}

// EAN-13: ilk rakam, sol altı rakamın L/G düzenini seçer.
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const G = L.map((x) => [...x].map((c) => (c === '1' ? '0' : '1')).reverse().join(''));
const R = L.map((x) => [...x].map((c) => (c === '1' ? '0' : '1')).join(''));
const DUZEN = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
/** 13 rakamın çubuk dizisi (1: siyah modül), 95 modül. */
export function ean13(r: string): string {
  const d = [...r].map(Number), duzen = DUZEN[d[0]];
  return '101' + d.slice(1, 7).map((x, i) => (duzen[i] === 'L' ? L : G)[x]).join('') + '01010' + d.slice(7).map((x) => R[x]).join('') + '101';
}

function barkod(s: PDFPage, rakamlar: string, yazili: string, x: number, y: number, yt: PDFFont) {
  const gen = 37.3 * MM, yuk = 22 * MM, m = gen / 113;
  s.drawRectangle({ x, y, width: gen + 8 * MM, height: yuk + 9 * MM, color: rgb(1, 1, 1) });
  const bx = x + 4 * MM + 11 * m, by = y + 7 * MM;
  [...ean13(rakamlar)].forEach((c, i) => {
    const uzun = i < 3 || (i >= 45 && i < 50) || i >= 92;
    if (c === '1') s.drawRectangle({ x: bx + i * m, y: uzun ? by - 2 * MM : by, width: m, height: uzun ? yuk - 5 * MM : yuk - 7 * MM, color: rgb(0, 0, 0) });
  });
  s.drawText(rakamlar[0], { x: bx - 8 * m, y: by - 3.5 * MM, size: 8, font: yt });
  s.drawText(rakamlar.slice(1, 7).split('').join(' '), { x: bx + 5 * m, y: by - 3.5 * MM, size: 8, font: yt });
  s.drawText(rakamlar.slice(7).split('').join(' '), { x: bx + 51 * m, y: by - 3.5 * MM, size: 8, font: yt });
  // 13 haneli yazıldıysa yazarın tirelemesi korunur; ISBN-10 ise çevrilen rakamlar yazılır.
  const isbn = `ISBN ${yazili.replace(/[^0-9Xx]/g, '').length === 13 ? yazili.trim() : rakamlar}`;
  s.drawText(isbn, { x: x + (gen + 8 * MM - yt.widthOfTextAtSize(isbn, 7.5)) / 2, y: y + yuk + 4 * MM, size: 7.5, font: yt });
}

export async function kapakAcilimiYaz(k: Kitap, yt: YaziTipleri, icSayfa: number): Promise<Uint8Array> {
  const g = k.gorunum ?? VARSAYILAN_GORUNUM;
  const o = kapakOlcusu(icSayfa, g.kagit, g.ozelBaski.cilt);
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const [duz, kalin, egik] = await Promise.all([yt.duz, yt.kalin, yt.egik].map((d) => pdf.embedFont(d, { subset: true })));
  pdf.setTitle(`${k.ad}: kapak açılımı`);
  pdf.setLanguage('tr-TR');
  pdf.setCreator('Dünya Atlası'); pdf.setProducer('Dünya Atlası');
  if (g.yazar) pdf.setAuthor(g.yazar);
  const W = KITAP_ENI * MM, H = KITAP_BOYU * MM, S = o.sirt * MM, T = TASMA * MM, K = KENAR * MM;
  const s = pdf.addPage([2 * W + S + 2 * T + 2 * K, H + 2 * T + 2 * K]);
  const x0 = K + T, y0 = K + T;
  s.setBleedBox(K, K, 2 * W + S + 2 * T, H + 2 * T);
  s.setTrimBox(x0, y0, 2 * W + S, H);
  const zemin = renk(g.kapakRengi), yazi = yaziRengi(g.kapakRengi);
  s.drawRectangle({ x: K, y: K, width: 2 * W + S + 2 * T, height: H + 2 * T, color: zemin });

  // Ön kapak: görsel taşma payıyla birlikte kaplar (oran korunur, taşan kısım kırpılır); yoksa ad ve yazar.
  const onX = x0 + W + S;
  let gorselVar = false;
  if (k.kapak) {
    const r = await (k.kapak.tur === 'image/png' ? pdf.embedPng(k.kapak.veri) : pdf.embedJpg(k.kapak.veri)).catch(() => null);
    if (r) {
      const kx = onX, ky = K, kg = W + T, kh = H + 2 * T;
      const olc = Math.max(kg / r.width, kh / r.height);
      s.pushOperators(pushGraphicsState(), rectangle(kx, ky, kg, kh), clip(), endPath());
      s.drawImage(r, { x: kx + (kg - r.width * olc) / 2, y: ky + (kh - r.height * olc) / 2, width: r.width * olc, height: r.height * olc });
      s.pushOperators(popGraphicsState());
      gorselVar = true;
    }
  }
  /** Ortalanmış satırlar; son satırın altındaki y'yi döndürür. */
  const ortala = (metin: string, yt2: PDFFont, boy: number, merkez: number, y: number, gen: number) => {
    const l = satirlar(metin, yt2, boy, gen);
    for (const [i, st] of l.entries()) s.drawText(st, { x: merkez - yt2.widthOfTextAtSize(st, boy) / 2, y: y - i * boy * 1.25, size: boy, font: yt2, color: yazi });
    return y - (l.length - 1) * boy * 1.25;
  };
  if (!gorselVar) {
    const alt = ortala(k.ad, kalin, 24, onX + W / 2, y0 + H * 0.62, W - 30 * MM);
    if (g.yazar) ortala(g.yazar, duz, 13, onX + W / 2, alt - 34, W - 30 * MM);
  }

  // Sırt: yukarıdan aşağı okunur; dar sırtta yazı konmaz.
  if (o.sirt >= 6) {
    const metin = g.yazar ? `${k.ad}   ·   ${g.yazar}` : k.ad;
    let boy = Math.min(11, S * 0.55);
    while (boy > 5 && kalin.widthOfTextAtSize(metin, boy) > H - 30 * MM) boy -= 0.5;
    const gen = kalin.widthOfTextAtSize(metin, boy);
    s.drawText(metin, { x: x0 + W + S / 2 + boy * 0.35, y: y0 + H / 2 + gen / 2, size: boy, font: kalin, color: yazi, rotate: degrees(-90) });
  }

  // Arka kapak: yazı yukarıdan, barkod sağ altta; taşarsa önce punt küçülür, hâlâ sığmazsa "…" ile kırpılır.
  const r13 = isbn13(g.kunye.isbn);
  if (g.arkaKapak) {
    const gen = W - 36 * MM, ustY = y0 + H - 28 * MM;
    const altSinir = g.yazar ? y0 + 70 * MM : r13 ? y0 + 53 * MM : y0 + 18 * MM;
    const paragraflar = g.arkaKapak.split(/\n+/).filter((x) => x.trim());
    const yerlestir = (boy: number) => {
      const sat = boy * 1.45, sonuc: { metin: string; y: number }[] = [];
      let y = ustY;
      for (const p of paragraflar) {
        for (const st of satirlar(p, duz, boy, gen)) { sonuc.push({ metin: st, y }); y -= sat; }
        y -= sat * 0.5;
      }
      return sonuc;
    };
    let boy = 10.5, duzen = yerlestir(boy);
    while (boy > 8 && duzen.length > 0 && duzen[duzen.length - 1].y < altSinir) {
      boy -= 0.5;
      duzen = yerlestir(boy);
    }
    const sigan = duzen.filter((d) => d.y >= altSinir);
    if (sigan.length < duzen.length && sigan.length > 0) {
      let l = Array.from(sigan[sigan.length - 1].metin.trimEnd());
      while (l.length && duz.widthOfTextAtSize(l.join('') + '…', boy) > gen) l.pop();
      sigan[sigan.length - 1].metin = l.join('').trimEnd() + '…';
    }
    for (const d of sigan) s.drawText(d.metin, { x: x0 + 18 * MM, y: d.y, size: boy, font: duz, color: yazi });
  }
  if (g.yazar && g.arkaKapak) s.drawText(g.yazar, { x: x0 + 18 * MM, y: y0 + 22 * MM + 40 * MM, size: 9.5, font: egik, color: yazi });
  if (r13) barkod(s, r13, g.kunye.isbn, x0 + W - 18 * MM - 45.3 * MM, y0 + 16 * MM, duz);

  // Kesim ve sırt işaretleri: taşma payının dışında, ince siyah çizgi.
  const cizgi = (x1: number, y1: number, x2: number, y2: number) => s.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 0.3, color: rgb(0, 0, 0) });
  const uzun = K - 2 * MM;
  for (const x of [x0, x0 + 2 * W + S]) { cizgi(x, 0, x, uzun); cizgi(x, y0 + H + T + 2 * MM, x, y0 + H + T + 2 * MM + uzun); }
  for (const y of [y0, y0 + H]) { cizgi(0, y, uzun, y); cizgi(x0 + 2 * W + S + T + 2 * MM, y, x0 + 2 * W + S + T + 2 * MM + uzun, y); }
  for (const x of [x0 + W, x0 + W + S]) { cizgi(x, 0, x, uzun * 0.6); cizgi(x, y0 + H + T + 2 * MM, x, y0 + H + T + 2 * MM + uzun * 0.6); }
  let bilgi = `${k.ad} · kapak açılımı · ${o.sayfa} sayfa · sırt ${o.sirt.toLocaleString('tr-TR')} mm · ${(o.en / 10).toLocaleString('tr-TR')} × ${(o.boy / 10).toLocaleString('tr-TR')} cm (3 mm taşma dahil)`;
  const ob = g.ozelBaski, ozel = [ob.cilt === 'sert' ? 'sert cilt' : '', ob.yaldiz ? 'yaldız: ad ve sırt yazısı' : '', ob.kurdele ? 'kurdele ayraç' : '', ob.kutu ? 'kutu' : ''].filter(Boolean);
  if (ozel.length) bilgi += ` · özel baskı: ${ozel.join(', ')}`;
  s.drawText(bilgi, { x: K, y: 2.5 * MM, size: 6, font: duz, color: rgb(0.3, 0.3, 0.3) });
  return pdf.save();
}
