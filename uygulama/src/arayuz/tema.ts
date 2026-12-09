// Görünüm (§12.1): program koyu temayla açılır; kullanıcı "Eşitleme ve cihazlar" sayfasından açık temayı
// ya da cihazın ayarını seçebilir. Seçim bu cihazda tutulur.
export type Tema = 'koyu' | 'acik' | 'sistem';
export const TEMALAR: { kod: Tema; ad: string }[] = [
  { kod: 'koyu', ad: 'Koyu' },
  { kod: 'acik', ad: 'Açık' },
  { kod: 'sistem', ad: 'Cihazın ayarı' },
];
const ANAHTAR = 'dunya-atlasi:tema';

export function temaOku(): Tema {
  try {
    const t = localStorage.getItem(ANAHTAR);
    if (t === 'acik' || t === 'sistem' || t === 'koyu') return t;
  } catch { /* tarayıcı depolamaya izin vermiyor */ }
  return 'koyu';
}

export function temaUygula(t: Tema = temaOku()) {
  const kok = document.documentElement;
  if (t === 'sistem') delete kok.dataset.tema;
  else kok.dataset.tema = t;
}

export function temaYaz(t: Tema) {
  try { localStorage.setItem(ANAHTAR, t); } catch { /* yalnızca bu açılışta geçerli olur */ }
  temaUygula(t);
}

/** stil.css'teki hareket değişkenleri; JS ile oynatılan geçişler (sayfa, evrene giriş, kayan vurgu) bunları okur. */
export function hareketDegerleri() {
  const s = getComputedStyle(document.documentElement);
  const sayi = (ad: string, yedek: number) => { const v = parseFloat(s.getPropertyValue(ad)); return Number.isFinite(v) ? v : yedek; };
  return {
    sure: sayi('--hz-sure', 200),
    mesafe: sayi('--hz-mesafe', 8),
    olcek: sayi('--hz-olcek', 0.985),
    egri: s.getPropertyValue('--hz-egri').trim() || 'cubic-bezier(0.2, 0.7, 0.3, 1)',
  };
}

/** "Animasyonları azalt" açık mı (cihaz ayarı). */
export const hareketAzMi = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Dokunma kipi (Tablet 4. aşama, Taslak 5): Kendiliğinden (@media pointer: coarse), Açık ya da Kapalı. */
export type DokunmaKipi = 'kendiliginden' | 'acik' | 'kapali';
export const DOKUNMA_KIPLERI: { kod: DokunmaKipi; ad: string }[] = [
  { kod: 'kendiliginden', ad: 'Kendiliğinden' },
  { kod: 'acik', ad: 'Açık' },
  { kod: 'kapali', ad: 'Kapalı' },
];
const DOKUNMA_ANAHTAR = 'dunya-atlasi:dokunma-kipi';

export function dokunmaKipiOku(): DokunmaKipi {
  try {
    const k = localStorage.getItem(DOKUNMA_ANAHTAR);
    if (k === 'acik' || k === 'kapali' || k === 'kendiliginden') return k;
  } catch { /* depolama kapalı */ }
  return 'kendiliginden';
}

export function dokunmaKipiUygula(k: DokunmaKipi = dokunmaKipiOku()) {
  const kok = document.documentElement;
  if (k === 'kendiliginden') delete kok.dataset.dokunma;
  else kok.dataset.dokunma = k;
}

export function dokunmaKipiYaz(k: DokunmaKipi) {
  try { localStorage.setItem(DOKUNMA_ANAHTAR, k); } catch { /* yalnız bu açılışta */ }
  dokunmaKipiUygula(k);
}

export function dokunmaKipiEtkinMi(): boolean {
  const k = dokunmaKipiOku();
  if (k === 'acik') return true;
  if (k === 'kapali') return false;
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}
