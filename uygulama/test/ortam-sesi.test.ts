import { describe, expect, it, vi } from 'vitest';
import { ortamSesi } from '../src/arayuz/ortam-sesi';

describe('ortam-sesi şömine çıtırtısı yumuşatma sınırı', () => {
  it('30 ms çıtırtı tamponunda yumuşatma tampon boyunu aşmaz ve orta örnekleri çift zayıflatmaz', () => {
    const tamponlar: { n: number; veri: Float32Array; tasma: number; erisim: Int32Array }[] = [];
    const bosDugum = () => ({ connect: () => {}, disconnect: () => {} });

    class SahteAudioContext {
      sampleRate = 48000;
      currentTime = 0;
      destination = bosDugum();
      resume() { return Promise.resolve(); }
      createGain() {
        return { ...bosDugum(), gain: { value: 0, setTargetAtTime: () => {} } };
      }
      createBiquadFilter() {
        return { ...bosDugum(), type: 'lowpass', frequency: { value: 0 }, Q: { value: 0 } };
      }
      createBuffer(_ch: number, n: number) {
        const ham = new Float32Array(n);
        const erisim = new Int32Array(n);
        const kayit = { n, veri: ham, tasma: 0, erisim };
        tamponlar.push(kayit);
        const vekil = new Proxy(ham, {
          set(hedef, prop, deger) {
            if (typeof prop === 'string' && /^-?\d+$/.test(prop)) {
              const idx = Number(prop);
              if (idx < 0 || idx >= n) { kayit.tasma++; return true; }
              erisim[idx]++;
              hedef[idx] = deger as number;
              return true;
            }
            return Reflect.set(hedef, prop, deger);
          },
          get(hedef, prop) {
            if (typeof prop === 'string' && /^-?\d+$/.test(prop)) {
              const idx = Number(prop);
              if (idx < 0 || idx >= n) { kayit.tasma++; return undefined; }
              return hedef[idx];
            }
            return Reflect.get(hedef, prop);
          },
        });
        return { getChannelData: () => vekil };
      }
      createBufferSource() {
        return { ...bosDugum(), buffer: null as unknown, loop: false, start: () => {}, stop: () => {} };
      }
    }

    vi.stubGlobal('AudioContext', SahteAudioContext);
    const rastgele = vi.spyOn(Math, 'random').mockReturnValue(1);
    try {
      ortamSesi.cal('somine');
      const citirti = tamponlar.find((t) => t.n === Math.floor(48000 * 0.03));
      expect(citirti).toBeDefined();
      // Taşma (indeks < 0 veya >= n) olmamalı.
      expect(citirti!.tasma).toBe(0);
      // Hiçbir örnek ilk yazım (1) + en fazla bir yumuşatma (1) = 2'den fazla yazılmamalı.
      expect(Math.max(...citirti!.erisim)).toBeLessThanOrEqual(2);
      // w = 1 => ham genlik 0.5; orta örnek iki kez zayıflatılmadığı için ~0.5'e yakın kalmalı.
      const orta = citirti!.veri[Math.floor(citirti!.n / 2)];
      expect(orta).toBeGreaterThan(0.45);
    } finally {
      ortamSesi.durdur();
      rastgele.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});
