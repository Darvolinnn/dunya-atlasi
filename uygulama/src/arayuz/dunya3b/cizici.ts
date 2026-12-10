// Üç boyutlu dünya haritasının çizimi (§8.8): WebGL2, kütüphanesiz (cihaz deneyi, DEVIR §0.33).
// Yüzey 65×65 noktalı parçalarla çizilir; yakın yer ince, uzak yer kaba parçalara bölünür (dörtlü ağaç). Parça kenarlarındaki
// eteklik, ayrıntı düzeyi değişen komşular arasında yarık görünmesini önler. Aynı veri iki görünüşte çizilir: şeklin kendisi ve açılımı.
import type { Arazi } from '../../alan/dunya3b/arazi';
import { acilimOlcusu, eksenler, kesitYaricapi, type Sekil } from '../../alan/dunya3b/sekil';

export type Gorunus = 'sekil' | 'duz';
/** Çizim kalitesi (cihaza özgü, eşitlenmez): arazi verisi her cihazda aynıdır, yalnız çizimin inceliği değişir. */
export type Kalite = 'dengeli' | 'yuksek' | 'en-yuksek';
export const KALITELER: { kod: Kalite; ad: string }[] = [{ kod: 'dengeli', ad: 'Dengeli' }, { kod: 'yuksek', ad: 'Yüksek' }, { kod: 'en-yuksek', ad: 'En yüksek' }];
const KALITE_AYARI: Record<Kalite, { piksel: number; esik: number; sinir: number; kat: number }> = {
  dengeli: { piksel: 1, esik: 10, sinir: 1500, kat: 3 },
  yuksek: { piksel: 2, esik: 7, sinir: 2400, kat: 4 },
  'en-yuksek': { piksel: 3, esik: 4.5, sinir: 4000, kat: 6 },
};
export type Bicim = 'dogal' | 'boyali' | 'parsomen' | 'hologram';
export const BICIMLER: { kod: Bicim; ad: string }[] = [
  { kod: 'dogal', ad: 'Doğal' }, { kod: 'boyali', ad: 'Boyalı' }, { kod: 'parsomen', ad: 'Parşömen' }, { kod: 'hologram', ad: 'Hologram' },
];

export interface Kamera {
  /** Bakılan yer (u, v). */
  u: number; v: number;
  /** Bakılan yere uzaklık (km). */
  uzaklik: number;
  /** Derece: 0 kuzey yukarı. */
  yon: number;
  /** Derece: 0 tepeden, 80'e kadar yana yatık. */
  egim: number;
}

export interface AraziVerisi { sekil: Sekil; en: number; boy: number; h: Float32Array; su: Uint8Array; suSeviyesi: Float32Array; nehirler: [number, number][][] }

const P = 65; // parça kenarı nokta sayısı

/** [j0, j1) satırlarının çizilen yüksekliği: göl hücrelerinde suyun yüzeyi. */
function yuzeyDizisi(a: AraziVerisi, j0: number, j1: number): Float32Array {
  const g = new Float32Array((j1 - j0) * a.en);
  for (let q = j0 * a.en, k = 0; k < g.length; q++, k++) g[k] = a.su[q] === 2 ? Math.max(a.h[q], a.suSeviyesi[q], 0.5) : a.h[q];
  return g;
}

const ORTAK = `
uniform int sekil;      // 0 elipsoit, 1 disk, 2 halka
uniform int duz;        // 1: açılım
uniform vec3 eks;       // a, b, c (km)
uniform vec2 halka;     // R, r
uniform vec2 acilim;    // açılımın eni ve boyu (km)
uniform vec2 izg;       // ızgara eni, boyu
uniform float abarti;   // yükselti çarpanı (m -> km dahil)
uniform highp sampler2D yuk;
// Ayrıntılı bölge: penceresinin içinde genel ızgaranın yerine kendi ince ızgarası okunur.
uniform int bvar;
uniform vec4 bpen;      // u0, v0, du, dv
uniform vec2 bizg;
uniform highp sampler2D byuk;
const float PI = 3.141592653589793;
vec2 sar(vec2 uv) {
  if (sekil != 1) uv.x = fract(uv.x);
  if (sekil == 2) uv.y = fract(uv.y); else uv.y = clamp(uv.y, 0.0, 1.0);
  if (sekil == 1) uv.x = clamp(uv.x, 0.0, 1.0);
  return uv;
}
float hucre(ivec2 q) {
  ivec2 n = ivec2(izg);
  if (sekil != 1) q.x = (q.x % n.x + n.x) % n.x; else q.x = clamp(q.x, 0, n.x - 1);
  if (sekil == 2) q.y = (q.y % n.y + n.y) % n.y; else q.y = clamp(q.y, 0, n.y - 1);
  return texelFetch(yuk, q, 0).r;
}
vec2 bolgeUv(vec2 uv) {
  vec2 d = uv - bpen.xy;
  if (sekil != 1) d.x = fract(d.x);
  if (sekil == 2) d.y = fract(d.y);
  return d / bpen.zw;
}
bool icinde(vec2 q) { return q.x >= 0.0 && q.y >= 0.0 && q.x <= 1.0 && q.y <= 1.0; }
float bhucre(ivec2 q) { return texelFetch(byuk, clamp(q, ivec2(0), ivec2(bizg) - 1), 0).r; }
float yukseklik(vec2 uv) {
  if (bvar == 1) {
    vec2 w = bolgeUv(uv);
    if (icinde(w)) {
      vec2 g = w * bizg - 0.5; vec2 f = floor(g); vec2 t = g - f; ivec2 q = ivec2(f);
      return mix(mix(bhucre(q), bhucre(q + ivec2(1, 0)), t.x), mix(bhucre(q + ivec2(0, 1)), bhucre(q + ivec2(1, 1)), t.x), t.y);
    }
  }
  vec2 g = uv * izg - 0.5;
  vec2 f = floor(g); vec2 t = g - f; ivec2 q = ivec2(f);
  float a = hucre(q), b = hucre(q + ivec2(1, 0)), c = hucre(q + ivec2(0, 1)), d = hucre(q + ivec2(1, 1));
  return mix(mix(a, b, t.x), mix(c, d, t.x), t.y);
}
void taban(vec2 uv, out vec3 p, out vec3 n) {
  if (duz == 1) { p = vec3((uv.x - 0.5) * acilim.x, 0.0, (uv.y - 0.5) * acilim.y); n = vec3(0, 1, 0); return; }
  if (sekil == 1) { p = vec3((uv.x - 0.5) * 2.0 * eks.x, 0.0, (uv.y - 0.5) * 2.0 * eks.x); n = vec3(0, 1, 0); return; }
  if (sekil == 2) {
    float t = uv.x * 2.0 * PI, f = uv.y * 2.0 * PI;
    p = vec3((halka.x + halka.y * cos(f)) * cos(t), halka.y * sin(f), (halka.x + halka.y * cos(f)) * sin(t));
    n = vec3(cos(f) * cos(t), sin(f), cos(f) * sin(t)); return;
  }
  float lon = (uv.x - 0.5) * 2.0 * PI, lat = (0.5 - uv.y) * PI;
  p = vec3(eks.x * cos(lat) * cos(lon), eks.z * sin(lat), eks.y * cos(lat) * sin(lon));
  n = normalize(vec3(p.x / (eks.x * eks.x), p.y / (eks.z * eks.z), p.z / (eks.y * eks.y)));
}
vec3 yer(vec2 uv, float h) { vec3 p, n; taban(uv, p, n); return p + n * max(h, -12000.0) * abarti; }
`;

