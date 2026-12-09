// Cihaz önizlemesi (K46, §10.11): eserin çıktısı e-kitap okuyucu, telefon ve tablet ekranında (akan metin, ekrana
// göre sayfalanır), karşılıklı iki sayfa ve baskı provası olarak (PDF'in kendi sayfaları, PDF'le birebir) sayfa
// sayfa okunur. Önizleme hiçbir şey kaydetmez; çıktı seçimini ve kitap görünümünü olduğu gibi kullanır.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import type { IzOgesi, PdfIzi, YaziTipiAdi, YaziTipleri } from '../alan/pdf';

type Cihaz = 'okuyucu' | 'telefon' | 'tablet' | 'iki' | 'prova';
const CIHAZLAR: [Cihaz, string][] = [['okuyucu', 'E-kitap okuyucu'], ['telefon', 'Telefon'], ['tablet', 'Tablet'], ['iki', 'Karşılıklı iki sayfa'], ['prova', 'Baskı provası']];
/** Akan metin cihazları: ekranın mantıksal boyu (CSS pikseli), yazı boyu, kenar boşluğu. */
const EKRAN: Record<'okuyucu' | 'telefon' | 'tablet', { en: number; boy: number; yazi: number; kenar: number; sinif: string }> = {
  okuyucu: { en: 600, boy: 800, yazi: 19, kenar: 36, sinif: 'eink' },
  telefon: { en: 390, boy: 800, yazi: 17, kenar: 22, sinif: 'telefon' },
  tablet: { en: 800, boy: 1180, yazi: 20, kenar: 60, sinif: 'tablet' },
};
/** Çerçevenin (cihaz kenarı) yatay ve dikey payı, piksel; stil.css ile aynı. */
const CERCEVE = { okuyucu: [52, 80], telefon: [24, 24], tablet: [44, 44] } as const;
const anahtar = 'dunya-atlasi:cihaz-onizlemesi';
const cm = (pt: number) => (Math.round(pt / 72 * 25.4) / 10).toLocaleString('tr-TR');
const ilkCihaz = (): Cihaz => { try { const v = localStorage.getItem(anahtar); return CIHAZLAR.some(([k]) => k === v) ? v as Cihaz : 'okuyucu'; } catch { return 'okuyucu'; } };

