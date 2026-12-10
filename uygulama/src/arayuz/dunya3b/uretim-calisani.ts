// Yardımcı çalışan: kendiliğinden üretimin ya da ayrıntılı bölgenin bir satır öbeği (arazi-calisani.ts dağıtır).
import { uretimSatirlari, type UretimAyari } from '../../alan/dunya3b/arazi';
import { bolgeIsiYap, type BolgeIsi } from '../../alan/dunya3b/bolge';
import type { Sekil } from '../../alan/dunya3b/sekil';

export interface UretimIsi { tur: 'uretim'; sekil: Sekil; ayar: UretimAyari; en: number; boy: number; j0: number; j1: number }
export type YardimciIsi = UretimIsi | BolgeIsi;

self.onmessage = (m: MessageEvent<YardimciIsi>) => {
  const is = m.data;
  const gonder = (r: unknown, t: Transferable[]) => (self as unknown as Worker).postMessage(r, t);
  if (is.tur === 'uretim') {
    const r = uretimSatirlari(is.sekil, is.ayar, is.en, is.boy, is.j0, is.j1);
    gonder({ e: r.e, d: r.d }, [r.e.buffer, r.d.buffer]);
  } else {
    const r = bolgeIsiYap(is);
    gonder(r, [r.h.buffer, ...(r.su ? [r.su.buffer, r.suSeviyesi!.buffer] : [])]);
  }
};
