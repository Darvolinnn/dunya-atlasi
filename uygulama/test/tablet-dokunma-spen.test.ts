// Tablet 4. aşama (dokunma ve S Pen) birim sınamaları: kalem/parmak ayrımı, avuç içi reddi,
// uzun basma algılayıcısı, dokunma kipi ayarı ve Windows (pointer: fine) ölçülerinin korunması.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { avucMu, kalemDurumunuSifirla, kalemEtkinMi, kalemIsaretle, parmakCizimiEngelliMi } from '../src/arayuz/kalem-durumu';
import { UZUN_BASMA_SURESI, uzunBasmaIzleyici } from '../src/arayuz/uzun-basma';
import { dokunmaKipiOku, dokunmaKipiUygula, dokunmaKipiYaz } from '../src/arayuz/tema';

describe('Ortak kalem durumu ve avuç içi reddi (Taslak 6)', () => {
  beforeEach(() => { kalemDurumunuSifirla(); });

  it('kalem görülmeden normal parmak çizimine izin verir, geniş avuç temasını reddeder', () => {
    expect(kalemEtkinMi()).toBe(false);
    expect(avucMu({ pointerType: 'touch', width: 14, height: 14 }, 1000)).toBe(false);
    expect(parmakCizimiEngelliMi({ pointerType: 'touch', width: 14, height: 14 }, 1000)).toBe(false);
    expect(avucMu({ pointerType: 'touch', width: 52, height: 20 }, 1000)).toBe(true);
    expect(parmakCizimiEngelliMi({ pointerType: 'touch', width: 52, height: 20 }, 1000)).toBe(true);
  });

  it('kalem algılanınca parmak çizimini engeller ve 350 ms koruma penceresi uygular; fareye hiç dokunmaz', () => {
    kalemIsaretle(1000);
    expect(kalemEtkinMi()).toBe(true);
    expect(avucMu({ pointerType: 'touch', width: 12, height: 12 }, 1200)).toBe(true);
    expect(avucMu({ pointerType: 'touch', width: 12, height: 12 }, 1500)).toBe(false);
    expect(parmakCizimiEngelliMi({ pointerType: 'touch', width: 12, height: 12 }, 1500)).toBe(true);
    expect(avucMu({ pointerType: 'mouse', width: 80, height: 80 }, 1050)).toBe(false);
    expect(parmakCizimiEngelliMi({ pointerType: 'mouse', width: 80, height: 80 }, 1050)).toBe(false);
    expect(avucMu({ pointerType: 'pen', width: 1, height: 1 }, 1050)).toBe(false);
    expect(parmakCizimiEngelliMi({ pointerType: 'pen', width: 1, height: 1 }, 1050)).toBe(false);
  });
});

describe('Uzun basma algılayıcısı (Taslak 4)', () => {
  beforeEach(() => { kalemDurumunuSifirla(); vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  const olay = (ek: Partial<PointerEvent>): PointerEvent => ({
    pointerType: 'touch', isPrimary: true, pointerId: 1, clientX: 100, clientY: 120,
    button: 0, buttons: 1, width: 12, height: 12, preventDefault: vi.fn(), stopPropagation: vi.fn(),
    ...ek,
  } as unknown as PointerEvent);

  it('farede hiç tetiklenmez; dokunmada 450 ms sonra tetiklenir ve sonraki click olayını bastırır', () => {
    const ac = vi.fn();
    const iz = uzunBasmaIzleyici(ac);
    iz.onPointerDown(olay({ pointerType: 'mouse' }));
    vi.advanceTimersByTime(UZUN_BASMA_SURESI + 50);
    expect(ac).not.toHaveBeenCalled();

    iz.onPointerDown(olay({ pointerType: 'touch', clientX: 200, clientY: 300 }));
    vi.advanceTimersByTime(UZUN_BASMA_SURESI - 10);
    expect(ac).not.toHaveBeenCalled();
    vi.advanceTimersByTime(20);
    expect(ac).toHaveBeenCalledTimes(1);
    expect(ac.mock.calls[0][0]).toEqual({ x: 200, y: 300 });

    const clk = { preventDefault: vi.fn(), stopPropagation: vi.fn() } as unknown as MouseEvent;
    iz.onClick(clk);
    expect(clk.preventDefault).toHaveBeenCalled();
    expect(clk.stopPropagation).toHaveBeenCalled();
  });

  it('10 px üstü harekette iptal olur; S Pen yan düğmesi gecikmesiz açar; avuç içi tetiklemez', () => {
    const ac = vi.fn();
    const iz = uzunBasmaIzleyici(ac);
    iz.onPointerDown(olay({ clientX: 100, clientY: 100 }));
    iz.onPointerMove(olay({ clientX: 120, clientY: 100 }));
    vi.advanceTimersByTime(UZUN_BASMA_SURESI + 50);
    expect(ac).not.toHaveBeenCalled();

    iz.onPointerDown(olay({ pointerType: 'touch', width: 64, height: 64 }));
    vi.advanceTimersByTime(UZUN_BASMA_SURESI + 50);
    expect(ac).not.toHaveBeenCalled();

    const penE = olay({ pointerType: 'pen', button: 2, buttons: 2, clientX: 50, clientY: 60 });
    iz.onPointerDown(penE);
    expect(ac).toHaveBeenCalledTimes(1);
    expect(penE.preventDefault).toHaveBeenCalled();
  });
});

describe('Dokunma kipi ayarı ve Windows (pointer: fine) ölçülerinin korunması (Taslak 5)', () => {
  const g = globalThis as unknown as { document?: { documentElement: { dataset: Record<string, string | undefined> } }; localStorage?: Storage };
  const depo = new Map<string, string>();
  beforeEach(() => {
    depo.clear();
    g.document = { documentElement: { dataset: {} } };
    g.localStorage = {
      getItem: (k: string) => depo.get(k) ?? null,
      setItem: (k: string, v: string) => { depo.set(k, v); },
      removeItem: (k: string) => { depo.delete(k); },
      clear: () => { depo.clear(); },
      key: () => null,
      length: 0,
    };
  });
  afterEach(() => { delete g.document; delete g.localStorage; });

  it('varsayılan Kendiliğinden data-dokunma eklemez; Açık ve Kapalı doğru işlenir', () => {
    expect(dokunmaKipiOku()).toBe('kendiliginden');
    dokunmaKipiUygula();
    expect(g.document!.documentElement.dataset.dokunma).toBeUndefined();

    dokunmaKipiYaz('acik');
    expect(dokunmaKipiOku()).toBe('acik');
    expect(g.document!.documentElement.dataset.dokunma).toBe('acik');

    dokunmaKipiYaz('kapali');
    expect(dokunmaKipiOku()).toBe('kapali');
    expect(g.document!.documentElement.dataset.dokunma).toBe('kapali');

    dokunmaKipiYaz('kendiliginden');
    expect(g.document!.documentElement.dataset.dokunma).toBeUndefined();
  });

  it('stil.css masaüstü ölçülerini (pointer: fine) bozmaz; dokunma kuralları yalnız coarse / data-dokunma=acik altındadır', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../src/arayuz/stil.css'), 'utf8');
    expect(css).toContain('.dugme { font: inherit; min-height: 36px;');
    expect(css).toContain('.dugme.kucuk { min-height: 28px;');
    expect(css).toContain('.arac { font: inherit; min-width: 36px; min-height: 32px;');
    expect(css).toContain('.agac-ok { flex: none; width: 20px; min-height: 26px;');
    expect(css).toContain('@media (pointer: coarse)');
    expect(css).toContain(':root[data-dokunma="acik"] .dugme');
  });
});
