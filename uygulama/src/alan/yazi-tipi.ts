// Çizilen alfabeden TrueType yazı tipi (K46, §15-4). Her çizgi, kalınlığınca bir şerit olarak dış hatta çevrilir:
// her parça bir dörtgen, her nokta bir çokgen (yuvarlak uç ve dönemeç). Parçalar üst üste biner; TrueType dolgusu
// (sıfır olmayan sarım) bunları birleştirir. Dosya ağ gerektirmeden programın içinde yazılır; harfin büyüğü ve
// küçüğü aynı işareti gösterir.
import { TABAN, alfabeSirala, harfAnahtari, type Alfabe, type AlfabeIsareti, type Nokta } from './alfabe';

const EM = 1000, YUKARI = TABAN, ASAGI = EM - TABAN, ARA = 100;
const YAN_BOSLUK = 50, BOSLUK_ENI = 320, CEMBER = 12;

type Kontur = Nokta[];

/** Konturu saat yönünde çevirir (TrueType'ta dolgu saat yönündedir; y yukarı doğru büyür). */
function saatYonu(k: Kontur): Kontur {
  let alan = 0;
  for (let i = 0; i < k.length; i++) { const [x1, y1] = k[i], [x2, y2] = k[(i + 1) % k.length]; alan += x1 * y2 - x2 * y1; }
  return alan > 0 ? [...k].reverse() : k;
}

/** Çizgileri yazı tipi birimlerine (y yukarı, taban 0) çevrilmiş dış hatlara dönüştürür. */
export function disHatlar(cizgiler: Nokta[][], kalinlik: number, kaydir: number): Kontur[] {
  const r = kalinlik / 2;
  const yt = ([x, y]: Nokta): Nokta => [x - kaydir, TABAN - y];
  const l: Kontur[] = [];
  const cember = ([cx, cy]: Nokta) => {
    const k: Kontur = [];
    for (let i = 0; i < CEMBER; i++) { const a = (2 * Math.PI * i) / CEMBER; k.push([Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))]); }
    l.push(saatYonu(k));
  };
  for (const c of cizgiler) {
    const n = c.map(yt);
    n.forEach(cember);
    for (let i = 0; i + 1 < n.length; i++) {
      const [x1, y1] = n[i], [x2, y2] = n[i + 1];
      const uz = Math.hypot(x2 - x1, y2 - y1);
      if (!uz) continue;
      const nx = (-(y2 - y1) / uz) * r, ny = ((x2 - x1) / uz) * r;
      l.push(saatYonu([[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]].map(([x, y]) => [Math.round(x), Math.round(y)] as Nokta)));
    }
  }
  return l;
}

interface Glif { konturlar: Kontur[]; en: number }

function glifYap(x: AlfabeIsareti, kalinlik: number): Glif {
  const xs = x.cizgiler.flat().map((n) => n[0]);
  if (!xs.length) return { konturlar: [], en: BOSLUK_ENI };
  const sol = Math.min(...xs) - kalinlik / 2, sag = Math.max(...xs) + kalinlik / 2;
  return { konturlar: disHatlar(x.cizgiler, kalinlik, sol - YAN_BOSLUK), en: Math.round(sag - sol + 2 * YAN_BOSLUK) };
}

// ---------- İkili yazım ----------
class Yazici {
  private b: number[] = [];
  u8(v: number) { this.b.push(v & 0xff); return this; }
  u16(v: number) { return this.u8(v >> 8).u8(v); }
  i16(v: number) { return this.u16(v < 0 ? v + 0x10000 : v); }
  u32(v: number) { return this.u16(Math.floor(v / 0x10000) & 0xffff).u16(v & 0xffff); }
  bayt(l: ArrayLike<number>) { for (let i = 0; i < l.length; i++) this.b.push(l[i]); return this; }
  hizala() { while (this.b.length % 4) this.b.push(0); return this; }
  get boy() { return this.b.length; }
  sonuc() { return Uint8Array.from(this.b); }
}
const sinirla16 = (v: number) => Math.max(-32768, Math.min(32767, Math.round(v)));

function toplam(t: Uint8Array): number {
  let s = 0;
  for (let i = 0; i < t.length; i += 4) s = (s + ((t[i] << 24) >>> 0) + ((t[i + 1] ?? 0) << 16) + ((t[i + 2] ?? 0) << 8) + (t[i + 3] ?? 0)) >>> 0;
  return s;
}

function utf16be(s: string): number[] {
  const l: number[] = [];
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); l.push(c >> 8, c & 0xff); }
  return l;
}

/** PostScript adı yalnız düz Latin harf, rakam ve tire alır. */
export function postscriptAdi(ad: string): string {
  const s = ad.toLocaleLowerCase('tr-TR').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
  return `${s || 'alfabe'}-Regular`.replace(/^./, (c) => c.toUpperCase());
}

