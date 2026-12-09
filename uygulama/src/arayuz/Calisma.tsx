// Yazarken çalışma alanı: özet kartı (§5.3), yan panel (§5.4), komut paleti (§5.8) ve kaldığın yer (§5.9).
// Yan paneldeki kayıtlar ve imleç "kaldığın yer" olarak saklanır ve eşitlemeyle öbür cihazlara gider; panelin
// açık ya da küçük olması cihaza özeldir.
import { createContext } from 'preact';
import { useYumusakKapanis } from './kapanis';
import { PALET_OLAYI } from './yonlendirme';
import { ekranUyar, useSurukleKapat } from './surukle-kapat';
import { useGeriIleKapat } from './geri-kapat';
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import type { AramaSonucu, DurumSatiri, IliskiSatiri, Kayit, KayitOzeti, Spans } from '../veri/api';
import type { EvrenTarihi } from '../alan/tarih';
import { gecerlilik } from '../alan/durum';
import { aralikYazi } from './Anlati';
import { degerMetni, useKayitSablonu } from './Sablon';
import { yasHesapla } from '../alan/yas';
import { useTakvim } from './Takvim';
import { TURLER, turBul, grupSinifi } from '../alan/turler';
import { katla } from '../alan/turkce';
import { KararRozeti } from './ortak';
import { Gorsel } from './gorsel';
import { MetinGorunumu } from './MetinEditoru';
import { duzMetindenSpans } from '../alan/metin-sema';
import { git } from './Uygulama';
import { ANA_SAYFALAR, DIGER_SAYFALAR, GORUNUMLER } from './Kabuk';
import { KIP_ADI, kipKapsar, kipOku, MENU_KIPI, sabitlerOku } from './kip';
import { yazarlikRehberiAc } from './YazarlikRehberi';
import { YAZARLIK_KONULARI } from './yazarlik-rehberi';
import { HesapPenceresi, type HesapTuru } from './Hesaplar';
import type { YasananSure } from '../veri/api';
import { DAKTILO_OLAYI, KISAYOLLAR, KISAYOL_OLAYI, ODAK_OLAYI, kisayolTusu } from './kisayollar';

export interface PaletBaglami { bagla?: () => void; hesap?: (h: HesapTuru) => void; /** Kapandıktan sonra başarısız olan komutun hatası: palet onu göstererek yeniden açılır. */ hata?: string }

export interface CalismaDenetimi {
  evren: string | null;
  /** Ana alanda açık kayıt (yan panel, açık sahnenin tarihine göre gösterir). */
  acikKayit: string | null;
  yanPanel: string[];
  yanPanelAc(kod: string): void;
  yanPanelKapat(kod?: string): void;
  ozetAc(kod: string, yer: DOMRect): void;
  paletAc(baglam?: PaletBaglami): void;
  /** Editör imleci değişti (kaldığın yer). */
  konumBildir(kayit: string, konum: number): void;
  /** Kayıt sayfası açıldı: kaldığın yere dönülüyorsa imlecin konumu bir kez verilir. */
  konumAl(kayit: string): number | null;
  /** Masa'daki "Devam et". */
  /** Anlatı parçaları (sahne, bölüm, eser) yazma ekranında açılır. */
  devamEt(y: { kayit: string | null; konum: number | null; yanPanel: string[]; tur?: string | null }): void;
  notYaz(not: string): void;
}

const Baglam = createContext<CalismaDenetimi | null>(null);
export const useCalisma = () => useContext(Baglam);

const YAZMA_ARALIGI = 2500;
/** Yazma ekranında açılan türler (§5.10). */
export const YAZMA_TURLERI = ['sahne', 'bolum', 'eser'];
const panelAnahtari = 'dunya-atlasi:yan-panel-kucuk';

