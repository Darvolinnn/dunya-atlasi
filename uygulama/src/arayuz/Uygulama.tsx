import { useEffect, useRef, useState } from 'preact/hooks';
import { GeriAlSeridi } from './GeriAlSeridi';
import type { Istemci } from '../veri/istemci';
import type { KurulumBilgisi } from '../veri/api';
import { EvrenlerEkrani } from './EvrenlerEkrani';
import { EvrenEkrani } from './EvrenEkrani';
import { KayitEkrani } from './KayitEkrani';
import { YazEkrani } from './YazEkrani';
import { IlkKivilcim } from './IlkKivilcim';
import { HizliNot } from './HizliNot';
import { CalismaSaglayici } from './Calisma';
import { EsitlemeEkrani, EsitlemeOzeti, EsitlemeSaglayici, EsitlemeSeridi } from './Esitleme';
import { HazirlanmaSeridi } from './Hazirlanma';
import { GuncellemeSeridi, WindowsGuncellemeSeridi } from './Guncelleme';
import { YazarlikRehberiPaneli } from './YazarlikRehberi';
import { KAPANIS_OLAYI, pencereyiKapat, yedekKlasoruYeri } from '../veri/kabuk';
import { tabletUygulamasi } from '../veri/indir';

export type Yol = { ekran: 'evrenler' } | { ekran: 'esitleme' } | { ekran: 'evren'; kod: string; sekme: string; alt: string | null } | { ekran: 'kayit'; evren: string; kod: string }
  | { ekran: 'yaz'; evren: string; kod: string | null } | { ekran: 'kivilcim'; evren: string };

function yolOku(): Yol {
  const p = location.hash.replace(/^#\/?/, '').split('/');
  if (p[0] === 'e' && p[1] && p[2] === 'k' && p[3]) return { ekran: 'kayit', evren: p[1], kod: p[3] };
  if (p[0] === 'esitleme') return { ekran: 'esitleme' };
  if (p[0] === 'e' && p[1] && p[2] === 'kivilcim') return { ekran: 'kivilcim', evren: p[1] };
  // Evren açılınca yazma düzeni gelir (§5.10, K24).
  if (p[0] === 'e' && p[1] && (!p[2] || p[2] === 'yaz')) return { ekran: 'yaz', evren: p[1], kod: p[3] || null };
  if (p[0] === 'e' && p[1]) return { ekran: 'evren', kod: p[1], sekme: p[2] === 'gorunumler' ? 'araclar' : p[2], alt: p[3] || null };
  return { ekran: 'evrenler' };
}
/** Üstteki şeritler (eşitleme, hazırlanma) yer kapladığında yan çubuklar ve sayfa bu yükseklik kadar kısalır;
 *  böylece şerit çıktı diye pencere aşağı kaydırma istemez. Yükseklik `--serit-yuk` değişkeniyle CSS'e verilir. */
function UstSeritler({ children }: { children: preact.ComponentChildren }) {
  const kap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = kap.current; const kok = document.documentElement;
    if (!el) return;
    const yaz = () => kok.style.setProperty('--serit-yuk', `${el.offsetHeight}px`);
    yaz();
    const izle = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(yaz);
    izle?.observe(el);
    return () => { izle?.disconnect(); kok.style.removeProperty('--serit-yuk'); };
  }, []);
  return <div class="ust-seritler" ref={kap}>{children}</div>;
}

export const git = (yol: string) => { location.hash = yol; };

