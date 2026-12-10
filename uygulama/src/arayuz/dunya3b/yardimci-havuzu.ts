// Yardımcı çalışan havuzu: işler sıraya girer, her çalışan bir seferde bir iş yapar (üretim ve bölge aynı havuzu paylaşır).
import type { YardimciIsi } from './uretim-calisani';

interface Bekleyen { is: YardimciIsi; tamam: (r: never) => void; hata: (e: Error) => void }

export const YARDIMCI = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 1));
const sira: Bekleyen[] = [];
const bos: Worker[] = [];
let acik = 0;

function ilerlet(): void {
  while (sira.length) {
    let w = bos.pop();
    if (!w) {
      if (acik >= YARDIMCI) return;
      w = new Worker(new URL('./uretim-calisani.ts', import.meta.url), { type: 'module' });
      acik++;
    }
    const b = sira.shift()!, calisan = w;
    calisan.onmessage = (m) => { bos.push(calisan); b.tamam(m.data as never); ilerlet(); };
    // Bozulan çalışan atılır; sıradaki iş yenisini açar.
    calisan.onerror = (e) => { calisan.terminate(); acik--; b.hata(new Error(e.message)); ilerlet(); };
    calisan.postMessage(b.is);
  }
}

export function yardimciyaVer<T>(is: YardimciIsi): Promise<T> {
  return new Promise<T>((tamam, hata) => { sira.push({ is, tamam, hata }); ilerlet(); });
}
