// Elle çizilen alfabe (K46, §15-4): harf kutuları, kalemle ya da fareyle çizim, deneme yazısı ve yazı tipi indirme.
import { useRef, useState } from 'preact/hooks';
import { kalemIsaretle, parmakCizimiEngelliMi } from './kalem-durumu';
import type { Istemci } from '../veri/istemci';
import { KALINLIK, KARE, TABAN, TURK_ALFABESI, harfAnahtari, harfGecerli, yataySinir, yaziyaCevir, type Alfabe, type AlfabeIsareti, type Nokta } from '../alan/alfabe';
import { yaziTipiUret } from '../alan/yazi-tipi';
import { katla } from '../alan/turkce';
import { indir } from './Cikti';
import { geriAlinabilir } from './onay';

const hataYaz = (e: unknown) => (e as Error).message;
const YAN = 50, BOSLUK = 320;
const yol = (c: Nokta[]) => (c.length === 1 ? `M${c[0][0]},${c[0][1]} l0.1,0` : `M${c.map((n) => n.join(',')).join(' L')}`);

function IsaretCizgileri({ cizgiler, kalinlik }: { cizgiler: Nokta[][]; kalinlik: number }) {
  return <g fill="none" stroke="currentColor" stroke-width={kalinlik} stroke-linecap="round" stroke-linejoin="round">{cizgiler.map((c, i) => <path key={i} d={yol(c)} />)}</g>;
}

/** Bir yazıyı alfabenin işaretleriyle gösterir; işareti çizilmemiş harf soluk olarak kendi harfiyle kalır. */
export function AlfabeYazisi({ metin, alfabe, boy = 28, etiket }: { metin: string; alfabe: Alfabe; boy?: number; etiket?: string }) {
  let x = 0;
  const parcalar = yaziyaCevir(metin, alfabe).map((p, i) => {
    if ('isaret' in p) {
      const s = yataySinir(p.isaret, alfabe.kalinlik);
      if (!s) { x += BOSLUK; return null; }
      const g = <g key={i} transform={`translate(${x - s[0] + YAN},0)`}><IsaretCizgileri cizgiler={p.isaret.cizgiler} kalinlik={alfabe.kalinlik} /></g>;
      x += s[1] - s[0] + 2 * YAN;
      return g;
    }
    if (/\s/.test(p.harf)) { x += BOSLUK; return null; }
    const t = <text key={i} x={x + 280} y={TABAN} font-size={700} text-anchor="middle" class="alfabe-eksik">{p.harf}</text>;
    x += 560;
    return t;
  });
  const en = Math.max(x, 1);
  return (
    <svg class="alfabe-yazisi" role="img" aria-label={etiket ?? `${metin}, alfabeyle`} viewBox={`0 0 ${en} ${KARE}`} height={boy} width={(boy * en) / KARE}>
      {parcalar}
    </svg>
  );
}

