import { describe, expect, it } from 'vitest';
import { araziKur, araziUret, fircaUygula, karaSekliUygula, nehirAkit, bosArazi } from '../src/alan/dunya3b/arazi';
import { cosD, sinD, izgaraBoyutu, yuzeyUzakligi, type Sekil } from '../src/alan/dunya3b/sekil';

const kure: Sekil = { tur: 'kure', yaricap: 1000 };

describe('3B dünya: şekil (§8.8)', () => {
  it('kendi sinüsü tarayıcınınkine yakın', () => {
    for (let x = -20; x < 20; x += 0.37) { expect(Math.abs(sinD(x) - Math.sin(x))).toBeLessThan(1e-8); expect(Math.abs(cosD(x) - Math.cos(x))).toBeLessThan(1e-8); }
  });
  it('Dünya büyüklüğünde ızgara 4096 × 2048 (yaklaşık 10 km)', () => {
    expect(izgaraBoyutu({ tur: 'kure', yaricap: 6371 })).toEqual({ en: 4096, boy: 2048 });
    expect(izgaraBoyutu({ tur: 'disk', yaricap: 3000 })).toEqual({ en: 512, boy: 512 });
  });
  it('küre üstünde ekvatorun çeyreği π/2 · R', () => {
    expect(yuzeyUzakligi(kure, [0.5, 0.5], [0.75, 0.5], 256)).toBeCloseTo(Math.PI / 2 * 1000, 0);
  });
});

describe('3B dünya: arazi', () => {
  it('kara payı tutar ve aynı tohum aynı araziyi verir', () => {
    const a = araziUret(kure, { tohum: 5, karaOrani: 0.3, daglik: 0.5 });
    const b = araziUret(kure, { tohum: 5, karaOrani: 0.3, daglik: 0.5 });
    expect(Buffer.from(a.h.buffer).equals(Buffer.from(b.h.buffer))).toBe(true);
    let kara = 0, top = 0;
    for (let j = 0; j < a.boy; j++) { const w = Math.cos(((j + 0.5) / a.boy - 0.5) * Math.PI); for (let i = 0; i < a.en; i++) { top += w; if (a.h[j * a.en + i] >= 0) kara += w; } }
    expect(kara / top).toBeGreaterThan(0.28); expect(kara / top).toBeLessThan(0.32);
  });
  it('kara şekli ve fırça yalnız kendi yerini değiştirir', () => {
    const a = bosArazi(kure);
    karaSekliUygula(a, { tur: 'volkanik-ada', u: 0.5, v: 0.5, yaricap: 120, aci: 0, tohum: 1 });
    const orta = a.h[Math.floor(a.boy / 2) * a.en + Math.floor(a.en / 2)];
    expect(orta).toBeGreaterThan(0);
    expect(a.h[0]).toBe(-3000);
    const once = a.h[10 * a.en + 10];
    fircaUygula(a, { tur: 'yukselt', yaricap: 100, guc: 1, noktalar: [[0.25, 0.5, 1]] });
    expect(a.h[Math.floor(a.boy / 2) * a.en + Math.floor(a.en / 4)]).toBeGreaterThan(-3000);
    expect(a.h[10 * a.en + 10]).toBe(once);
  });
  it('nehir denize akar, çukurda göl olur', () => {
    const a = araziKur(kure, { tohum: 2, karaOrani: 0.4, daglik: 0.6 }, []);
    let enYuksek = 0; for (let q = 1; q < a.h.length; q++) if (a.h[q] > a.h[enYuksek]) enYuksek = q;
    const r = nehirAkit(a, { u: ((enYuksek % a.en) + 0.5) / a.en, v: (Math.floor(enYuksek / a.en) + 0.5) / a.boy, halic: true });
    expect(r.yol.length).toBeGreaterThan(3);
    expect(r.denizeUlasti).toBe(true);
    expect(a.su.some((x) => x === 3)).toBe(true);
  });
});
