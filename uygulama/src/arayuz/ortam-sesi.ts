// Ortam sesleri (K46): yazarken arkada çalan yağmur, şömine, dalga ve rüzgâr. Ses dosyası yoktur; sesler
// cihazda, gürültüden süzgeçlerle üretilir, internete çıkılmaz. Seçim ve ses düzeyi cihazda saklanır; program
// açılışta kendiliğinden ses çalmaz (tarayıcı da izin vermez), yazar seçince başlar.

export type OrtamSesi = 'yagmur' | 'somine' | 'dalga' | 'ruzgar';
export const ORTAM_SESLERI: { kod: OrtamSesi; ad: string }[] = [
  { kod: 'yagmur', ad: 'Yağmur' }, { kod: 'somine', ad: 'Şömine' }, { kod: 'dalga', ad: 'Dalga' }, { kod: 'ruzgar', ad: 'Rüzgâr' },
];
export const SES_DUZEYI_ANAHTARI = 'dunya-atlasi:ortam-sesi-duzeyi';

type Renk = 'beyaz' | 'pembe' | 'kahverengi';
/** İki saniyelik döngüsel gürültü (beyaz, pembe ya da kahverengi). Döngü sınırı duyulmasın diye uçlar yumuşatılır. */
function gurultu(ctx: BaseAudioContext, renk: Renk, sn = 4): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * sn);
  const b = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = b.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, son = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    if (renk === 'beyaz') d[i] = w * 0.5;
    else if (renk === 'pembe') { b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056; d[i] = (b0 + b1 + b2 + w * 0.05) * 2; }
    else { son = (son + 0.02 * w) / 1.02; d[i] = son * 3.5; }
  }
  const k = Math.min(Math.floor(ctx.sampleRate * 0.05), Math.floor(n / 2));
  for (let i = 0; i < k; i++) { const t = i / k; d[i] *= t; d[n - 1 - i] *= t; }
  return b;
}

function kaynak(ctx: AudioContext, renk: Renk, hedef: AudioNode): AudioBufferSourceNode {
  const s = ctx.createBufferSource();
  s.buffer = gurultu(ctx, renk); s.loop = true; s.connect(hedef); s.start();
  return s;
}

function suzgec(ctx: AudioContext, tur: BiquadFilterType, frekans: number, q = 0.7): BiquadFilterNode {
  const f = ctx.createBiquadFilter(); f.type = tur; f.frequency.value = frekans; f.Q.value = q; return f;
}

/** Yavaş dalgalanan ses düzeyi (dalga ve rüzgâr için). */
function dalgalandir(ctx: AudioContext, kazanc: GainNode, hiz: number, derinlik: number) {
  const o = ctx.createOscillator(); o.frequency.value = hiz;
  const g = ctx.createGain(); g.gain.value = derinlik;
  o.connect(g); g.connect(kazanc.gain); o.start();
  return o;
}

class Calar {
  private ctx: AudioContext | null = null;
  private ana: GainNode | null = null;
  private durdurulacak: { stop(): void }[] = [];
  private zamanlayici: ReturnType<typeof setTimeout> | null = null;
  calan: OrtamSesi | null = null;

  duzey(): number { try { const v = Number(localStorage.getItem(SES_DUZEYI_ANAHTARI)); return v > 0 && v <= 1 ? v : 0.5; } catch { return 0.5; } }
  duzeyAyarla(v: number) {
    try { localStorage.setItem(SES_DUZEYI_ANAHTARI, String(v)); } catch { /* yok */ }
    if (this.ana && this.ctx) this.ana.gain.setTargetAtTime(v * 0.6, this.ctx.currentTime, 0.1);
  }

  cal(ses: OrtamSesi | null) {
    this.durdur();
    if (!ses || typeof AudioContext === 'undefined') return;
    const ctx = this.ctx ??= new AudioContext();
    void ctx.resume();
    const ana = this.ana = ctx.createGain();
    ana.gain.value = 0; ana.connect(ctx.destination);
    ana.gain.setTargetAtTime(this.duzey() * 0.6, ctx.currentTime, 0.5);
    const d = this.durdurulacak;
    if (ses === 'yagmur') {
      const f = suzgec(ctx, 'bandpass', 2200, 0.4); f.connect(ana);
      d.push(kaynak(ctx, 'pembe', f));
      const alt = ctx.createGain(); alt.gain.value = 0.35; alt.connect(ana);
      const f2 = suzgec(ctx, 'lowpass', 500); f2.connect(alt);
      d.push(kaynak(ctx, 'kahverengi', f2));
    } else if (ses === 'somine') {
      const f = suzgec(ctx, 'lowpass', 400); f.connect(ana);
      d.push(kaynak(ctx, 'kahverengi', f));
      this.citirti(ctx, ana);
    } else if (ses === 'dalga') {
      const g = ctx.createGain(); g.gain.value = 0.55; g.connect(ana);
      const f = suzgec(ctx, 'lowpass', 900); f.connect(g);
      d.push(kaynak(ctx, 'pembe', f));
      d.push(dalgalandir(ctx, g, 0.09, 0.45));
    } else {
      const g = ctx.createGain(); g.gain.value = 0.5; g.connect(ana);
      const f = suzgec(ctx, 'bandpass', 600, 1.2); f.connect(g);
      d.push(kaynak(ctx, 'pembe', f));
      d.push(dalgalandir(ctx, g, 0.05, 0.35));
      const o = ctx.createOscillator(); o.frequency.value = 0.07;
      const og = ctx.createGain(); og.gain.value = 250; o.connect(og); og.connect(f.frequency); o.start(); d.push(o);
    }
    this.calan = ses;
  }

  /** Şöminede ara sıra kısa çıtırtılar. */
  private citirti(ctx: AudioContext, hedef: AudioNode) {
    const vur = () => {
      const s = ctx.createBufferSource(); s.buffer = gurultu(ctx, 'beyaz', 0.03);
      const g = ctx.createGain(); g.gain.value = 0.15 + Math.random() * 0.35;
      const f = suzgec(ctx, 'highpass', 1500 + Math.random() * 2500);
      s.connect(f); f.connect(g); g.connect(hedef); s.start();
      this.zamanlayici = setTimeout(vur, 80 + Math.random() * 900);
    };
    vur();
  }

  durdur() {
    if (this.zamanlayici) clearTimeout(this.zamanlayici);
    this.zamanlayici = null;
    for (const x of this.durdurulacak) { try { x.stop(); } catch { /* zaten durdu */ } }
    this.durdurulacak = [];
    this.ana?.disconnect(); this.ana = null;
    this.calan = null;
  }
}

/** Programda tek bir çalar vardır; sayfa değişse de ses sürer, yazar kapatınca durur. */
export const ortamSesi = new Calar();