const KOSE = `#version 300 es
precision highp float; precision highp int;
${ORTAK}
in vec3 a;              // parça içi (s, t), eteklik
uniform vec4 parca;     // u0, v0, du, dv
uniform mat4 vp;
uniform vec3 goz;
uniform float eteklik;
out vec2 uv; out vec3 dp;
void main() {
  uv = parca.xy + a.xy * parca.zw;
  vec2 s = sar(uv);
  float h = yukseklik(s);
  vec3 p, n; taban(uv, p, n); // sarılmadan: düz görünüşte son sütun dünyanın öbür ucuna atlamasın
  vec3 w = p + n * max(h, 0.0) * abarti - n * eteklik * a.z;
  // Denizin dibi çizilmez: su yüzeyi düzdür, derinlik renkle gösterilir.
  dp = w;
  gl_Position = vp * vec4(w - goz, 1.0);
}`;

const PARCA = `#version 300 es
precision highp float; precision highp int;
${ORTAK}
uniform highp sampler2D suDoku;
uniform highp sampler2D bsu;
uniform highp sampler2D altlik;
uniform float altlikSaydam;
uniform int bicim;
uniform int cizgiler;
uniform vec3 goz;
uniform int secim;
uniform int ayrintiKat;
in vec2 uv; in vec3 dp;
out vec4 o;
vec3 rampa(float h, float lat) {
  if (h < 0.0) { float d = clamp(-h / 5200.0, 0.0, 1.0); return mix(vec3(0.33, 0.62, 0.70), vec3(0.04, 0.13, 0.28), sqrt(d)); }
  vec3 c = h < 150.0 ? mix(vec3(0.78, 0.74, 0.55), vec3(0.37, 0.53, 0.28), clamp((h - 6.0) / 20.0, 0.0, 1.0))
    : h < 900.0 ? mix(vec3(0.37, 0.53, 0.28), vec3(0.48, 0.52, 0.30), (h - 150.0) / 750.0)
    : h < 2200.0 ? mix(vec3(0.48, 0.52, 0.30), vec3(0.50, 0.40, 0.29), (h - 900.0) / 1300.0)
    : h < 3600.0 ? mix(vec3(0.50, 0.40, 0.29), vec3(0.55, 0.53, 0.52), (h - 2200.0) / 1400.0)
    : mix(vec3(0.55, 0.53, 0.52), vec3(0.95, 0.96, 0.98), clamp((h - 3600.0) / 600.0, 0.0, 1.0));
  float kar = smoothstep(68.0, 74.0, abs(lat) + h / 900.0);
  return mix(c, vec3(0.93, 0.95, 0.98), kar);
}
float gurultu(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float dn(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(gurultu(i), gurultu(i + vec2(1, 0)), u.x), mix(gurultu(i + vec2(0, 1)), gurultu(i + vec2(1, 1)), u.x), u.y); }
// Izgaranın altındaki ince kabartı: yalnız gölgelemeyi etkiler (veriyi değil); dağlık yerde güçlü, uzakta söner.
vec2 ayrinti(vec2 g, float guc) {
  vec2 t = vec2(0.0); float a = 1.0;
  for (int k = 0; k < 6; k++) { if (k >= ayrintiKat) break; float e = 0.01; float c = dn(g); t += a * vec2(dn(g + vec2(e, 0)) - c, dn(g + vec2(0, e)) - c) / e; g = g * 2.13 + 7.1; a *= 0.55; }
  return t * guc;
}
void main() {
  vec2 s = sar(uv);
  if (sekil == 1 && length(s - 0.5) > 0.5) discard;
  if (secim > 0) {
    // İki geçiş: 16 bit tek başına ~600 m'dir; ikinci geçiş bölgede gereken kalanı verir.
    vec2 y = clamp(uv, 0.0, 1.0) * 65535.0;
    if (secim == 2) y = fract(y) * 65535.0;
    uint u16 = uint(y.x), v16 = uint(y.y);
    o = vec4(float(u16 >> 8u), float(u16 & 255u), float(v16 >> 8u), float(v16 & 255u)) / 255.0; return;
  }
  float h = yukseklik(s);
  vec4 su = texture(suDoku, vec2(s.x, s.y));
  vec2 e = vec2(1.0) / izg;
  if (bvar == 1) {
    vec2 w = bolgeUv(s);
    if (icinde(w)) { su = texture(bsu, w); e = bpen.zw / bizg; }
  }
  vec3 p0, n0; taban(s, p0, n0);
  vec3 pa, na, pb, nb;
  float hd = max(h, 0.0);
  vec3 dx = yer(s + vec2(e.x, 0.0), max(yukseklik(s + vec2(e.x, 0.0)), 0.0)) - yer(s - vec2(e.x, 0.0), max(yukseklik(s - vec2(e.x, 0.0)), 0.0));
  vec3 dy = yer(s - vec2(0.0, e.y), max(yukseklik(s - vec2(0.0, e.y)), 0.0)) - yer(s + vec2(0.0, e.y), max(yukseklik(s + vec2(0.0, e.y)), 0.0));
  vec3 n = normalize(cross(dx, dy));
  if (dot(n, n0) < 0.0) n = -n;
  taban(s + vec2(e.x, 0.0), pa, na); taban(s - vec2(0.0, e.y), pb, nb);
  vec3 dogu = normalize(pa - p0), kuzey = normalize(pb - p0);
  if (h > 0.0) {
    vec2 g = s * izg * 3.0;
    float uzak = length(goz - dp) / (length(pa - p0) + 1e-6);
    float sonum = 1.0 - smoothstep(60.0, 900.0, uzak);
    vec2 d = ayrinti(g, 0.10 * sonum * (0.25 + smoothstep(200.0, 2500.0, h)) * min(abarti * 1000.0 / 20.0, 2.0));
    n = normalize(n - dogu * d.x + kuzey * d.y);
  }
  vec3 isik = normalize(n0 * 0.75 + kuzey * 0.6 - dogu * 0.6);
  float golge = clamp(dot(n, isik), 0.0, 1.0);
  float lat = duz == 1 || sekil != 0 ? 0.0 : (0.5 - s.y) * 180.0;
  bool sulu = h < 0.0 || su.g > 0.5 || su.b > 0.5;
  float nehir = smoothstep(0.25, 0.6, su.r);
  vec3 c;
  if (bicim == 0) {
    c = rampa(h, lat);
    if (su.g > 0.5) c = vec3(0.16, 0.38, 0.55);
    c = mix(c, vec3(0.18, 0.42, 0.60), nehir * (h >= 0.0 ? 1.0 : 0.0));
    c *= h < 0.0 ? 0.92 + 0.08 * golge : 0.30 + 0.95 * golge;
  } else if (bicim == 1) {
    float b = floor(max(h, 0.0) / 450.0);
    vec3 kara = mix(vec3(0.62, 0.72, 0.46), vec3(0.86, 0.74, 0.55), clamp(b / 6.0, 0.0, 1.0));
    kara = mix(kara, vec3(0.97, 0.96, 0.93), step(3800.0, h));
    vec3 deniz = mix(vec3(0.55, 0.76, 0.82), vec3(0.28, 0.48, 0.66), smoothstep(0.0, 3000.0, -h));
    c = sulu || nehir > 0.5 ? (h < 0.0 ? deniz : vec3(0.35, 0.58, 0.74)) : kara;
    float firca = gurultu(floor(s * izg * 2.0)) * 0.06;
    c *= (h < 0.0 ? 0.96 : 0.62 + 0.5 * golge) + firca;
    if (h < 0.0 && h > -120.0) c = mix(c, vec3(0.96, 0.95, 0.88), 0.35);
  } else if (bicim == 2) {
    vec3 kagit = vec3(0.89, 0.82, 0.66);
    if (su.g > 0.5) h = -60.0;
    c = h < 0.0 ? kagit * 0.93 : kagit;
    float es = fract(max(h, 0.0) / 500.0);
    float ew = fwidth(max(h, 0.0) / 500.0);
    float esCizgi = h > 0.0 ? 1.0 - smoothstep(0.0, ew * 1.5, min(es, 1.0 - es)) : 0.0;
    float kiyiW = fwidth(h) * 1.5;
    float kiyi = 1.0 - smoothstep(0.0, kiyiW + 1.0, abs(h));
    float tarama = h < 0.0 ? smoothstep(0.65, 0.9, fract(gl_FragCoord.y / 6.0)) * smoothstep(-700.0, -40.0, h) * 0.5 : 0.0;
    c = mix(c, vec3(0.42, 0.30, 0.18), esCizgi * 0.45 + tarama * 0.4);
    c = mix(c, vec3(0.28, 0.19, 0.11), max(kiyi, nehir * 0.9));
    c *= h < 0.0 ? 1.0 : 0.82 + 0.25 * golge;
  } else {
    float es = fract(max(h, 0.0) / 400.0); float ew = fwidth(max(h, 0.0) / 400.0);
    float esCizgi = h > 0.0 ? 1.0 - smoothstep(0.0, ew * 1.5, min(es, 1.0 - es)) : 0.0;
    float kiyi = 1.0 - smoothstep(0.0, fwidth(h) * 1.5 + 1.0, abs(h));
    vec3 gozY = normalize(goz - dp);
    float kenar = pow(1.0 - abs(dot(gozY, n0)), 2.0);
    vec3 renk = vec3(0.30, 0.85, 1.0);
    float parlak = h < 0.0 ? 0.08 + 0.10 * kenar : 0.22 + 0.35 * golge;
    parlak += esCizgi * 0.5 + kiyi * 0.9 + nehir * 0.7 + kenar * 0.4;
    c = renk * parlak;
    o = vec4(c, clamp(parlak, 0.15, 1.0));
    if (altlikSaydam > 0.0) { vec4 al = texture(altlik, s); o.rgb = mix(o.rgb, al.rgb * renk, al.a * altlikSaydam * 0.5); }
    return;
  }
  if (altlikSaydam > 0.0) { vec4 al = texture(altlik, s); c = mix(c, al.rgb * (0.55 + 0.6 * golge), al.a * altlikSaydam); }
  if (cizgiler == 1) {
    vec2 g = s * vec2(sekil == 0 && duz == 0 ? 24.0 : 24.0, sekil == 0 ? 12.0 : 12.0);
    vec2 f = abs(fract(g - 0.5) - 0.5) / fwidth(g);
    float cz = 1.0 - min(min(f.x, f.y), 1.0);
    c = mix(c, bicim == 2 ? vec3(0.35, 0.25, 0.15) : vec3(1.0), cz * 0.28);
  }
  o = vec4(c, 1.0);
}`;

