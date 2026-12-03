// Evreni inceleme görünümleri (§7): soy ağacı, filtreli ağ ve durum geçmişi. Hepsi aynı ilişki ve durum
// kayıtlarını gösterir; burada değiştirilen bir şey yoktur, düzenleme kaydın sayfasında yapılır.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import type { AgDugumu, AgKenari, AgSonucu, BagZinciri, BolumMatrisi, DurumGecmisi, DurumSatiri, EtkiRaporu, KurguHatlari, NedenSonucAgi, SoyAgaci } from '../veri/api';
import { BAG_TURLERI, ILISKI_TURLERI, bagTuru, iliskiTuruBul, rolAdi, type BagTuru } from '../alan/iliski-turleri';
import { TURLER, turBul, grupSinifi } from '../alan/turler';
import { anaTakvim, eksenYili, tarihAciklamasi, yilYazisi, type EvrenTarihi, type TakvimYa } from '../alan/tarih';
import { KararRozeti } from './ortak';
import { KayitSec } from './KayitBolumleri';
import { useTakvim } from './Takvim';
import { aralikYazi } from './Anlati';
import { git } from './Uygulama';
import { BakisAciklamasi, BakisSecici } from './Bilgiler';
import type { Secim } from './BaglantiSecici';
import { indir } from './Cikti';
import { katla } from '../alan/turkce';
import { bagYayi, halkaYerlesimi, kuvvetYerlesimi, soyYerlesimi, SOY_BOY, SOY_EN, type Nokta } from './yerlesim';

const hataYaz = (e: unknown) => (e as Error).message;
const kisalt = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

function useYenile(istemci: Istemci, evren: string) {
  const [n, setN] = useState(0);
  useEffect(() => istemci.dinle((d) => { if (d.evren === evren) setN((x) => x + 1); }), [evren]);
  return n;
}

function useKayitAdi(istemci: Istemci, evren: string, kod: string | null) {
  const [ad, setAd] = useState<string | null>(null);
  useEffect(() => {
    setAd(null);
    if (kod) istemci.iste('kayit', { evren, kod }).then((k) => setAd(k.ad), () => setAd(null));
  }, [evren, kod]);
  return ad;
}

/** "Şu tarihteki hâli" girdisi: yazınca değil, Enter ya da odaktan çıkınca uygulanır. */
function AnGirdisi({ an, setAn, ipucu = 'Bütün zamanlar' }: { an: string; setAn: (v: string) => void; ipucu?: string }) {
  const [yerel, setYerel] = useState(an);
  useEffect(() => setYerel(an), [an]);
  return (
    <label class="satir kucuk"><span class="soluk">Tarih</span>
      <input class="girdi kucuk-girdi" style="width:10em" lang="tr" aria-label="Bu tarihteki hâli" placeholder={ipucu} value={yerel}
        onInput={(e) => setYerel((e.target as HTMLInputElement).value)} onBlur={() => setAn(yerel.trim())}
        onKeyDown={(e) => { if (e.key === 'Enter') setAn(yerel.trim()); }} />
    </label>
  );
}

function Yakinlastir({ olcek, setOlcek }: { olcek: number; setOlcek: (n: number) => void }) {
  return (
    <span class="satir">
      <button class="dugme sade kucuk" aria-label="Uzaklaştır" onClick={() => setOlcek(Math.max(0.3, olcek / 1.25))}>−</button>
      <span class="soluk kucuk">{Math.round(olcek * 100)}%</span>
      <button class="dugme sade kucuk" aria-label="Yakınlaştır" onClick={() => setOlcek(Math.min(3, olcek * 1.25))}>+</button>
    </span>
  );
}

// ---------- Soy ağacı ----------
const soyCizgiSinifi = (k: AgKenari) => `soy-cizgi ${k.rol ? 'rol-' + k.rol : ''} ${k.gecerlilik === 'belirsiz' ? 'belirsiz' : ''} ${k.inanc ? 'inanc' : ''} karar-${k.karar}`;