export function CalismaSaglayici({ istemci, evren, kayit, children }: {
  istemci: Istemci; evren: string | null; kayit: string | null; children: preact.ComponentChildren;
}) {
  const [paneller, setPaneller] = useState<Record<string, string[]>>({});
  const [aktif, setAktif] = useState<string | null>(null);
  const [kart, setKart] = useState<{ kod: string; yer: DOMRect } | null>(null);
  const [palet, setPalet] = useState<PaletBaglami | null>(null);
  const [kisayolAcik, setKisayolAcik] = useState(false);
  const [hesap, setHesap] = useState<HesapTuru | null>(null);
  const [kucuk, setKucuk] = useState(() => { try { return localStorage.getItem(panelAnahtari) === '1'; } catch { return false; } });
  const kucult = (v: boolean) => { setKucuk(v); try { localStorage.setItem(panelAnahtari, v ? '1' : '0'); } catch { /* yok */ } };
  // yanPanel: kayıtlı yan panel sekmeleri (bu oturumda panel değişmediyse korunur); yuklendi: kayıtlı yer okundu mu.
  const yer = useRef<{ evren: string; kayit: string | null; konum: number | null; not: string; yanPanel: string[]; yuklendi: boolean } | null>(null);
  const bekleyenKonum = useRef<{ kayit: string; konum: number } | null>(null);
  const yazZamanlayici = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelRef = useRef(paneller);
  panelRef.current = paneller;

  const yanPanel = evren ? paneller[evren] ?? [] : [];

  /** Kaldığın yer, değişiklikten kısa süre sonra yazılır (her imleç hareketinde değil). */
  const yazPlanla = () => {
    if (yazZamanlayici.current) clearTimeout(yazZamanlayici.current);
    yazZamanlayici.current = setTimeout(() => {
      yazZamanlayici.current = null;
      const y = yer.current;
      if (!y) return;
      // Kayıtlı yer henüz okunmadıysa beklenir: notu ve yan panel sekmeleri boş değerle ezilmesin.
      if (!y.yuklendi) { yazPlanla(); return; }
      void istemci.iste('kaldigiYerYaz', { evren: y.evren, yer: { kayit: y.kayit, konum: y.konum, yanPanel: panelRef.current[y.evren] ?? y.yanPanel, not: y.not } }).catch(() => {});
    }, YAZMA_ARALIGI);
  };

  // Evren değişince önceki notu öğren (yeni yazmalar onu korusun).
  useEffect(() => {
    if (!evren) { yer.current = null; return; }
    yer.current = { evren, kayit: null, konum: null, not: '', yanPanel: [], yuklendi: false };
    istemci.iste('kaldigiYer', { evren }).then((b) => {
      if (yer.current?.evren !== evren) return;
      yer.current.not = b?.not ?? '';
      yer.current.yanPanel = b?.yanPanel ?? [];
      yer.current.yuklendi = true;
      if (!kayit) { yer.current.kayit = b?.kayit ?? null; yer.current.konum = b?.konum ?? null; }
    }, () => { if (yer.current?.evren === evren) yer.current.yuklendi = true; });
  }, [evren]);

  // Açık kayıt sayfası kaldığın yerdir.
  useEffect(() => {
    if (!evren || !kayit || !yer.current || yer.current.evren !== evren) return;
    if (yer.current.kayit !== kayit) { yer.current.kayit = kayit; yer.current.konum = null; yazPlanla(); }
  }, [evren, kayit]);

  useEffect(() => { setKart(null); }, [evren, kayit]);

  const d: CalismaDenetimi = {
    evren, yanPanel, acikKayit: kayit,
    yanPanelAc(kod) {
      if (!evren) return;
      setPaneller((p) => ({ ...p, [evren]: [...(p[evren] ?? []).filter((x) => x !== kod), kod].slice(-8) }));
      setAktif(kod);
      setKart(null);
      kucult(false);
      yazPlanla();
    },
    yanPanelKapat(kod) {
      if (!evren) return;
      setPaneller((p) => ({ ...p, [evren]: kod ? (p[evren] ?? []).filter((x) => x !== kod) : [] }));
      yazPlanla();
    },
    ozetAc(kod, r) { setKart({ kod, yer: r }); },
    paletAc(b) { setKart(null); setPalet(b ?? {}); },
    konumBildir(k, konum) {
      if (!yer.current || !evren) return;
      yer.current.kayit = k; yer.current.konum = konum;
      yazPlanla();
    },
    konumAl(k) {
      const b = bekleyenKonum.current;
      if (!b || b.kayit !== k) return null;
      bekleyenKonum.current = null;
      return b.konum;
    },
    devamEt(y) {
      if (!evren) return;
      setPaneller((p) => ({ ...p, [evren]: y.yanPanel }));
      if (y.yanPanel.length) setAktif(y.yanPanel[y.yanPanel.length - 1]);
      if (y.kayit) {
        if (y.konum !== null) bekleyenKonum.current = { kayit: y.kayit, konum: y.konum };
        git(`/e/${evren}/${YAZMA_TURLERI.includes(y.tur ?? '') ? 'yaz' : 'k'}/${y.kayit}`);
      }
    },
    notYaz(not) {
      if (!yer.current) return;
      yer.current.not = not;
      yazPlanla();
    },
  };
  const denetim = useMemo(() => d, [evren, kayit, paneller]);
  const dRef = useRef(denetim);
  dRef.current = denetim;

  // Sayfadan çıkarken bekleyen yazma hemen yapılır.
  useEffect(() => {
    const cik = () => {
      if (!yazZamanlayici.current || !yer.current?.yuklendi) return;
      clearTimeout(yazZamanlayici.current); yazZamanlayici.current = null;
      const y = yer.current;
      void istemci.iste('kaldigiYerYaz', { evren: y.evren, yer: { kayit: y.kayit, konum: y.konum, yanPanel: panelRef.current[y.evren] ?? y.yanPanel, not: y.not } }).catch(() => {});
    };
    const gizlenince = () => { if (document.visibilityState === 'hidden') cik(); };
    document.addEventListener('visibilitychange', gizlenince);
    addEventListener('pagehide', cik);
    return () => { document.removeEventListener('visibilitychange', gizlenince); removeEventListener('pagehide', cik); };
  }, []);

  // Klavye: Ctrl+K komut paleti; metin dışındayken "/" da açar (§5.8).
  useEffect(() => {
    const tus = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); dRef.current.paletAc(); return; }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !yaziAlaniMi(e.target)) { e.preventDefault(); dRef.current.paletAc(); return; }
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !yaziAlaniMi(e.target)) { e.preventDefault(); setPalet(null); setKisayolAcik(true); }
    };
    const palet = () => dRef.current.paletAc();
    const kisayol = () => { setPalet(null); setKisayolAcik(true); };
    addEventListener('keydown', tus);
    addEventListener(PALET_OLAYI, palet);
    addEventListener(KISAYOL_OLAYI, kisayol);
    return () => { removeEventListener('keydown', tus); removeEventListener(PALET_OLAYI, palet); removeEventListener(KISAYOL_OLAYI, kisayol); };
  }, []);

  // Bağlantının üzerine gelince özet kartı (§5.3); dokunmatikte basılı tutunca.
  useEffect(() => {
    let zamanlayici: ReturnType<typeof setTimeout> | null = null;
    // Düzenlenen metindeki bağlantıda kendi birleşik kartı açılır (§5.3, K43); bu kart yalnız öbür yerlerdeki bağlantılar için.
    const bagBul = (t: EventTarget | null) => (t instanceof Element && !t.closest('.ProseMirror[contenteditable="true"]') ? t.closest('a.bag[data-kayit]') as HTMLElement | null : null);
    // Parmakla dokunuş da "üzerine gelme" olayı üretir; o zaman özet kartı açılmaz (dokunuşta terim kartı ya da
    // bağlantının kendisi yeter, kart basılı tutunca ya da bilgi düğmesiyle açılır). Kalemle üzerine gelmek kartı açar.
    const uzerine = (e: PointerEvent) => {
      const a = bagBul(e.target);
      if (zamanlayici) { clearTimeout(zamanlayici); zamanlayici = null; }
      if (!a || !dRef.current.evren || e.pointerType === 'touch') return;
      zamanlayici = setTimeout(() => dRef.current.ozetAc(a.dataset.kayit!, a.getBoundingClientRect()), 450);
    };
    const basiliTut = (e: MouseEvent) => {
      const a = bagBul(e.target);
      if (!a || !dRef.current.evren) return;
      e.preventDefault();
      dRef.current.ozetAc(a.dataset.kayit!, a.getBoundingClientRect());
    };
    // Yan paneldeki ve salt okunur metinlerdeki bağlantıya tıklamak kaydı yan panelde açar.
    const tikla = (e: MouseEvent) => {
      const a = bagBul(e.target);
      if (!a || !a.closest('.salt-okunur')) return;
      e.preventDefault();
      dRef.current.yanPanelAc(a.dataset.kayit!);
    };
    document.addEventListener('pointerover', uzerine);
    document.addEventListener('contextmenu', basiliTut);
    document.addEventListener('click', tikla);
    return () => { document.removeEventListener('pointerover', uzerine); document.removeEventListener('contextmenu', basiliTut); document.removeEventListener('click', tikla); };
  }, []);

  return (
    <Baglam.Provider value={denetim}>
      <div class={yanPanel.length ? `calisma yan-panel-acik${kucuk ? ' yan-panel-kucuk' : ''}` : 'calisma'}>
        {children}
      </div>
      {evren && yanPanel.length > 0 && (
        <YanPanel istemci={istemci} evren={evren} kodlar={yanPanel} aktif={aktif && yanPanel.includes(aktif) ? aktif : yanPanel[yanPanel.length - 1]}
          sec={setAktif} kapat={(k) => denetim.yanPanelKapat(k)} kucuk={kucuk} kucult={kucult} />
      )}
      {evren && kart && <OzetKarti istemci={istemci} evren={evren} kod={kart.kod} yer={kart.yer} kapat={() => setKart(null)}
        yanPanelde={() => denetim.yanPanelAc(kart.kod)} />}
      {kisayolAcik && <KisayolListesi kapat={() => setKisayolAcik(false)} />}
      {palet && <KomutPaleti key={palet.hata ?? ''} istemci={istemci} evren={evren} baglam={{ ...palet, hesap: setHesap }} kapat={() => setPalet(null)}
        hataylaAc={(hata) => setPalet({ ...palet, hata })} />}
      {evren && hesap && <HesapPenceresi istemci={istemci} evren={evren} tur={hesap} kapat={() => setHesap(null)} />}
    </Baglam.Provider>
  );
}

