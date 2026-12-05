// Taslak resmi için uydurma yazma geçmişi olan bir evrenin yedeği (yalnız ORNEK_YEDEK verilince; depoya dosya konmaz).
import { beforeAll, it, vi } from 'vitest';
import { writeFileSync } from 'node:fs';
import sqlite3InitModule, { type Database } from '@sqlite.org/sqlite-wasm';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { Hizmet } from '../src/calisan/hizmet';
import { metinSemasi } from '../src/alan/metin-sema';

const HEDEF = process.env.ORNEK_YEDEK;
let sqlite: Awaited<ReturnType<typeof sqlite3InitModule>>;
beforeAll(async () => { sqlite = await sqlite3InitModule(); });

const SOZ = 'rüzgâr kule taş gece sabah yol ırmak kapı ışık gölge yaprak ses duvar pencere köprü ateş deniz bulut kuyu çarşı'.split(' ');
it.skipIf(!HEDEF)('uydurma yazma geçmişi', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const dosyalar = new Map<string, Database>();
  const h = new Hizmet((ad) => { if (!dosyalar.has(ad)) dosyalar.set(ad, new sqlite.oo1.DB(':memory:')); return dosyalar.get(ad)!; }, 'Uydurma aygıt', 'x');
  const bugun = new Date(); bugun.setHours(9, 0, 0, 0);
  const gun = (n: number, saat: number, dk: number) => new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() - n, saat, dk);
  vi.setSystemTime(gun(80, 8, 0));
  const evren = h.evrenOlustur({ ad: 'Uydurma yazı günlüğü' }).kod;
  const sahneler = ['Kuyu başında', 'Köprüde gece', 'Çarşı sabahı', 'Kapının ardı'].map((ad) => h.kayitOlustur({ evren, ad, tur: 'sahne' }).kod);
  const metin = new Map<string, string[]>(sahneler.map((s) => [s, []]));
  const s = metinSemasi.schema;
  let tohum = 7; const r = () => (tohum = (tohum * 1103515245 + 12345) % 2147483648) / 2147483648;
  const yaz = (kayit: string) => {
    const spans = pmNodeToSpans(metinSemasi, s.node('doc', null, [s.node('paragraph', null, [s.text(metin.get(kayit)!.join(' ') || ' ')])]));
    h.metinKaydet({ evren, kayit, alan: 'govde', spans: spans as never, temel: h.metinAc({ evren, kayit, alan: 'govde' }).basliklar });
  };
  for (let n = 78; n >= 0; n--) {
    if (r() < (n < 12 ? 0.15 : 0.35)) continue;
    const kayit = sahneler[Math.min(3, Math.floor((78 - n) / 20))];
    const l = metin.get(kayit)!;
    const oturum = 2 + Math.floor(r() * 10);
    for (let k = 0; k < oturum; k++) {
      vi.setSystemTime(gun(n, 20, k * 4));
      for (let w = Math.floor(r() * 90); w > 0; w--) l.push(SOZ[Math.floor(r() * SOZ.length)]);
      if (r() < 0.2) l.splice(Math.floor(r() * l.length), Math.floor(r() * 8));
      yaz(kayit);
    }
  }
  vi.useRealTimers();
  const y = await h.yedekAl({ evren });
  writeFileSync(HEDEF!, new Uint8Array(await (y.veri as unknown as Blob).arrayBuffer()));
});
