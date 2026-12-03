import { describe, it, expect, beforeAll } from 'vitest';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '@sqlite.org/sqlite-wasm';
import { Hizmet } from '../src/calisan/hizmet';

describe('bağ zinciri (K46, 28)', () => {
  let sqlite3: Awaited<ReturnType<typeof sqlite3InitModule>>;
  beforeAll(async () => { sqlite3 = await sqlite3InitModule(); });
  it('iki kayıt arasındaki en kısa yolları bulur; süzgeçlere uyar', () => {
    const dosyalar = new Map<string, Database>();
    const ac = (d: string) => { let x = dosyalar.get(d); if (!x) { x = new sqlite3.oo1.DB(':memory:'); dosyalar.set(d, x); } return x; };
    const h = new Hizmet(ac, 'Deneme', 'x');
    const { kod: evren } = h.evrenOlustur({ ad: 'Kuzey' });
    const k = (ad: string) => h.kayitOlustur({ evren, ad, tur: 'karakter' }).kod;
    const [ata, ana, cocuk, yabanci, uzak, yalniz] = ['Ata', 'Ana', 'Çocuk', 'Yabancı', 'Uzak', 'Yalnız'].map(k);
    h.iliskiEkle({ evren, tur: 'ebeveyn', a: ata, b: ana });
    h.iliskiEkle({ evren, tur: 'ebeveyn', a: ana, b: cocuk });
    h.iliskiEkle({ evren, tur: 'dusman', a: ata, b: yabanci });
    h.iliskiEkle({ evren, tur: 'dusman', a: yabanci, b: cocuk });
    h.iliskiEkle({ evren, tur: 'dusman', a: cocuk, b: uzak });

    const z = h.bagZinciri({ evren, a: ata, b: cocuk });
    expect(z.adim).toBe(2);
    expect(z.zincirler.map((y) => y.dugumler.map((d) => d.ad).join(' > ')).sort()).toEqual(['Ata > Ana > Çocuk', 'Ata > Yabancı > Çocuk']);
    expect(z.zincirler.every((y) => y.kenarlar.length === 2)).toBe(true);

    expect(h.bagZinciri({ evren, a: ata, b: uzak }).adim).toBe(3);
    const aile = h.bagZinciri({ evren, a: ata, b: cocuk, iliskiTurleri: ['ebeveyn'] });
    expect(aile.zincirler.map((y) => y.dugumler.map((d) => d.ad).join(' > '))).toEqual(['Ata > Ana > Çocuk']);
    const yok = h.bagZinciri({ evren, a: ata, b: yalniz });
    expect([yok.adim, yok.zincirler.length]).toEqual([null, 0]);
    expect(() => h.bagZinciri({ evren, a: ata, b: ata })).toThrow('İki ayrı');
  });
});