export function CihazOnizlemesi({ istemci, evren, eser, sahneBasliklari, sahneler, kapat }: {
  istemci: Istemci; evren: string; eser: string; sahneBasliklari: boolean; sahneler?: string[]; kapat: () => void;
}) {
  const [cihaz, setCihazDurumu] = useState<Cihaz>(ilkCihaz);
  const setCihaz = (c: Cihaz) => { if (c === cihaz) return; setCihazDurumu(c); setSayfa(0); setToplam(0); try { localStorage.setItem(anahtar, c); } catch { /* yok */ } };
  const [sayfa, setSayfa] = useState(0);
  const [toplam, setToplam] = useState(0);
  const [html, setHtml] = useState<string | null>(null);
  const [iz, setIz] = useState<PdfIzi | null>(null);
  const [kenarlar, setKenarlar] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const akan = cihaz === 'okuyucu' || cihaz === 'telefon' || cihaz === 'tablet';

  useEffect(() => {
    if (!akan || html !== null) return;
    istemci.iste('eserBaskiSayfasi', { evren, eser, sahneBasliklari, sahneler }).then((r) => setHtml(r.html), (e) => setHata((e as Error).message));
  }, [akan]);
  useEffect(() => {
    if (akan || iz) return;
    (async () => {
      const r = await istemci.iste('eserKitabi', { evren, eser, sahneBasliklari, sahneler });
      const [{ pdfIzi, pdfdeOlmayanlar }, m] = await Promise.all([import('../alan/pdf'), import('./yazi-tipleri')]);
      let yt = await m.kitapYaziTipleri();
      if (pdfdeOlmayanlar(r.kitap, yt).length) yt = { ...yt, yedek: await m.yedekYaziTipleri() };
      await yaziTipleriniYukle(yt);
      setIz(await pdfIzi(r.kitap, yt));
    })().catch((e) => setHata((e as Error).message));
  }, [akan]);
  useEffect(() => { if (!akan && iz) setToplam(iz.sayfalar.length); }, [cihaz, iz]);

  // İki sayfada ilk sayfa tek başına sağda durur (kitabın ilk sağ sayfası); sonra çift sol, tek sağ.
  const adim = cihaz === 'iki' ? (sayfa === 0 ? 1 : 2) : 1;
  const durum = useRef({ cihaz, toplam }); durum.current = { cihaz, toplam };
  const sonraki = () => setSayfa((s) => { const { cihaz: c, toplam: t } = durum.current; const n = c === 'iki' ? (s === 0 ? 1 : s + 2) : s + 1; return n < t ? n : s; });
  const onceki = () => setSayfa((s) => (durum.current.cihaz === 'iki' ? (s <= 1 ? 0 : s - 2) : Math.max(0, s - 1)));
  const kapatRef = useRef(kapat); kapatRef.current = kapat;
  useLayoutEffect(() => {
    const tus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') kapatRef.current();
      else if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); sonraki(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); onceki(); }
    };
    window.addEventListener('keydown', tus);
    return () => window.removeEventListener('keydown', tus);
  }, []);

  const gosterilen = cihaz === 'iki' ? (sayfa === 0 ? '1' : `${sayfa + 1}–${Math.min(toplam, sayfa + adim)}`) : String(sayfa + 1);
  return (
    <div class="perde cihaz-onizlemesi" role="dialog" aria-modal="true" aria-label="Cihazda önizleme">
      <div class="cihaz-ust">
        <div class="secenekler" role="group" aria-label="Cihaz">
          {CIHAZLAR.map(([k, ad]) => <button key={k} type="button" class={cihaz === k ? 'dugme kucuk ana' : 'dugme kucuk'} aria-pressed={cihaz === k} onClick={() => setCihaz(k)}>{ad}</button>)}
        </div>
        {cihaz === 'prova' && <label class="kucuk satir"><input type="checkbox" checked={kenarlar} onChange={(e) => setKenarlar((e.target as HTMLInputElement).checked)} /> Kenar boşluklarını göster</label>}
        <span class="bosluk" />
        <button type="button" class="dugme kucuk" onClick={kapat}>Kapat</button>
      </div>
      <div class="cihaz-sahne">
        <button type="button" class="dugme sade cihaz-ok" aria-label="Önceki sayfa" disabled={sayfa === 0} onClick={onceki}>‹</button>
        {hata ? <p class="hata">{hata}</p>
          : akan ? (html === null ? <p class="soluk">Hazırlanıyor…</p> : <AkanEkran key={cihaz} html={html} cihaz={cihaz} sayfa={sayfa} toplamBildir={setToplam} />)
          : !iz ? <p class="soluk">Sayfalar diziliyor…</p>
          : <div class={cihaz === 'iki' ? 'cihaz-kitap iki' : 'cihaz-kitap'}>
              {cihaz === 'iki' && sayfa === 0 && <div class="kitap-sayfasi bos" style={{ aspectRatio: `${iz.gen} / ${iz.yuk}` }} />}
              <SayfaTuvali iz={iz} no={sayfa} kenarlar={kenarlar} />
              {cihaz === 'iki' && sayfa > 0 && (sayfa + 1 < iz.sayfalar.length ? <SayfaTuvali iz={iz} no={sayfa + 1} kenarlar={false} /> : <div class="kitap-sayfasi bos" style={{ aspectRatio: `${iz.gen} / ${iz.yuk}` }} />)}
            </div>}
        <button type="button" class="dugme sade cihaz-ok" aria-label="Sonraki sayfa" disabled={!toplam || sayfa + adim >= toplam} onClick={sonraki}>›</button>
      </div>
      <p class="cihaz-alt kucuk" aria-live="polite">
        {toplam ? `Sayfa ${gosterilen} / ${toplam}` : ''}
        {!akan && iz && <span class="soluk"> · {cm(iz.gen)} × {cm(iz.yuk)} cm, PDF'nin kendi sayfaları</span>}
        {akan && <span class="soluk"> · Okuyucunun yazı tipi ve boyutu kişiye göre değişir; sayfa sayısı yaklaşıktır.</span>}
      </p>
    </div>
  );
}