/** Alfabeden TrueType dosyası üretir. `ad` yazı tipinin adıdır (dilin adı). En az bir çizili işaret gerekir. */
export function yaziTipiUret(ad: string, alfabe: Alfabe): Uint8Array {
  const isaretler = alfabeSirala(alfabe.isaretler).filter((x) => x.cizgiler.length);
  if (!isaretler.length) throw new Error('Yazı tipi için önce en az bir harf çizin.');
  const aile = ad.replace(/\s+/g, ' ').trim().slice(0, 60) || 'Alfabe';
  // 0: tanımsız işaret (boş kutu), 1: boşluk, sonra çizilen işaretler.
  const kutu: Glif = { konturlar: [saatYonu([[60, 0], [440, 0], [440, 700], [60, 700]]), [[120, 60], [380, 60], [380, 640], [120, 640]]], en: 500 };
  const glifler: Glif[] = [kutu, { konturlar: [], en: BOSLUK_ENI }, ...isaretler.map((x) => glifYap(x, alfabe.kalinlik))];
  // Kod noktası → glif: harfin küçüğü ve büyüğü (Türkçe kurala göre) aynı glife gider.
  const harita = new Map<number, number>([[32, 1], [0xa0, 1]]);
  isaretler.forEach((x, i) => {
    for (const c of new Set([x.harf, harfAnahtari(x.harf), x.harf.toLocaleUpperCase('tr-TR')])) {
      if ([...c].length !== 1) continue;
      const k = c.codePointAt(0)!;
      if (k <= 0xffff && !harita.has(k)) harita.set(k, i + 2);
    }
  });
  const kodlar = [...harita.keys()].sort((a, b) => a - b);

  // glyf ve loca
  const glyf = new Yazici(); const loca: number[] = [];
  let gx0 = 0, gy0 = 0, gx1 = 0, gy1 = 0, enCokNokta = 0, enCokKontur = 0, ilk = true;
  const sinirlar: { xMin: number; xMax: number }[] = [];
  for (const g of glifler) {
    loca.push(glyf.boy);
    const noktalar = g.konturlar.flat();
    if (!noktalar.length) { sinirlar.push({ xMin: 0, xMax: 0 }); continue; }
    const xs = noktalar.map((n) => sinirla16(n[0])), ys = noktalar.map((n) => sinirla16(n[1]));
    const s = { xMin: Math.min(...xs), yMin: Math.min(...ys), xMax: Math.max(...xs), yMax: Math.max(...ys) };
    sinirlar.push(s);
    if (ilk) { [gx0, gy0, gx1, gy1] = [s.xMin, s.yMin, s.xMax, s.yMax]; ilk = false; }
    else { gx0 = Math.min(gx0, s.xMin); gy0 = Math.min(gy0, s.yMin); gx1 = Math.max(gx1, s.xMax); gy1 = Math.max(gy1, s.yMax); }
    enCokNokta = Math.max(enCokNokta, noktalar.length); enCokKontur = Math.max(enCokKontur, g.konturlar.length);
    glyf.i16(g.konturlar.length).i16(s.xMin).i16(s.yMin).i16(s.xMax).i16(s.yMax);
    let son = -1;
    for (const k of g.konturlar) { son += k.length; glyf.u16(son); }
    glyf.u16(0); // komut yok
    for (let i = 0; i < noktalar.length; i++) glyf.u8(0x01); // hepsi eğri üstünde, koordinatlar 16 bit
    let px = 0; for (const x of xs) { glyf.i16(x - px); px = x; }
    let py = 0; for (const y of ys) { glyf.i16(y - py); py = y; }
    glyf.hizala();
  }
  loca.push(glyf.boy);
  const glyfB = glyf.sonuc();
  const locaB = new Yazici(); for (const o of loca) locaB.u32(o);

  const n = glifler.length;
  const enCokEn = Math.max(...glifler.map((g) => g.en));
  const hmtx = new Yazici(); glifler.forEach((g, i) => hmtx.u16(g.en).i16(sinirlar[i].xMin));
  const lsbler = sinirlar.filter((_, i) => glifler[i].konturlar.length);
  const minSol = Math.min(...lsbler.map((s) => s.xMin)), minSag = Math.min(...lsbler.map((s, i) => glifler.filter((g) => g.konturlar.length)[i].en - s.xMax));

  // Oluşturma zamanı 1904'ten bu yana saniye olarak yazılır.
  const zaman = Math.floor(Date.now() / 1000) + 2082844800;
  const head = new Yazici().u32(0x00010000).u32(0x00010000).u32(0).u32(0x5f0f3cf5).u16(0x000b).u16(EM)
    .u32(0).u32(zaman).u32(0).u32(zaman).i16(gx0).i16(gy0).i16(gx1).i16(gy1).u16(0).u16(8).i16(2).i16(1).i16(0);
  const hhea = new Yazici().u32(0x00010000).i16(YUKARI).i16(-ASAGI).i16(ARA).u16(enCokEn).i16(minSol).i16(minSag).i16(gx1)
    .i16(1).i16(0).i16(0).i16(0).i16(0).i16(0).i16(0).i16(0).u16(n);
  const maxp = new Yazici().u32(0x00010000).u16(n).u16(enCokNokta).u16(enCokKontur).u16(0).u16(0).u16(2)
    .u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0);
  const ortEn = Math.round(glifler.slice(1).reduce((t, g) => t + g.en, 0) / (n - 1));
  const os2 = new Yazici().u16(4).i16(ortEn).u16(400).u16(5).u16(0)
    .i16(650).i16(600).i16(0).i16(75).i16(650).i16(600).i16(0).i16(350).i16(50).i16(300).i16(0)
    .bayt([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]).u32(0x00000007).u32(0).u32(0).u32(0).bayt([...'NONE'].map((c) => c.charCodeAt(0)))
    .u16(0x0040).u16(Math.min(kodlar[0], 0xffff)).u16(Math.min(kodlar[kodlar.length - 1], 0xffff))
    .i16(YUKARI).i16(-ASAGI).i16(ARA).u16(Math.max(YUKARI, gy1)).u16(Math.max(ASAGI, -gy0)).u32(0x00000011).u32(0)
    .i16(500).i16(700).u16(0).u16(32).u16(1);
  // cmap: biçim 4, her kod noktası bir parça.
  const parcalar = [...kodlar.map((k) => ({ bas: k, son: k, fark: (harita.get(k)! - k) & 0xffff })), { bas: 0xffff, son: 0xffff, fark: 1 }];
  const sc = parcalar.length * 2;
  const es = Math.floor(Math.log2(parcalar.length)), ara = 2 * 2 ** es;
  const alt = new Yazici().u16(4).u16(16 + 8 * parcalar.length).u16(0).u16(sc).u16(ara).u16(es).u16(sc - ara);
  parcalar.forEach((p) => alt.u16(p.son)); alt.u16(0);
  parcalar.forEach((p) => alt.u16(p.bas)); parcalar.forEach((p) => alt.u16(p.fark)); parcalar.forEach(() => alt.u16(0));
  const altB = alt.sonuc();
  const cmap = new Yazici().u16(0).u16(2).u16(0).u16(3).u32(20).u16(3).u16(1).u32(20).bayt(altB);
  // name
  const kayitlar: [number, string][] = [[1, aile], [2, 'Regular'], [3, `${aile} Regular 1.000`], [4, aile], [5, 'Version 1.000'], [6, postscriptAdi(aile)]];
  const metinler = kayitlar.map(([, s]) => utf16be(s));
  const name = new Yazici().u16(0).u16(kayitlar.length).u16(6 + 12 * kayitlar.length);
  let ofs = 0;
  kayitlar.forEach(([id], i) => { name.u16(3).u16(1).u16(0x409).u16(id).u16(metinler[i].length).u16(ofs); ofs += metinler[i].length; });
  metinler.forEach((m) => name.bayt(m));
  const post = new Yazici().u32(0x00030000).u32(0).i16(-100).i16(50).u32(0).u32(0).u32(0).u32(0).u32(0);

  const tablolar: [string, Uint8Array][] = ([
    ['OS/2', os2.sonuc()], ['cmap', cmap.sonuc()], ['glyf', glyfB], ['head', head.sonuc()], ['hhea', hhea.sonuc()],
    ['hmtx', hmtx.sonuc()], ['loca', locaB.sonuc()], ['maxp', maxp.sonuc()], ['name', name.sonuc()], ['post', post.sonuc()],
  ] as [string, Uint8Array][]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const es2 = Math.floor(Math.log2(tablolar.length)), ara2 = 16 * 2 ** es2;
  const dosya = new Yazici().u32(0x00010000).u16(tablolar.length).u16(ara2).u16(es2).u16(tablolar.length * 16 - ara2);
  let yer = 12 + 16 * tablolar.length;
  let headYeri = 0;
  for (const [ad2, t] of tablolar) {
    dosya.bayt([...ad2].map((c) => c.charCodeAt(0))).u32(toplam(t)).u32(yer).u32(t.length);
    if (ad2 === 'head') headYeri = yer;
    yer += Math.ceil(t.length / 4) * 4;
  }
  for (const [, t] of tablolar) dosya.bayt(t).hizala();
  const sonuc = dosya.sonuc();
  const ayar = (0xb1b0afba - toplam(sonuc)) >>> 0;
  new DataView(sonuc.buffer).setUint32(headYeri + 8, ayar);
  return sonuc;
}
