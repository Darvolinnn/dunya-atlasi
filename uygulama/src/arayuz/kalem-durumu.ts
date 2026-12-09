// Ortak kalem ve avuç içi reddi durumu (Tablet 4. aşama, Taslak 6).
// Oturumda bir kez S Pen (pointerType === 'pen') görülünce kalemEtkin açılır; geniş avuç temasları
// ve kalem kullanılırken gelen yakın dokunuşlar sessizce yoksayılır. Fare (mouse) hiç etkilenmez.

const AVUC_EN_ESIGI = 40; // px: bu değerin üstündeki temas alanı avuç içi sayılır
const KALEM_KORUMA_MS = 350; // ms: kalem hareketinden hemen sonra gelen temas avuç içi sayılır

let kalemEtkin = false;
let sonKalemZamani = -Infinity;
let dinleniyor = false;

export type PointerBenzeri = Pick<PointerEvent, 'pointerType'> & {
  width?: number;
  height?: number;
  timeStamp?: number;
};

const simdi = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Kalem olayı görüldüğünde çağrılır (oturum boyunca kalem kipini sessizce etkinleştirir). */
export function kalemIsaretle(zaman: number = simdi()): void {
  kalemEtkin = true;
  sonKalemZamani = zaman;
}

/** Bu oturumda kalem algılandı mı? */
export const kalemEtkinMi = (): boolean => kalemEtkin;

/**
 * Verilen pointer olayı büyük olasılıkla avuç içi mi?
 * - Fare ve kalem hiçbir zaman avuç içi sayılmaz.
 * - Dokunmada temas alanı > 40 px ise ya da kalem az önce (350 ms içinde) kullanıldıysa true döner.
 */
export function avucMu(e: PointerBenzeri, zaman: number = simdi()): boolean {
  if (e.pointerType !== 'touch') return false;
  if ((e.width ?? 0) > AVUC_EN_ESIGI || (e.height ?? 0) > AVUC_EN_ESIGI) return true;
  if (kalemEtkin && zaman - sonKalemZamani < KALEM_KORUMA_MS) return true;
  return false;
}

/** Çizim yüzeyinde parmak çizimi engellenmeli mi (kalem algılandıysa parmak kaydırmaya ayrılır)? */
export function parmakCizimiEngelliMi(e: PointerBenzeri, zaman: number = simdi()): boolean {
  if (e.pointerType !== 'touch') return false;
  return kalemEtkin || avucMu(e, zaman);
}

/** Belge düzeyinde pasif dinleyici kurar (yalnız bir kez). */
export function kalemDurumunuBaslat(): () => void {
  if (dinleniyor || typeof document === 'undefined') return () => {};
  dinleniyor = true;
  const izle = (e: PointerEvent) => {
    if (e.pointerType === 'pen') kalemIsaretle();
  };
  document.addEventListener('pointerdown', izle, { passive: true, capture: true });
  document.addEventListener('pointermove', izle, { passive: true, capture: true });
  return () => {
    dinleniyor = false;
    document.removeEventListener('pointerdown', izle, true);
    document.removeEventListener('pointermove', izle, true);
  };
}

/** Yalnız birim sınamaları için durumu sıfırlar. */
export function kalemDurumunuSifirla(): void {
  kalemEtkin = false;
  sonKalemZamani = -Infinity;
}