const yaziAlaniMi = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

// ---------- Özet kartı ----------
function OzetKarti({ istemci, evren, kod, yer, kapat, yanPanelde }: {
  istemci: Istemci; evren: string; kod: string; yer: DOMRect; kapat: () => void; yanPanelde: () => void;
}) {
  const [k, setK] = useState<Kayit | null>(null);
  const [yok, setYok] = useState(false);
  const kutu = useRef<HTMLDivElement>(null);
  useEffect(() => { istemci.iste('kayit', { evren, kod }).then(setK, () => setYok(true)); }, [kod]);
  useEffect(() => {
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') kapat(); };
    // Kartın ve bağlantının dışına çıkınca kapanır.
    const disari = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (kutu.current?.contains(t)) return;
      if (t?.closest?.(`a.bag[data-kayit="${CSS.escape(kod)}"]`)) return;
      kapat();
    };
    const zaman = setTimeout(() => document.addEventListener('mouseover', disari), 200);
    addEventListener('keydown', tus);
    document.addEventListener('pointerdown', disari);
    return () => { clearTimeout(zaman); removeEventListener('keydown', tus); document.removeEventListener('mouseover', disari); document.removeEventListener('pointerdown', disari); };
  }, [kod]);
  const genislik = Math.min(340, innerWidth - 16);
  const left = Math.max(8, Math.min(yer.left, innerWidth - genislik - 8));
  const asagi = yer.bottom + 220 < innerHeight;
  const stil = { left: `${left}px`, width: `${genislik}px`, ...(asagi ? { top: `${yer.bottom + 6}px` } : { bottom: `${innerHeight - yer.top + 6}px` }) };
  const tur = k ? turBul(k.tur) : null;
  return (
    <div ref={kutu} class="ozet-karti kart" style={stil} role="dialog" aria-label="Kaydın özeti">
      {yok ? <p class="soluk kucuk">Bu kayıt bulunamadı.</p> : !k ? <p class="soluk kucuk">Açılıyor…</p> : (
        <>
          <div class="satir" style="flex-wrap:nowrap;align-items:flex-start">
            {k.gorsel ? <Gorsel istemci={istemci} evren={evren} ad={k.gorsel} sinif="ozet-gorseli" /> : <span class={`tur-rozeti ${grupSinifi(tur!)}`} aria-hidden="true">{tur!.kisa}</span>}
            <div style="min-width:0">
              <strong>{k.ad}</strong> <KararRozeti karar={k.karar} />
              <div class="soluk kucuk">{ayirtEtme(k)}</div>
            </div>
          </div>
          {k.ozet && <p class="kucuk" style="margin:8px 0 0">{k.ozet}</p>}
          {(k.tarih ?? k.sahneTarihi) && <p class="soluk kucuk" style="margin:4px 0 0">Evren tarihi: {(k.tarih ?? k.sahneTarihi)!.ifade}</p>}
          {k.lakaplar.length > 0 && <p class="soluk kucuk" style="margin:4px 0 0">Başka adları: {k.lakaplar.join(', ')}</p>}
          {k.silindi && <p class="uyari kucuk" style="margin-top:6px">Bu kayıt çöp kutusunda.</p>}
          <div class="satir" style="margin-top:10px">
            <button class="dugme kucuk" onClick={() => { kapat(); git(`/e/${evren}/k/${k.kod}`); }}>Aç</button>
            <button class="dugme kucuk" onClick={yanPanelde}>Yan panelde aç</button>
          </div>
        </>
      )}
    </div>
  );
}

/** Ayırt etme satırı (F19): aynı adlı kayıtları türü ve özetiyle ayırır. */
export const ayirtEtme = (k: Pick<KayitOzeti, 'tur' | 'ozet'>) => [turBul(k.tur).ad, k.ozet].filter(Boolean).join(' · ');

