// Dünya tablosu (K46, §7): bir türün bütün kayıtları satır, adları ve şablon alanları sütundur. Bu dosya tarayıcıdan
// bağımsız kuralları tutar: hesaplanan sütunun formülü (yalnız dört işlem ve sayı alanları; anlam çıkarılmaz, K1) ve
// yapıştırılan tablonun (CSV ya da hesap tablosundan kopyalanan sekmeli metin) okunması. Bu formül kural ve formül
// dilinden (TK8, §18.1) ayrıdır: yalnız bu tabloda, yalnız sayı alanlarıyla dört işlem yapar. Alan, TK8'deki gibi
// {Alan adı} biçiminde adla yazılır, kodla ({#kod}) saklanır; ad değişince formül bozulmaz.
import { SAYI_DESENI, sayiOku } from './nicelik';
import { katla } from './turkce';

/** Yazarın tanımladığı hesaplanan sütun: "Nüfus yoğunluğu" = {Nüfus} / {Yüzölçümü}. */
export interface HesapSutunu { ad: string; formul: string }
export const EN_COK_HESAP = 10;

type Dugum = { t: 'sayi'; n: number } | { t: 'alan'; ad: string } | { t: 'eksi'; x: Dugum } | { t: 'islem'; op: '+' | '-' | '*' | '/'; a: Dugum; b: Dugum };
/** Aralık: sayı alanı "170–180" gibi aralık olabilir; hesap iki ucuyla yürür. */
export type Aralik = [number, number];

/** Formülü okur; hata Türkçe ve yerini söyler. Alanlar süslü ayraç içindedir: {Nüfus} (saklanan biçimde {#kod}). */
export function formulCoz(formul: string): { agac: Dugum; alanlar: string[] } {
  const s = formul.trim();
  if (!s) throw new Error('Formül boş.');
  if (s.length > 200) throw new Error('Formül en çok 200 karakter olabilir.');
  let i = 0;
  const alanlar: string[] = [];
  const bosluk = () => { while (i < s.length && /\s/.test(s[i])) i++; };
  const sayiRe = new RegExp(`^(?:${SAYI_DESENI})`, 'u');
  function birincil(): Dugum {
    bosluk();
    const c = s[i];
    if (c === '(') { i++; const x = toplam(); bosluk(); if (s[i] !== ')') throw new Error('Kapanmayan ayraç var.'); i++; return x; }
    if (c === '-') { i++; return { t: 'eksi', x: birincil() }; }
    if (c === '{') {
      const son = s.indexOf('}', i);
      if (son < 0) throw new Error('Alan adının süslü ayracı kapanmamış.');
      const ad = s.slice(i + 1, son).trim();
      if (!ad) throw new Error('Süslü ayraçların içine bir alan adı yazın.');
      i = son + 1; alanlar.push(ad);
      return { t: 'alan', ad };
    }
    const m = sayiRe.exec(s.slice(i));
    if (m && m[0] && !m[0].startsWith('-')) { i += m[0].length; return { t: 'sayi', n: sayiOku(m[0]) }; }
    throw new Error(i >= s.length ? 'Formül yarım kaldı.' : `“${s.slice(i, i + 8)}” okunamadı. Alan adlarını {Nüfus} gibi süslü ayraçla yazın; yalnız + − × ÷ ve ayraç kullanılır.`);
  }
  function carpim(): Dugum {
    let a = birincil();
    for (;;) {
      bosluk();
      const c = s[i];
      if (c === '*' || c === '×' || c === '/' || c === '÷') { i++; a = { t: 'islem', op: c === '*' || c === '×' ? '*' : '/', a, b: birincil() }; } else return a;
    }
  }
  function toplam(): Dugum {
    let a = carpim();
    for (;;) {
      bosluk();
      const c = s[i];
      if (c === '+' || c === '-' || c === '−') { i++; a = { t: 'islem', op: c === '+' ? '+' : '-', a, b: carpim() }; } else return a;
    }
  }
  const agac = toplam();
  bosluk();
  if (i < s.length) throw new Error(`“${s.slice(i, i + 8)}” fazla. Bir işlem işareti eksik olabilir.`);
  return { agac, alanlar: [...new Set(alanlar)] };
}

