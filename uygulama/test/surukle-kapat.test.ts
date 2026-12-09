import { afterEach, describe, expect, it, vi } from 'vitest';

const kanca = vi.hoisted(() => ({
  etkiler: [] as (() => void | (() => void))[],
  refler: [] as { current: unknown }[],
  refSira: 0,
}));

vi.mock('preact/hooks', () => ({
  useRef: (ilk: unknown) => {
    const i = kanca.refSira++;
    if (!kanca.refler[i]) kanca.refler[i] = { current: ilk };
    return kanca.refler[i];
  },
  useEffect: (fn: () => void | (() => void)) => { kanca.etkiler.push(fn); },
}));

vi.mock('../src/arayuz/tema', () => ({
  hareketAzMi: () => false,
}));

import { useSurukleKapat } from '../src/arayuz/surukle-kapat';

function sahteSinifListesi() {
  const s = new Set<string>();
  return {
    add: (c: string) => { s.add(c); },
    remove: (c: string) => { s.delete(c); },
    contains: (c: string) => s.has(c),
  };
}

function sahteOge(genislik = 300) {
  const dinleyiciler = new Map<string, Set<(e: unknown) => void>>();
  const siniflar = sahteSinifListesi();
  const el = {
    offsetWidth: genislik,
    offsetHeight: 500,
    style: { transition: '', transform: '' },
    dataset: {} as Record<string, string>,
    classList: siniflar,
    setPointerCapture: vi.fn(),
    addEventListener(tur: string, fn: (e: unknown) => void) {
      let k = dinleyiciler.get(tur);
      if (!k) { k = new Set(); dinleyiciler.set(tur, k); }
      k.add(fn);
    },
    removeEventListener(tur: string, fn: (e: unknown) => void) {
      dinleyiciler.get(tur)?.delete(fn);
    },
    tetikle(tur: string, olay: Record<string, unknown>) {
      for (const fn of dinleyiciler.get(tur) ?? []) fn(olay);
    },
  };
  return el;
}

function olay(tur: string, x: number, t: number, id = 1) {
  return {
    type: tur,
    isPrimary: true,
    pointerType: 'touch',
    pointerId: id,
    button: 0,
    clientX: x,
    clientY: 0,
    timeStamp: t,
    target: { closest: () => null },
    preventDefault: vi.fn(),
  };
}

afterEach(() => {
  kanca.etkiler = [];
  kanca.refler = [];
  kanca.refSira = 0;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useSurukleKapat geri dönüş zamanlayıcısı (Bulgu 13)', () => {
  it('220 ms içinde başlayan yeni sürükleme eski zamanlayıcı tarafından bozulmaz', () => {
    vi.useFakeTimers();
    const belgeSiniflari = sahteSinifListesi();
    vi.stubGlobal('document', { documentElement: { classList: belgeSiniflari } });

    const el = sahteOge(300);
    const kapat = vi.fn();
    useSurukleKapat({ current: el as unknown as HTMLElement }, kapat);
    const temizlikler = kanca.etkiler.map((fn) => fn()).filter((f): f is () => void => typeof f === 'function');

    // 1. sürükleme: 40 px sağa çekip bırak (100 px eşiğinin altında, yavaş) -> geri dönüş başlar.
    el.tetikle('pointerdown', olay('pointerdown', 0, 0, 1));
    el.tetikle('pointermove', olay('pointermove', 40, 200, 1));
    expect(el.style.transform).toBe('translateX(40px)');
    el.tetikle('pointerup', olay('pointerup', 40, 250, 1));
    expect(kapat).not.toHaveBeenCalled();
    expect(el.style.transform).toBe('');

    // 100 ms sonra (220 ms dolmadan) 2. sürükleme başlar.
    vi.advanceTimersByTime(100);
    el.tetikle('pointerdown', olay('pointerdown', 0, 350, 2));
    el.tetikle('pointermove', olay('pointermove', 60, 450, 2));
    expect(el.style.transform).toBe('translateX(60px)');
    expect(el.classList.contains('surukleniyor')).toBe(true);
    expect(belgeSiniflari.contains('panel-surukleniyor')).toBe(true);

    // 150 ms daha geçer (ilk zamanlayıcının 220 ms'si aşıldı): etkin sürükleme bozulmamalı.
    vi.advanceTimersByTime(150);
    expect(el.style.transform).toBe('translateX(60px)');
    expect(el.style.transition).toBe('none');
    expect(el.classList.contains('surukleniyor')).toBe(true);
    expect(belgeSiniflari.contains('panel-surukleniyor')).toBe(true);

    // 2. sürükleme bırakıldığında yeni zamanlayıcı 220 ms sonra temizler.
    el.tetikle('pointerup', olay('pointerup', 60, 700, 2));
    vi.advanceTimersByTime(220);
    expect(el.style.transform).toBe('');
    expect(el.style.transition).toBe('');
    expect(el.classList.contains('surukleniyor')).toBe(false);
    expect(belgeSiniflari.contains('panel-surukleniyor')).toBe(false);

    for (const t of temizlikler) t();
  });
});