function useYol(): Yol {
  const [yol, setYol] = useState(yolOku);
  useEffect(() => {
    const f = () => setYol(yolOku());
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return yol;
}

/** Tarayıcıdan verileri kalıcı tutmasını ister (§10.9). Garanti değildir; asıl güvence ileride Drive ve yedek. */
function useKalicilik(): boolean | null {
  const [k, setK] = useState<boolean | null>(null);
  useEffect(() => {
    (async () => {
      if (!navigator.storage?.persisted) return;
      let p = await navigator.storage.persisted();
      if (!p && navigator.storage.persist) p = await navigator.storage.persist();
      setK(p);
    })();
  }, []);
  return k;
}

export function Uygulama({ istemci }: { istemci: Istemci }) {
  const yol = useYol();
  const [kurulum, setKurulum] = useState<KurulumBilgisi | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const kalici = useKalicilik();
  // Tablet uygulamasında tarayıcı izni söz konusu değildir; veriler uygulamanın kendi deposundadır.
  const uygulamada = tabletUygulamasi();

  useEffect(() => {
    (async () => {
      const k = await istemci.iste('baslat');
      // Windows uygulamasında bu bilgisayardaki yedek klasörü bağlanır (K31); günlük yedekler kendiliğinden alınır.
      const yer = await yedekKlasoruYeri();
      if (yer) await istemci.iste('yerelKlasorBagla', { yer }).catch(() => {});
      setKurulum(k);
    })().catch((e) => setHata(e.message));
  }, [istemci]);

  const evren = yol.ekran === 'evren' ? yol.kod : yol.ekran === 'kayit' || yol.ekran === 'yaz' || yol.ekran === 'kivilcim' ? yol.evren : null;
  const acikKayit = yol.ekran === 'kayit' ? yol.kod : yol.ekran === 'yaz' ? yol.kod : null;
  if (hata) return <main class="sayfa"><h1>Dünya Atlası</h1><p class="hata">Bu cihazdaki veriler açılamadı: {hata}</p><button class="dugme" onClick={() => location.reload()}>Yeniden dene</button></main>;
  if (!kurulum) return <main class="sayfa"><p class="soluk">Açılıyor…</p></main>;

  return (
    <EsitlemeSaglayici istemci={istemci}>
      <CalismaSaglayici istemci={istemci} evren={evren} kayit={acikKayit}>
      <UstSeritler>
        <EsitlemeSeridi />
        <HazirlanmaSeridi istemci={istemci} />
        <GuncellemeSeridi />
        <WindowsGuncellemeSeridi />
      </UstSeritler>
      <YazarlikRehberiPaneli />
      {yol.ekran === 'evrenler' ? <EvrenlerEkrani istemci={istemci} />
        : yol.ekran === 'esitleme' ? <EsitlemeEkrani istemci={istemci} />
        : yol.ekran === 'kayit' ? <KayitEkrani key={yol.kod} istemci={istemci} evren={yol.evren} kod={yol.kod} />
        : yol.ekran === 'kivilcim' ? <IlkKivilcim istemci={istemci} evren={yol.evren} />
        : yol.ekran === 'yaz' ? <YazEkrani key={`${yol.evren}/${yol.kod}`} istemci={istemci} evren={yol.evren} kod={yol.kod} />
        : <EvrenEkrani istemci={istemci} kod={yol.kod} sekme={yol.sekme} alt={yol.alt} />}
      {yol.ekran !== 'kivilcim' && <HizliNot istemci={istemci} evren={evren} />}
      <GeriAlSeridi />
      <KapanisBekcisi istemci={istemci} />
      {!evren && <footer class="alt" aria-label="Durum">
        <span>Bu cihaza kaydediliyor</span>
        {!uygulamada && <span>{kalici === null ? '' : kalici ? 'Tarayıcı verileri kalıcı tutuyor' : 'Tarayıcı kalıcı depolama izni vermedi'}</span>}
        <span>Kurulum: {kurulum.ad}</span>
        <EsitlemeOzeti />
        <span>Komutlar: Ctrl+K</span>
      </footer>}
      </CalismaSaglayici>
    </EsitlemeSaglayici>
  );
}

/**
 * Windows uygulamasında kapat düğmesi (K38): yazılmamış metin hemen kaydedilir, süren kayıt, yedek ya da Drive
 * yüklemesi bitene dek (en çok birkaç saniye) "Değişiklikler kaydediliyor…" gösterilir, sonra pencere kapanır.
 * Kabuk sayfa yanıt vermezse pencereyi yine kapatır (`lib.rs` `KAPANIS_SINIRI`).
 */
export const KAPANIS_BEKLEME_MS = 4000;
function KapanisBekcisi({ istemci }: { istemci: Istemci }) {
  const [kapaniyor, setKapaniyor] = useState(false);
  useEffect(() => {
    const kapan = async () => {
      setKapaniyor(true);
      // Editörler aynı olayla yazılmamış metni kaydetmeye başlar; o istekler de beklenir.
      const bas = Date.now();
      await new Promise((r) => setTimeout(r, 50));
      while (istemci.bekleyenSayisi() > 0 && Date.now() - bas < KAPANIS_BEKLEME_MS) await new Promise((r) => setTimeout(r, 100));
      await pencereyiKapat();
    };
    addEventListener(KAPANIS_OLAYI, kapan);
    return () => removeEventListener(KAPANIS_OLAYI, kapan);
  }, [istemci]);
  if (!kapaniyor) return null;
  return <div class="kapanis-perdesi" role="alertdialog" aria-live="assertive"><div class="kart">Değişiklikler kaydediliyor…</div></div>;
}

export function BaskaSekme() {
  return (
    <main class="sayfa">
      <h1>Dünya Atlası</h1>
      <div class="uyari" style="margin-top:16px">
        <p><strong>Program başka bir sekmede açık.</strong></p>
        <p>Aynı tarayıcıda program yalnızca bir sekmede açık olabilir. Öbür sekmeyi kapatıp bu sayfayı yenileyin.</p>
        <button class="dugme" onClick={() => location.reload()}>Yenile</button>
      </div>
    </main>
  );
}
