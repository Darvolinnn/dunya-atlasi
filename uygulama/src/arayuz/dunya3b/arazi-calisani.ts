// Araziyi arka planda kurar (§8.8: hesap program donmadan, arka planda yürür). Kendiliğinden üretim satır satır
// birkaç yardımcı çalışana bölünür; sonuç bölünmeden bağımsızdır (her hücre yalnız kendi yerinden hesaplanır).
import { araziKur, uretimBitir, type AraziIslemi, type UretimAyari } from '../../alan/dunya3b/arazi';
import { izgaraBoyutu, type Sekil } from '../../alan/dunya3b/sekil';
import { AraziOnbellegi } from './arazi-onbellegi';

export interface AraziIstegi {
  no: number;
  dunyaId?: string;
  islemKodlari?: string[];
  sekil: Sekil;
  uretim: UretimAyari | null;
  islemler: AraziIslemi[];
}

const gonder = (m: unknown, t?: Transferable[]) => (self as unknown as Worker).postMessage(m, t ?? []);
const onbellek = new AraziOnbellegi();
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
  const { no, dunyaId, islemKodlari, sekil, uretim, islemler } = m.data;
  sonNo = no;
  const girdi = dunyaId ? { dunyaId, sekil, uretim, islemler, islemKodlari } : null;
  if (girdi) {
    const hazir = await onbellek.al(girdi);
    if (no !== sonNo) return;
    if (hazir) {
      gonder({ no, arazi: hazir }, [hazir.h.buffer, hazir.su.buffer, hazir.suSeviyesi.buffer]);
      return;
    }
  }
  let hazir;
  if (uretim) {
    const { e, d } = await uret(no, sekil, uretim);
    if (no !== sonNo) return;
    hazir = uretimBitir(sekil, uretim, e, d);
  }
  const a = araziKur(sekil, uretim, islemler, (oran) => gonder({ no, oran: 0.85 + 0.15 * oran }), hazir);
  if (no !== sonNo) return;
  const sonuc = { sekil: a.sekil, en: a.en, boy: a.boy, h: a.h, su: a.su, suSeviyesi: a.suSeviyesi, nehirler: a.nehirler };
  if (girdi) await onbellek.kaydet(girdi, sonuc);
  if (no !== sonNo) return;
  gonder({ no, arazi: sonuc }, [sonuc.h.buffer, sonuc.su.buffer, sonuc.suSeviyesi.buffer]);
};