const HALKA_KOSE = `#version 300 es
precision highp float;
in vec2 a; uniform mat4 vp; uniform vec3 goz; uniform float r, alt, ust;
out float y;
void main() { float t = a.x * 6.283185307179586; vec3 p = vec3(cos(t) * r, mix(alt, ust, a.y), sin(t) * r); y = a.y; gl_Position = vp * vec4(p - goz, 1.0); }`;
const HALKA_PARCA = `#version 300 es
precision highp float; in float y; uniform vec3 renk; out vec4 o;
void main() { o = vec4(renk * (0.55 + 0.45 * y), 1.0); }`;

interface Dugum { u0: number; v0: number; du: number; dv: number; seviye: number }

export class DunyaCizici {
  readonly gl: WebGL2RenderingContext;
  private prog!: WebGLProgram; private halkaProg!: WebGLProgram;
  private yer: Record<string, WebGLUniformLocation | null> = {};
  private hyer: Record<string, WebGLUniformLocation | null> = {};
  private vao!: WebGLVertexArrayObject; private sayi = 0;
  private halkaVao!: WebGLVertexArrayObject; private halkaSayi = 0;
  private yukDoku: WebGLTexture | null = null; private suDoku: WebGLTexture | null = null; private altlikDoku: WebGLTexture | null = null;
  private secFbo: WebGLFramebuffer | null = null; private secRenk: WebGLRenderbuffer | null = null; private secDerin: WebGLRenderbuffer | null = null; private secBoyut = [0, 0];
  arazi: AraziVerisi | null = null;
  gorunus: Gorunus = 'sekil';
  bicim: Bicim = 'dogal';
  abarti = 20;
  cizgiler = true;
  kalite: Kalite = 'yuksek';
  altlikSaydam = 0;
  kamera: Kamera = { u: 0.5, v: 0.45, uzaklik: 20000, yon: 0, egim: 0 };
  /** Kameraya yakın ayrıntılı bölgenin ızgarası (pencereli); yoksa null. */
  bolge: Arazi | null = null;
  private byukDoku: WebGLTexture | null = null; private bsuDoku: WebGLTexture | null = null;
  /** Son karede çizilen parça ve üçgen sayısı. */
  son = { parca: 0, ucgen: 0 };
  private vp = new Float32Array(16); private goz: [number, number, number] = [0, 0, 0];