// ---------- Yan panel ----------
// Genişlik (taslak 3A, 6 Kasım): panelin sol kenarından sürüklenir ya da kenara odaklanıp ok tuşlarıyla değişir; çift
// tıklama ilk genişliğe döndürür. Bu cihazda hatırlanır, eşitlenmez (§5.9). Dar ekranda panel alttan açılır, tutamak yoktur.
const PANEL_ANAHTARI = 'dunya-atlasi:yan-panel-genisligi';
export const PANEL_ILK = 380, PANEL_EN_AZ = 320, PANEL_EN_COK = 640;
const panelSiniri = (g: number) => Math.round(Math.max(PANEL_EN_AZ, Math.min(PANEL_EN_COK, Math.min(g, innerWidth - 360))));
function panelGenisligiUygula(g: number) { document.documentElement.style.setProperty('--yan-panel-genislik', `${g}px`); }
function panelGenisligiOku(): number {
  try { const g = Number(localStorage.getItem(PANEL_ANAHTARI)); return Number.isFinite(g) && g > 0 ? panelSiniri(g) : PANEL_ILK; } catch { return PANEL_ILK; }
}

function PanelTutamagi() {
  const [g, setG] = useState(panelGenisligiOku);
  useEffect(() => { panelGenisligiUygula(g); }, []);
  const ayarla = (y: number, kalici = true) => {
    const s = panelSiniri(y);
    setG(s); panelGenisligiUygula(s);
    if (kalici) try { localStorage.setItem(PANEL_ANAHTARI, String(s)); } catch { /* yok */ }
  };
  return (
    <div class="panel-tutamagi" role="separator" aria-orientation="vertical" aria-label="Yan panelin genişliği"
      aria-valuemin={PANEL_EN_AZ} aria-valuemax={PANEL_EN_COK} aria-valuenow={g} tabIndex={0}
      title="Sürükleyerek genişletin; çift tıklama ilk genişliğe döndürür"
      onPointerDown={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.setPointerCapture(e.pointerId); e.preventDefault();
        document.documentElement.classList.add('panel-surukleniyor');
        const tasi = (m: PointerEvent) => ayarla(innerWidth - m.clientX, false);
        const birak = (m: PointerEvent) => {
          ayarla(innerWidth - m.clientX);
          document.documentElement.classList.remove('panel-surukleniyor');
          el.removeEventListener('pointermove', tasi); el.removeEventListener('pointerup', birak); el.removeEventListener('pointercancel', birak);
        };
        el.addEventListener('pointermove', tasi); el.addEventListener('pointerup', birak); el.addEventListener('pointercancel', birak);
      }}
      onDblClick={() => ayarla(PANEL_ILK)}
      onKeyDown={(e) => {
        const adim = e.shiftKey ? 64 : 16;
        const y = e.key === 'ArrowLeft' ? g + adim : e.key === 'ArrowRight' ? g - adim : e.key === 'Home' ? PANEL_EN_AZ : e.key === 'End' ? PANEL_EN_COK : null;
        if (y === null) return;
        e.preventDefault(); ayarla(y);
      }} />
  );
}
function YanPanel({ istemci, evren, kodlar, aktif, sec, kapat, kucuk, kucult }: {
  istemci: Istemci; evren: string; kodlar: string[]; aktif: string; sec: (k: string) => void; kapat: (k?: string) => void;
  kucuk: boolean; kucult: (v: boolean) => void;
}) {
  const [adlar, setAdlar] = useState<Record<string, string>>({});
  const [surum, setSurum] = useState(0);
  // Panel geldiği yöne sürüklenerek kapanır: geniş ekranda sağa (her yerinden), dar ekranda alttan geldiği için aşağı
  // (yalnız başlığından; içerik aşağı kaydırılırken kapanmasın). Geri hareketi de kapatır.
  const panelRef = useRef<HTMLElement>(null);
  useSurukleKapat(panelRef, () => kapat(), {
    yon: () => (ekranUyar('(max-width: 900px)') ? 'asagi' : 'sag'),
    bolge: (yon) => (yon === 'asagi' || kucuk ? '.yan-panel-basi' : null),
  });
  useGeriIleKapat(true, () => kapat());
  useEffect(() => {
    for (const k of kodlar) if (!adlar[k]) istemci.iste('kayit', { evren, kod: k }).then((x) => setAdlar((a) => ({ ...a, [k]: x.ad })), () => setAdlar((a) => ({ ...a, [k]: 'Bulunamadı' })));
    // Kayıt değişince adlar silinir; yeniden okunmazsa sekme adı "…" kalıyordu.
  }, [kodlar.join(), surum]);
  useEffect(() => istemci.dinle((d) => { if (d.evren === evren && (!d.kayitlar.length || d.kayitlar.some((k) => kodlar.includes(k)))) { setSurum((s) => s + 1); setAdlar({}); } }), [evren, kodlar.join()]);
  return (
    <aside ref={panelRef} class={kucuk ? 'yan-panel kucuk' : 'yan-panel'} aria-label="Yan panel">
      {!kucuk && <PanelTutamagi />}
      <div class="yan-panel-basi">
        <div class="yan-sekmeler" role="tablist">
          {kodlar.map((k) => (
            <span class="yan-sekme" key={k} role="tab" aria-selected={k === aktif}>
              <button class="yan-sekme-ad" onClick={() => { sec(k); kucult(false); }}>{adlar[k] ?? '…'}</button>
              <button class="yan-sekme-kapat" aria-label={`${adlar[k] ?? 'Kayıt'} sekmesini kapat`} onClick={() => kapat(k)}>×</button>
            </span>
          ))}
        </div>
        <button class="dugme sade kucuk" onClick={() => kucult(!kucuk)}>{kucuk ? 'Büyüt' : 'Küçült'}</button>
        <button class="dugme sade kucuk" onClick={() => kapat()}>Kapat</button>
      </div>
      {!kucuk && <YanPanelKaydi key={`${aktif}-${surum}`} istemci={istemci} evren={evren} kod={aktif} />}
    </aside>
  );
}

/** Aynı adlı, tarihsiz ilişkiler tek satırda toplanır ("Yer aldığı sahne: Arşiv, Mühür"); tarihli olan kendi satırındadır. */
function iliskiGruplari(l: IliskiSatiri[]): IliskiSatiri[][] {
  const gruplar: IliskiSatiri[][] = [];
  const yer = new Map<string, IliskiSatiri[]>();
  for (const i of l) {
    if (i.baslangic || i.bitis) { gruplar.push([i]); continue; }
    const g = yer.get(i.etiket);
    if (g) g.push(i); else { const y = [i]; yer.set(i.etiket, y); gruplar.push(y); }
  }
  return gruplar;
}

