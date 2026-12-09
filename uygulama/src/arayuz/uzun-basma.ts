// Uzun basma algılayıcısı (Tablet 4. aşama, Taslak 4): dokunmatikte sağ tık ve çift tıklamanın yerine geçer.
// Fare (pointerType === 'mouse') için hiç çalışmaz; Windows davranışı etkilenmez.
import { useEffect, useMemo, useRef } from 'preact/hooks';
import { avucMu } from './kalem-durumu';

export const UZUN_BASMA_SURESI = 450; // ms
export const UZUN_BASMA_ESIGI = 10; // px: bu kadar kayarsa kaydırma sayılır, menü açılmaz

export interface UzunBasmaKonum { x: number; y: number }

export function uzunBasmaIzleyici(
  onAc: (konum: UzunBasmaKonum, e: PointerEvent) => void,
  sure: number = UZUN_BASMA_SURESI,
) {
  let zamanlayici: ReturnType<typeof setTimeout> | null = null;
  let bas: { id: number; x: number; y: number } | null = null;
  let acildi = false;

  const iptal = () => {
    if (zamanlayici !== null) { clearTimeout(zamanlayici); zamanlayici = null; }
    bas = null;
  };

  const tetikle = (konum: UzunBasmaKonum, e: PointerEvent) => {
    iptal();
    acildi = true;
    try { (navigator as { vibrate?: (ms: number) => boolean }).vibrate?.(12); } catch { /* yoksay */ }
    onAc(konum, e);
  };

  return {
    onPointerDown(e: PointerEvent) {
      if (e.pointerType === 'mouse' || !e.isPrimary || avucMu(e)) return;
      acildi = false;
      // S Pen yan düğmesi (buttons & 2 / button === 2): gecikmesiz açar.
      if (e.pointerType === 'pen' && (e.button === 2 || (e.buttons & 2) !== 0)) {
        e.preventDefault();
        tetikle({ x: e.clientX, y: e.clientY }, e);
        return;
      }
      iptal();
      bas = { id: e.pointerId, x: e.clientX, y: e.clientY };
      zamanlayici = setTimeout(() => {
        if (!bas) return;
        tetikle({ x: bas.x, y: bas.y }, e);
      }, sure);
    },
    onPointerMove(e: PointerEvent) {
      if (!bas || e.pointerId !== bas.id) return;
      if (Math.hypot(e.clientX - bas.x, e.clientY - bas.y) > UZUN_BASMA_ESIGI) iptal();
    },
    onPointerUp(e: PointerEvent) {
      if (bas && e.pointerId === bas.id) iptal();
    },
    onPointerCancel(e: PointerEvent) {
      if (bas && e.pointerId === bas.id) iptal();
    },
    onClick(e: MouseEvent) {
      if (acildi) { acildi = false; e.preventDefault(); e.stopPropagation(); }
    },
    temizle: iptal,
  };
}

/** Preact kancası: bileşen sökülünce bekleyen zamanlayıcıyı temizler. */
export function useUzunBasma(onAc: (konum: UzunBasmaKonum, e: PointerEvent) => void, sure = UZUN_BASMA_SURESI) {
  const ref = useRef(onAc);
  ref.current = onAc;
  const izleyici = useMemo(() => uzunBasmaIzleyici((k, e) => ref.current(k, e), sure), [sure]);
  useEffect(() => () => izleyici.temizle(), [izleyici]);
  return izleyici;
}
