import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Istemci } from '../src/veri/istemci';
import type { PdfIzi } from '../src/alan/pdf';

const kanca = vi.hoisted(() => ({
  etkiler: [] as (() => void | (() => void))[],
  duzenEtkileri: [] as (() => void | (() => void))[],
  durumlar: [] as unknown[],
  durumSira: 0,
  refDegeri: null as unknown,
}));

vi.mock('preact/hooks', () => ({
  useState: (ilk: unknown) => {
    const i = kanca.durumSira++;
    if (i < kanca.durumlar.length) return [kanca.durumlar[i], vi.fn()];
    return [typeof ilk === 'function' ? (ilk as () => unknown)() : ilk, vi.fn()];
  },
  useRef: (ilk: unknown) => ({ current: kanca.refDegeri ?? ilk }),
  useEffect: (fn: () => void | (() => void)) => { kanca.etkiler.push(fn); },
  useLayoutEffect: (fn: () => void | (() => void)) => { kanca.duzenEtkileri.push(fn); },
}));

import { CihazOnizlemesi } from '../src/arayuz/CihazOnizlemesi';

function bilesenBul(v: unknown, ad: string): { type: (p: unknown) => unknown; props: unknown } | null {
  if (!v || typeof v !== 'object') return null;
  if (Array.isArray(v)) {
    for (const o of v) { const b = bilesenBul(o, ad); if (b) return b; }
    return null;
  }
  const n = v as { type?: unknown; props?: { children?: unknown } };
  if (typeof n.type === 'function' && n.type.name === ad) {
    return { type: n.type as (p: unknown) => unknown, props: n.props };
  }
  return n.props?.children ? bilesenBul(n.props.children, ad) : null;
}

afterEach(() => {
  kanca.etkiler = [];
  kanca.duzenEtkileri = [];
  kanca.durumlar = [];
  kanca.durumSira = 0;
  kanca.refDegeri = null;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('CihazOnizlemesi (HATA-AVI-6 bulgu 14)', () => {
  it('Esc dinleyicisini useLayoutEffect ile bağlar', () => {
    const dinleyiciler: ((e: KeyboardEvent) => void)[] = [];
    vi.stubGlobal('window', {
      addEventListener: (tur: string, fn: (e: KeyboardEvent) => void) => { if (tur === 'keydown') dinleyiciler.push(fn); },
      removeEventListener: vi.fn(),
    });
    const kapat = vi.fn();
    CihazOnizlemesi({ istemci: {} as Istemci, evren: 'e1', eser: 'es1', sahneBasliklari: true, kapat });

    expect(kanca.duzenEtkileri.length).toBeGreaterThan(0);
    for (const fn of kanca.duzenEtkileri) fn();
    for (const d of dinleyiciler) d({ key: 'Escape', preventDefault: vi.fn() } as unknown as KeyboardEvent);
    expect(kapat).toHaveBeenCalledTimes(1);
  });

  it('SayfaTuvali bozuk görselde URL.revokeObjectURL çağırır', () => {
    const iz: PdfIzi = {
      gen: 400,
      yuk: 600,
      kenar: { ust: 40, alt: 40, yan: 40 },
      gorseller: [{ tur: 'image/png', veri: new Uint8Array([1, 2, 3]), en: 100, boy: 100 }],
      sayfalar: [[{ tur: 'gorsel', gorsel: 0, x: 10, y: 10, gen: 100, yuk: 100 }]],
    };
    // CihazOnizlemesi useState sırası: cihaz, sayfa, toplam, html, iz, kenarlar, hata
    kanca.durumlar = ['prova', 0, 1, null, iz, false, null];
    const agac = CihazOnizlemesi({ istemci: {} as Istemci, evren: 'e1', eser: 'es1', sahneBasliklari: true, kapat: vi.fn() });
    const tuvalDugumu = bilesenBul(agac, 'SayfaTuvali');
    expect(tuvalDugumu).not.toBeNull();

    const olustur = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:uydurma-gorsel');
    const birak = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const resimler: { onload?: () => void; onerror?: () => void; src?: string }[] = [];
    vi.stubGlobal('Image', class {
      onload?: () => void;
      onerror?: () => void;
      src = '';
      constructor() { resimler.push(this); }
    });
    vi.stubGlobal('window', { devicePixelRatio: 1 });

    kanca.etkiler = [];
    kanca.refDegeri = {
      clientHeight: 600,
      width: 0,
      height: 0,
      getContext: () => ({
        setTransform: vi.fn(),
        fillRect: vi.fn(),
        drawImage: vi.fn(),
        fillStyle: '',
        strokeStyle: '',
      }),
    };
    tuvalDugumu!.type(tuvalDugumu!.props);
    for (const fn of kanca.etkiler) fn();

    expect(olustur).toHaveBeenCalledTimes(1);
    expect(resimler).toHaveLength(1);
    expect(typeof resimler[0].onerror).toBe('function');
    resimler[0].onerror?.();
    expect(birak).toHaveBeenCalledWith('blob:uydurma-gorsel');
  });
});