/** Değerlerle hesaplar. Bir alan boşsa sonuç yoktur (null); sıfıra bölme de sonuç vermez. */
export function formulHesapla(agac: Dugum, deger: (ad: string) => Aralik | null): Aralik | null {
  const h = (d: Dugum): Aralik | null => {
    switch (d.t) {
      case 'sayi': return [d.n, d.n];
      case 'alan': return deger(d.ad);
      case 'eksi': { const x = h(d.x); return x && [-x[1], -x[0]]; }
      case 'islem': {
        const a = h(d.a), b = h(d.b);
        if (!a || !b) return null;
        if (d.op === '+') return [a[0] + b[0], a[1] + b[1]];
        if (d.op === '-') return [a[0] - b[1], a[1] - b[0]];
        if (d.op === '/' && b[0] <= 0 && b[1] >= 0) return null;
        const l = d.op === '*' ? [a[0] * b[0], a[0] * b[1], a[1] * b[0], a[1] * b[1]] : [a[0] / b[0], a[0] / b[1], a[1] / b[0], a[1] / b[1]];
        return [Math.min(...l), Math.max(...l)];
      }
    }
  };
  const r = h(agac);
  return r && r.every(Number.isFinite) ? r : null;
}

/** Kayıtlı hesap sütunlarının doğrulanması (işlem uygulanırken de kullanılır). */
export function hesaplarDuzelt(x: unknown): HesapSutunu[] {
  if (!Array.isArray(x)) return [];
  const l: HesapSutunu[] = [];
  for (const h of x.slice(0, EN_COK_HESAP)) {
    const ad = String((h as HesapSutunu)?.ad ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
    const formul = String((h as HesapSutunu)?.formul ?? '').trim().slice(0, 200);
    if (ad && formul && !l.some((y) => katla(y.ad) === katla(ad))) l.push({ ad, formul });
  }
  return l;
}

/**
 * Yapıştırılan tablo: hesap tablosundan kopyalanan sekmeli metin, CSV (virgül ya da noktalı virgül) ve tırnaklı
 * hücreler okunur. Ayırıcı ilk satırdan seçilir. Boş satırlar atlanır.
 */
export function tabloOku(metin: string): string[][] {
  const s = metin.replace(/\r\n?/g, '\n').replace(/^﻿/, '');
  const ilk = s.split('\n', 1)[0] ?? '';
  const say = (c: string) => ilk.split(c).length - 1;
  const ayirici = say('\t') ? '\t' : say(';') > say(',') ? ';' : ',';
  const satirlar: string[][] = [];
  let satir: string[] = [], hucre = '', tirnak = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (tirnak) {
      if (c === '"' && s[i + 1] === '"') { hucre += '"'; i++; } else if (c === '"') tirnak = false; else hucre += c;
    } else if (c === '"' && hucre === '') tirnak = true;
    else if (c === ayirici) { satir.push(hucre); hucre = ''; }
    else if (c === '\n') { satir.push(hucre); satirlar.push(satir); satir = []; hucre = ''; }
    else hucre += c;
  }
  satir.push(hucre); satirlar.push(satir);
  return satirlar.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}

/** Başlığı tablonun sütunuyla eşler (büyük-küçük harf ve Türkçe harf farkı gözetmeden). */
export function basligiEsle(baslik: string, sutunlar: { kod: string; ad: string }[]): string | null {
  const k = katla(baslik.replace(/\s+/g, ' ').trim());
  if (!k) return null;
  return sutunlar.find((s) => katla(s.ad) === k || katla(s.kod) === k)?.kod ?? null;
}

/** Alan adlarını kodlara çevirir ({Nüfus} → {#nufus}); bilinmeyen ya da sayı olmayan alan hata verir. */
export function formulKodla(formul: string, alanlar: { kod: string; ad: string; tur: string }[]): string {
  formulCoz(formul);
  return formul.replace(/\{([^}]*)\}/g, (_, ham: string) => {
    const ad = ham.trim();
    if (ad.startsWith('#')) return `{${ad}}`;
    const l = alanlar.filter((a) => katla(a.ad) === katla(ad));
    if (!l.length) throw new Error(`“${ad}” adında bir alan yok.`);
    if (l.length > 1) throw new Error(`“${ad}” adında birden çok alan var; şablonda adlarından birini değiştirin.`);
    if (l[0].tur !== 'sayi') throw new Error(`“${ad}” bir sayı alanı değil; hesapta yalnız sayı alanları kullanılır.`);
    return `{#${l[0].kod}}`;
  });
}
/** Saklanan formülü yazarın okuyacağı biçime çevirir ({#nufus} → {Nüfus}); silinmiş alan kodla kalır. */
export const formulAdla = (formul: string, alanlar: { kod: string; ad: string }[]) =>
  formul.replace(/\{#([^}]*)\}/g, (x, kod: string) => { const a = alanlar.find((y) => y.kod === kod); return a ? `{${a.ad}}` : x; });