/** Çizim karesi: işaretçi (kalem, parmak, fare) basılıyken çizgi çizilir. */
function CizimKaresi({ cizgiler, setCizgiler, kalinlik, harf }: { cizgiler: Nokta[][]; setCizgiler: (l: Nokta[][]) => void; kalinlik: number; harf: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [canli, setCanli] = useState<Nokta[] | null>(null);
  const canliRef = useRef<Nokta[] | null>(null);
  const nokta = (e: PointerEvent): Nokta => {
    const r = ref.current!.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * KARE), Math.round(((e.clientY - r.top) / r.height) * KARE)];
  };
  const bitir = () => {
    const c = canliRef.current;
    canliRef.current = null; setCanli(null);
    if (c?.length) setCizgiler([...cizgiler, c]);
  };
  return (
    <svg ref={ref} class="alfabe-karesi" viewBox={`0 0 ${KARE} ${KARE}`} role="img" aria-label={`“${harf}” işaretinin çizim alanı`}
      onPointerDown={(e) => { if (e.pointerType === 'pen') kalemIsaretle(); if (parmakCizimiEngelliMi(e)) return; e.preventDefault(); (e.currentTarget as Element).setPointerCapture(e.pointerId); canliRef.current = [nokta(e)]; setCanli(canliRef.current); }}
      onPointerMove={(e) => {
        const c = canliRef.current;
        if (!c) return;
        const n = nokta(e), o = c[c.length - 1];
        if (Math.hypot(n[0] - o[0], n[1] - o[1]) < 6) return;
        canliRef.current = [...c, n]; setCanli(canliRef.current);
      }}
      onPointerUp={bitir} onPointerCancel={bitir}>
      <line class="alfabe-kilavuz" x1={0} x2={KARE} y1={TABAN} y2={TABAN} />
      <line class="alfabe-kilavuz ince" x1={0} x2={KARE} y1={300} y2={300} />
      <line class="alfabe-kilavuz ince" x1={0} x2={KARE} y1={100} y2={100} />
      <text class="alfabe-silik-harf" x={KARE / 2} y={TABAN} font-size={720} text-anchor="middle">{harf}</text>
      <IsaretCizgileri cizgiler={canli ? [...cizgiler, canli] : cizgiler} kalinlik={kalinlik} />
    </svg>
  );
}