/** Akan metin: baskı sayfasının HTML'i cihaz ekranı boyunda sütunlara bölünür; her sütun bir sayfadır. */
function AkanEkran({ html, cihaz, sayfa, toplamBildir }: { html: string; cihaz: 'okuyucu' | 'telefon' | 'tablet'; sayfa: number; toplamBildir: (n: number) => void }) {
  const e = EKRAN[cihaz];
  const cerceve = useRef<HTMLIFrameElement>(null);
  const kap = useRef<HTMLDivElement>(null);
  const [olcek, setOlcek] = useState(1);
  const ic = e.boy - 2 * e.kenar;
  const stil = `<style>
html { margin: 0; height: ${e.boy}px; overflow: hidden; }
body { margin: 0; overflow: visible; }
body { box-sizing: border-box; padding: ${e.kenar}px ${e.kenar}px; column-width: ${e.en - 2 * e.kenar}px; column-gap: ${2 * e.kenar}px; column-fill: auto; height: ${e.boy}px;
  font-size: ${e.yazi}px; line-height: 1.5; ${cihaz === 'okuyucu' ? 'background: #ecebe6; color: #1f1f1f;' : 'background: #fff; color: #1a1a1a;'} }
section.bolum, .kapak-gorseli, .bolum-gorseli { break-before: column; }
.kapak, .kapak-gorseli { height: ${ic}px; break-after: column; }
div.baslik-ayri { break-after: column; }
img { max-width: 100%; max-height: ${ic}px; ${cihaz === 'okuyucu' ? 'filter: grayscale(1) contrast(1.05);' : ''} }
h2 { font-size: 1.35em; }
</style>`;
  const belge = html.replace('</head>', `${stil}</head>`);
  const yerlestir = () => {
    const d = cerceve.current?.contentDocument;
    // Çerçeve önce boş bir belgeyle açılır; ölçü yalnız asıl belge yüklenince alınır.
    if (!d?.body || d.location.href !== 'about:srcdoc' || d.readyState !== 'complete') return;
    // Sütunlar gövdenin yanına taşar; her sütun (ve aradaki boşluk) bir ekran genişliğidir, gövde sola kaydırılır.
    toplamBildir(Math.max(1, Math.round(d.body.scrollWidth / e.en)));
    d.body.style.transform = `translateX(${-sayfa * e.en}px)`;
  };
  useEffect(yerlestir, [sayfa]);
  useLayoutEffect(() => {
    const k = kap.current;
    if (!k) return;
    const boyut = () => setOlcek(Math.min(1, (k.clientHeight - CERCEVE[cihaz][1]) / e.boy, (k.clientWidth - CERCEVE[cihaz][0]) / e.en));
    boyut();
    const g = new ResizeObserver(boyut); g.observe(k);
    return () => g.disconnect();
  }, [cihaz]);
  return (
    <div ref={kap} class="cihaz-kap">
      <div class={`cihaz-cercevesi ${e.sinif}`} style={{ width: `${e.en * olcek}px`, height: `${e.boy * olcek}px` }}>
        <iframe ref={cerceve} title="Cihaz ekranı" sandbox="allow-same-origin" srcDoc={belge} onLoad={() => { yerlestir(); void cerceve.current?.contentDocument?.fonts.ready.then(yerlestir); requestAnimationFrame(yerlestir); }}
          style={{ width: `${e.en}px`, height: `${e.boy}px`, transform: `scale(${olcek})`, transformOrigin: '0 0' }} />
      </div>
    </div>
  );
}

