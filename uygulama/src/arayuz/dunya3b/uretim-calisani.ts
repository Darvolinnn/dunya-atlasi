// Kendiliğinden üretimin bir satır öbeği (arazi-calisani.ts dağıtır).
import { uretimSatirlari, type UretimAyari } from '../../alan/dunya3b/arazi';
import type { Sekil } from '../../alan/dunya3b/sekil';

self.onmessage = (m: MessageEvent<{ sekil: Sekil; ayar: UretimAyari; en: number; boy: number; j0: number; j1: number }>) => {
  const { sekil, ayar, en, boy, j0, j1 } = m.data;
  const r = uretimSatirlari(sekil, ayar, en, boy, j0, j1);
  (self as unknown as Worker).postMessage({ j0, e: r.e, d: r.d }, [r.e.buffer, r.d.buffer]);
};