export function AlfabeBolumu({ istemci, evren, dil, dilAdi, alfabe, ornek }: { istemci: Istemci; evren: string; dil: string; dilAdi: string; alfabe: Alfabe; ornek: string }) {
  const [secili, setSecili] = useState<string | null>(null);
  const [cizgiler, setCizgiler] = useState<Nokta[][]>([]);
  const [yeni, setYeni] = useState('');
  const [deneme, setDeneme] = useState(ornek);
  const [hata, setHata] = useState<string | null>(null);
  const [kalinlik, setKalinlik] = useState<number | null>(null);
  const k = kalinlik ?? alfabe.kalinlik;
  const harita = new Map(alfabe.isaretler.map((x) => [x.harf, x]));
  const harfler = [...TURK_ALFABESI, ...alfabe.isaretler.map((x) => x.harf).filter((h) => !TURK_ALFABESI.includes(h))];
  const yaz = (g: { harf?: string; cizgiler?: Nokta[][]; kalinlik?: number }) =>
    istemci.iste('alfabeYaz', { evren, dil, ...g }).then(() => { setHata(null); return true; }, (x) => { setHata(hataYaz(x)); return false; });
  const ac = (h: string) => { setSecili(h); setCizgiler(harita.get(h)?.cizgiler ?? []); };
  const kaydet = () => {
    if (!secili) return;
    const eski = harita.get(secili)?.cizgiler ?? [];
    const harf = secili;
    if (!cizgiler.length && eski.length) {
      void geriAlinabilir(`“${harf}” işareti silindi.`, () => yaz({ harf, cizgiler: [] }).then((ok) => { if (ok) setSecili(null); return ok; }), () => yaz({ harf, cizgiler: eski }));
      return;
    }
    void yaz({ harf, cizgiler }).then((ok) => ok && setSecili(null));
  };
  const yaziTipi = () => {
    try {
      const veri = yaziTipiUret(dilAdi, { ...alfabe, kalinlik: k });
      indir(`${katla(dilAdi).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'alfabe'}.ttf`, veri, 'font/ttf');
    } catch (x) { setHata(hataYaz(x)); }
  };
  const cizili = alfabe.isaretler.length;
  return (
    <section class="alfabe-bolumu" aria-label="Alfabe">
      <h3>Alfabe</h3>
      <p class="soluk kucuk">Her harf için kendi işaretinizi kalemle, parmakla ya da fareyle çizin. Sözlükteki sözcükler harf harf bu işaretlerle de gösterilir; harfin büyüğü ve küçüğü aynı işareti kullanır. Alfabe, bilgisayara kurulabilen bir yazı tipi olarak da indirilir.</p>
      {hata && <p class="hata kucuk">{hata}</p>}
      <div class="alfabe-harfleri" role="group" aria-label="Harfler">
        {harfler.map((h) => {
          const x = harita.get(h);
          return (
            <button key={h} class={`alfabe-harfi ${x ? 'cizili' : ''} ${secili === h ? 'secili' : ''}`} aria-pressed={secili === h} aria-label={`${h}${x ? ', çizildi' : ', çizilmedi'}`} onClick={() => ac(h)}>
              <span class="alfabe-harf-adi">{h}</span>
              {x ? <svg viewBox={`0 0 ${KARE} ${KARE}`} aria-hidden="true"><IsaretCizgileri cizgiler={x.cizgiler} kalinlik={k} /></svg> : <span class="alfabe-bos" aria-hidden="true" />}
            </button>
          );
        })}
        <form class="alfabe-yeni" onSubmit={(e) => { e.preventDefault(); const h = harfAnahtari(yeni.trim()); if (harfGecerli(h)) { ac(h); setYeni(''); } else setHata('Tek bir harf ya da işaret yazın.'); }}>
          <input class="girdi" aria-label="Eklenecek işaret" placeholder="q, x, 1, ?" maxLength={2} value={yeni} onInput={(e) => setYeni((e.target as HTMLInputElement).value)} />
          <button class="dugme kucuk" type="submit" disabled={!yeni.trim()}>Başka işaret</button>
        </form>
      </div>

      {secili && (
        <div class="alfabe-cizim kart" role="region" aria-label={`“${secili}” işaretini çiz`}>
          <CizimKaresi cizgiler={cizgiler} setCizgiler={setCizgiler} kalinlik={k} harf={secili} />
          <div class="alfabe-cizim-yan">
            <strong>“{secili}” işareti</strong>
            <span class="soluk kucuk">Kalın çizgi harfin tabanıdır; altına kuyruk inebilir. {cizgiler.length} çizgi.</span>
            <div class="satir">
              <button class="dugme kucuk" disabled={!cizgiler.length} onClick={() => setCizgiler(cizgiler.slice(0, -1))}>Son çizgiyi geri al</button>
              <button class="dugme kucuk" disabled={!cizgiler.length} onClick={() => setCizgiler([])}>Temizle</button>
            </div>
            <div class="satir">
              <button class="dugme ana" onClick={kaydet} disabled={!cizgiler.length && !harita.has(secili)}>{!cizgiler.length && harita.has(secili) ? 'İşareti sil' : 'Kaydet'}</button>
              <button class="dugme sade" onClick={() => setSecili(null)}>Vazgeç</button>
            </div>
          </div>
        </div>
      )}

      <div class="satir alfabe-ayar">
        <label class="satir kucuk"><span class="soluk">Çizgi kalınlığı</span>
          <input type="range" min={KALINLIK.enAz} max={KALINLIK.enCok} step={5} value={k} aria-label="Çizgi kalınlığı"
            onInput={(e) => setKalinlik(Number((e.target as HTMLInputElement).value))}
            onChange={(e) => { const v = Number((e.target as HTMLInputElement).value); void yaz({ kalinlik: v }).then(() => setKalinlik(null)); }} /></label>
        <span class="bosluk" />
        <span class="soluk kucuk">{cizili} işaret çizildi</span>
        <button class="dugme kucuk" disabled={!cizili} onClick={yaziTipi}>Yazı tipini indir (.ttf)</button>
      </div>
      {cizili > 0 && (
        <div class="alfabe-deneme">
          <input class="girdi" lang="tr" aria-label="Deneme yazısı" value={deneme} onInput={(e) => setDeneme((e.target as HTMLInputElement).value)} />
          <AlfabeYazisi metin={deneme} alfabe={{ ...alfabe, kalinlik: k }} boy={44} etiket="Deneme yazısı, alfabeyle" />
        </div>
      )}
    </section>
  );
}

export const alfabeVar = (a: Alfabe | undefined): a is Alfabe => !!a && a.isaretler.some((x: AlfabeIsareti) => x.cizgiler.length);