const AILE: Record<YaziTipiAdi, string> = { duz: 'DA-duz', egik: 'DA-egik', kalin: 'DA-kalin', kalinEgik: 'DA-kalinEgik', yDuz: 'DA-yDuz', yEgik: 'DA-yEgik', yKalin: 'DA-yKalin', yKalinEgik: 'DA-yKalinEgik' };
const yuklenen = new Set<string>();
/** PDF'e gömülen yazı tiplerini sayfaya tanıtır; tuval aynı harf biçimleriyle çizer. */
async function yaziTipleriniYukle(yt: YaziTipleri) {
  const l: [YaziTipiAdi, Uint8Array][] = [['duz', yt.duz], ['egik', yt.egik], ['kalin', yt.kalin], ['kalinEgik', yt.kalinEgik]];
  if (yt.yedek) l.push(['yDuz', yt.yedek.duz], ['yEgik', yt.yedek.egik], ['yKalin', yt.yedek.kalin], ['yKalinEgik', yt.yedek.kalinEgik]);
  await Promise.all(l.filter(([a]) => !yuklenen.has(a)).map(async ([a, v]) => {
    const f = new FontFace(AILE[a], v.slice().buffer as ArrayBuffer);
    await f.load(); document.fonts.add(f); yuklenen.add(a);
  }));
}

/** Baskı provası: PDF sayfasına çizilenler aynı yerlerine, aynı yazı tipiyle tuvale çizilir. */
function SayfaTuvali({ iz, no, kenarlar }: { iz: PdfIzi; no: number; kenarlar: boolean }) {
  const tuval = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const t = tuval.current;
    if (!t) return;
    const olcek = (t.clientHeight || 700) / iz.yuk * (window.devicePixelRatio || 1);
    t.width = Math.round(iz.gen * olcek); t.height = Math.round(iz.yuk * olcek);
    const c = t.getContext('2d')!;
    c.setTransform(olcek, 0, 0, olcek, 0, 0);
    c.fillStyle = '#fff'; c.fillRect(0, 0, iz.gen, iz.yuk);
    c.fillStyle = c.strokeStyle = '#1a1a1a';
    let bitti = false;
    const resimler = iz.sayfalar[no]?.filter((o): o is Extract<IzOgesi, { tur: 'gorsel' }> => o.tur === 'gorsel') ?? [];
    for (const o of iz.sayfalar[no] ?? []) {
      if (o.tur === 'yazi') { c.font = `${o.boy}px "${AILE[o.yt]}"`; c.fillText(o.metin, o.x, iz.yuk - o.y); }
      else if (o.tur === 'cizgi') { c.lineWidth = o.kalinlik; c.beginPath(); c.moveTo(o.x1, iz.yuk - o.y1); c.lineTo(o.x2, iz.yuk - o.y2); c.stroke(); }
      else if (o.tur === 'yol') { c.save(); c.translate(o.x, iz.yuk - o.y); c.scale(o.olcek, o.olcek); c.fill(new Path2D(o.yol)); c.restore(); }
    }
    // Görseller çözülünce çizilir (yazının altında kalmaz: görsel sayfasında yazı yoktur).
    for (const o of resimler) {
      const g = iz.gorseller[o.gorsel];
      if (!g) continue;
      const url = URL.createObjectURL(new Blob([g.veri.slice()], { type: g.tur }));
      const r = new Image();
      r.onload = () => { if (!bitti) c.drawImage(r, o.x, iz.yuk - o.y - o.yuk, o.gen, o.yuk); URL.revokeObjectURL(url); };
      r.onerror = () => URL.revokeObjectURL(url);
      r.src = url;
    }
    if (kenarlar) {
      const { ust, alt, yan } = iz.kenar;
      c.save(); c.setLineDash([4, 3]); c.lineWidth = 0.5; c.strokeStyle = '#c0392b';
      c.strokeRect(yan, ust, iz.gen - 2 * yan, iz.yuk - ust - alt); c.restore();
    }
    return () => { bitti = true; };
  }, [iz, no, kenarlar]);
  return <canvas ref={tuval} class="kitap-sayfasi" style={{ aspectRatio: `${iz.gen} / ${iz.yuk}` }} role="img" aria-label={`Baskı sayfası ${no + 1}`} />;
}