/** Yan paneldeki kayıt görünümü; konu dosyasında kart olarak da kullanılır (K39, öneri 12, §3.1 birleşik çalışma sayfası). */
export function YanPanelKaydi({ istemci, evren, kod }: { istemci: Istemci; evren: string; kod: string }) {
  const d = useCalisma();
  const [k, setK] = useState<Kayit | null>(null);
  const [metin, setMetin] = useState<Spans | null>(null);
  const [iliskiler, setIliskiler] = useState<IliskiSatiri[]>([]);
  const [hata, setHata] = useState<string | null>(null);
  const [yenile, setYenile] = useState(0);
  useEffect(() => {
    istemci.iste('kayit', { evren, kod }).then(setK, (e) => setHata((e as Error).message));
    istemci.iste('metinAc', { evren, kayit: kod, alan: 'govde' }).then((m) => setMetin(m.spans), () => {});
    istemci.iste('iliskiler', { evren, kod }).then(setIliskiler, () => {});
  }, [kod, yenile]);
  // Ana alanda bir sahne ya da olay açıksa kayıt o anın evren tarihindeki hâliyle gösterilir (§3.5).
  const ana = d?.acikKayit && d.acikKayit !== kod ? d.acikKayit : null;
  const [an, setAn] = useState<{ ad: string; tarih: EvrenTarihi | null } | null>(null);
  const [durumlar, setDurumlar] = useState<DurumSatiri[]>([]);
  useEffect(() => {
    let iptal = false;
    (async () => {
      const a = ana ? await istemci.iste('kayit', { evren, kod: ana }).catch(() => null) : null;
      const anli = a && (a.tur === 'sahne' || a.tur === 'olay') ? a : null;
      const r = await istemci.iste('durumlar', { evren, kod, an: anli?.kod ?? null });
      if (iptal) return;
      setAn(anli ? { ad: anli.ad, tarih: r.an } : null);
      setDurumlar(anli ? r.durumlar.filter((x) => x.gecerli !== 'hayir') : r.durumlar);
    })().catch(() => {});
    return () => { iptal = true; };
  }, [kod, ana, yenile]);
  const ks = useKayitSablonu(istemci, evren, kod);
  const takvim = useTakvim(istemci, evren);
  const [yasanan, setYasanan] = useState<YasananSure | null>(null);
  useEffect(() => {
    let etkin = true;
    setYasanan(null);
    if (ana) istemci.iste('yasananSure', { evren, kisi: kod, olay: ana }).then((s) => { if (etkin) setYasanan(s); }, () => {});
    return () => { etkin = false; };
  }, [evren, kod, ana]);
  if (hata) return <p class="hata kucuk" style="padding:12px">{hata}</p>;
  if (!k) return <p class="soluk kucuk" style="padding:12px">Açılıyor…</p>;
  const tarih = k.tarih ?? k.sahneTarihi;
  const yas = an?.tarih && ks ? yasHesapla((ks.degerler.dogum as EvrenTarihi) ?? null, an.tarih, (ks.degerler.olum as EvrenTarihi) ?? null, takvim)?.metin ?? null : null;
  return (
    <div class="yan-panel-ic">
      <div class="satir" style="flex-wrap:nowrap;align-items:flex-start">
        {k.gorsel ? <Gorsel istemci={istemci} evren={evren} ad={k.gorsel} sinif="ozet-gorseli" /> : <span class={`tur-rozeti ${grupSinifi(turBul(k.tur))}`} aria-hidden="true">{turBul(k.tur).kisa}</span>}
        <div style="min-width:0">
          <h2 style="font-size:1.1rem">{k.ad} <KararRozeti karar={k.karar} /></h2>
          <div class="soluk kucuk">{ayirtEtme(k)}</div>
        </div>
      </div>
      {tarih && <p class="soluk kucuk">Evren tarihi: {tarih.ifade}</p>}
      {k.lakaplar.length > 0 && <p class="soluk kucuk">Başka adları: {k.lakaplar.join(', ')}</p>}
      {ks && ks.sablon.alanlar.some((a) => ks.degerler[a.kod] != null) && (
        <ul class="yan-iliskiler">
          {ks.sablon.alanlar.filter((a) => ks.degerler[a.kod] != null).map((a) => <li key={a.kod}><span class="soluk">{a.ad}:</span> {degerMetni(a, ks.degerler[a.kod])}</li>)}
        </ul>
      )}
      {yas && !yasanan?.takvimBelirsiz && <p class="kucuk">{yas} <span class="soluk">({an!.tarih!.ifade} itibarıyla)</span></p>}
      {yasanan?.goster && <p class="kucuk">{yasanan.metin} <span class="soluk">({yasanan.tarih ?? 'tarih yazılmamış'} itibarıyla)</span></p>}
      {an && <p class="kucuk yan-an">{an.tarih ? <>“{an.ad}” anındaki hâliyle (<strong>{an.tarih.ifade}</strong>) gösteriliyor.</> : <>“{an.ad}” için evren tarihi girilmemiş. O anki durum bilinemediği için bütün değerler gösteriliyor.</>}</p>}
      {durumlar.length > 0 && (
        <ul class="yan-iliskiler">
          {durumlar.map((x) => (
            <li key={x.kod}>
              <span class="soluk">{x.ozellik}:</span> {x.hedef ? x.hedef.ad : x.deger}
              {x.gecerli === 'belirsiz' && an?.tarih ? <span class="rozet">belki</span> : null}
              {!an?.tarih && <span class="soluk kucuk"> ({aralikYazi(x)})</span>}
            </li>
          ))}
        </ul>
      )}
      {iliskiler.length > 0 && (
        <ul class="yan-iliskiler">
          {iliskiGruplari(iliskiler.filter((i) => !an?.tarih || gecerlilik('aralik', i.baslangic ?? 'acik', i.bitis ?? 'acik', an.tarih) !== 'hayir')).map((g) => (
            <li key={g[0].kod}>
              <span class="soluk">{g[0].etiket}:</span>{' '}
              {g.map((i, j) => <>{j > 0 && ', '}<a href={`#/e/${evren}/k/${i.karsi.kod}`} onClick={(e) => { e.preventDefault(); d?.yanPanelAc(i.karsi.kod); }}>{i.karsi.ad}</a></>)}
              {(g[0].baslangic || g[0].bitis) && <span class="soluk kucuk"> ({g[0].baslangic?.ifade ?? '…'} – {g[0].bitis?.ifade ?? '…'})</span>}
            </li>
          ))}
        </ul>
      )}
      {metin && <MetinGorunumu spans={metin} />}
      <YanPanelEkle istemci={istemci} evren={evren} kod={k.kod} ana={an ? { kod: ana!, ad: an.ad } : null} eklendi={() => setYenile((x) => x + 1)} />
      <p><a href={`#/e/${evren}/k/${k.kod}`}>Sayfasını aç</a></p>
    </div>
  );
}