export function SoyAgaciGorunumu({ istemci, evren, odak }: { istemci: Istemci; evren: string; odak: string | null }) {
  const n = useYenile(istemci, evren);
  const [an, setAn] = useState('');
  const [bakis, setBakis] = useState<Secim | null>(null);
  const [t, setT] = useState<SoyAgaci | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [kapali, setKapali] = useState<Set<string>>(new Set());
  const [secili, setSecili] = useState<string | null>(null);
  const [olcek, setOlcek] = useState(1);
  // Kişiler arası bağlar katmanı (K29): açılıp kapanır; hangi bağ türlerinin görüneceği seçilir.
  const [kisiGoster, setKisiGoster] = useState(true);
  const [gizliBaglar, setGizliBaglar] = useState<Set<string>>(new Set());
  useEffect(() => { setKapali(new Set()); setSecili(null); }, [odak]);
  useEffect(() => {
    if (!odak) { setT(null); return; }
    istemci.iste('soyAgaci', { evren, odak, an: an || null, bakis: bakis?.kod ?? null }).then((x) => { setT(x); setHata(null); }, (e) => setHata(hataYaz(e)));
  }, [evren, odak, an, bakis?.kod, n]);
  const y = useMemo(() => (t ? soyYerlesimi(t, kapali) : null), [t, kapali]);

  const secim = (
    <div class="satir">
      <span>Kimin ailesi?</span>
      <KayitSec istemci={istemci} evren={evren} secili={t && odak ? { kod: odak, ad: t.dugumler.find((d) => d.kod === odak)?.ad ?? '' } : null}
        sec={(s) => s && git(`/e/${evren}/soy/${s.kod}`)} etiket="Bir kayıt seç" />
      {odak && <AnGirdisi an={an} setAn={setAn} />}
      {odak && <BakisSecici istemci={istemci} evren={evren} bakis={bakis} sec={setBakis} />}
      {y && <Yakinlastir olcek={olcek} setOlcek={setOlcek} />}
    </div>
  );
  const kisiTurleri = t ? [...new Map([...t.kisilerArasi, ...t.disaridakiler.map((x) => x.kenar)].map((k) => [k.tur, k])).values()] : [];
  const katman = kisiTurleri.length > 0 && (
    <div class="satir soy-katman">
      <label class="kucuk"><input type="checkbox" checked={kisiGoster} onChange={(e) => setKisiGoster((e.target as HTMLInputElement).checked)} /> Kişiler arası bağları göster</label>
      {kisiGoster && kisiTurleri.length > 1 && <>
        <span class="soluk kucuk">Hangileri:</span>
        {kisiTurleri.map((k) => (
          <label key={k.tur} class="kucuk"><input type="checkbox" checked={!gizliBaglar.has(k.tur)} onChange={(e) => {
            const x = new Set(gizliBaglar); if ((e.target as HTMLInputElement).checked) x.delete(k.tur); else x.add(k.tur); setGizliBaglar(x);
          }} /> {k.karsilikli ? k.aIcin : `${k.aIcin} / ${k.bIcin.toLocaleLowerCase('tr-TR')}`}</label>
        ))}
      </>}
    </div>
  );
  if (!odak) return <div class="gorunum">{secim}<p class="soluk">Soy ağacı ebeveyn, eş ve kardeş ilişkilerinden çizilir. Bir kayıt seçin.</p></div>;
  if (hata) return <div class="gorunum">{secim}<p class="hata">{hata}</p></div>;
  if (!t || !y) return <div class="gorunum">{secim}<p class="soluk">Açılıyor…</p></div>;

  const ad = new Map(t.dugumler.map((d) => [d.kod, d]));
  const soyIci = new Map(t.soyIci.map((s) => [s.kenar, s]));
  const k = (x: string) => y.konum.get(x)!;
  // Çocuklar ebeveyn çiftine göre toplanır; iki ebeveyn aynı nitelikle bağlıysa çizgi aralarından iner.
  const ebeveynKenarlari = new Map<string, AgKenari[]>();
  for (const e of y.kenarlar) if (e.tur === 'ebeveyn') ebeveynKenarlari.set(e.b, [...(ebeveynKenarlari.get(e.b) ?? []), e]);
  const cizgiler: preact.JSX.Element[] = [];
  // Aynı kuşaktaki her ebeveyn grubunun yatay çizgisi ayrı yükseklikte geçer; böylece gruplar birbirine karışmaz.
  const seritler = new Map<string, number>();
  const serit = (anahtar: string, kusakNo: number) => {
    const k2 = kusakNo + ':' + anahtar;
    if (!seritler.has(k2)) seritler.set(k2, [...seritler.keys()].filter((x) => x.startsWith(kusakNo + ':')).length);
    return seritler.get(k2)! % 7;
  };
  const asagi = (ox: number, oy: number, c: Nokta, e: AgKenari, anahtar: string, grup: string) => {
    const orta = c.y - SOY_BOY / 2 - 14 - serit(grup, y.kusak.get(e.a)!) * 9;
    cizgiler.push(<path key={anahtar} class={soyCizgiSinifi(e)} d={`M${ox},${oy} V${orta} H${c.x} V${c.y - SOY_BOY / 2}`}>
      <title>{`${ad.get(e.a)?.ad} → ${ad.get(e.b)?.ad}: ${e.aIcin.toLocaleLowerCase('tr-TR')}${e.rolAdi ? ` (${e.rolAdi.toLocaleLowerCase('tr-TR')})` : ''}`}</title></path>);
  };
  for (const [cocuk, es] of ebeveynKenarlari) {
    const c = k(cocuk);
    const ustte = es.filter((e) => y.kusak.get(e.a)! < y.kusak.get(cocuk)!);
    if (ustte.length === 2 && ustte[0].rol === ustte[1].rol && y.kusak.get(ustte[0].a) === y.kusak.get(ustte[1].a)) {
      const p1 = k(ustte[0].a), p2 = k(ustte[1].a);
      asagi((p1.x + p2.x) / 2, p1.y, c, ustte[0], cocuk + 'ç', [ustte[0].a, ustte[1].a].sort().join() + ustte[0].rol);
      continue;
    }
    for (const e of es) {
      const p = k(e.a);
      if (y.kusak.get(e.a)! < y.kusak.get(cocuk)!) asagi(p.x, p.y + SOY_BOY / 2, c, e, e.kod, e.a + e.rol);
      else cizgiler.push(<line key={e.kod} class={soyCizgiSinifi(e) + ' ters'} x1={p.x} y1={p.y} x2={c.x} y2={c.y}><title>Kuşak sırası tutmayan ebeveynlik</title></line>);
    }
  }
  for (const e of y.kenarlar) {
    if (e.tur === 'ebeveyn') continue;
    const a = k(e.a), b = k(e.b);
    const [sol, sag] = a.x <= b.x ? [a, b] : [b, a];
    const yanyana = a.y === b.y && sag.x - sol.x <= SOY_EN + 40;
    const si = soyIci.get(e.kod);
    const sinif = `${soyCizgiSinifi(e)} ${e.tur === 'es' ? 'es' : 'kardes'} ${si ? 'soy-ici' : ''}`;
    const baslik = `${ad.get(e.a)?.ad} – ${ad.get(e.b)?.ad}: ${e.aIcin.toLocaleLowerCase('tr-TR')}${e.rolAdi ? ` (${e.rolAdi.toLocaleLowerCase('tr-TR')})` : ''}${si ? `. Soy içi evlilik; ortak ata: ${si.ortakAtalar.map((x) => x.ad).join(', ')}` : ''}${e.gecerlilik === 'belirsiz' ? '. Bu tarihte sürüp sürmediği belirsiz' : ''}`;
    if (e.tur === 'es' && yanyana) cizgiler.push(<line key={e.kod} class={sinif} x1={sol.x + SOY_EN / 2} y1={sol.y} x2={sag.x - SOY_EN / 2} y2={sag.y}><title>{baslik}</title></line>);
    else {
      const ust = Math.min(a.y, b.y) - SOY_BOY / 2;
      cizgiler.push(<path key={e.kod} class={sinif} d={`M${sol.x},${sol.y - SOY_BOY / 2} Q${(sol.x + sag.x) / 2},${ust - 40} ${sag.x},${sag.y - SOY_BOY / 2}`}><title>{baslik}</title></path>);
    }
  }
  // Kişiler arası bağlar: kutunun sol kenarından öbür kutunun sol kenarına, ağacın soluna doğru kıvrılan kesik çizgi.
  const gorunenKisi = kisiGoster ? t.kisilerArasi.filter((e) => !gizliBaglar.has(e.tur) && y.konum.has(e.a) && y.konum.has(e.b)) : [];
  const SOL = gorunenKisi.length ? 110 : 0;
  gorunenKisi.forEach((e, i) => {
    const a = k(e.a), b = k(e.b);
    const x1 = a.x - SOY_EN / 2, x2 = b.x - SOY_EN / 2;
    const cx = Math.min(x1, x2) - 50 - (i % 3) * 18, cy = (a.y + b.y) / 2 + (a.y === b.y ? SOY_BOY : 0);
    const ox = 0.25 * x1 + 0.5 * cx + 0.25 * x2, oy = 0.25 * a.y + 0.5 * cy + 0.25 * b.y;
    const yazi = e.aIcin.toLocaleLowerCase('tr-TR');
    cizgiler.push(<g key={'k' + e.kod} class={`soy-kisiler ${e.gecerlilik === 'belirsiz' ? 'belirsiz' : ''} ${e.inanc ? 'inanc' : ''}`}>
      <path d={`M${x1},${a.y} Q${cx},${cy} ${x2},${b.y}`} marker-end={e.karsilikli ? undefined : 'url(#soy-ok)'} />
      <text x={ox - 4} y={oy + 4} text-anchor="end">{yazi}</text>
      <title>{e.karsilikli ? `${ad.get(e.a)?.ad} – ${ad.get(e.b)?.ad}: ${e.aIcin.toLocaleLowerCase('tr-TR')}` : `${ad.get(e.a)?.ad} → ${e.aIcin.toLocaleLowerCase('tr-TR')} → ${ad.get(e.b)?.ad}`}</title>
    </g>);
  });
  const disarida = kisiGoster ? t.disaridakiler.filter((x) => !gizliBaglar.has(x.kenar.tur)) : [];
  const s = secili ? ad.get(secili) : null;
  return (
    <div class="gorunum">
      {secim}
      {katman}
      <p class="soluk kucuk">Odaktaki kayıt vurgulanır. Bir kayda tıklayarak onu seçebilirsiniz. Seçili kaydı odağa alabilir ya da dalını kapatabilirsiniz. Çizgiler yer yer kesişebilir.</p>
      <BakisAciklamasi bakis={t.bakis} />
      {t.kesildi && <p class="uyari kucuk">Aile çok büyük; yalnızca odağa en yakın {t.dugumler.length} kayıt çizildi.</p>}
      <div class="cizim-alani" role="region" aria-label="Soy ağacı çizimi">
        <svg class="soy-agaci" width={(y.genislik + SOL) * olcek} height={y.yukseklik * olcek} viewBox={`${y.solUst.x - SOL} ${y.solUst.y} ${y.genislik + SOL} ${y.yukseklik}`}>
          <defs><marker id="soy-ok" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="soy-ok" /></marker></defs>
          {cizgiler}
          {[...y.konum].map(([kod, p]) => {
            const d = ad.get(kod)!;
            const g = y.gizli.get(kod);
            return (
              <g key={kod} class={`soy-kutu ${grupSinifi(d.tur)} ${kod === odak ? 'odak' : ''} ${kod === secili ? 'secili' : ''} ${d.inanc ? 'inanc' : ''} karar-${d.karar}`}
                transform={`translate(${p.x - SOY_EN / 2},${p.y - SOY_BOY / 2})`} role="button" tabIndex={0} aria-label={d.ad}
                onClick={() => setSecili(kod)} onKeyDown={(e) => { if (e.key === 'Enter') setSecili(kod); }}>
                <rect width={SOY_EN} height={SOY_BOY} rx={8} />
                <text x={SOY_EN / 2} y={18} text-anchor="middle" class="ad">{kisalt(d.ad, 20)}</text>
                <text x={SOY_EN / 2} y={34} text-anchor="middle" class="tur">{turBul(d.tur).ad}{d.karar === 'fikir' ? ' · fikir' : ''}</text>
                {g ? <text x={SOY_EN - 6} y={12} text-anchor="end" class="gizli">+{g}</text> : null}
              </g>
            );
          })}
        </svg>
      </div>
      {disarida.length > 0 && (
        <p class="soluk kucuk">Ağaçta olmayan kişilerle bağlar çizilmez: {disarida.map((x, i) => {
          const ic = ad.get(x.ic)?.ad ?? '';
          const metin = x.kenar.karsilikli ? x.kenar.aIcin : x.ic === x.kenar.a ? x.kenar.aIcin : x.kenar.bIcin;
          return <span key={x.kenar.kod}>{i > 0 && ' · '}{ic} – {metin.toLocaleLowerCase('tr-TR')} – <a href={`#/e/${evren}/k/${x.dis.kod}`}>{x.dis.ad}</a></span>;
        })}</p>
      )}
      {s && (
        <div class="kart satir secili-kayit" role="status">
          <strong>{s.ad}</strong> <span class="soluk kucuk">{turBul(s.tur).ad}</span> <KararRozeti karar={s.karar} />
          <span class="bosluk" />
          <a class="dugme kucuk" href={`#/e/${evren}/k/${s.kod}`}>Kaydı aç</a>
          {s.kod !== odak && <button class="dugme kucuk" onClick={() => git(`/e/${evren}/soy/${s.kod}`)}>Odağa al</button>}
          {s.kod !== odak && (kapali.has(s.kod)
            ? <button class="dugme kucuk" onClick={() => { const x = new Set(kapali); x.delete(s.kod); setKapali(x); }}>Dalı aç</button>
            : <button class="dugme kucuk" onClick={() => setKapali(new Set(kapali).add(s.kod))}>Dalı kapat</button>)}
        </div>
      )}
      <SoyAciklamasi kisiler={gorunenKisi.length > 0} />
      <details>
        <summary>Bağların listesi ({y.kenarlar.length})</summary>
        <ul class="kucuk">
          {y.kenarlar.map((e) => (
            <li key={e.kod}>{ad.get(e.a)?.ad}: {e.aIcin.toLocaleLowerCase('tr-TR')} {ad.get(e.b)?.ad}
              {e.rolAdi ? ` (${e.rolAdi.toLocaleLowerCase('tr-TR')})` : ''}{soyIci.has(e.kod) ? ' · soy içi evlilik' : ''}{e.gecerlilik === 'belirsiz' ? ' · bu tarihte belirsiz' : ''}{e.inanc ? ` · yalnızca ${t.bakis?.ad} böyle sanıyor` : ''}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function SoyAciklamasi({ kisiler }: { kisiler: boolean }) {
  return (
    <ul class="soy-aciklama kucuk soluk" aria-label="Çizgilerin anlamı">
      <li><svg width="36" height="10"><line class="soy-cizgi" x1="0" y1="5" x2="36" y2="5" /></svg> Ebeveyn (kan bağı ya da belirtilmemiş)</li>
      <li><svg width="36" height="10"><line class="soy-cizgi rol-evlatlik" x1="0" y1="5" x2="36" y2="5" /></svg> Evlatlık</li>
      <li><svg width="36" height="10"><line class="soy-cizgi rol-evlilik_disi" x1="0" y1="5" x2="36" y2="5" /></svg> Evlilik dışı</li>
      <li><svg width="36" height="10"><line class="soy-cizgi es" x1="0" y1="5" x2="36" y2="5" /></svg> Eş</li>
      <li><svg width="36" height="10"><line class="soy-cizgi es rol-siyasi" x1="0" y1="5" x2="36" y2="5" /></svg> Siyasi evlilik</li>
      <li><svg width="36" height="10"><line class="soy-cizgi es soy-ici" x1="0" y1="5" x2="36" y2="5" /></svg> Soy içi evlilik</li>
      <li><svg width="36" height="10"><line class="soy-cizgi kardes" x1="0" y1="5" x2="36" y2="5" /></svg> Kardeş (ayrıca yazılmış)</li>
      {kisiler && <li><svg width="36" height="10" class="soy-kisiler"><path d="M0,5 H36" /></svg> Kişiler arası bağ (adıyla; ok yönü kimin gözünden)</li>}
    </ul>
  );
}

// ---------- Ağ ----------
const GRUPLAR = [...new Set(TURLER.map((t) => t.grup))];
const ILISKI_GRUPLARI = [...new Set(ILISKI_TURLERI.map((t) => t.grup))];
const agGorunusAnahtari = 'dunya-atlasi:ag-gorunus';
const okuYerel = (a: string) => { try { return localStorage.getItem(a); } catch { return null; } };
const yazYerel = (a: string, v: string) => { try { localStorage.setItem(a, v); } catch { /* yok */ } };
const kenarTuru = (e: AgKenari) => bagTuru(e.tur, e.baglanti);
const BAG_SIRASI = new Map(BAG_TURLERI.map((t, i) => [t.kod, i]));
const kucukHarf = (s: string) => s.toLocaleLowerCase('tr-TR');
/** Bağın, `bakan` kaydın gözünden adı: "Deniz'in annesi" için bakan Deniz'dir. */
const kenarEtiketi = (e: AgKenari, bakan: string | null) => kucukHarf(e.baglanti ? e.etiket : bakan === e.a ? e.aIcin : bakan === e.b ? e.bIcin : e.etiket);
const karsiUc = (e: AgKenari, kod: string) => (e.a === kod ? e.b : e.a);
const sureYazi = (e: AgKenari) => (e.baslangic || e.bitis ? `${e.baslangic?.ifade ?? '…'} – ${e.bitis?.ifade ?? '…'}` : '');

/** Ağ (§7, taslak 2A ve 2B): seçili kaydın yakın bağları odak halkasında; bağ türü renk, çizgi biçimi ve yazıyla
 *  ayrılır. Yanda aynı bağlar liste olarak durur; "Tablo" kişiler arası bağ tablosunu gösterir. */
export function AgGorunumu({ istemci, evren, merkez }: { istemci: Istemci; evren: string; merkez: string | null }) {
  const n = useYenile(istemci, evren);
  const [tumu, setTumu] = useState(false);
  const [derinlik, setDerinlik] = useState(1);
  const [iTur, setITur] = useState<string[]>([]);
  const [kTur, setKTur] = useState<string[]>([]);
  const [an, setAn] = useState('');
  const [bakis, setBakis] = useState<Secim | null>(null);
  const [baglantilar, setBaglantilar] = useState(false);
  const [vazgecilmis, setVazgecilmis] = useState(false);
  const [gizli, setGizli] = useState<BagTuru[]>([]);
  const [gorunus, setGorunusDurumu] = useState<'cizim' | 'tablo'>(() => okuYerel(agGorunusAnahtari) === 'tablo' ? 'tablo' : 'cizim');
  const setGorunus = (g: 'cizim' | 'tablo') => { setGorunusDurumu(g); yazYerel(agGorunusAnahtari, g); };
  const [hamAg, setR] = useState<AgSonucu | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [secili, setSecili] = useState<string | null>(null);
  const [olcek, setOlcek] = useState(1);
  const [zincirYolu, setZincir] = useState<BagZinciri['zincirler'][number] | null>(null);
  const zincir = useMemo(() => zincirYolu && new Set([...zincirYolu.dugumler.map((d) => d.kod), ...zincirYolu.kenarlar.map((e) => e.kod)]), [zincirYolu]);
  const svgRef = useRef<SVGSVGElement>(null);
  const merkezAdi = useKayitAdi(istemci, evren, merkez);
  const etkin = merkez && !tumu ? merkez : null;
  useEffect(() => { setSecili(null); }, [merkez, tumu]);
  useEffect(() => {
    if (!etkin && !tumu) { setR(null); return; }
    istemci.iste('ag', { evren, merkez: etkin, derinlik, iliskiTurleri: iTur, kayitTurleri: kTur, an: an || null, baglantilar, vazgecilmis, bakis: bakis?.kod ?? null })
      .then((x) => { setR(x); setHata(null); }, (e) => setHata(hataYaz(e)));
  }, [evren, etkin, tumu, derinlik, iTur.join(), kTur.join(), an, baglantilar, vazgecilmis, bakis?.kod, n]);
  // Gizlenen bağ türleri yalnız çizimden kalkar; merkeze yolu kalmayan kayıtlar da gizlenir.
  // Seçilen bağ zinciri çizimde yoksa eklenir.
  const r = useMemo(() => {
    const ham = zincirYolu && hamAg ? {
      ...hamAg,
      dugumler: [...hamAg.dugumler, ...zincirYolu.dugumler.filter((d) => !hamAg.dugumler.some((x) => x.kod === d.kod))],
      kenarlar: [...hamAg.kenarlar, ...zincirYolu.kenarlar.filter((e) => !hamAg.kenarlar.some((x) => x.kod === e.kod))],
    } : hamAg;
    if (!ham || !gizli.length) return ham;
    const kenarlar = ham.kenarlar.filter((e) => !gizli.includes(kenarTuru(e)));
    let kalan: Set<string>;
    if (ham.merkez) {
      kalan = new Set([ham.merkez]);
      for (let degisti = true; degisti;) {
        degisti = false;
        for (const e of kenarlar) for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) if (kalan.has(x) && !kalan.has(y)) { kalan.add(y); degisti = true; }
      }
    } else kalan = new Set(kenarlar.flatMap((e) => [e.a, e.b]));
    return { ...ham, dugumler: ham.dugumler.filter((d) => kalan.has(d.kod)), kenarlar: kenarlar.filter((e) => kalan.has(e.a) && kalan.has(e.b)) };
  }, [hamAg, gizli.join(), zincirYolu]);
  const ad = useMemo(() => new Map((r?.dugumler ?? []).map((d) => [d.kod, d])), [r]);
  const yerlesim = useMemo(() => {
    if (!r) return null;
    if (r.merkez) {
      // İlk halkada aynı türden bağlar yan yana durur.
      const ilkTur = new Map<string, number>();
      for (const e of r.kenarlar) if (e.a === r.merkez || e.b === r.merkez) {
        const o = karsiUc(e, r.merkez); ilkTur.set(o, Math.min(ilkTur.get(o) ?? 9, BAG_SIRASI.get(kenarTuru(e)) ?? 9));
      }
      return halkaYerlesimi(r.dugumler.map((d) => d.kod), r.kenarlar, r.merkez, (k) => `${ilkTur.get(k) ?? 9} ${ad.get(k)?.ad ?? ''}`);
    }
    return { konum: kuvvetYerlesimi(r.dugumler.map((d) => d.kod), r.kenarlar, null), halkalar: [] as number[] };
  }, [r]);
  const varolanTurler = BAG_TURLERI.filter((t) => hamAg?.kenarlar.some((e) => kenarTuru(e) === t.kod));

  const secimler = (
    <div class="ag-suzgec" role="group" aria-label="Süz">
      <div class="satir">
        <span class="soluk">Merkez</span>
        <KayitSec istemci={istemci} evren={evren} secili={merkez && merkezAdi ? { kod: merkez, ad: merkezAdi } : null}
          sec={(s) => { if (s) { setTumu(false); git(`/e/${evren}/ag/${s.kod}`); } }} etiket="Bir kayıt seç" />
        <button class={`dugme kucuk ${tumu ? 'ana' : ''}`} aria-pressed={tumu} onClick={() => setTumu(!tumu)}>Bütün evren</button>
        {varolanTurler.map((t) => {
          const acik = !gizli.includes(t.kod);
          return (
            <button key={t.kod} class={`cip bag-cipi ${acik ? 'aktif' : ''}`} aria-pressed={acik} title={acik ? 'Bu bağları gizle' : 'Bu bağları göster'}
              onClick={() => setGizli(acik ? [...gizli, t.kod] : gizli.filter((x) => x !== t.kod))}>
              <BagOrnegi tur={t.kod} />{t.ad}
            </button>
          );
        })}
        <span class="bosluk" />
        {hamAg && gorunus === 'cizim' && <Yakinlastir olcek={olcek} setOlcek={setOlcek} />}
        <span class="dugme-grubu" role="group" aria-label="Gösterim">
          <button class={`dugme kucuk ${gorunus === 'cizim' ? 'ana' : ''}`} aria-pressed={gorunus === 'cizim'} onClick={() => setGorunus('cizim')}>Çizim</button>
          <button class={`dugme kucuk ${gorunus === 'tablo' ? 'ana' : ''}`} aria-pressed={gorunus === 'tablo'} onClick={() => setGorunus('tablo')}>Tablo</button>
        </span>
      </div>
      <div class="satir">
        {!tumu && (
          <label class="satir kucuk"><span class="soluk">Uzaklık</span>
            <select class="girdi kucuk-girdi" value={derinlik} onChange={(e) => setDerinlik(Number((e.target as HTMLSelectElement).value))}>
              <option value={1}>Doğrudan bağlılar</option><option value={2}>İki adım</option><option value={3}>Üç adım</option>
            </select></label>
        )}
        <AnGirdisi an={an} setAn={setAn} />
        <BakisSecici istemci={istemci} evren={evren} bakis={bakis} sec={setBakis} />
        <CokluSecim etiket="İlişki türleri" secili={iTur} setSecili={setITur}
          gruplar={ILISKI_GRUPLARI.map((g) => ({ ad: g, secenekler: ILISKI_TURLERI.filter((t) => t.grup === g).map((t) => ({ kod: t.kod, ad: t.karsilikli ? t.aIcin : `${t.bIcin} / ${t.aIcin}` })) }))} />
        <CokluSecim etiket="Kayıt türleri" secili={kTur} setSecili={setKTur}
          gruplar={GRUPLAR.map((g) => ({ ad: g, secenekler: TURLER.filter((t) => t.grup === g).map((t) => ({ kod: t.kod, ad: t.ad })) }))} />
        <details class="coklu-secim">
          <summary class="dugme kucuk">Diğer{baglantilar || vazgecilmis ? ` (${Number(baglantilar) + Number(vazgecilmis)})` : ''}</summary>
          <div class="coklu-secim-icerik kart">
            <label class="satir kucuk"><input type="checkbox" checked={baglantilar} onChange={(e) => setBaglantilar((e.target as HTMLInputElement).checked)} /> Metindeki bağlantılar</label>
            <label class="satir kucuk"><input type="checkbox" checked={vazgecilmis} onChange={(e) => setVazgecilmis((e.target as HTMLInputElement).checked)} /> Vazgeçilen kayıtlar</label>
          </div>
        </details>
      </div>
    </div>
  );
  if (!etkin && !tumu) return <div class="gorunum">{secimler}<p class="soluk">Bir kaydın yakın ilişkilerini görmek için merkeze bir kayıt seçin ya da bütün evreni açın.</p></div>;
  if (hata) return <div class="gorunum">{secimler}<p class="hata">{hata}</p></div>;
  if (!r || !yerlesim) return <div class="gorunum">{secimler}<p class="soluk">Açılıyor…</p></div>;
  if (!r.dugumler.length) {
    return <div class="gorunum">{secimler}<p class="soluk">Bu süzgeçlerle gösterilecek kayıt yok.{!r.merkez && r.baglantisiz > 0 && ` Hiçbir bağı olmayan ${r.baglantisiz} kayıt ağda gösterilmiyor.`}</p></div>;
  }

  const bilgi = (
    <>
      <p class="soluk kucuk">
        {r.dugumler.length} kayıt, {r.kenarlar.length} bağ.
        {r.an && ` ${tarihAciklamasi(r.an)} itibarıyla: o tarihte sürmediği bilinen ilişkiler gizlendi, sürüp sürmediği belirsiz olanlar soluk gösteriliyor.`}
        {!r.merkez && r.baglantisiz > 0 && ` Hiçbir bağı olmayan ${r.baglantisiz} kayıt ağda gösterilmiyor.`}
      </p>
      <BakisAciklamasi bakis={r.bakis} />
      {r.kesildi && <p class="uyari kucuk">Çizilebilecek kayıt sayısı aşıldı. En çok bağı olan {r.dugumler.length} kayıt gösteriliyor. Süzgeçlerle daraltabilirsiniz.</p>}
    </>
  );
  const zincirPaneli = r.merkez && (
    <BagZinciriPaneli istemci={istemci} evren={evren} a={r.merkez} aAdi={ad.get(r.merkez)?.ad ?? merkezAdi ?? ''} n={n}
      suzgec={{ iliskiTurleri: iTur, kayitTurleri: kTur, an: an || null, baglantilar, vazgecilmis, bakis: bakis?.kod ?? null }} vurgula={setZincir} />
  );
  if (gorunus === 'tablo') return <div class="gorunum">{secimler}{bilgi}{zincirPaneli}<BagTablosu evren={evren} r={r} /></div>;

  const { konum, halkalar } = yerlesim;
  const xs = [...konum.values()];
  // Yaylar ve yazılar düğümlerin dışına taşabilir.
  const pay = halkalar.length ? 140 : 90;
  const minX = Math.min(...xs.map((p) => p.x)) - pay, maxX = Math.max(...xs.map((p) => p.x)) + pay;
  const minY = Math.min(...xs.map((p) => p.y)) - pay, maxY = Math.max(...xs.map((p) => p.y)) + pay;
  const gen = Math.max(360, maxX - minX), yuk = Math.max(300, maxY - minY);
  const s = secili ? ad.get(secili) : null;
  const bakan = s?.kod ?? r.merkez;
  const etiketGoster = r.kenarlar.length <= 25;
  // Aynı iki kayıt arasındaki bağlar ayrı yaylarla çizilir.
  const ciftSirasi = new Map<string, [number, number]>();
  const ciftler = new Map<string, AgKenari[]>();
  for (const e of r.kenarlar) { const k = [e.a, e.b].sort().join('|'); ciftler.set(k, [...(ciftler.get(k) ?? []), e]); }
  for (const l of ciftler.values()) l.forEach((e, i) => ciftSirasi.set(e.kod, [i, l.length]));
  const ilk = new Set(r.merkez ? r.kenarlar.filter((e) => e.a === r.merkez || e.b === r.merkez).map((e) => karsiUc(e, r.merkez!)) : []);
  return (
    <div class="gorunum">
      {secimler}
      {bilgi}
      {zincirPaneli}
      {!r.kenarlar.length && <p class="soluk">Bu süzgeçlerle gösterilecek bağ yok.</p>}
      <div class="satir resim-kaydet">
        <span class="soluk kucuk">Çizimi resim olarak kaydet:</span>
        <button class="dugme kucuk" onClick={() => svgRef.current && resimKaydet(svgRef.current, merkezAdi || 'evren', 'png')}>PNG</button>
        <button class="dugme kucuk" onClick={() => svgRef.current && resimKaydet(svgRef.current, merkezAdi || 'evren', 'svg')}>SVG</button>
      </div>
      <div class="ag-duzen">
        <div class="cizim-alani" role="region" aria-label="Ağ çizimi">
          <svg ref={svgRef} class={`ag ${zincir ? 'zincir-var' : ''}`} width={gen * olcek} height={yuk * olcek} viewBox={`${minX} ${minY} ${gen} ${yuk}`}>
            <defs>
              <marker id="ag-ok" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ag-ok" /></marker>
            </defs>
            {halkalar.map((h) => <circle key={h} class="ag-halka" r={h} cx={0} cy={0} />)}
            {r.kenarlar.map((e) => {
              const a = konum.get(e.a)!, b = konum.get(e.b)!;
              const vurgu = !!s && (e.a === s.kod || e.b === s.kod);
              const merkezde = !!r.merkez && (e.a === r.merkez || e.b === r.merkez);
              const ra = dugumYaricapi(e.a, r.merkez, ilk), rb = dugumYaricapi(e.b, r.merkez, ilk) + 3;
              const [sira, adet] = ciftSirasi.get(e.kod) ?? [0, 1];
              // Merkezdeki bağın yazısı karşı uca yakın durur; merkezin çevresi kalabalıklaşmaz.
              const t = merkezde ? (e.a === r.merkez ? 0.55 : 0.45) : 0.5;
              const yay = bagYayi(a, b, ra, rb, sira, adet, !!r.merkez && !merkezde, t);
              const yazi = (etiketGoster || vurgu || merkezde) && !e.baglanti ? kisalt(kenarEtiketi(e, merkezde && !vurgu ? r.merkez : bakan), 22) : null;
              const w = yazi ? yazi.length * 7.2 + 16 : 0;
              return (
                <g key={e.kod} class={`ag-kenar bag-${kenarTuru(e)} ${e.baglanti ? 'baglanti' : ''} ${e.gecerlilik === 'belirsiz' ? 'belirsiz' : ''} ${e.inanc ? 'inanc' : ''} karar-${e.karar} ${vurgu ? 'vurgu' : ''} ${s && !vurgu ? 'soluk-kenar' : ''} ${zincir?.has(e.kod) ? 'zincirde' : ''}`}>
                  <path d={yay.d} marker-end={e.karsilikli ? undefined : 'url(#ag-ok)'}>
                    <title>{kenarYazisi(e, ad)}</title>
                  </path>
                  {yazi && <g class="ag-etiket-kutu" aria-hidden="true">
                    <rect x={yay.etiket.x - w / 2} y={yay.etiket.y - 11} width={w} height={22} rx={11} />
                    <text x={yay.etiket.x} y={yay.etiket.y + 4.5} text-anchor="middle" class="ag-etiket">{yazi}</text>
                  </g>}
                </g>
              );
            })}
            {r.dugumler.map((d) => {
              const p = konum.get(d.kod)!;
              const yr = dugumYaricapi(d.kod, r.merkez, ilk);
              return (
                <g key={d.kod} class={`ag-dugum ${grupSinifi(d.tur)} ${d.kod === r.merkez ? 'odak' : ''} ${d.kod === secili ? 'secili' : ''} ${r.merkez && d.kod !== r.merkez && !ilk.has(d.kod) ? 'uzak' : ''} ${d.inanc ? 'inanc' : ''} karar-${d.karar} ${zincir?.has(d.kod) ? 'zincirde' : ''}`}
                  transform={`translate(${p.x},${p.y})`} role="button" tabIndex={0} aria-label={`${d.ad}, ${turBul(d.tur).ad}`} aria-pressed={d.kod === secili}
                  onClick={() => setSecili(d.kod === secili ? null : d.kod)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSecili(d.kod === secili ? null : d.kod); } }}>
                  <circle r={yr} />
                  <text y={yr + 17} text-anchor="middle">{kisalt(d.ad, 24)}</text>
                </g>
              );
            })}
          </svg>
        </div>
        <AgListesi evren={evren} r={r} ad={ad} secili={s ?? null} sec={setSecili} merkezAl={(k) => { setTumu(false); git(`/e/${evren}/ag/${k}`); }} />
      </div>
    </div>
  );
}

type ZincirSuzgeci = { iliskiTurleri: string[]; kayitTurleri: string[]; an: string | null; baglantilar: boolean; vazgecilmis: boolean; bakis: string | null };
/** Bağ zinciri (K46): merkezdeki kayıttan seçilen kayda en kısa ilişki yolları. Bağlar ağın süzgeçlerine uyar;
 *  seçilen zincir çizimde vurgulanır. */
function BagZinciriPaneli({ istemci, evren, a, aAdi, n, suzgec, vurgula }: {
  istemci: Istemci; evren: string; a: string; aAdi: string; n: number; suzgec: ZincirSuzgeci; vurgula: (z: BagZinciri['zincirler'][number] | null) => void;
}) {
  const [hedef, setHedef] = useState<Secim | null>(null);
  const [sonuc, setSonuc] = useState<BagZinciri | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [sira, setSira] = useState(0);
  useEffect(() => { setHedef(null); }, [a]);
  useEffect(() => {
    setSonuc(null); setHata(null); setSira(0);
    if (!hedef || hedef.kod === a) { if (hedef) setHata('İki ayrı kayıt seçin.'); return; }
    istemci.iste('bagZinciri', { evren, a, b: hedef.kod, ...suzgec }).then(setSonuc, (e) => setHata(hataYaz(e)));
  }, [evren, a, hedef?.kod, n, suzgec.iliskiTurleri.join(), suzgec.kayitTurleri.join(), suzgec.an, suzgec.baglantilar, suzgec.vazgecilmis, suzgec.bakis]);
  const z = sonuc?.zincirler[sira] ?? null;
  useEffect(() => { vurgula(z); }, [z]);
  useEffect(() => () => vurgula(null), []);
  return (
    <section class="bag-zinciri" aria-label="Bağ zinciri">
      <div class="satir">
        <span class="soluk">Bağ zinciri: {aAdi} ile</span>
        <KayitSec istemci={istemci} evren={evren} secili={hedef} sec={setHedef} etiket="Bir kayıt seç" />
        {hedef && <button class="dugme sade kucuk" onClick={() => setHedef(null)}>Kapat</button>}
      </div>
      {hata && <p class="hata kucuk">{hata}</p>}
      {sonuc && !sonuc.zincirler.length && <p class="soluk kucuk">Bu süzgeçlerle {sonuc.enCokAdim} adımda bağ bulunamadı.</p>}
      {sonuc && sonuc.zincirler.length > 0 && (
        <>
          <p class="soluk kucuk">{sonuc.adim} adımda bağlılar.{sonuc.zincirler.length > 1 && ` ${sonuc.zincirler.length} ayrı yol var; birini seçince çizimde vurgulanır.`}</p>
          <ol class="zincir-listesi">
            {sonuc.zincirler.map((y, i) => (
              <li key={i}>
                <button class={`zincir ${i === sira ? 'secili' : ''}`} aria-pressed={i === sira} onClick={() => setSira(i)}>
                  {y.dugumler.map((d, j) => (
                    <span key={d.kod + j} class="zincir-parca">
                      {j > 0 && <span class={`zincir-bag bag-${kenarTuru(y.kenarlar[j - 1])}`}>{kenarEtiketi(y.kenarlar[j - 1], y.dugumler[j - 1].kod)}</span>}
                      <span class={`zincir-kayit ${grupSinifi(d.tur)}`}>{d.ad}</span>
                    </span>
                  ))}
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

// Çizimin resmi: sayfanın görünüşü (renkler, çizgiler, yazılar) her öğeye işlenir; resim tek başına açılınca da aynı görünür.
const RESIM_OZELLIKLERI = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-opacity', 'stroke-linecap', 'opacity', 'font-size', 'font-weight', 'font-family', 'paint-order', 'visibility', 'display'];
function resimKaydet(svg: SVGSVGElement, ad: string, bicim: 'svg' | 'png') {
  const kopya = svg.cloneNode(true) as SVGSVGElement;
  const asil = [svg, ...svg.querySelectorAll('*')], yeni = [kopya, ...kopya.querySelectorAll('*')];
  asil.forEach((x, i) => {
    const st = getComputedStyle(x);
    (yeni[i] as SVGElement).setAttribute('style', RESIM_OZELLIKLERI.map((o) => `${o}:${st.getPropertyValue(o)}`).join(';'));
  });
  const [vx, vy, vg, vh] = (svg.getAttribute('viewBox') ?? '0 0 600 400').split(' ').map(Number);
  kopya.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  kopya.setAttribute('width', String(vg)); kopya.setAttribute('height', String(vh));
  const zemin = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  Object.entries({ x: vx, y: vy, width: vg, height: vh }).forEach(([k, v]) => zemin.setAttribute(k, String(v)));
  zemin.setAttribute('fill', getComputedStyle(svg.closest('.cizim-alani') ?? document.body).backgroundColor || '#ffffff');
  kopya.insertBefore(zemin, kopya.firstChild);
  const metin = new XMLSerializer().serializeToString(kopya);
  // Dosya adı Türkçe harfsiz yazılır: bazı tarayıcılar başka harfli adı "download" diye kaydeder.
  const dosya = `${katla(ad).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'evren'}-ag`;
  if (bicim === 'svg') { indir(`${dosya}.svg`, new TextEncoder().encode(metin), 'image/svg+xml'); return; }
  const img = new Image();
  img.onload = () => {
    const k = 2, c = document.createElement('canvas');
    c.width = vg * k; c.height = vh * k;
    const g = c.getContext('2d')!; g.scale(k, k); g.drawImage(img, 0, 0, vg, vh);
    c.toBlob((b) => b && b.arrayBuffer().then((v) => indir(`${dosya}.png`, new Uint8Array(v), 'image/png')), 'image/png');
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(metin)}`;
}

const dugumYaricapi = (kod: string, merkez: string | null, ilk: Set<string>) => (kod === merkez ? 26 : !merkez || ilk.has(kod) ? 17 : 12);

/** Bağ türünün çizgi örneği: süzgeç çiplerinde ve listede lejant olarak. */
function BagOrnegi({ tur }: { tur: BagTuru }) {
  return <svg class={`bag-ornegi bag-${tur}`} width="22" height="10" aria-hidden="true"><line x1="1" y1="5" x2="21" y2="5" /></svg>;
}

/** Çizimin yazılı eşi: bağlar türe göre gruplu liste; seçili kaydın kartı en üstte. */
function AgListesi({ evren, r, ad, secili, sec, merkezAl }: {
  evren: string; r: AgSonucu; ad: Map<string, AgDugumu>; secili: AgDugumu | null; sec: (k: string | null) => void; merkezAl: (k: string) => void;
}) {
  const bakan = secili?.kod ?? r.merkez;
  const kenarlar = bakan ? r.kenarlar.filter((e) => e.a === bakan || e.b === bakan) : r.kenarlar;
  const gruplar = BAG_TURLERI.map((t) => ({ ...t, l: kenarlar.filter((e) => kenarTuru(e) === t.kod) })).filter((g) => g.l.length);
  const baslik = bakan ? `${ad.get(bakan)?.ad ?? ''} kayıtlarının bağları` : 'Bütün bağlar';
  return (
    <aside class="ag-listesi" aria-label="Liste olarak">
      {secili && (
        <div class="kart secili-kayit" role="status">
          <div class="soluk kucuk">Seçili</div>
          <div class="satir"><strong>{secili.ad}</strong> <span class="soluk kucuk">{turBul(secili.tur).ad}</span> <KararRozeti karar={secili.karar} /></div>
          <div class="satir">
            <a class="dugme kucuk" href={`#/e/${evren}/k/${secili.kod}`}>Kaydı aç</a>
            {secili.kod !== r.merkez && <button class="dugme kucuk" onClick={() => merkezAl(secili.kod)}>Merkeze al</button>}
            <button class="dugme sade kucuk" onClick={() => sec(null)}>Seçimi kaldır</button>
          </div>
        </div>
      )}
      <h3 class="etiket-baslik">Liste olarak</h3>
      <p class="soluk kucuk">{bakan ? `${ad.get(bakan)?.ad ?? ''}: ${kenarlar.length} bağ` : baslik}</p>
      {gruplar.map((g) => (
        <section key={g.kod} class="ag-liste-grubu">
          <h4 class="satir"><BagOrnegi tur={g.kod} />{g.ad}</h4>
          <ul>
            {g.l.map((e) => {
              const o = bakan ? karsiUc(e, bakan) : null;
              return (
                <li key={e.kod}>
                  {o ? <>
                    <button class="baglanti-dugmesi" onClick={() => sec(o)}>{ad.get(o)?.ad}</button>
                    <span class="soluk"> · {kenarEtiketi(e, bakan)}</span>
                  </> : <span>{kenarYazisi(e, ad)}</span>}
                  {sureYazi(e) && <span class="soluk kucuk"> · {sureYazi(e)}</span>}
                  {e.gecerlilik === 'belirsiz' && <span class="rozet">belki</span>}
                  {e.karar === 'fikir' && <span class="rozet">fikir</span>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {!gruplar.length && <p class="soluk kucuk">Bağ yok.</p>}
    </aside>
  );
}

const TABLO_SINIRI = 16;
/** Kim kimin nesi? (taslak 2B): satırdaki kaydın sütundakine ne olduğu hücrede yazar. Sahne ve metin bağlantıları
 *  tabloya girmez; onlar çizimde ve listede durur. */
function BagTablosu({ evren, r }: { evren: string; r: AgSonucu }) {
  const [hucre, setHucre] = useState<string | null>(null);
  const kenarlar = r.kenarlar.filter((e) => !e.baglanti && kenarTuru(e) !== 'sahne');
  const bagli = new Set(kenarlar.flatMap((e) => [e.a, e.b]));
  const tumKisiler = r.dugumler.filter((d) => bagli.has(d.kod));
  // Merkez ve en çok bağı olanlar önce gelir.
  const sayi = (k: string) => kenarlar.filter((e) => e.a === k || e.b === k).length;
  const kisiler = [...tumKisiler].sort((a, b) => Number(b.kod === r.merkez) - Number(a.kod === r.merkez) || sayi(b.kod) - sayi(a.kod) || a.ad.localeCompare(b.ad, 'tr')).slice(0, TABLO_SINIRI);
  const ad = new Map(r.dugumler.map((d) => [d.kod, d]));
  const arasinda = (x: string, y: string) => kenarlar.filter((e) => (e.a === x && e.b === y) || (e.a === y && e.b === x));
  const sec = hucre ? kenarlar.find((e) => e.kod === hucre) : null;
  if (!kisiler.length) return <p class="soluk">Bu süzgeçlerle kayıtlar arasında tabloya girecek bağ yok. Sahne ve metin bağlantıları tabloda gösterilmez.</p>;
  return (
    <div class="bag-tablosu">
      <h3>Kim kimin nesi?</h3>
      <p class="soluk kucuk">Hücrede satırdaki kaydın sütundakine ne olduğu yazar. Bir hücre seçince bağın ayrıntısı altta açılır.{tumKisiler.length > TABLO_SINIRI && ` En çok bağı olan ${TABLO_SINIRI} kayıt gösteriliyor; süzgeçlerle daraltabilirsiniz.`}</p>
      <div class="tablo-kaydir">
        <table class="bag-tablo">
          <thead><tr><td class="kose" />{kisiler.map((k) => <th key={k.kod} scope="col"><a href={`#/e/${evren}/k/${k.kod}`}>{k.ad}</a></th>)}</tr></thead>
          <tbody>
            {kisiler.map((satir) => (
              <tr key={satir.kod}>
                <th scope="row"><a href={`#/e/${evren}/k/${satir.kod}`}>{satir.ad}</a></th>
                {kisiler.map((sutun) => {
                  if (satir.kod === sutun.kod) return <td key={sutun.kod} class="bos-hucre" />;
                  const l = arasinda(satir.kod, sutun.kod);
                  return (
                    <td key={sutun.kod}>
                      {l.map((e) => (
                        <button key={e.kod} class={`hucre-bagi bag-${kenarTuru(e)} ${hucre === e.kod ? 'secili' : ''} ${e.gecerlilik === 'belirsiz' || e.karar === 'fikir' ? 'soluk' : ''}`}
                          aria-pressed={hucre === e.kod} aria-label={`${satir.ad} satırı, ${sutun.ad} sütunu: ${kenarEtiketi(e, sutun.kod)}`} onClick={() => setHucre(hucre === e.kod ? null : e.kod)}>
                          {kenarEtiketi(e, sutun.kod)}
                        </button>
                      ))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sec && (
        <div class="kart secili-bag" role="status">
          <div class="soluk kucuk">Seçili bağ</div>
          <div><strong>{ad.get(sec.a)?.ad}</strong> <span class="soluk">→ {kenarEtiketi(sec, sec.a)} →</span> <strong>{ad.get(sec.b)?.ad}</strong></div>
          <div class="kucuk">
            {sureYazi(sec) ? sureYazi(sec) : 'Tarih aralığı girilmemiş'} · <KararRozeti karar={sec.karar} />
            {sec.rolAdi && ` · ${kucukHarf(sec.rolAdi)}`}
            {sec.gecerlilik === 'belirsiz' && ' · bu tarihte sürüp sürmediği belirsiz'}
            {sec.inanc && ' · yalnızca seçilen bakış açısının inancı'}
          </div>
          <div class="satir"><a class="dugme kucuk" href={`#/e/${evren}/k/${sec.a}`}>{ad.get(sec.a)?.ad} kaydını aç</a><a class="dugme kucuk" href={`#/e/${evren}/k/${sec.b}`}>{ad.get(sec.b)?.ad} kaydını aç</a></div>
        </div>
      )}
    </div>
  );
}

function kenarYazisi(e: AgKenari, ad: Map<string, { ad: string }>) {
  const a = ad.get(e.a)?.ad ?? '', b = ad.get(e.b)?.ad ?? '';
  const sure = e.baslangic || e.bitis ? ` (${e.baslangic?.ifade ?? '…'} – ${e.bitis?.ifade ?? '…'})` : '';
  const not = `${e.rolAdi ? ` · ${e.rolAdi.toLocaleLowerCase('tr-TR')}` : ''}${e.gecerlilik === 'belirsiz' ? ' · bu tarihte belirsiz' : ''}${e.karar === 'fikir' ? ' · fikir' : ''}${e.inanc ? ' · yalnızca bu bakış açısının inancı' : ''}`;
  if (e.baglanti) return `${a} → ${b}: ${e.etiket.toLocaleLowerCase('tr-TR')}`;
  return `${a}: ${iliskiTuruBul(e.tur).aIcin.toLocaleLowerCase('tr-TR')} ${b}${sure}${not}`;
}

function CokluSecim({ etiket, secili, setSecili, gruplar }: {
  etiket: string; secili: string[]; setSecili: (x: string[]) => void; gruplar: { ad: string; secenekler: { kod: string; ad: string }[] }[];
}) {
  const degis = (kod: string, acik: boolean) => setSecili(acik ? [...secili, kod] : secili.filter((x) => x !== kod));
  return (
    <details class="coklu-secim">
      <summary class="dugme kucuk">{etiket}: {secili.length ? `${secili.length} seçili` : 'hepsi'}</summary>
      <div class="coklu-secim-icerik kart">
        {secili.length > 0 && <button class="dugme sade kucuk" onClick={() => setSecili([])}>Hepsini göster</button>}
        {gruplar.map((g) => (
          <fieldset key={g.ad}>
            <legend class="kucuk soluk">{g.ad}</legend>
            {g.secenekler.map((o) => (
              <label key={o.kod} class="satir kucuk"><input type="checkbox" checked={secili.includes(o.kod)} onChange={(e) => degis(o.kod, (e.target as HTMLInputElement).checked)} /> {o.ad}</label>
            ))}
          </fieldset>
        ))}
      </div>
    </details>
  );
}

// ---------- Durum geçmişi ----------
export function DurumGecmisiSekmesi({ istemci, evren, ozellik }: { istemci: Istemci; evren: string; ozellik: string | null }) {
  const n = useYenile(istemci, evren);
  const takvim = useTakvim(istemci, evren);
  const [adlar, setAdlar] = useState<string[] | null>(null);
  const [an, setAn] = useState('');
  const [g, setG] = useState<DurumGecmisi | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const secili = ozellik ? decodeURIComponent(ozellik) : null;
  useEffect(() => { istemci.iste('ozellikAdlari', { evren }).then(setAdlar, () => setAdlar([])); }, [evren, n]);
  useEffect(() => {
    if (!secili) { setG(null); return; }
    istemci.iste('durumGecmisi', { evren, ozellik: secili, an: an || null }).then((x) => { setG(x); setHata(null); }, (e) => setHata(hataYaz(e)));
  }, [evren, secili, an, n]);
  if (!adlar) return <p class="soluk">Açılıyor…</p>;
  if (!adlar.length) return <p class="soluk">Henüz zamanla değişen bir durum yazılmamış. Bir kaydın sayfasındaki “Zamanla değişenler” bölümünden ekleyebilirsiniz.</p>;
  return (
    <div class="gorunum">
      <div class="satir">
        <label class="satir"><span>Özellik</span>
          <select class="girdi kucuk-girdi" value={secili ?? ''} onChange={(e) => { const v = (e.target as HTMLSelectElement).value; if (v) git(`/e/${evren}/durumlar/${encodeURIComponent(v)}`); }}>
            <option value="">Seçin…</option>
            {adlar.map((a) => <option value={a}>{a}</option>)}
          </select></label>
        {secili && <AnGirdisi an={an} setAn={setAn} ipucu="Bir tarih yazın" />}
      </div>
      {!secili && <p class="soluk kucuk">Bir özellik seçin (unvan, ikamet, sahibi…). O özelliğin evrendeki bütün kayıtlarda zaman içinde aldığı değerler gösterilir.</p>}
      {hata && <p class="hata">{hata}</p>}
      {g && (
        <>
          <DurumSeritleri evren={evren} takvim={takvim} an={g.an}
            satirlar={g.kayitlar.map((k) => ({ anahtar: k.kod, etiket: k.ad, href: `#/e/${evren}/k/${k.kod}`, durumlar: k.durumlar }))} />
          {g.an && (
            <section aria-label="Bu tarihte">
              <h3>{tarihAciklamasi(g.an, takvim)}</h3>
              <ul>
                {g.kayitlar.map((k) => {
                  const evet = k.durumlar.filter((d) => d.gecerli === 'evet'), belki = k.durumlar.filter((d) => d.gecerli === 'belirsiz');
                  return (
                    <li key={k.kod}><a href={`#/e/${evren}/k/${k.kod}`}>{k.ad}</a>: {evet.length ? evet.map(degerYazi).join(', ') : <span class="soluk">kayıtlı değer yok</span>}
                      {belki.length > 0 && <span class="soluk"> · belirsiz: {belki.map(degerYazi).join(', ')}</span>}</li>
                  );
                })}
              </ul>
              <p class="soluk kucuk">“Kayıtlı değer yok”, yalnızca o tarih için bir değer yazılmadığını gösterir.</p>
            </section>
          )}
        </>
      )}
    </div>
  );
}

const degerYazi = (d: DurumSatiri) => d.hedef ? d.hedef.ad : d.deger;

/** Kayıt sayfasında: her özellik bir şerit. */
export function KayitDurumSeritleri({ istemci, evren, kod }: { istemci: Istemci; evren: string; kod: string }) {
  const n = useYenile(istemci, evren);
  const takvim = useTakvim(istemci, evren);
  const [g, setG] = useState<DurumGecmisi[] | null>(null);
  useEffect(() => { istemci.iste('kayitDurumGecmisi', { evren, kod }).then(setG, () => setG([])); }, [evren, kod, n]);
  if (!g) return null;
  if (!g.length) return <p class="soluk kucuk">Çizilecek durum yok.</p>;
  return <DurumSeritleri evren={evren} takvim={takvim} an={null}
    satirlar={g.map((x) => ({ anahtar: x.ozellik, etiket: x.ozellik, href: `#/e/${evren}/durumlar/${encodeURIComponent(x.ozellik)}`, durumlar: x.kayitlar[0].durumlar }))} />;
}

interface Serit { anahtar: string; etiket: string; href: string; durumlar: DurumSatiri[] }
interface Parca { d: DurumSatiri; s0: number | null; s1: number | null; e0: number | null; e1: number | null; acikBas: boolean; acikSon: boolean; belirsizSinir: boolean }

function parcalar(d: DurumSatiri): Parca {
  const eks = (t: EvrenTarihi | null | undefined) => t?.eksen ?? null;
  const bas = d.baslangic, bit = d.kip === 'sonraki' ? d.sonraki : d.kip === 'aralik' ? d.bitis : d.baslangic;
  const b = eks(bas?.tarih), e = eks(bit?.tarih);
  return {
    d, s0: b?.enErken ?? null, s1: b?.enGec ?? null, e0: e?.enErken ?? null, e1: e?.enGec ?? null,
    acikBas: !bas, acikSon: !bit, belirsizSinir: (!!bas && !b) || (!!bit && !e),
  };
}

/**
 * Durumların zaman şeridi. Sınırın belirsiz kısmı soluk, kesin kısmı dolu çizilir; açık uçlar şeridin
 * kenarına uzanır. Tarihi bilinmeyen sınır (bağlı olayın tarihi yok) çizimde uydurulmaz, listede söylenir.
 */
export function DurumSeritleri({ satirlar, takvim, an }: { evren: string; satirlar: Serit[]; takvim: TakvimYa; an: EvrenTarihi | null }) {
  const tum = satirlar.flatMap((s) => s.durumlar.map(parcalar));
  const uclar = tum.flatMap((p) => [p.s0, p.s1, p.e0, p.e1]).filter((x): x is number => x !== null && Number.isFinite(x));
  if (an?.eksen) for (const x of [an.eksen.enErken, an.eksen.enGec]) if (x !== null) uclar.push(x);
  if (!uclar.length) {
    return <ul>{satirlar.map((s) => <li key={s.anahtar}><a href={s.href}>{s.etiket}</a>: {s.durumlar.map((d) => `${degerYazi(d)} (${aralikYazi(d)})`).join('; ')}</li>)}</ul>;
  }
  const alt = Math.min(...uclar), ust = Math.max(...uclar);
  // Açık uçlu durumlar için şeridin kenarında yer bırakılır; yoksa son değer görünmeyecek kadar kısa kalır.
  const genis = Math.max(1, ust - alt);
  const solPay = genis * (tum.some((p) => p.acikBas && p.d.kip !== 'anlik') ? 0.2 : 0.06);
  const sagPay = genis * (tum.some((p) => p.acikSon && p.d.kip !== 'anlik') ? 0.3 : 0.06);
  const bas = alt - solPay, uzunluk = ust + sagPay - bas;
  const yuzde = (x: number) => Math.max(0, Math.min(100, ((x - bas) / uzunluk) * 100));
  const yil0 = eksenYili(bas, takvim), yil1 = eksenYili(bas + uzunluk, takvim);
  return (
    <ol class="cizelge-listesi durum-seritleri" aria-label="Durum şeritleri">
      <li class="cizelge-olcek" aria-hidden="true"><span /><span class="cizelge-iz"><span style="left:0">{yilYazisi(yil0, anaTakvim(takvim))}</span><span style="right:0">{yilYazisi(yil1, anaTakvim(takvim))}</span></span></li>
      {satirlar.map((s) => (
        <li key={s.anahtar} class="cizelge-satiri">
          <span class="cizelge-etiket"><a class="satir-ad" href={s.href}>{s.etiket}</a></span>
          <span class="cizelge-iz serit">
            {s.durumlar.map(parcalar).map((p) => {
              const baslik = `${degerYazi(p.d)}: ${aralikYazi(p.d)}${p.d.karar === 'fikir' ? ' · fikir' : ''}`;
              if (p.d.kip === 'anlik') {
                if (p.s0 === null) return null;
                return <span key={p.d.kod} class="serit-an" style={{ left: `${yuzde((p.s0 + p.s1!) / 2)}%` }} title={baslik} />;
              }
              const s0 = p.acikBas || p.s0 === null ? 0 : yuzde(p.s0), s1 = p.acikBas || p.s1 === null ? 0 : yuzde(p.s1);
              const e0 = p.acikSon || p.e0 === null ? 100 : yuzde(p.e0), e1 = p.acikSon || p.e1 === null ? 100 : yuzde(p.e1);
              return (
                <span key={p.d.kod} class={`serit-parca karar-${p.d.karar} ${p.belirsizSinir ? 'sinir-bilinmiyor' : ''}`} title={baslik}>
                  {s1 > s0 && <span class="serit-bulanik" style={{ left: `${s0}%`, width: `${s1 - s0}%` }} />}
                  <span class="serit-dolu" style={{ left: `${s1}%`, width: `${Math.max(0.5, e0 - s1)}%` }}>{degerYazi(p.d)}</span>
                  {e1 > e0 && <span class="serit-bulanik" style={{ left: `${e0}%`, width: `${e1 - e0}%` }} />}
                </span>
              );
            })}
            {an?.eksen && <span class="serit-an-cizgisi" style={{ left: `${yuzde(an.eksen.enErken!)}%`, width: `${Math.max(0.3, yuzde(an.eksen.enGec!) - yuzde(an.eksen.enErken!))}%` }} />}
          </span>
        </li>
      ))}
    </ol>
  );
}

// ---------- Etki raporu (§9.2) ----------
export function EtkiRaporuPaneli({ istemci, evren, kod, once, geriAl, kapat }: {
  istemci: Istemci; evren: string; kod: string; once: string | null; geriAl: (() => Promise<void>) | null; kapat: () => void;
}) {
  const [r, setR] = useState<EtkiRaporu | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  useEffect(() => { istemci.iste('etkiRaporu', { evren, kod }).then(setR, (e) => setHata(hataYaz(e))); }, [evren, kod]);
  const grup = (baslik: string, aciklama: string, l: EtkiRaporu['hesap']) => (
    <div class="etki-grubu">
      <strong class="kucuk">{baslik} ({l.length})</strong>
      <p class="soluk kucuk">{aciklama}</p>
      {l.length > 0 && <ul class="kucuk">{l.map((x, i) => <li key={x.kod + i}><a href={`#/e/${evren}/k/${x.kod}`}>{x.ad}</a> <span class="soluk">· {turBul(x.tur).ad}</span> — {x.aciklama}</li>)}</ul>}
    </div>
  );
  return (
    <section class="uyari etki-raporu" role="region" aria-label="Etki raporu">
      <div class="satir">
        <strong>{once ? `Tarih değişti (önceki: “${once}”). Etkilenebilecekler:` : 'Bu kaydın tarihi değişirse etkilenebilecekler:'}</strong>
        <span class="bosluk" />
        <button class="dugme sade kucuk" onClick={kapat}>Kapat</button>
      </div>
      {hata && <p class="hata kucuk">{hata}</p>}
      {r && <>
        {grup('Kendiliğinden yeniden hesaplananlar', 'Bu kayda bağlı tarihler ve yaşlar. Sizin bir şey yapmanız gerekmez.', r.hesap)}
        {grup('İncelenmesi gerekenler', once ? 'Açıkça kurduğunuz bağlar nedeniyle inceleme listesine eklendi.' : 'Açıkça kurduğunuz bağlar nedeniyle, tarih değişirse inceleme listesine eklenir.', r.bagimli)}
        {grup('Yalnızca bahsedenler', 'Metninde bu kayda bağlantı olan kayıtlar. Yalnızca bilgi içindir; incelemeye eklenmez.', r.bahseden)}
      </>}
      {geriAl && <div class="satir"><button class="dugme kucuk" onClick={() => geriAl().catch((e) => setHata(hataYaz(e)))}>Önceki tarihe dön</button></div>}
    </section>
  );
}

// ---------- Neden–sonuç ağı ----------
const NS_EN = 170, NS_BOY = 48, NS_KAT = 240, NS_ARA = 22;

function nedenYerlesimi(a: NedenSonucAgi) {
  const kodlar = a.dugumler.map((d) => d.kod);
  const katman = new Map(kodlar.map((k) => [k, 0]));
  // En uzun yol katmanı; döngü varsa sınırlı tur sonunda durur.
  for (let tur = 0; tur < kodlar.length; tur++) {
    let degisti = false;
    for (const e of a.kenarlar) {
      if (e.a === e.b) continue;
      const y = katman.get(e.a)! + 1;
      if (y > katman.get(e.b)! && y < kodlar.length) { katman.set(e.b, y); degisti = true; }
    }
    if (!degisti) break;
  }
  const katlar = new Map<number, string[]>();
  for (const k of kodlar) { const n = katman.get(k)!; katlar.set(n, [...(katlar.get(n) ?? []), k]); }
  const konum = new Map<string, Nokta>();
  let maxY = 0;
  for (const [n, l] of katlar) l.forEach((k, i) => { konum.set(k, { x: n * NS_KAT, y: i * (NS_BOY + NS_ARA) }); maxY = Math.max(maxY, i * (NS_BOY + NS_ARA)); });
  return { konum, genislik: (Math.max(...katlar.keys()) + 1) * NS_KAT - (NS_KAT - NS_EN) + 80, yukseklik: maxY + NS_BOY + 80 };
}

export function NedenSonucGorunumu({ istemci, evren, merkez }: { istemci: Istemci; evren: string; merkez: string | null }) {
  const n = useYenile(istemci, evren);
  const takvim = useTakvim(istemci, evren);
  const [tumu, setTumu] = useState(!merkez);
  const [derinlik, setDerinlik] = useState(3);
  const [a, setA] = useState<NedenSonucAgi | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const merkezAdi = useKayitAdi(istemci, evren, merkez);
  useEffect(() => { if (merkez) setTumu(false); }, [merkez]);
  const etkin = merkez && !tumu ? merkez : null;
  useEffect(() => {
    istemci.iste('nedenSonucAgi', { evren, merkez: etkin, derinlik }).then((x) => { setA(x); setHata(null); }, (e) => setHata(hataYaz(e)));
  }, [evren, etkin, derinlik, n]);
  const y = useMemo(() => (a && a.dugumler.length ? nedenYerlesimi(a) : null), [a]);
  const ad = new Map((a?.dugumler ?? []).map((d) => [d.kod, d]));
  return (
    <div class="gorunum">
      <div class="satir">
        <span>Olay</span>
        <KayitSec istemci={istemci} evren={evren} secili={merkez && merkezAdi ? { kod: merkez, ad: merkezAdi } : null}
          sec={(s) => { if (s) { setTumu(false); git(`/e/${evren}/neden/${s.kod}`); } }} etiket="Bir olay seç" />
        <button class={`dugme kucuk ${tumu ? 'ana' : ''}`} aria-pressed={tumu} onClick={() => setTumu(!tumu)}>Bütün bağlar</button>
        {!tumu && (
          <label class="satir kucuk"><span class="soluk">Uzaklık</span>
            <select class="girdi kucuk-girdi" value={derinlik} onChange={(e) => setDerinlik(Number((e.target as HTMLSelectElement).value))}>
              {[1, 2, 3, 4, 5, 6].map((x) => <option value={x}>{x} adım</option>)}
            </select></label>
        )}
      </div>
      <p class="soluk kucuk">Yalnızca açıkça kurduğunuz “yol açtı, kolaylaştırdı, engelledi, tepki olarak gerçekleşti” bağları gösterilir. Aynı tarihte olmak neden bağı sayılmaz. Bu bağları olay sayfalarındaki “İlişkiler” bölümünden kurabilirsiniz.</p>
      {hata && <p class="hata">{hata}</p>}
      {a && !a.dugumler.length && <p class="soluk">Gösterilecek neden–sonuç bağı yok.</p>}
      {a && y && (
        <>
          <div class="cizim-alani" role="region" aria-label="Neden–sonuç çizimi">
            <svg class="neden-agi" width={y.genislik} height={y.yukseklik} viewBox={`-40 -40 ${y.genislik} ${y.yukseklik}`}>
              <defs>
                <marker id="ns-ok" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="ag-ok" /></marker>
                <marker id="ns-engel" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M8,0 L8,10" class="ns-engel-uc" /></marker>
              </defs>
              {a.kenarlar.map((e) => {
                const p = y.konum.get(e.a)!, q = y.konum.get(e.b)!;
                const ileri = q.x > p.x;
                const d = ileri
                  ? `M${p.x + NS_EN},${p.y + NS_BOY / 2} C${p.x + NS_EN + 50},${p.y + NS_BOY / 2} ${q.x - 50},${q.y + NS_BOY / 2} ${q.x},${q.y + NS_BOY / 2}`
                  : `M${p.x + NS_EN / 2},${p.y + NS_BOY} C${p.x + NS_EN / 2},${p.y + NS_BOY + 60} ${q.x + NS_EN / 2},${q.y + NS_BOY + 60} ${q.x + NS_EN / 2},${q.y + NS_BOY}`;
                return (
                  <path key={e.kod} d={d} class={`ns-kenar tur-${e.tur} ${e.zamanUyarisi ? 'zaman-uyarisi' : ''} karar-${e.karar}`} marker-end={e.tur === 'engelledi' ? 'url(#ns-engel)' : 'url(#ns-ok)'}>
                    <title>{`${ad.get(e.a)?.ad} → ${ad.get(e.b)?.ad}: ${e.aIcin.toLocaleLowerCase('tr-TR')}${e.zamanUyarisi ? '. ' + e.zamanUyarisi : ''}`}</title>
                  </path>
                );
              })}
              {a.dugumler.map((d) => {
                const p = y.konum.get(d.kod)!;
                return (
                  <a key={d.kod} href={`#/e/${evren}/neden/${d.kod}`} aria-label={d.ad}>
                    <g class={`soy-kutu ${grupSinifi(d.tur)} ${d.kod === a.merkez ? 'odak' : ''} karar-${d.karar}`} transform={`translate(${p.x},${p.y})`}>
                      <rect width={NS_EN} height={NS_BOY} rx={8} />
                      <text x={NS_EN / 2} y={20} text-anchor="middle" class="ad">{kisalt(d.ad, 22)}</text>
                      <text x={NS_EN / 2} y={37} text-anchor="middle" class="tur">{d.tarih ? kisalt(tarihAciklamasi(d.tarih, takvim), 26) : 'tarihsiz'}</text>
                    </g>
                  </a>
                );
              })}
            </svg>
          </div>
          <ul class="soy-aciklama kucuk soluk" aria-label="Çizgilerin anlamı">
            {(['neden', 'kolaylastirdi', 'engelledi', 'tepki'] as const).map((t) => (
              <li key={t}><svg width="36" height="10"><line class={`ns-kenar tur-${t}`} x1="0" y1="5" x2="36" y2="5" /></svg> {iliskiTuruBul(t).aIcin}</li>
            ))}
            <li><svg width="36" height="10"><line class="ns-kenar zaman-uyarisi" x1="0" y1="5" x2="36" y2="5" /></svg> Neden, sonucundan sonra görünüyor</li>
          </ul>
          {a.kenarlar.some((e) => e.zamanUyarisi) && (
            <div class="uyari kucuk" role="status">
              <strong>Tarih sırası tutmayan bağlar</strong>
              <ul>{a.kenarlar.filter((e) => e.zamanUyarisi).map((e) => <li key={e.kod}>{ad.get(e.a)?.ad} ({ad.get(e.a)?.tarih?.ifade}) → {ad.get(e.b)?.ad} ({ad.get(e.b)?.tarih?.ifade}): {e.aIcin.toLocaleLowerCase('tr-TR')}</li>)}</ul>
              <p class="soluk">Bu yalnızca bir uyarıdır. Bağ ya da tarihlerden biri bilerek böyle bırakılmış olabilir.</p>
            </div>
          )}
          <details>
            <summary>Bağların listesi ({a.kenarlar.length})</summary>
            <ul class="kucuk">{a.kenarlar.map((e) => <li key={e.kod}>{ad.get(e.a)?.ad} → {ad.get(e.b)?.ad}: {e.aIcin.toLocaleLowerCase('tr-TR')}</li>)}</ul>
          </details>
        </>
      )}
    </div>
  );
}

// ---------- Kurgu hatları ----------
const HAT_ISARETI: Record<string, string> = { gelisme: '●', ipucu_planlandi: '○', ipucu_yerlesti: '◆', ipucu_karsilik: '★', ipucu_vazgecildi: '×' };

export function KurguHatlariGorunumu({ istemci, evren }: { istemci: Istemci; evren: string }) {
  const n = useYenile(istemci, evren);
  const [k, setK] = useState<KurguHatlari | null>(null);
  useEffect(() => { istemci.iste('kurguHatlari', { evren }).then(setK, () => setK({ hatlar: [] })); }, [evren, n]);
  if (!k) return <p class="soluk">Açılıyor…</p>;
  if (!k.hatlar.length) return <p class="soluk">Henüz kurgu hattı yok. “Kurgu hattı” türünde bir kayıt açın, sonra sahne sayfalarındaki “Bağlı olduğu kurgu hattı” ilişkisiyle sahneleri ona bağlayın.</p>;
  return (
    <div class="gorunum">
      <p class="soluk kucuk">Her hat için eserin sahneleri okuma sırasıyla gösterilir; hatta bağlı sahneler işaretlidir. {Object.entries(HAT_ISARETI).map(([r, i]) => `${i} ${rolAdi('kurgu_hattinda', r)}`).join(' · ')}</p>
      {k.hatlar.map((h) => (
        <section key={h.kod} class="kart hat">
          <div class="satir"><h3><a href={`#/e/${evren}/k/${h.kod}`}>{h.ad}</a></h3> <KararRozeti karar={h.karar} />
            {Object.keys(h.ipucu).length > 0 && <span class="soluk kucuk">İpuçları: {Object.entries(h.ipucu).map(([r, s]) => `${s} ${(rolAdi('kurgu_hattinda', r) ?? '').replace('İpucu: ', '')}`).join(', ')}</span>}
          </div>
          {!h.eserler.length && !h.yerlesmemis.length && <p class="soluk kucuk">Bu hatta bağlı sahne yok.</p>}
          {h.eserler.map((x) => (
            <div key={x.eser.kod} class="hat-eser">
              <div class="kucuk"><strong>{x.eser.ad}</strong> <span class="soluk">· {x.toplam} sahne{x.sonrakiSahne !== null && (x.sonrakiSahne === 0 ? ' · son bağlı sahne eserin son sahnesi' : ` · son bağlı sahneden sonra ${x.sonrakiSahne} sahne var`)}</span></div>
              <ol class="hat-seridi" aria-label={`${x.eser.ad} sahneleri`}>
                {x.sahneler.map((s) => (
                  <li key={s.kod} class={s.baglar.length ? 'bagli' : ''} title={`${s.sira}. ${s.ad}${s.bolum ? ` (${s.bolum})` : ''}${s.baglar.map((b) => `\n${b.rolAdi ?? ''}${b.aciklama ? ': ' + b.aciklama : ''}`).join('')}`}>
                    <a href={`#/e/${evren}/k/${s.kod}`} aria-label={`${s.sira}. ${s.ad}`}>{s.baglar.length ? s.baglar.map((b) => HAT_ISARETI[b.rol ?? ''] ?? '●').join('') : ''}</a>
                  </li>
                ))}
              </ol>
              <ul class="kucuk hat-listesi">
                {x.sahneler.filter((s) => s.baglar.length).map((s) => (
                  <li key={s.kod}>{s.sira}. <a href={`#/e/${evren}/k/${s.kod}`}>{s.ad}</a>{s.bolum && <span class="soluk"> · {s.bolum}</span>} — {s.baglar.map((b) => `${b.rolAdi ?? ''}${b.aciklama ? ` (${b.aciklama})` : ''}`).join('; ')}</li>
                ))}
              </ul>
            </div>
          ))}
          {h.yerlesmemis.length > 0 && <p class="kucuk soluk">Hiçbir esere yerleştirilmemiş sahneler: {h.yerlesmemis.map((y) => y.ad).join(', ')}</p>}
        </section>
      ))}
    </div>
  );
}

// ---------- Bölüm × kayıt matrisi ----------
const KATMANLAR = [
  { kod: 'bulunuyor', ad: 'Sahnede bulunuyor', kisa: 'B' },
  { kod: 'aniliyor', ad: 'Anılıyor', kisa: 'A' },
  { kod: 'bakis', ad: 'Bakış açısı', kisa: 'G' },
  { kod: 'etki', ad: 'Olay etkisi', kisa: 'E' },
  { kod: 'bilgi', ad: 'Bilgi edinme', kisa: 'Ö' },
  { kod: 'okur', ad: 'Okura açıklanma', kisa: 'O' },
] as const;

export function BolumMatrisiGorunumu({ istemci, evren, eser }: { istemci: Istemci; evren: string; eser: string | null }) {
  const n = useYenile(istemci, evren);
  const [eserler, setEserler] = useState<{ kod: string; ad: string }[] | null>(null);
  const [tur, setTur] = useState('');
  const [katman, setKatman] = useState<string[]>(KATMANLAR.map((k) => k.kod));
  const [m, setM] = useState<BolumMatrisi | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  useEffect(() => { istemci.iste('eserler', { evren }).then(setEserler, () => setEserler([])); }, [evren, n]);
  const secili = eser ?? (eserler?.length === 1 ? eserler[0].kod : null);
  useEffect(() => {
    if (!secili) { setM(null); return; }
    istemci.iste('bolumMatrisi', { evren, eser: secili, turler: tur ? [tur] : null }).then((x) => { setM(x); setHata(null); }, (e) => setHata(hataYaz(e)));
  }, [evren, secili, tur, n]);
  if (!eserler) return <p class="soluk">Açılıyor…</p>;
  if (!eserler.length) return <p class="soluk">Henüz eser yok. “Eser” türünde bir kayıt açıp bölümlerini ve sahnelerini ekleyebilirsiniz.</p>;
  const turler = m ? [...new Set(m.satirlar.map((s) => s.kayit.tur))] : [];
  return (
    <div class="gorunum">
      <div class="satir">
        <label class="satir"><span>Eser</span>
          <select class="girdi kucuk-girdi" value={secili ?? ''} onChange={(e) => { const v = (e.target as HTMLSelectElement).value; if (v) git(`/e/${evren}/matris/${v}`); }}>
            <option value="">Seçin…</option>
            {eserler.map((x) => <option value={x.kod}>{x.ad}</option>)}
          </select></label>
        <select class="girdi kucuk-girdi" aria-label="Kayıt türü" value={tur} onChange={(e) => setTur((e.target as HTMLSelectElement).value)}>
          <option value="">Bütün kayıt türleri</option>
          {(tur ? [tur, ...turler.filter((t) => t !== tur)] : turler).map((t) => <option value={t}>{turBul(t).ad}</option>)}
        </select>
        {KATMANLAR.map((k) => (
          <label key={k.kod} class="satir kucuk"><input type="checkbox" checked={katman.includes(k.kod)}
            onChange={(e) => setKatman((e.target as HTMLInputElement).checked ? [...katman, k.kod] : katman.filter((x) => x !== k.kod))} /> {k.kisa}: {k.ad}</label>
        ))}
      </div>
      <p class="soluk kucuk">Her hücre, seçili katmanların her birinin kaç sahnede görüldüğünü gösterir. “Görünüyor” sütunu, kaydın bizzat bulunduğu sahnelerin sayısıdır. “Konu oluyor” sütunu, herhangi bir biçimde yer aldığı sahnelerin sayısıdır. “Bilgi edinme”, kaydın o sahnede bir şey öğrendiğini gösterir. “Okura açıklanma” ise eserin okurunun o kayıtla ilgili bir şeyi o sahnede öğrendiğini gösterir.</p>
      {hata && <p class="hata">{hata}</p>}
      {m && !m.sutunlar.length && <p class="soluk">Bu eserde sahne yok.</p>}
      {m && m.sutunlar.length > 0 && (
        <div class="tablo-kap">
          <table class="matris">
            <thead><tr><th scope="col">Kayıt</th>{m.sutunlar.map((s) => <th key={s.kod} scope="col"><a href={`#/e/${evren}/k/${s.kod}`}>{kisalt(s.ad, 18)}</a><div class="soluk kucuk">{s.sahneSayisi} sahne</div></th>)}<th scope="col">Görünüyor</th><th scope="col">Konu oluyor</th></tr></thead>
            <tbody>
              {m.satirlar.map((r) => (
                <tr key={r.kayit.kod}>
                  <th scope="row"><a href={`#/e/${evren}/k/${r.kayit.kod}`}>{r.kayit.ad}</a> <span class="soluk kucuk">{turBul(r.kayit.tur).ad}</span></th>
                  {r.hucreler.map((h, i) => {
                    const parca = KATMANLAR.filter((k) => katman.includes(k.kod) && h[k.kod] > 0);
                    return <td key={i} class={parca.length ? 'dolu' : ''} title={KATMANLAR.map((k) => `${k.ad}: ${h[k.kod]}`).join('\n')}>{parca.map((k) => `${k.kisa}${h[k.kod] > 1 ? h[k.kod] : ''}`).join(' ')}</td>;
                  })}
                  <td>{r.gorunduguSahne}</td><td>{r.konuOlduguSahne}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!m.satirlar.length && <p class="soluk">Bu eserin sahnelerinde yer alan kayıt yok.</p>}
        </div>
      )}
    </div>
  );
}