  constructor(readonly tuval: HTMLCanvasElement) {
    const gl = tuval.getContext('webgl2', { antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('Bu cihaz üç boyutlu çizimi desteklemiyor.');
    this.gl = gl;
    this.kur();
  }

  private kur() {
    const gl = this.gl;
    const yap = (vs: string, fs: string) => {
      const sh = (t: number, k: string) => { const s = gl.createShader(t)!; gl.shaderSource(s, k); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'gölgelendirici'); return s; };
      const p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'bağlama');
      return p;
    };
    this.prog = yap(KOSE, PARCA);
    for (const a of ['sekil', 'duz', 'eks', 'halka', 'acilim', 'izg', 'abarti', 'yuk', 'bvar', 'bpen', 'bizg', 'byuk', 'bsu', 'parca', 'vp', 'goz', 'eteklik', 'suDoku', 'altlik', 'altlikSaydam', 'bicim', 'cizgiler', 'secim', 'ayrintiKat']) this.yer[a] = gl.getUniformLocation(this.prog, a);
    this.halkaProg = yap(HALKA_KOSE, HALKA_PARCA);
    for (const a of ['vp', 'goz', 'r', 'alt', 'ust', 'renk']) this.hyer[a] = gl.getUniformLocation(this.halkaProg, a);
    // Parça ağı: P×P iç nokta + kenarda eteklik halkası.
    const nokta: number[] = [];
    for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) nokta.push(i / (P - 1), j / (P - 1), 0);
    const ic = (i: number, j: number) => j * P + i;
    const ind: number[] = [];
    for (let j = 0; j < P - 1; j++) for (let i = 0; i < P - 1; i++) { const a = ic(i, j); ind.push(a, a + P, a + 1, a + 1, a + P, a + P + 1); }
    const kenar = (sira: [number, number][]) => {
      const bas = nokta.length / 3;
      for (const [i, j] of sira) nokta.push(i / (P - 1), j / (P - 1), 1);
      for (let k = 0; k < sira.length - 1; k++) { const a = ic(...sira[k]), b = ic(...sira[k + 1]); ind.push(a, bas + k, b, b, bas + k, bas + k + 1); }
    };
    const ust: [number, number][] = [], alt: [number, number][] = [], sol: [number, number][] = [], sag: [number, number][] = [];
    for (let k = 0; k < P; k++) { ust.push([k, 0]); alt.push([P - 1 - k, P - 1]); sol.push([0, P - 1 - k]); sag.push([P - 1, k]); }
    kenar(ust); kenar(sag); kenar(alt); kenar(sol);
    this.vao = gl.createVertexArray()!; gl.bindVertexArray(this.vao);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(nokta), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ind), gl.STATIC_DRAW);
    this.sayi = ind.length;
    // Disk kenarı: silindir şeridi.
    const hn: number[] = []; const N = 256;
    for (let k = 0; k <= N; k++) hn.push(k / N, 0, k / N, 1);
    this.halkaVao = gl.createVertexArray()!; gl.bindVertexArray(this.halkaVao);
    const hb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, hb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(hn), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.halkaSayi = (N + 1) * 2;
    gl.bindVertexArray(null);
  }

  /** Arazinin tamamını ekran kartına yükler. Göl hücrelerinde suyun yüzeyi çizilir. */
  araziYukle(a: AraziVerisi) {
    this.arazi = a;
    [this.yukDoku, this.suDoku] = this.dokular(a, this.yukDoku, this.suDoku, true);
  }

  /** Ayrıntılı bölgeyi yükler ya da (null) kaldırır. */
  bolgeYukle(a: Arazi | null) {
    const gl = this.gl;
    this.bolge = a?.pencere ? a : null;
    if (this.bolge) { [this.byukDoku, this.bsuDoku] = this.dokular(this.bolge, this.byukDoku, this.bsuDoku, false); return; }
    gl.deleteTexture(this.byukDoku); gl.deleteTexture(this.bsuDoku);
    this.byukDoku = this.bsuDoku = null;
  }

  /** Fırça ya da kara şekli bölgede değiştirdikten sonra yalnız dokunulan satırları yeniden yükler. */
  bolgeTazele(j0: number, j1: number) {
    const a = this.bolge; if (!a || j1 <= j0) return;
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.byukDoku);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, j0, a.en, j1 - j0, gl.RED, gl.FLOAT, yuzeyDizisi(a, j0, j1));
  }

  private dokular(a: AraziVerisi, eskiYuk: WebGLTexture | null, eskiSu: WebGLTexture | null, sarilir: boolean): [WebGLTexture, WebGLTexture] {
    const gl = this.gl;
    gl.deleteTexture(eskiYuk);
    const yuk = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, yuk);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32F, a.en, a.boy);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, a.en, a.boy, gl.RED, gl.FLOAT, yuzeyDizisi(a, 0, a.boy));
    const s = new Uint8Array(a.h.length * 4);
    for (let q = 0; q < a.su.length; q++) { const t = a.su[q]; s[q * 4 + 1] = t === 2 ? 255 : 0; s[q * 4 + 2] = t === 3 ? 255 : 0; s[q * 4 + 3] = 255; }
    gl.deleteTexture(eskiSu);
    const su = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, su);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, sarilir ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, a.en, a.boy, 0, gl.RGBA, gl.UNSIGNED_BYTE, s);
    return [yuk, su];
  }

  /** Altlık resmini açılımın tuvaline oturtup yüzeye sarar. `donusum` resim pikselinden (u, v)'yedir. */
  altlikOturtYukle(resim: ImageBitmap | null, donusum: [number, number, number, number, number, number]) {
    if (!resim || !this.arazi) { this.altlikYukle(null); return; }
    const s = this.arazi.sekil, ac = acilimOlcusu(s);
    const w = Math.min(4096, this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number);
    const h = Math.max(256, Math.min(w, Math.round(w * ac.boy / ac.en)));
    const t = document.createElement('canvas'); t.width = w; t.height = h;
    const c = t.getContext('2d')!;
    const [a, b, cc, d, e, f] = donusum;
    // Sarılan yönde taşan parça öbür uçtan görünür.
    for (const du of s.tur === 'disk' ? [0] : [-1, 0, 1]) for (const dv of s.tur === 'halka' ? [-1, 0, 1] : [0]) {
      c.setTransform(a * w, b * h, cc * w, d * h, (e + du) * w, (f + dv) * h);
      c.drawImage(resim, 0, 0);
    }
    this.altlikYukle(t);
  }

  /** Altlık resmi (düz görünüşe oturtulmuş, şekle sarılır). */
  altlikYukle(kaynak: TexImageSource | null) {
    const gl = this.gl;
    if (this.altlikDoku) { gl.deleteTexture(this.altlikDoku); this.altlikDoku = null; }
    if (!kaynak) return;
    this.altlikDoku = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.altlikDoku);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, kaynak);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  // ---------- Geometri (çiziciyle aynı formüller, işaretlerin ekran yeri ve kamera için) ----------
  private olcu() {
    const s = this.arazi!.sekil;
    return { s, e: eksenler(s), R: s.yaricap, r: s.tur === 'halka' ? kesitYaricapi(s) : 0, ac: acilimOlcusu(s) };
  }
  tabanNokta(u: number, v: number): { p: [number, number, number]; n: [number, number, number] } {
    const { s, e, R, r, ac } = this.olcu();
    if (this.gorunus === 'duz') return { p: [(u - 0.5) * ac.en, 0, (v - 0.5) * ac.boy], n: [0, 1, 0] };
    if (s.tur === 'disk') return { p: [(u - 0.5) * 2 * R, 0, (v - 0.5) * 2 * R], n: [0, 1, 0] };
    if (s.tur === 'halka') {
      const t = u * 2 * Math.PI, f = v * 2 * Math.PI;
      return { p: [(R + r * Math.cos(f)) * Math.cos(t), r * Math.sin(f), (R + r * Math.cos(f)) * Math.sin(t)], n: [Math.cos(f) * Math.cos(t), Math.sin(f), Math.cos(f) * Math.sin(t)] };
    }
    const lon = (u - 0.5) * 2 * Math.PI, lat = (0.5 - v) * Math.PI;
    const p: [number, number, number] = [e.a * Math.cos(lat) * Math.cos(lon), e.c * Math.sin(lat), e.b * Math.cos(lat) * Math.sin(lon)];
    const n = [p[0] / e.a ** 2, p[1] / e.c ** 2, p[2] / e.b ** 2]; const l = Math.hypot(n[0], n[1], n[2]);
    return { p, n: [n[0] / l, n[1] / l, n[2] / l] };
  }
  yukseklikAl(u: number, v: number): number {
    let a: AraziVerisi = this.arazi!; const s = a.sekil;
    if (s.tur !== 'disk') u = ((u % 1) + 1) % 1;
    if (s.tur === 'halka') v = ((v % 1) + 1) % 1;
    const w = this.bolge?.pencere;
    if (w) {
      let x = u - w.u0, y = v - w.v0;
      if (s.tur !== 'disk') x = ((x % 1) + 1) % 1;
      if (s.tur === 'halka') y = ((y % 1) + 1) % 1;
      if (x >= 0 && y >= 0 && x <= w.du && y <= w.dv) { a = this.bolge!; u = x / w.du; v = y / w.dv; }
    }
    const i = Math.max(0, Math.min(a.en - 1, Math.floor(u * a.en))), j = Math.max(0, Math.min(a.boy - 1, Math.floor(v * a.boy)));
    const q = j * a.en + i;
    return a.su[q] === 2 ? Math.max(a.h[q], a.suSeviyesi[q]) : a.h[q];
  }
  dunyaNokta(u: number, v: number): [number, number, number] {
    const { p, n } = this.tabanNokta(u, v); const h = Math.max(0, this.yukseklikAl(u, v)) / 1000 * this.abarti;
    return [p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h];
  }
  private sar(u: number, v: number): [number, number] {
    const s = this.arazi!.sekil;
    if (s.tur === 'disk') return [Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v))];
    return [((u % 1) + 1) % 1, s.tur === 'halka' ? ((v % 1) + 1) % 1 : Math.max(0.001, Math.min(0.999, v))];
  }
  /** Dünyanın en büyük yarıçapı (km): kamera sınırları için. */
  boyut(): number {
    const { s, e, ac } = this.olcu();
    if (this.gorunus === 'duz') return Math.max(ac.en, ac.boy) / 2;
    if (s.tur === 'halka') return s.yaricap + kesitYaricapi(s);
    return Math.max(e.a, e.b, e.c);
  }

  private kameraHesapla(w: number, h: number) {
    const k = this.kamera;
    const [u, v] = this.sar(k.u, k.v);
    k.u = u; k.v = v;
    const yuzey = this.dunyaNokta(u, v);
    const { n } = this.tabanNokta(u, v);
    // Uzaktan bakınca şeklin ortasına bakılır (halka ve disk ortada dursun); yaklaştıkça yüzeydeki yere.
    const B = this.boyut();
    const ort = this.gorunus === 'sekil' ? Math.max(0, Math.min(1, (k.uzaklik - 1.1 * B) / (1.1 * B))) : 0;
    const t2 = ort * ort * (3 - 2 * ort);
    const hedef = [yuzey[0] * (1 - t2), yuzey[1] * (1 - t2), yuzey[2] * (1 - t2)];
    const e = 1e-4;
    const a = this.tabanNokta(u + e, v).p, b = this.tabanNokta(u - e, v).p;
    const c = this.tabanNokta(u, v - e).p, d = this.tabanNokta(u, v + e).p;
    const birim = (x: number[]) => { const l = Math.hypot(x[0], x[1], x[2]) || 1; return [x[0] / l, x[1] / l, x[2] / l]; };
    let dogu = birim([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
    let kuzey = birim([c[0] - d[0], c[1] - d[1], c[2] - d[2]]);
    if (!isFinite(dogu[0]) || Math.hypot(...dogu) < 0.5) dogu = [1, 0, 0];
    const yr = k.yon * Math.PI / 180, er = Math.max(0, Math.min(80, k.egim)) * Math.PI / 180;
    // İleri (yatay) yön: kuzey, yona göre döndürülür.
    const ileri = birim([kuzey[0] * Math.cos(yr) + dogu[0] * Math.sin(yr), kuzey[1] * Math.cos(yr) + dogu[1] * Math.sin(yr), kuzey[2] * Math.cos(yr) + dogu[2] * Math.sin(yr)]);
    const geri = [-ileri[0], -ileri[1], -ileri[2]];
    const yonY = [n[0] * Math.cos(er) + geri[0] * Math.sin(er), n[1] * Math.cos(er) + geri[1] * Math.sin(er), n[2] * Math.cos(er) + geri[2] * Math.sin(er)];
    const goz: [number, number, number] = [hedef[0] + yonY[0] * k.uzaklik, hedef[1] + yonY[1] * k.uzaklik, hedef[2] + yonY[2] * k.uzaklik];
    // Görüş matrisi: göz başlangıçta (sayısal kesinlik için dünya noktaları gözden çıkarılarak verilir).
    const z = birim([yonY[0], yonY[1], yonY[2]]); // gözden geriye
    const ustY = birim([ileri[0] * Math.cos(er) + n[0] * Math.sin(er), ileri[1] * Math.cos(er) + n[1] * Math.sin(er), ileri[2] * Math.cos(er) + n[2] * Math.sin(er)]);
    const x = birim([ustY[1] * z[2] - ustY[2] * z[1], ustY[2] * z[0] - ustY[0] * z[2], ustY[0] * z[1] - ustY[1] * z[0]]);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, 0, 0, 0, 1];
    const yakin = Math.max(0.005, k.uzaklik * 0.02), uzak = k.uzaklik + this.boyut() * 3 + 100;
    const f = 1 / Math.tan((45 * Math.PI / 180) / 2), oran = w / h;
    const Pm = [f / oran, 0, 0, 0, 0, f, 0, 0, 0, 0, (uzak + yakin) / (yakin - uzak), -1, 0, 0, 2 * uzak * yakin / (yakin - uzak), 0];
    for (let c2 = 0; c2 < 4; c2++) for (let r2 = 0; r2 < 4; r2++) { let t = 0; for (let m = 0; m < 4; m++) t += Pm[m * 4 + r2] * V[c2 * 4 + m]; this.vp[c2 * 4 + r2] = t; }
    this.goz = goz;
  }

  /** Dünyadaki bir noktanın (km) ekrandaki yeri. */
  noktaEkrani(p: [number, number, number]): { x: number; y: number; onde: boolean } {
    const g = this.goz; const d = [p[0] - g[0], p[1] - g[1], p[2] - g[2]]; const m = this.vp;
    const cx = m[0] * d[0] + m[4] * d[1] + m[8] * d[2] + m[12], cy = m[1] * d[0] + m[5] * d[1] + m[9] * d[2] + m[13], cw = m[3] * d[0] + m[7] * d[1] + m[11] * d[2] + m[15];
    return { x: (cx / cw * 0.5 + 0.5) * this.tuval.clientWidth, y: (1 - (cy / cw * 0.5 + 0.5)) * this.tuval.clientHeight, onde: cw > 0 };
  }

  /** Yüzeyde (u, v) çevresinde yarıçapı km olan dairenin ekrandaki çizgisi (fırçanın izi). */
  daireEkrani(u: number, v: number, yaricap: number): string {
    const e = 1e-4;
    const p = this.dunyaNokta(u, v);
    const a = this.tabanNokta(u + e, v).p, b = this.tabanNokta(u - e, v).p, c = this.tabanNokta(u, v - e).p, d = this.tabanNokta(u, v + e).p;
    const birim = (x: number[]) => { const l = Math.hypot(x[0], x[1], x[2]) || 1; return [x[0] / l, x[1] / l, x[2] / l]; };
    const x = birim([a[0] - b[0], a[1] - b[1], a[2] - b[2]]), y = birim([c[0] - d[0], c[1] - d[1], c[2] - d[2]]);
    const nok: string[] = [];
    for (let k = 0; k <= 48; k++) {
      const t = k / 48 * 2 * Math.PI, cs = Math.cos(t) * yaricap, sn = Math.sin(t) * yaricap;
      const q = this.noktaEkrani([p[0] + x[0] * cs + y[0] * sn, p[1] + x[1] * cs + y[1] * sn, p[2] + x[2] * cs + y[2] * sn]);
      if (q.onde) nok.push(`${q.x.toFixed(1)},${q.y.toFixed(1)}`);
    }
    return nok.join(' ');
  }

  /** (u, v)'nin ekrandaki yeri (CSS piksel) ve görünüp görünmediği. */
  ekranYeri(u: number, v: number): { x: number; y: number; gorunur: boolean } {
    const p = this.dunyaNokta(u, v); const { n } = this.tabanNokta(u, v);
    const g = this.goz; const d = [p[0] - g[0], p[1] - g[1], p[2] - g[2]];
    const m = this.vp;
    const cx = m[0] * d[0] + m[4] * d[1] + m[8] * d[2] + m[12], cy = m[1] * d[0] + m[5] * d[1] + m[9] * d[2] + m[13], cw = m[3] * d[0] + m[7] * d[1] + m[11] * d[2] + m[15];
    const arkada = n[0] * -d[0] + n[1] * -d[1] + n[2] * -d[2] < 0 && this.gorunus === 'sekil' && this.arazi!.sekil.tur !== 'disk';
    const w = this.tuval.clientWidth, h = this.tuval.clientHeight;
    return { x: (cx / cw * 0.5 + 0.5) * w, y: (1 - (cy / cw * 0.5 + 0.5)) * h, gorunur: cw > 0 && !arkada };
  }

  // ---------- Ayrıntı düzeyi ----------
  private parcalar(h: number): Dugum[] {
    const a = this.arazi!; const s = a.sekil;
    const kok: Dugum[] = [];
    const [ku, kv] = s.tur === 'disk' ? [4, 4] : s.tur === 'halka' ? [16, 4] : [8, 4];
    for (let j = 0; j < kv; j++) for (let i = 0; i < ku; i++) kok.push({ u0: i / ku, v0: j / kv, du: 1 / ku, dv: 1 / kv, seviye: 0 });
    const sonuc: Dugum[] = [];
    const piksel = h / (2 * Math.tan(22.5 * Math.PI / 180));
    const ac = acilimOlcusu(s);
    const yigin = [...kok];
    const { sinir, esik } = KALITE_AYARI[this.kalite];
    const disbukey = this.gorunus === 'sekil' && s.tur !== 'disk';
    while (yigin.length) {
      const d = yigin.pop()!;
      if (s.tur === 'disk' && Math.hypot(Math.max(0, Math.abs(d.u0 + d.du / 2 - 0.5) - d.du / 2), Math.max(0, Math.abs(d.v0 + d.dv / 2 - 0.5) - d.dv / 2)) > 0.5) continue;
      // Parçanın köşeleri ve ortası
      const noktalar: [number, number][] = [[d.u0, d.v0], [d.u0 + d.du, d.v0], [d.u0, d.v0 + d.dv], [d.u0 + d.du, d.v0 + d.dv], [d.u0 + d.du / 2, d.v0 + d.dv / 2]];
      let enYakin = Infinity, arkada = disbukey;
      const orta = this.tabanNokta(d.u0 + d.du / 2, d.v0 + d.dv / 2).p;
      let yaricap = 0;
      for (const [u, v] of noktalar) {
        const { p, n } = this.tabanNokta(u, v);
        const dx = p[0] - this.goz[0], dy = p[1] - this.goz[1], dz = p[2] - this.goz[2];
        enYakin = Math.min(enYakin, Math.hypot(dx, dy, dz));
        yaricap = Math.max(yaricap, Math.hypot(p[0] - orta[0], p[1] - orta[1], p[2] - orta[2]));
        if (disbukey && n[0] * -dx + n[1] * -dy + n[2] * -dz > -0.15 * Math.hypot(dx, dy, dz)) arkada = false;
      }
      if (arkada && yaricap < this.boyut() * 0.6) continue;
      if (!this.gorusteMi(orta, yaricap + 10 * this.abarti)) continue;
      enYakin = Math.max(1e-3, Math.min(enYakin, Math.hypot(orta[0] - this.goz[0], orta[1] - this.goz[1], orta[2] - this.goz[2]) - yaricap));
      const ucgenKm = Math.max(d.du * ac.en, d.dv * ac.boy) / (P - 1);
      let hucreSayisi = Math.max(d.du * a.en, d.dv * a.boy);
      // Bölgeye değen parça, bölgenin ince ızgarasına kadar bölünebilir.
      const w = this.bolge?.pencere;
      if (w && [-1, 0, 1].some((k) => d.u0 < w.u0 + w.du + k && d.u0 + d.du > w.u0 + k) && [-1, 0, 1].some((k) => d.v0 < w.v0 + w.dv + k && d.v0 + d.dv > w.v0 + k)) {
        hucreSayisi = Math.max(hucreSayisi, d.du / w.du * this.bolge!.en, d.dv / w.dv * this.bolge!.boy);
      }
      const ekran = ucgenKm / enYakin * piksel;
      if (ekran > esik && hucreSayisi > (P - 1) && yigin.length + sonuc.length < sinir) {
        const hu = d.du / 2, hv = d.dv / 2, sv = d.seviye + 1;
        yigin.push({ u0: d.u0, v0: d.v0, du: hu, dv: hv, seviye: sv }, { u0: d.u0 + hu, v0: d.v0, du: hu, dv: hv, seviye: sv },
          { u0: d.u0, v0: d.v0 + hv, du: hu, dv: hv, seviye: sv }, { u0: d.u0 + hu, v0: d.v0 + hv, du: hu, dv: hv, seviye: sv });
      } else sonuc.push(d);
    }
    return sonuc;
  }
  private gorusteMi(p: number[], r: number): boolean {
    const m = this.vp; const g = this.goz;
    const x = p[0] - g[0], y = p[1] - g[1], z = p[2] - g[2];
    const sat = (i: number) => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12];
    const cx = sat(0), cy = sat(1), cw = sat(3);
    const rw = r * Math.hypot(m[0], m[4], m[8]), rh = r * Math.hypot(m[1], m[5], m[9]), rz = r * Math.hypot(m[3], m[7], m[11]);
    return !(cx - rw > cw + rz || cx + rw < -cw - rz || cy - rh > cw + rz || cy + rh < -cw - rz || cw + rz < 0);
  }

  private boyutla(): [number, number] {
    const d = Math.min(devicePixelRatio || 1, KALITE_AYARI[this.kalite].piksel);
    const w = Math.max(1, Math.round(this.tuval.clientWidth * d)), h = Math.max(1, Math.round(this.tuval.clientHeight * d));
    if (this.tuval.width !== w || this.tuval.height !== h) { this.tuval.width = w; this.tuval.height = h; }
    return [w, h];
  }

  private sahne(secim: 0 | 1 | 2, h: number) {
    const gl = this.gl; const a = this.arazi!; const s = a.sekil;
    const e = eksenler(s), ac = acilimOlcusu(s);
    gl.useProgram(this.prog); gl.bindVertexArray(this.vao);
    const Y = this.yer;
    gl.uniform1i(Y.sekil, s.tur === 'disk' ? 1 : s.tur === 'halka' ? 2 : 0);
    gl.uniform1i(Y.duz, this.gorunus === 'duz' ? 1 : 0);
    gl.uniform3f(Y.eks, e.a, e.b, e.c);
    gl.uniform2f(Y.halka, s.yaricap, s.tur === 'halka' ? kesitYaricapi(s) : 0);
    gl.uniform2f(Y.acilim, ac.en, ac.boy);
    gl.uniform2f(Y.izg, a.en, a.boy);
    gl.uniform1f(Y.abarti, this.abarti / 1000);
    gl.uniformMatrix4fv(Y.vp, false, this.vp);
    gl.uniform3f(Y.goz, ...this.goz);
    gl.uniform1i(Y.bicim, BICIMLER.findIndex((b) => b.kod === this.bicim));
    gl.uniform1i(Y.cizgiler, this.cizgiler ? 1 : 0);
    gl.uniform1i(Y.secim, secim);
    const b = this.bolge, w = b?.pencere;
    gl.uniform1i(Y.bvar, w ? 1 : 0);
    gl.uniform4f(Y.bpen, w?.u0 ?? 0, w?.v0 ?? 0, w?.du ?? 1, w?.dv ?? 1);
    gl.uniform2f(Y.bizg, b?.en ?? 1, b?.boy ?? 1);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.byukDoku ?? this.yukDoku); gl.uniform1i(Y.byuk, 3);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.bsuDoku ?? this.suDoku); gl.uniform1i(Y.bsu, 4);
    gl.uniform1i(Y.ayrintiKat, KALITE_AYARI[this.kalite].kat);
    gl.uniform1f(Y.altlikSaydam, this.altlikDoku ? this.altlikSaydam : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.yukDoku); gl.uniform1i(Y.yuk, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.suDoku); gl.uniform1i(Y.suDoku, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.altlikDoku ?? this.suDoku); gl.uniform1i(Y.altlik, 2);
    const parcalar = this.parcalar(h);
    for (const d of parcalar) {
      gl.uniform4f(Y.parca, d.u0, d.v0, d.du, d.dv);
      gl.uniform1f(Y.eteklik, Math.max(d.du * ac.en, d.dv * ac.boy) * 0.02 + 0.2);
      gl.drawElements(gl.TRIANGLES, this.sayi, gl.UNSIGNED_SHORT, 0);
    }
    this.son = { parca: parcalar.length, ucgen: parcalar.length * (P - 1) * (P - 1) * 2 };
    // Disk kenarı
    if (s.tur === 'disk' && !secim) {
      gl.useProgram(this.halkaProg); gl.bindVertexArray(this.halkaVao);
      const H = this.hyer;
      gl.uniformMatrix4fv(H.vp, false, this.vp); gl.uniform3f(H.goz, ...this.goz);
      const duvar = s.kenar === 'duvar';
      const R = this.gorunus === 'duz' ? 0 : s.yaricap;
      if (R) {
        gl.uniform1f(H.r, R * 0.9995);
        gl.uniform1f(H.alt, duvar ? -R * 0.01 : -R * 0.06); gl.uniform1f(H.ust, duvar ? R * 0.025 : 0.01);
        if (duvar) gl.uniform3f(H.renk, 0.62, 0.6, 0.56); else gl.uniform3f(H.renk, 0.42, 0.33, 0.25);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.halkaSayi);
      }
    }
    gl.bindVertexArray(null);
  }

  /** Bir kare çizer. */
  ciz() {
    if (!this.arazi || !this.yukDoku) return;
    const gl = this.gl;
    const [w, h] = this.boyutla();
    this.kameraHesapla(w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    const holo = this.bicim === 'hologram';
    const zemin = holo ? [0.02, 0.04, 0.07] : this.bicim === 'parsomen' ? [0.16, 0.13, 0.1] : [0.05, 0.06, 0.09];
    gl.clearColor(zemin[0], zemin[1], zemin[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    if (holo) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); } else gl.disable(gl.BLEND);
    this.sahne(0, h);
    gl.disable(gl.BLEND);
  }

  /** Ekrandaki noktanın (CSS piksel) yüzeydeki yeri; boşluğa denk gelirse null. */
  sec(x: number, y: number): [number, number] | null {
    if (!this.arazi || !this.yukDoku) return null;
    const gl = this.gl;
    const [w, h] = this.boyutla();
    if (!this.secFbo || this.secBoyut[0] !== w || this.secBoyut[1] !== h) {
      if (this.secFbo) { gl.deleteFramebuffer(this.secFbo); gl.deleteRenderbuffer(this.secRenk); gl.deleteRenderbuffer(this.secDerin); }
      this.secFbo = gl.createFramebuffer(); this.secRenk = gl.createRenderbuffer(); this.secDerin = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.secRenk); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h);
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.secDerin); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.secFbo);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.secRenk);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.secDerin);
      this.secBoyut = [w, h];
    }
    this.kameraHesapla(w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.secFbo);
    gl.viewport(0, 0, w, h);
    const px = Math.round(x * w / this.tuval.clientWidth), py = Math.round(h - y * h / this.tuval.clientHeight);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(px, py, 1, 1);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const oku = (gecis: 1 | 2) => {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      this.sahne(gecis, h);
      const x = new Uint8Array(4);
      gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, x);
      return x;
    };
    const b = oku(1);
    const ince = this.bolge && b[0] + b[1] + b[2] + b[3] ? oku(2) : null;
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (b[0] + b[1] + b[2] + b[3] === 0) return null;
    const kalan = (i: number) => ince ? ((ince[i] << 8) | ince[i + 1]) / 65535 : 0;
    return [(((b[0] << 8) | b[1]) + kalan(0)) / 65535, (((b[2] << 8) | b[3]) + kalan(2)) / 65535];
  }

  /** Kamerayı bütün dünyayı gösterecek uzaklığa getirir. */
  sigdir() {
    const k = this.kamera;
    k.uzaklik = this.boyut() * (this.gorunus === 'duz' ? 2.6 : 2.4);
    k.egim = this.gorunus === 'duz' ? 0 : k.egim;
    if (this.gorunus === 'duz' || this.arazi?.sekil.tur === 'disk') { k.u = 0.5; k.v = 0.5; }
  }

  birak() { const x = this.gl.getExtension('WEBGL_lose_context'); x?.loseContext(); }
}