/** K39: yazma ekranından ayrılmadan yan paneldeki kayda başka ad, durum ya da kısa not ekleme. */
function YanPanelEkle({ istemci, evren, kod, ana, eklendi }: { istemci: Istemci; evren: string; kod: string; ana: { kod: string; ad: string } | null; eklendi: () => void }) {
  const [kip, setKip] = useState<'ad' | 'durum' | 'not' | null>(null);
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [bilgi, setBilgi] = useState('');
  const [hata, setHata] = useState('');
  useEffect(() => { setKip(null); setA(''); setB(''); setBilgi(''); setHata(''); }, [kod]);
  const sec = (k: typeof kip) => { setKip(k); setA(''); setB(''); setHata(''); setBilgi(''); };
  const gonder = async (e: Event) => {
    e.preventDefault();
    try {
      if (kip === 'ad') await istemci.iste('kayitListe', { evren, kod, liste: 'lakap', ekle: a.trim() });
      else if (kip === 'durum') await istemci.iste('durumEkle', { evren, kod, durum: { ozellik: a.trim(), deger: b.trim(), hedef: null, kip: 'sonraki', baslangic: ana ? { olay: ana.kod } : null, bitis: null } });
      else if (kip === 'not') {
        const m = await istemci.iste('metinAc', { evren, kayit: kod, alan: 'govde' });
        await istemci.iste('metinKaydet', { evren, kayit: kod, alan: 'govde', spans: [...m.spans, ...duzMetindenSpans(a.trim())] as Spans, temel: m.basliklar });
      }
      setBilgi(kip === 'ad' ? 'Başka ad eklendi.' : kip === 'durum' ? 'Durum eklendi.' : 'Not metnin sonuna eklendi.');
      setKip(null); setA(''); setB(''); setHata(''); eklendi();
    } catch (x) { setHata((x as Error).message); }
  };
  return (
    <div class="yan-ekle">
      <div class="satir kucuk">
        <span class="soluk">Bu kayda ekle:</span>
        {([['ad', 'Başka ad'], ['durum', 'Durum'], ['not', 'Not']] as const).map(([k, ad]) => (
          <button key={k} type="button" class={kip === k ? 'dugme kucuk secili' : 'dugme sade kucuk'} aria-pressed={kip === k} onClick={() => sec(kip === k ? null : k)}>+ {ad}</button>
        ))}
      </div>
      {kip && (
        <form class="yan-ekle-formu" onSubmit={gonder}>
          {kip === 'ad' && <input class="girdi" lang="tr" autoFocus aria-label="Başka ad" placeholder="Ör. Demir Kartal" value={a} onInput={(e) => setA((e.target as HTMLInputElement).value)} />}
          {kip === 'durum' && <>
            <div class="satir">
              <input class="girdi" lang="tr" autoFocus style="flex:1;min-width:90px" aria-label="Özellik" placeholder="Özellik (Sağlık…)" value={a} onInput={(e) => setA((e.target as HTMLInputElement).value)} />
              <input class="girdi" lang="tr" style="flex:2;min-width:120px" aria-label="Değer" placeholder="Değer (Sol omzu yaralı)" value={b} onInput={(e) => setB((e.target as HTMLInputElement).value)} />
            </div>
            <span class="soluk kucuk">{ana ? `“${ana.ad}” anından itibaren geçerli olur.` : 'Başlangıç tarihi olmadan eklenir; kayıt sayfasından tarih verebilirsiniz.'}</span>
          </>}
          {kip === 'not' && <textarea class="girdi" lang="tr" autoFocus rows={3} aria-label="Kısa not" placeholder="Kaydın metninin sonuna eklenir" value={a} onInput={(e) => setA((e.target as HTMLTextAreaElement).value)} />}
          <div class="satir">
            <button class="dugme ana kucuk" type="submit" disabled={!a.trim() || (kip === 'durum' && !b.trim())}>Ekle</button>
            <button class="dugme kucuk" type="button" onClick={() => sec(null)}>Vazgeç</button>
          </div>
          {hata && <p class="hata kucuk">{hata}</p>}
        </form>
      )}
      {bilgi && !kip && <p class="soluk kucuk" role="status">{bilgi}</p>}
    </div>
  );
}

// ---------- Komut paleti ----------
interface Oge { anahtar: string; baslik: string; aciklama?: string; etiket?: string; yap: (yanPanel: boolean) => void | Promise<void>; kayit?: boolean; tur?: string; alt?: preact.ComponentChildren; kisayol?: string }

const NEREDEN_ADI: Record<string, string> = { lakap: 'lakabı', onceki: 'önceki adı', okunus: 'okunuşu', kok: 'çekimli biçiminden', ozet: 'özetinde' };
/** Palet sonucunun nereden bulunduğu (K28): metindeyse aranan sözcük kalın, çevresiyle. */
function NeredenSatiri({ s, sorgu }: { s: AramaSonucu; sorgu: string }) {
  if (s.nereden.tur === 'metin' || s.parca) {
    const p = s.parca ?? s.nereden.metin;
    const k = katla(p), aranan = katla(sorgu.trim()).split(/\s+/).filter(Boolean)[0] ?? '';
    const i = aranan && k.length === p.length ? k.indexOf(aranan) : -1;
    return <span class="palet-nereden">metinde: “{i < 0 ? p : <>{p.slice(0, i)}<b>{p.slice(i, i + aranan.length)}</b>{p.slice(i + aranan.length)}</>}”</span>;
  }
  if (s.nereden.tur === 'ad' || !NEREDEN_ADI[s.nereden.tur]) return null;
  return <span class="palet-nereden">{NEREDEN_ADI[s.nereden.tur]}{s.nereden.tur !== 'kok' && s.nereden.tur !== 'ozet' ? `: ${s.nereden.metin}` : ''}</span>;
}

