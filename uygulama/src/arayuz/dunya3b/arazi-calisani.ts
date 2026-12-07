// Araziyi arka planda kurar (§8.8: hesap program donmadan, arka planda yürür). Kendiliğinden üretim satır satır
// birkaç yardımcı çalışana bölünür; sonuç bölünmeden bağımsızdır (her hücre yalnız kendi yerinden hesaplanır).
import { araziKur, uretimBitir, type AraziIslemi, type UretimAyari } from '../../alan/dunya3b/arazi';
import { izgaraBoyutu, type Sekil } from '../../alan/dunya3b/sekil';

export interface AraziIstegi { no: number; sekil: Sekil; uretim: UretimAyari | null; islemler: AraziIslemi[] }

const gonder = (m: unknown, t?: Transferable[]) => (self as unknown as Worker).postMessage(m, t ?? []);
const yardimcilar: Worker[] = [];
const YARDIMCI = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 1));
let sonUretim: { anahtar: string; e: Float32Array; d: Float32Array } | null = null;

async function uret(no: number, sekil: Sekil, ayar: UretimAyari): Promise<{ e: Float32Array; d: Float32Array }> {
  const anahtar = JSON.stringify([sekil, ayar]);
  if (sonUretim?.anahtar === anahtar) return sonUretim;
  const { en, boy } = izgaraBoyutu(sekil);
  while (yardimcilar.length < YARDIMCI) yardimcilar.push(new Worker(new URL('./uretim-calisani.ts', import.meta.url), { type: 'module' }));
  const e = new Float32Array(en * boy), d = new Float32Array(en * boy);
  const PARCA = 32; // satır öbeği
  let sira = 0, biten = 0;
  const toplam = Math.ceil(boy / PARCA);
  await new Promise<void>((bitti) => {
    const ver = (w: Worker) => {
      if (sira >= toplam) return;
      const j0 = sira++ * PARCA, j1 = Math.min(boy, j0 + PARCA);
      w.onmessage = (m: MessageEvent<{ j0: number; e: Float32Array; d: Float32Array }>) => {
        e.set(m.data.e, m.data.j0 * en); d.set(m.data.d, m.data.j0 * en);
        biten++; gonder({ no, oran: 0.85 * biten / toplam });
        if (biten === toplam) bitti(); else ver(w);
      };
      w.postMessage({ sekil, ayar, en, boy, j0, j1 });
    };
    yardimcilar.forEach(ver);
  });
  sonUretim = { anahtar, e, d };
  return sonUretim;
}

let sonNo = 0;
self.onmessage = async (m: MessageEvent<AraziIstegi>) => {
  const { no, sekil, uretim, islemler } = m.data;
  sonNo = no;
  let hazir;
  if (uretim) {
    const { e, d } = await uret(no, sekil, uretim);
    if (no !== sonNo) return;
    hazir = uretimBitir(sekil, uretim, e, d);
  }
  const a = araziKur(sekil, uretim, islemler, (oran) => gonder({ no, oran: 0.85 + 0.15 * oran }), hazir);
  gonder({ no, arazi: { sekil: a.sekil, en: a.en, boy: a.boy, h: a.h, su: a.su, suSeviyesi: a.suSeviyesi, nehirler: a.nehirler } }, [a.h.buffer, a.su.buffer, a.suSeviyesi.buffer]);
};
