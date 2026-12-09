// Süreli yazma turu ve ortam sesi (K46, §5.10). Tur 15, 25 ya da 45 dakikadır; yazma ekranının üst satırında kalan
// süre görünür. Tur bitince kısa bir satır kaç dakika yazıldığını ve turun başladığı sahnede kaç kelime eklendiğini
// söyler; puan, hedef ya da seri yoktur (yazma hedefi K29'da alınmadı). Tur sahne değişince sürer; program
// kapanınca biter. Hiçbir şey eşitlenmez.
import { useEffect, useRef, useState } from 'preact/hooks';
import { ORTAM_SESLERI, ortamSesi, type OrtamSesi } from './ortam-sesi';

export const TUR_SURELERI = [15, 25, 45] as const;
interface Tur { bitis: number; dakika: number; sahne: string; kelime: number | null }
interface Biten { dakika: number; eklenen: number | null }
let tur: Tur | null = null;
let biten: Biten | null = null;
const dinleyiciler = new Set<() => void>();
const haber = () => dinleyiciler.forEach((f) => f());

/** Turu başlatır; `kelime` turun başladığı sahnenin o anki kelime sayısıdır. */
export function turBaslat(dakika: number, sahne: string, kelime: number | null) {
  tur = { bitis: Date.now() + dakika * 60_000, dakika, sahne, kelime }; biten = null; haber();
}
export function turDurdur() { tur = null; haber(); }

function useAbone() {
  const [, setN] = useState(0);
  useEffect(() => { const f = () => setN((n) => n + 1); dinleyiciler.add(f); return () => { dinleyiciler.delete(f); }; }, []);
}

const sure = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/** Üst satırdaki tur göstergesi: kalan süre ve Durdur; tur bitince sonuç satırı. */
export function TurGostergesi({ sahne, kelime }: { sahne: string; kelime: number | null }) {
  useAbone();
  const [simdi, setSimdi] = useState(Date.now());
  const durumRef = useRef({ sahne, kelime });
  durumRef.current = { sahne, kelime };
  useEffect(() => {
    if (!tur) return;
    setSimdi(Date.now());
    const t = setInterval(() => {
      const n = Date.now(); setSimdi(n);
      if (tur && n >= tur.bitis) {
        const d = durumRef.current;
        const eklenen = tur.sahne === d.sahne && tur.kelime !== null && d.kelime !== null ? d.kelime - tur.kelime : null;
        biten = { dakika: tur.dakika, eklenen }; tur = null; haber();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [tur]);
  if (tur) return (
    <span class="tur-gostergesi" role="timer" aria-label="Süreli yazma turunda kalan süre">
      ⏱ {sure(Math.min(tur.dakika * 60_000, tur.bitis - simdi))}
      <button class="dugme kucuk sade" onClick={turDurdur}>Durdur</button>
    </span>
  );
  if (biten) return (
    <span class="tur-gostergesi bitti" role="status">
      Tur bitti: {biten.dakika} dakika{biten.eklenen !== null && biten.eklenen !== 0 ? `, bu sahnede ${biten.eklenen > 0 ? '+' : '−'}${Math.abs(biten.eklenen).toLocaleString('tr-TR')} kelime` : ''}
      <button class="dugme kucuk sade" aria-label="Kapat" onClick={() => { biten = null; haber(); }}>✕</button>
    </span>
  );
  return null;
}

/** "Görünüm ▾" menüsündeki süreli yazma ve ortam sesi öğeleri. */
export function TurMenusu({ sahne, kelime }: { sahne: string; kelime: number | null }) {
  useAbone();
  const [ses, setSes] = useState<OrtamSesi | null>(ortamSesi.calan);
  const [duzey, setDuzey] = useState(ortamSesi.duzey());
  const sec = (s: OrtamSesi | null) => { ortamSesi.cal(s); setSes(s); };
  return (
    <>
      <div class="menu-baslik">Süreli yazma</div>
      {tur
        ? <button class="menu-ogesi" onClick={turDurdur}>Turu durdur</button>
        : <div class="menu-satiri">{TUR_SURELERI.map((d) => <button key={d} class="menu-ogesi kisa" title={`${d} dakikalık yazma turu başlar`} onClick={() => turBaslat(d, sahne, kelime)}>{d} dk</button>)}</div>}
      <div class="menu-baslik">Ortam sesi</div>
      <div class="menu-satiri" onClick={(e) => e.stopPropagation()}>
        <button class="menu-ogesi kisa" aria-pressed={ses === null} onClick={() => sec(null)}>{ses === null ? '✓ ' : ''}Kapalı</button>
        {ORTAM_SESLERI.map((s) => <button key={s.kod} class="menu-ogesi kisa" aria-pressed={ses === s.kod} onClick={() => sec(s.kod)}>{ses === s.kod ? '✓ ' : ''}{s.ad}</button>)}
      </div>
      {ses && <label class="menu-satiri ses-duzeyi" onClick={(e) => e.stopPropagation()}>Ses
        <input type="range" min={0.05} max={1} step={0.05} value={duzey} aria-label="Ortam sesinin düzeyi" onInput={(e) => { const v = Number(e.currentTarget.value); setDuzey(v); ortamSesi.duzeyAyarla(v); }} />
      </label>}
    </>
  );
}

// Yazma ekranından çıkınca ortam sesi durur (başka sayfada kapatacak düğme yoktur).
if (typeof addEventListener === 'function') addEventListener('hashchange', () => { if (!/\/yaz(\/|$)/.test(location.hash)) ortamSesi.durdur(); });