/** "Kısayollar" listesi (§12.2, K28). */
export function KisayolListesi({ kapat }: { kapat: () => void }) {
  const [perdeRef, vazgec] = useYumusakKapanis(kapat);
  useLayoutEffect(() => {
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); vazgec(); } };
    addEventListener('keydown', tus); return () => removeEventListener('keydown', tus);
  }, []);
  return (
    <div class="perde palet-perdesi" ref={perdeRef} onClick={(e) => { if (e.target === e.currentTarget) vazgec(); }}>
      <div class="palet kart kisayol-listesi" role="dialog" aria-label="Kısayollar">
        <div class="satir"><strong>Kısayollar</strong><span class="bosluk" /><button class="dugme sade kucuk" onClick={vazgec}>Kapat</button></div>
        <ul>{KISAYOLLAR.map((k) => <li key={k.anahtar}><span>{k.ad}{k.not && <span class="soluk kucuk"> · {k.not}</span>}</span><kbd class="tus">{k.tus}</kbd></li>)}</ul>
        <p class="soluk kucuk">Mac'te Ctrl yerine Cmd kullanılır.</p>
      </div>
    </div>
  );
}

function KomutPaleti({ istemci, evren, baglam, kapat, hataylaAc }: { istemci: Istemci; evren: string | null; baglam: PaletBaglami; kapat: () => void; hataylaAc: (hata: string) => void }) {
  const [perdeRef, vazgec] = useYumusakKapanis(kapat);
  const d = useCalisma()!;
  const [sorgu, setSorgu] = useState('');
  const [secili, setSecili] = useState(0);
  const [bulunan, setBulunan] = useState<AramaSonucu[]>([]);
  const [son, setSon] = useState<KayitOzeti[]>([]);
  const [turSec, setTurSec] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(baglam.hata ?? null);
  const girdi = useRef<HTMLInputElement>(null);
  useEffect(() => { girdi.current?.focus(); }, [turSec]);
  useEffect(() => { if (evren) istemci.iste('kayitlar', { evren }).then((l) => setSon(l.slice(0, 6)), () => {}); }, [evren]);
  useEffect(() => {
    let iptal = false;
    if (!evren || !sorgu.trim() || turSec !== null) { setBulunan([]); return; }
    istemci.iste('ara', { evren, metin: sorgu, sinir: 8 }).then((r) => { if (!iptal) setBulunan(r); }, () => {});
    return () => { iptal = true; };
  }, [sorgu, evren, turSec]);
  useEffect(() => setSecili(0), [sorgu, turSec, bulunan.length]);

  const kayitAc = (kod: string, yan: boolean) => { if (yan) d.yanPanelAc(kod); else git(`/e/${evren}/k/${kod}`); };
  const s = katla(sorgu.trim());
  const uyar = (metin: string) => !s || katla(metin).includes(s);

  let ogeler: Oge[];
  if (turSec !== null) {
    // Yeni kayıt: tür seçimi.
    ogeler = TURLER.filter((t) => uyar(t.ad)).map((t) => ({
      anahtar: 't-' + t.kod, baslik: t.ad, aciklama: t.grup,
      yap: async (yan) => {
        const { kod } = await istemci.iste('kayitOlustur', { evren: evren!, ad: turSec, tur: t.kod });
        kayitAc(kod, yan);
      },
    }));
  } else {
    const komutlar: Oge[] = [];
    if (baglam.bagla) komutlar.push({ anahtar: 'bagla', baslik: 'Bağla', aciklama: 'Seçili metni ya da imleçteki yeri bir kayda bağlayın', yap: () => baglam.bagla!() });
    komutlar.push({ anahtar: 'not', baslik: 'Hızlı not', aciklama: 'Aklınıza geleni yazın', kisayol: kisayolTusu('not'), yap: () => { document.dispatchEvent(new Event('hizli-not-ac')); } });
    if (document.querySelector('.yaz-kagidi')) komutlar.push({ anahtar: 'odak', baslik: 'Odak kipi', aciklama: 'Yalnız metin kalır', kisayol: kisayolTusu('odak'), yap: () => { window.dispatchEvent(new CustomEvent(ODAK_OLAYI, { detail: null })); } });
    if (document.querySelector('.yaz-kagidi')) komutlar.push({ anahtar: 'daktilo', baslik: 'Daktilo kipi', aciklama: 'Yazdığınız satır ekranın ortasında kalır', kisayol: kisayolTusu('daktilo'), yap: () => { window.dispatchEvent(new CustomEvent(DAKTILO_OLAYI, { detail: null })); } });
    komutlar.push({ anahtar: 'kisayollar', baslik: 'Kısayollar', aciklama: 'Bütün klavye kısayolları', kisayol: kisayolTusu('kisayollar'), yap: () => { window.dispatchEvent(new Event(KISAYOL_OLAYI)); } });
    if (evren) {
      if (sorgu.trim()) komutlar.push({ anahtar: 'yeni', baslik: `Yeni kayıt: “${sorgu.trim()}”`, aciklama: 'Ardından türünü seçersiniz', yap: () => { setTurSec(sorgu.trim().replace(/\s+/g, ' ')); setSorgu(''); } });
      // Bütün sayfalar ve araçlar her kipte paletten açılır (§5.11); kipin gezintide göstermediğinin yanında
      // kip etiketi durur. Seçilen sayfa kipi değiştirmeden açılır. Arama boşken yalnızca en sık kullanılanlar listelenir.
      const kip = kipOku(evren), sabitler = sabitlerOku(evren);
      const etiket = (k: string) => {
        const en = MENU_KIPI[k];
        if (sabitler.includes(k)) return undefined;
        if (!en) return 'Araçlar';
        return kipKapsar(kip, en) ? undefined : `${KIP_ADI[en]} kipi`;
      };
      for (const [k, ad] of [...ANA_SAYFALAR, ...DIGER_SAYFALAR]) {
        if (!sorgu.trim() && !['yaz', 'masa', 'kayitlar', 'araclar'].includes(k)) continue;
        komutlar.push({ anahtar: 's-' + k, baslik: ad, aciklama: k === 'masa' ? 'Kaldığınız yer, son düzenlenenler' : k === 'yaz' ? 'Eserler, bölümler ve sahneler' : k === 'araclar' ? 'Grafikler ve öbür araçlar' : 'Sayfa', etiket: etiket(k), yap: () => git(`/e/${evren}/${k}`) });
      }
      if (sorgu.trim()) for (const [k, ad] of GORUNUMLER) komutlar.push({ anahtar: 'g-' + k, baslik: ad, aciklama: 'Grafik', etiket: etiket(k), yap: () => git(`/e/${evren}/${k}`) });
      if (baglam.hesap) {
        komutlar.push({ anahtar: 'h-yolculuk', baslik: 'Yolculuk süresi', aciklama: 'İki yer arası, kayıtlı rotalarla', yap: () => baglam.hesap!('yolculuk') });
        komutlar.push({ anahtar: 'h-takvim', baslik: 'Takvim günü hesabı', aciklama: 'Tarihe gün ya da yıl ekleme, iki tarih arası gün sayısı', yap: () => baglam.hesap!('takvim') });
      }
      if (d.yanPanel.length) komutlar.push({ anahtar: 'panel-kapat', baslik: 'Yan paneli kapat', yap: () => d.yanPanelKapat() });
    }
    komutlar.push({ anahtar: 'yazarlik', baslik: 'Yazarlık rehberi', aciklama: 'Roman ve seri yazmak için araçlar', yap: () => yazarlikRehberiAc() });
    if (sorgu.trim()) for (const k of YAZARLIK_KONULARI) komutlar.push({ anahtar: 'y-' + k.no, baslik: k.baslik, aciklama: 'Yazarlık rehberi', yap: () => yazarlikRehberiAc(k.no) });
    komutlar.push({ anahtar: 'evrenler', baslik: 'Evrenler', yap: () => git('/') });
    komutlar.push({ anahtar: 'esitleme', baslik: 'Eşitleme ve cihazlar', yap: () => git('/esitleme') });
    const kayitlar: Oge[] = (sorgu.trim() ? bulunan : son).map((k) => ({
      anahtar: 'k-' + k.kod, baslik: k.ad, aciklama: ayirtEtme(k), kayit: true, tur: k.tur, yap: (yan) => kayitAc(k.kod, yan),
      alt: sorgu.trim() && 'nereden' in k ? <NeredenSatiri s={k as AramaSonucu} sorgu={sorgu} /> : undefined,
    }));
    // "Yeni kayıt" komutu sayfa ve görünüm eşleşmelerinin ardından gelir; "çöp" yazıp Enter'a basan çöp kutusunu açar.
    const uyan = [...komutlar.filter((k) => k.anahtar !== 'yeni' && uyar(k.baslik)), ...komutlar.filter((k) => k.anahtar === 'yeni')];
    // Arama varken kayıtlar önce; yeni kayıt komutu kayıtlardan sonra.
    ogeler = sorgu.trim() ? [...kayitlar, ...uyan] : [...uyan.filter((k) => k.anahtar === 'bagla'), ...kayitlar, ...uyan.filter((k) => k.anahtar !== 'bagla')];
  }

  const calistir = async (o: Oge, yan: boolean) => {
    setHata(null);
    try {
      if (o.anahtar === 'yeni') { await o.yap(yan); return; } // tür seçimine geçer, palet açık kalır
      kapat();
      // Palet kapandı: komut başarısız olursa hata görünsün diye palet hatayla yeniden açılır.
      try { await o.yap(yan); } catch (e) { hataylaAc((e as Error).message); }
    } catch (e) { setHata((e as Error).message); }
  };

  return (
    <div class="perde palet-perdesi" ref={perdeRef} onClick={(e) => { if (e.target === e.currentTarget) vazgec(); }}>
      <div class="palet kart" role="dialog" aria-label="Komut paleti">
        <input ref={girdi} class="girdi" lang="tr" value={sorgu} aria-label={turSec !== null ? 'Tür ara' : 'Kayıt ya da komut ara'}
          placeholder={turSec !== null ? `“${turSec}” hangi türden?` : evren ? 'Kayıt aç ya da komut yaz…' : 'Komut yaz…'}
          onInput={(e) => setSorgu((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') { e.preventDefault(); if (turSec !== null) { setTurSec(null); setSorgu(''); } else vazgec(); }
            else if (e.key === 'ArrowDown') { e.preventDefault(); setSecili((i) => Math.min(ogeler.length - 1, i + 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setSecili((i) => Math.max(0, i - 1)); }
            else if (e.key === 'Enter' && ogeler[secili]) { e.preventDefault(); void calistir(ogeler[secili], e.shiftKey); }
          }} />
        <ul class="palet-listesi" role="listbox">
          {ogeler.map((o, i) => (
            <li key={o.anahtar} role="option" aria-selected={i === secili} class={i === secili ? 'secili' : ''}
              onMouseMove={() => setSecili(i)} onClick={() => calistir(o, false)}>
              {o.tur && <span class={`tur-rozeti kucuk-rozet ${grupSinifi(o.tur)}`} aria-hidden="true">{turBul(o.tur).kisa}</span>}
              <span class="palet-govde">
                <span><span class="palet-baslik">{o.baslik}</span>{o.aciklama && <span class="soluk kucuk"> {o.aciklama}</span>}{o.etiket && <span class="kip-etiketi">{o.etiket}</span>}</span>
                {o.alt}
              </span>
              {o.kisayol && <kbd class="tus palet-tus">{o.kisayol}</kbd>}
              {o.kayit && <button class="dugme sade kucuk palet-yan" onClick={(e) => { e.stopPropagation(); void calistir(o, true); }}>Yan panel</button>}
            </li>
          ))}
          {!ogeler.length && <li class="soluk kucuk">Eşleşen bir şey yok.</li>}
        </ul>
        <p class="soluk kucuk" style="margin:6px 0 0">Enter: aç · Shift+Enter: yan panelde aç · Esc: kapat</p>
        {hata && <p class="hata kucuk">{hata}</p>}
      </div>
    </div>
  );
}
