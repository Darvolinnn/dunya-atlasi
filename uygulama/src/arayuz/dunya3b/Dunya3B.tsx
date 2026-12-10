// Üç boyutlu dünya haritası ekranı (§8.8). Düzen resimli haritayla aynıdır (§8.1, K30): solda araçlar, sağda çekmece,
// altta solda zaman, sağda yakınlık. Görünüş (şekil / düz) ve görünüş biçimi üstte seçilir.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Arazi, AraziIslemi, FircaTuru, KaraSekliTuru, UretimAyari } from '../../alan/dunya3b/arazi';
import { FIRCALAR, KARA_SEKILLERI, fircaHedefi, fircaUygula, golKoy, karaSekliUygula, nehirAkit, type FircaDarbesi } from '../../alan/dunya3b/arazi';
import type { AltlikAyari, DunyaYazisiDegeri } from '../../alan/dunya3b/denetim';
import { altlikOturt, sigdirDonusumu } from '../../alan/dunya3b/altlik';
import { SEKILLER, acilimOlcusu, type Sekil } from '../../alan/dunya3b/sekil';
import { TURLER } from '../../alan/turler';
import { CIKIS_SAATI, gunlereBol, varisHesapla, yolBul, type YolculukSonucu } from '../../alan/dunya3b/yolculuk';
import { yuzeyUzakligi } from '../../alan/dunya3b/sekil';
import type { Takvim } from '../../alan/tarih';
import type { ComponentChildren } from 'preact';
import { BICIMLER, DunyaCizici, KALITELER, type Bicim, type Gorunus, type Kalite } from './cizici';

// Çizim kalitesi bu cihazda saklanır, eşitlenmez. Her cihaz en yüksekle başlar (kullanıcı kararı); takılırsa kendisi iner.
const KALITE_ANAHTARI = 'dunya3b-kalite';
function ilkKalite(): Kalite {
  let k: string | null = null;
  try { k = localStorage.getItem(KALITE_ANAHTARI); } catch { /* saklanamıyorsa cihaz türüne göre */ }
  if (k === 'dengeli' || k === 'yuksek' || k === 'en-yuksek') return k;
  return 'en-yuksek';
}
import type { AraziIstegi } from './arazi-calisani';
import { bolgeBoyu, iKoseden, yakinBolge, type Bolge } from '../../alan/dunya3b/bolge';
import { BOS_TASLAK, BolgeFormu, BolgeListesi, sinirCizgileri, useBolge, type BolgeTaslagi, type DunyaBolgesi } from './Bolgeler';

export interface DunyaIsareti { kod: string; ad: string; u: number; v: number; kesinlik: 'kesin' | 'yaklasik'; tur?: string; /** Bağlı kaydın adresi. */ adres?: string; /** Bağlı kayıt. */ kayit?: { kod: string; ad: string; tur: string } }
export interface DunyaCizimi { kod: string; ad: string; bicim: 'bolge' | 'yol'; noktalar: [number, number][]; renk: string; adres?: string }
export interface DunyaYazisi { kod: string; metin: string; u: number; v: number; boy: number; aci: number }

export interface DunyaHaritasi {
  kod?: string;
  ad: string;
  sekil: Sekil;
  uretim: UretimAyari | null;
  islemler: AraziIslemi[];
  islemKodlari?: string[];
  isaretler: DunyaIsareti[];
  yazilar: DunyaYazisi[];
  cizimler?: DunyaCizimi[];
  bicim: Bicim;
  altlik?: AltlikAyari | null;
  bolgeler?: DunyaBolgesi[];
}

/** Altlık için seçilebilecek resimler ve seçili olanın çözülmüş hâli. */
export interface DunyaAltlikBaglami { secenekler: { gorsel: string; ad: string }[]; resim: ImageBitmap | null; /** Seçili resmin görüntülenecek adresi. */ adres: string | null; hata: string | null }

/** Ekranın kayda yazdıkları; her biri tek bir değişikliktir (§8.8). */
export interface DunyaEylemleri {
  ad(ad: string): void;
  ayar(a: { sekil?: Sekil; uretim?: UretimAyari | null; bicim?: Bicim; altlik?: AltlikAyari | null }): void;
  islem(i: AraziIslemi): void;
  /** Son arazi değişikliğini geri alır. */
  geriAl(): void;
  yazi(kod: string | null, deger: DunyaYazisiDegeri | null): void;
  /** Ayrıntılı bölgeler; verilmezse araç ve liste çalışmaz. */
  bolgeAc?(bolge: Bolge, ad: string): void;
  bolgeAdla?(kod: string, ad: string): void;
  bolgeSil?(kod: string): void;
  bolgeGeri?(kod: string): void;
  /** İşaret konacak yer seçildi: kayıt seçtirilip işaret konur. Ekran yeri sayfaya göredir. */
  /** Bölge ya da yol çizildi: kayıt seçtirilip çizim kaydedilir. */
  cizimBitti?(a: { bicim: 'bolge' | 'yol'; noktalar: [number, number][]; ekran: { left: number; top: number } }): void;
  isaretYeri?(a: { u: number; v: number; kesinlik: 'kesin' | 'yaklasik'; yaricap: number | null; ekran: { left: number; top: number } }): void;
}

type Arac = 'gez' | FircaTuru | 'kara-sekli' | 'nehir' | 'gol' | 'ayrinti' | 'bolge' | 'yazi' | 'kesin' | 'yaklasik' | 'yol' | 'yolculuk';
const ARAZI_ARACLARI: [Arac, string][] = [['gez', 'Gez ve seç'], ...FIRCALAR.map((f) => [f.tur, f.ad] as [Arac, string]), ['kara-sekli', 'Kara şekli'], ['nehir', 'Nehir'], ['gol', 'Göl'], ['ayrinti', 'Ayrıntılı bölge']];
const ISARET_ARACLARI: [Arac, string][] = [['kesin', 'Kesin yer'], ['yaklasik', 'Yaklaşık bölge'], ['bolge', 'Bölge çiz'], ['yol', 'Yol çiz'], ['yazi', 'Yazı'], ['yolculuk', 'Yolculuk']];

const YONERGE: Partial<Record<Arac, string>> = {
  gez: 'Sürükleyerek döndürün, tekerlek ya da iki parmakla yaklaşın. Sağ tuş ya da iki parmakla çevirip yatırın.',
  yukselt: 'Sürükleyerek araziyi yükseltin. Kalemde bastırdıkça güç artar.',
  oy: 'Sürükleyerek araziyi oyun; vadi ve koy açılır.',
  duzlestir: 'Başladığınız yerin yüksekliğine düzleştirir.',
  yumusat: 'Keskin yamaçları yumuşatır.',
  denize: 'Karayı deniz seviyesinin altına indirir.',
  'kara-sekli': 'Çekmeceden bir kara şekli seçin, sonra haritada yerini tıklayın.',
  nehir: 'Nehrin doğduğu yeri tıklayın; nehir denize kendiliğinden akar.',
  gol: 'Gölün ortasını tıklayın; suyun yüzey yüksekliği çekmecede.',
  ayrinti: 'Bölgenin bir köşesini, sonra karşı köşesini tıklayın. Esc vazgeçer.',
  yolculuk: 'Çıkış yerini, sonra varış yerini tıklayın.',
  kesin: 'Yeri tıklayın, sonra bağlanacak kaydı seçin.',
  yaklasik: 'Bölgenin ortasını tıklayın, sonra bağlanacak kaydı seçin.',
  bolge: 'Köşeleri sırayla tıklayın; bitince Bitir ya da Enter. Sonra kaydı seçin.',
  yol: 'Yolun noktalarını sırayla tıklayın; bitince Bitir ya da Enter. Sonra kaydı seçin.',
  yazi: 'Yazının ortasını tıklayın ve metni yazın.',
};

let istekNo = 0;

/** Arazi arka planda kurulur; kurulurken ilerleme gösterilir. */
function useArazi(d: DunyaHaritasi): { arazi: Arazi | null; oran: number; calisan: Worker } {
  const [arazi, setArazi] = useState<Arazi | null>(null);
  const [oran, setOran] = useState(0);
  const calisan = useMemo(() => new Worker(new URL('./arazi-calisani.ts', import.meta.url), { type: 'module' }), []);
  useEffect(() => () => calisan.terminate(), [calisan]);
  const anahtar = JSON.stringify([d.kod, d.sekil, d.uretim, d.islemKodlari, d.islemler]);
  useEffect(() => {
    const no = ++istekNo;
    setOran(0);
    calisan.onmessage = (e) => {
      if (e.data.no !== no) return;
      if (e.data.arazi) { setArazi(e.data.arazi); setOran(1); } else setOran(e.data.oran);
    };
    const istek: AraziIstegi = { no, dunyaId: d.kod, islemKodlari: d.islemKodlari, sekil: d.sekil, uretim: d.uretim, islemler: d.islemler };
    calisan.postMessage(istek);
  }, [anahtar]);
  return { arazi, oran, calisan };
}

/** Yolculuk çekmecesinin evrenden istedikleri; verilmezse takvim ve Rota kaydı gösterilmez. */
export interface DunyaYolculukBaglami {
  takvim: Takvim | null;
  /** İki ucu seçilip Rota kaydı oluşturur. */
  rotaBolumu(s: YolculukSonucu, gundeSaat: number, uclar: { bas: [number, number]; son: [number, number] }, oneri: (uv: [number, number]) => { kod: string; ad: string; tur: string } | null): ComponentChildren;
}

export function Dunya3BEkrani({ d, eylem, ilkKamera, yolculukBaglami, altlikBaglami }: { altlikBaglami?: DunyaAltlikBaglami; yolculukBaglami?: DunyaYolculukBaglami; d: DunyaHaritasi; eylem: DunyaEylemleri; ilkKamera?: Partial<import('./cizici').Kamera> & { gorunus?: Gorunus; arac?: Arac; cekmece?: 'arazi' | 'isaretler' | 'katmanlar' | 'kunye' | 'yolculuk'; /** Deneme: kare hızını gösterir, kalite kendiliğinden inmez. */ olcum?: boolean; yolculuk?: [[number, number], [number, number]]; kafile?: number; firca?: [number, number] } }) {
  const tuval = useRef<HTMLCanvasElement>(null);
  const cizici = useRef<DunyaCizici | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const { arazi, oran, calisan } = useArazi(d);
  const [gorunus, setGorunus] = useState<Gorunus>(ilkKamera?.gorunus ?? 'sekil');
  const [arac, setArac] = useState<Arac>(ilkKamera?.arac ?? 'gez');
  const [cekmece, setCekmece] = useState<string | null>(ilkKamera?.cekmece ?? 'arazi');
  const [yaricap, setYaricap] = useState(150);
  const [guc, setGuc] = useState(0.5);
  const [karaSekli, setKaraSekli] = useState<KaraSekliTuru>('volkanik-ada');
  const [golSeviye, setGolSeviye] = useState(300);
  const [abarti, setAbarti] = useState(20);
  const [cizgiler, setCizgiler] = useState(true);
  const [kalite, setKaliteDurumu] = useState<Kalite>(ilkKalite);
  const [kaliteNotu, setKaliteNotu] = useState<string | null>(null);
  const setKalite = (k: Kalite) => { setKaliteDurumu(k); setKaliteNotu(null); try { localStorage.setItem(KALITE_ANAHTARI, k); } catch { /* yalnız bu açılışta */ } };
  // Kare hızı ölçümü: art arda çizilen karelerin aralığı. Uzun süre saniyede 24 karenin altında kalırsa bir kademe iner.
  const olcum = useRef<{ son: number; toplam: number; say: number }>({ son: 0, toplam: 0, say: 0 });
  const [kareHizi, setKareHizi] = useState<number | null>(null);
  const [kare, setKare] = useState(0);
  const [yolculuk, setYolculuk] = useState<{ bas?: [number, number]; son?: [number, number]; sonuc?: YolculukSonucu | null }>({});
  const [kafile, setKafile] = useState<number | null>(ilkKamera?.kafile ?? null);
  const yerelArazi = useRef<Arazi | null>(null);
  const [fircaYeri, setFircaYeri] = useState<[number, number] | null>(ilkKamera?.firca ?? null);
  const fircaIstegi = useRef(0);
  // Sürmekte olan fırça darbesi: bırakılınca tek değişiklik olarak kaydedilir.
  const darbe = useRef<{ f: FircaDarbesi; hedef: number } | null>(null);
  const [cizim, setCizim] = useState<{ bicim: 'bolge' | 'yol'; noktalar: [number, number][]; ekran: { left: number; top: number } } | null>(null);
  useEffect(() => { if (arac !== 'bolge' && arac !== 'yol') setCizim(null); }, [arac]);
  const cizimBitir = () => {
    if (cizim && cizim.noktalar.length >= (cizim.bicim === 'bolge' ? 3 : 2)) eylem.cizimBitti?.(cizim);
    setCizim(null);
  };
  // Ayrıntılı bölgeler: yakından bakılanın ince ızgarası hazırlanıp çiziciye verilir.
  const bolgeler = d.bolgeler ?? [];
  const [taslak, setTaslak] = useState<BolgeTaslagi>(BOS_TASLAK);
  useEffect(() => { if (arac !== 'ayrinti') setTaslak(BOS_TASLAK); else setCekmece('arazi'); }, [arac]);
  const [sinirlar, setSinirlar] = useState(true);
  const [yakinKod, setYakinKod] = useState<string | null>(null);
  const { ince, durum: bolgeDurumu, bayatla: bolgeBayatla } = useBolge(calisan, { dunyaId: d.kod, islemKodlari: d.islemKodlari, sekil: d.sekil, uretim: d.uretim, islemler: d.islemler }, arazi ? bolgeler.find((b) => b.kod === yakinKod) ?? null : null);
  useEffect(() => { const c = cizici.current; if (!c?.arazi) return; c.bolgeYukle(ince); setKare((k) => k + 1); }, [ince, arazi]);
  // Geri al, bu oturumda en son yapılan bölge kaldırmayı da geri getirir.
  const [kaldirilan, setKaldirilan] = useState<{ kod: string; islem: string }[]>([]);
  const islemIzi = (d.islemKodlari ?? []).join();
  const bolgeKaldirmasi = kaldirilan.length && kaldirilan[kaldirilan.length - 1].islem === islemIzi ? kaldirilan[kaldirilan.length - 1] : null;
  const geriAlinabilir = !!bolgeKaldirmasi || d.islemler.length > 0;
  const geriAl = () => {
    if (bolgeKaldirmasi) { eylem.bolgeGeri?.(bolgeKaldirmasi.kod); setKaldirilan(kaldirilan.slice(0, -1)); }
    else eylem.geriAl();
  };
  const bolgeyeGit = (b: Bolge) => {
    const c = cizici.current; if (!c?.arazi) return;
    const o = bolgeBoyu(d.sekil, b);
    c.kamera.u = o.u; c.kamera.v = o.v; c.kamera.uzaklik = Math.max(2, Math.max(o.en, o.boy) * 1.4);
    setKare((n) => n + 1);
  };
  /** Fırça ya da kara şekli, hazır bölgenin ince ızgarasında da hemen görünür; çok geniş alan arka planda hesaplanır. */
  const bolgedeUygula = (v: number, yaricapKm: number, uygula: (a: Arazi) => void) => {
    const c = cizici.current, b = c?.bolge, w = b?.pencere; if (!c || !b || !w) return;
    const o = bolgeBoyu(d.sekil, { u0: w.u0, v0: w.v0, u1: w.u0 + w.du, v1: w.v0 + w.dv });
    const yari = Math.ceil(yaricapKm / (o.boy / b.boy)) + 2, yariEn = Math.ceil(yaricapKm / (o.en / b.en)) + 2;
    if (Math.min(b.boy, 2 * yari) * Math.min(b.en, 2 * yariEn) > 1_500_000) return;
    uygula(b);
    bolgeBayatla();
    let dv = v - w.v0;
    if (d.sekil.tur === 'halka') dv = ((dv % 1) + 1) % 1;
    const j = Math.floor(dv / w.dv * b.boy);
    c.bolgeTazele(Math.max(0, j - yari), Math.min(b.boy, j + yari));
  };

  const [yeniYazi, setYeniYazi] = useState<{ u: number; v: number; metin: string } | null>(null);

  useEffect(() => {
    try { cizici.current = new DunyaCizici(tuval.current!); } catch (e) { setHata((e as Error).message); }
    return () => cizici.current?.birak();
  }, []);
  useEffect(() => {
    const c = cizici.current; if (!c || !arazi) return;
    yerelArazi.current = { ...arazi, h: arazi.h.slice(), su: arazi.su.slice(), suSeviyesi: arazi.suSeviyesi.slice(), nehirler: arazi.nehirler.map((n) => n.slice()) };
    const ilk = !c.arazi;
    c.araziYukle(arazi);
    if (ilk) {
      c.gorunus = gorunus; c.sigdir();
      if (ilkKamera) Object.assign(c.kamera, Object.fromEntries(Object.entries(ilkKamera).filter(([k]) => ['u', 'v', 'uzaklik', 'yon', 'egim'].includes(k))));
      if (ilkKamera?.yolculuk) {
        const [b, s] = ilkKamera.yolculuk;
        setYolculuk({ bas: b, son: s, sonuc: yolBul(yerelArazi.current, b, s) });
      }
    }
    if (import.meta.env.DEV) (window as unknown as { __dunya3b: unknown }).__dunya3b = { cizici: c, arazi: yerelArazi.current, yeniKare: () => setKare((k) => k + 1) };
    setKare((k) => k + 1);
  }, [arazi]);
  useEffect(() => { const c = cizici.current; if (!c) return; c.gorunus = gorunus; c.bicim = d.bicim; c.abarti = abarti; c.cizgiler = cizgiler; c.kalite = kalite; setKare((k) => k + 1); }, [gorunus, d.bicim, abarti, cizgiler, kalite]);

  // Altlık resmi: saydamlık sürüklenirken kayda yazılmaz, bırakılınca yazılır.
  const [saydam, setSaydam] = useState(d.altlik?.saydam ?? 0.6);
  useEffect(() => setSaydam(d.altlik?.saydam ?? 0.6), [d.altlik?.saydam]);
  // Oturtma: resimde ve haritada sırayla aynı yer tıklanır.
  const [oturtma, setOturtma] = useState<{ ciftler: { resim: [number, number]; yer: [number, number] }[]; bekleyen: [number, number] | null } | null>(null);
  const altlikResmi = d.altlik ? altlikBaglami?.resim ?? null : null;
  const oturtmaDonusumu = oturtma && oturtma.ciftler.length >= 2 ? altlikOturt(oturtma.ciftler, acilimOlcusu(d.sekil), d.sekil.tur !== 'disk') : null;
  const donusum = altlikResmi ? oturtmaDonusumu ?? d.altlik!.donusum ?? sigdirDonusumu(altlikResmi.width, altlikResmi.height, acilimOlcusu(d.sekil)) : null;
  useEffect(() => { const c = cizici.current; if (!c?.arazi) return; c.altlikOturtYukle(altlikResmi, donusum ?? [1, 0, 0, 1, 0, 0]); setKare((k) => k + 1); }, [arazi, altlikResmi, donusum?.join()]);
  useEffect(() => { const c = cizici.current; if (!c) return; c.altlikSaydam = saydam; setKare((k) => k + 1); }, [saydam]);
  const oturtmaBitir = (kaydet: boolean) => {
    if (kaydet && oturtmaDonusumu && d.altlik) eylem.ayar({ altlik: { ...d.altlik, donusum: oturtmaDonusumu } });
    setOturtma(null);
  };

  // Çizim döngüsü: yalnız bir şey değişince çizer.
  useEffect(() => {
    let istek = 0;
    const ciz = () => {
      cizici.current?.ciz(); setYerler((n) => n + 1);
      const k = cizici.current;
      if (k?.arazi) setYakinKod(yakinBolge(d.sekil, bolgeler, k.kamera.u, k.kamera.v, k.kamera.uzaklik)?.kod ?? null);
      const o = olcum.current, simdi = performance.now(), ara = simdi - o.son;
      o.son = simdi;
      if (ara > 200) return; // ara verilmiş; ölçülmez
      o.toplam += ara; o.say++;
      if (o.say >= 40) {
        const ort = o.toplam / o.say; o.toplam = 0; o.say = 0;
        setKareHizi(Math.round(1000 / ort));
        if (ilkKamera?.olcum) return;
        const i = KALITELER.findIndex((x) => x.kod === cizici.current?.kalite);
        if (ort > 42 && i > 0) {
          const yeni = KALITELER[i - 1];
          setKaliteDurumu(yeni.kod); try { localStorage.setItem(KALITE_ANAHTARI, yeni.kod); } catch { /* yalnız bu açılışta */ }
          setKaliteNotu(`Görüntü akıcı kalsın diye kalite ${yeni.ad.toLocaleLowerCase('tr')} düzeyine indi.`);
        }
      }
    };
    istek = requestAnimationFrame(ciz);
    return () => cancelAnimationFrame(istek);
  }, [kare, arazi, JSON.stringify(bolgeler)]);
  const [, setYerler] = useState(0);
  useEffect(() => { const ro = new ResizeObserver(() => setKare((k) => k + 1)); ro.observe(tuval.current!); return () => ro.disconnect(); }, []);

  // Kafile canlandırması
  useEffect(() => {
    if (kafile === null || !yolculuk.sonuc || ilkKamera?.kafile !== undefined) return;
    let bas = 0, istek = 0;
    const adim = (z: number) => { if (!bas) bas = z; const t = Math.min(1, (z - bas) / 8000); setKafile(t); if (t < 1) istek = requestAnimationFrame(adim); };
    istek = requestAnimationFrame(adim);
    return () => cancelAnimationFrame(istek);
  }, [kafile === null ? null : 'oynuyor', yolculuk.sonuc]);

  // Fare ve dokunma
  const surukle = useRef<{ x: number; y: number; tus: number; firca: boolean } | null>(null);
  const dokunuslar = useRef(new Map<number, { x: number; y: number }>());
  const yerel = (e: PointerEvent): [number, number] => { const r = tuval.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const fircaVur = (x: number, y: number, basinc: number) => {
    const c = cizici.current, a = yerelArazi.current; if (!c || !a) return;
    const uv = c.sec(x, y); if (!uv) return;
    const n: [number, number, number] = [uv[0], uv[1], basinc || 0.5];
    if (!darbe.current) darbe.current = { f: { tur: arac as FircaTuru, yaricap, guc, noktalar: [] }, hedef: fircaHedefi(a, uv[0], uv[1]) };
    const dr = darbe.current;
    // Çok sık noktalar kaydı şişirmesin: yarıçapın dörtte birinden yakın nokta atlanır.
    const son = dr.f.noktalar[dr.f.noktalar.length - 1];
    if (son && Math.hypot((son[0] - n[0]) * acilimOlcusu(d.sekil).en, (son[1] - n[1]) * acilimOlcusu(d.sekil).boy) < yaricap / 4) return;
    dr.f.noktalar.push(n);
    fircaUygula(a, { ...dr.f, noktalar: [n] }, dr.hedef);
    bolgedeUygula(n[1], yaricap, (b) => fircaUygula(b, { ...dr.f, noktalar: [n] }, dr.hedef));
    c.araziYukle(a); setKare((k) => k + 1);
  };
  const darbeBitir = () => { const dr = darbe.current; darbe.current = null; if (dr && dr.f.noktalar.length) eylem.islem({ tur: 'firca', darbe: dr.f }); };
  const tikla = (x: number, y: number, ekran: { left: number; top: number }) => {
    const c = cizici.current, a = yerelArazi.current; if (!c || !a) return;
    const uv = c.sec(x, y); if (!uv) return;
    if (oturtma) {
      if (oturtma.bekleyen) setOturtma({ ciftler: [...oturtma.ciftler, { resim: oturtma.bekleyen, yer: uv }], bekleyen: null });
      return;
    }
    if (arac === 'ayrinti') {
      if (taslak.kose && !taslak.yer) {
        const yer = iKoseden(d.sekil, taslak.kose, uv);
        if (yer) setTaslak({ ...taslak, kose: null, yer });
      } else setTaslak({ ...taslak, kose: uv, yer: null });
      setCekmece('arazi');
    } else if (arac === 'kara-sekli') {
      const k = KARA_SEKILLERI.find((s) => s.tur === karaSekli)!;
      const sekil = { tur: karaSekli, u: uv[0], v: uv[1], yaricap: k.yaricap, aci: 0, tohum: 1 + Math.floor(Math.random() * 1e6) };
      karaSekliUygula(a, sekil); bolgedeUygula(sekil.v, sekil.yaricap, (b) => karaSekliUygula(b, sekil)); c.araziYukle(a); setKare((n) => n + 1); eylem.islem({ tur: 'kara-sekli', sekil });
    } else if (arac === 'nehir') {
      nehirAkit(a, { u: uv[0], v: uv[1], halic: true }); c.araziYukle(a); setKare((n) => n + 1); eylem.islem({ tur: 'nehir', kaynak: { u: uv[0], v: uv[1], halic: true } });
    } else if (arac === 'gol') {
      golKoy(a, uv[0], uv[1], golSeviye); c.araziYukle(a); setKare((n) => n + 1); eylem.islem({ tur: 'gol', u: uv[0], v: uv[1], seviye: golSeviye });
    } else if (arac === 'yazi') setYeniYazi({ u: uv[0], v: uv[1], metin: '' });
    else if (arac === 'bolge' || arac === 'yol') setCizim((c0) => ({ bicim: arac, noktalar: [...(c0?.bicim === arac ? c0.noktalar : []), uv], ekran }));
    else if ((arac === 'kesin' || arac === 'yaklasik') && eylem.isaretYeri) {
      // Yaklaşık bölgenin yarıçapı u biriminde: varsayılan 150 km.
      eylem.isaretYeri({ u: uv[0], v: uv[1], kesinlik: arac, yaricap: arac === 'yaklasik' ? 150 / acilimOlcusu(d.sekil).en : null, ekran });
    }
    else if (arac === 'yolculuk') {
      if (!yolculuk.bas || yolculuk.son) setYolculuk({ bas: uv });
      else setYolculuk({ bas: yolculuk.bas, son: uv, sonuc: yolBul(a, yolculuk.bas, uv) });
    }
  };
  const isaretAsagi = (e: PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dokunuslar.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const [x, y] = yerel(e);
    const firca = !oturtma && FIRCALAR.some((f) => f.tur === arac) && e.button === 0 && dokunuslar.current.size === 1;
    surukle.current = { x: e.clientX, y: e.clientY, tus: e.button, firca };
    if (firca) fircaVur(x, y, e.pressure);
  };
  const isaretSur = (e: PointerEvent) => {
    const s = surukle.current, c = cizici.current;
    if (!s && c && FIRCALAR.some((f) => f.tur === arac) && !fircaIstegi.current) {
      const [x, y] = yerel(e);
      fircaIstegi.current = requestAnimationFrame(() => { fircaIstegi.current = 0; setFircaYeri(c.sec(x, y)); });
    }
    if (!s || !c) return;
    const onceki = dokunuslar.current.get(e.pointerId);
    dokunuslar.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    s.x = e.clientX; s.y = e.clientY;
    if (s.firca) { const [x, y] = yerel(e); fircaVur(x, y, e.pressure); return; }
    const k = c.kamera;
    if (dokunuslar.current.size === 2 && onceki) {
      const [a, b] = [...dokunuslar.current.values()];
      const diger = a === dokunuslar.current.get(e.pointerId) ? b : a;
      const eski = Math.hypot(onceki.x - diger.x, onceki.y - diger.y), yeni = Math.hypot(e.clientX - diger.x, e.clientY - diger.y);
      if (eski > 0) k.uzaklik = Math.max(0.5, Math.min(c.boyut() * 6, k.uzaklik * eski / yeni));
      k.egim = Math.max(0, Math.min(80, k.egim + (e.clientY - onceki.y) * 0.15));
    } else if (s.tus === 2 || e.shiftKey) {
      k.yon = (k.yon + dx * 0.3) % 360; k.egim = Math.max(0, Math.min(80, k.egim + dy * 0.25));
    } else {
      const h = tuval.current!.clientHeight;
      const kmPiksel = k.uzaklik * 2 * Math.tan(22.5 * Math.PI / 180) / h;
      const ac = acilimOlcusu(d.sekil);
      const yr = k.yon * Math.PI / 180;
      const ileri = dy * Math.cos(yr) + dx * Math.sin(yr), yan = -dx * Math.cos(yr) + dy * Math.sin(yr);
      const enlem = d.sekil.tur === 'kure' || d.sekil.tur === 'basik' || d.sekil.tur === 'uzamis' ? Math.max(0.05, Math.cos((0.5 - k.v) * Math.PI)) : 1;
      k.u += yan * kmPiksel / (ac.en * (gorunus === 'duz' ? 1 : enlem));
      k.v += -ileri * kmPiksel / ac.boy;
    }
    setKare((n) => n + 1);
  };
  const isaretYukari = (e: PointerEvent) => {
    const s = surukle.current;
    dokunuslar.current.delete(e.pointerId);
    if (s && !s.firca && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 4 && e.button === 0) { const [x, y] = yerel(e); tikla(x, y, { left: e.clientX, top: e.clientY + 8 }); }
    if (dokunuslar.current.size === 0) { surukle.current = null; darbeBitir(); }
  };
  const tekerlek = (e: WheelEvent) => {
    e.preventDefault(); const c = cizici.current; if (!c) return;
    c.kamera.uzaklik = Math.max(0.5, Math.min(c.boyut() * 6, c.kamera.uzaklik * Math.pow(1.0015, e.deltaY)));
    setKare((n) => n + 1);
  };
  useEffect(() => { const t = tuval.current!; t.addEventListener('wheel', tekerlek, { passive: false }); return () => t.removeEventListener('wheel', tekerlek); });
  useEffect(() => {
    const tus = (e: KeyboardEvent) => {
      const yazida = (e.target as HTMLElement | null)?.closest?.('input, textarea, [contenteditable]');
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !yazida && geriAlinabilir) { e.preventDefault(); geriAl(); }
      if (e.key === 'Escape') { setYeniYazi(null); setCizim(null); setOturtma(null); setTaslak(BOS_TASLAK); }
      if (e.key === 'Enter' && !yazida) cizimBitir();
    };
    addEventListener('keydown', tus);
    return () => removeEventListener('keydown', tus);
  });

  const c = cizici.current;
  const yerler = c?.arazi ? d.isaretler.map((i) => ({ i, y: c.ekranYeri(i.u, i.v) })) : [];
  const yazilar = c?.arazi ? d.yazilar.map((y) => ({ y, e: c.ekranYeri(y.u, y.v) })) : [];
  const yolNoktalari = c?.arazi && yolculuk.sonuc ? yolculuk.sonuc.yol.map(([u, v]) => c.ekranYeri(u, v)) : [];
  const kafileYeri = (() => {
    if (!c?.arazi || !yolculuk.sonuc || kafile === null) return null;
    const p = yolculuk.sonuc.profil, hedef = kafile * yolculuk.sonuc.km;
    let k = p.findIndex((x) => x.km >= hedef); if (k < 0) k = p.length - 1;
    const [u, v] = yolculuk.sonuc.yol[k]; return c.ekranYeri(u, v);
  })();

  const nehirParcalari = c?.arazi ? nehirCizgileri(c, yerelArazi.current?.nehirler ?? []) : [];
  const arazidenMi = (a: Arac) => ARAZI_ARACLARI.some(([k]) => k === a);
  const durum = YONERGE[arac];
  const kmYaz = (x: number) => x.toLocaleString('tr-TR', { maximumFractionDigits: x < 10 ? 1 : 0 });

  return (
    <div class="harita-gorunumu dunya3b">
      <div class="satir harita-ust">
        <a href="#" class="dugme sade kucuk">← Haritalar</a>
        <div class="harita-basligi"><input class="girdi buyuk" lang="tr" aria-label="Haritanın adı" value={d.ad} onChange={(e) => { const v = (e.target as HTMLInputElement).value.trim(); if (v && v !== d.ad) eylem.ad(v); }} /></div>
        <div class="bolumlu-secim" role="radiogroup" aria-label="Görünüş">
          {([['sekil', SEKILLER.find((s) => s.tur === d.sekil.tur)!.ad], ['duz', 'Düz harita']] as const).map(([k, ad]) => (
            <button key={k} role="radio" aria-checked={gorunus === k} class="dugme kucuk" onClick={() => { setGorunus(k); if (cizici.current) { cizici.current.gorunus = k; cizici.current.sigdir(); } setKare((n) => n + 1); }}>{ad}</button>
          ))}
        </div>
        <label class="satir kucuk bicim-secimi">Biçim <select class="girdi kucuk" value={d.bicim} onChange={(e) => eylem.ayar({ bicim: (e.target as HTMLSelectElement).value as Bicim })}>
          {BICIMLER.map((b) => <option key={b.kod} value={b.kod}>{b.ad}</option>)}
        </select></label>
      </div>
      <div class={`harita-sahne${cekmece ? ' cekmeceli' : ''}`}>
        <canvas ref={tuval} class={`dunya3b-tuval arac-${arazidenMi(arac) && arac !== 'gez' ? 'firca' : arac}`} onPointerDown={isaretAsagi} onPointerMove={isaretSur} onPointerUp={isaretYukari} onPointerCancel={isaretYukari}
          onContextMenu={(e) => e.preventDefault()} aria-label="Üç boyutlu harita" />
        <div class="dunya3b-ustu" aria-hidden="true">
          {yazilar.filter((x) => x.e.gorunur).map(({ y, e }) => <span key={y.kod} class={`dunya3b-yazi bicim-${d.bicim}`} style={{ left: `${e.x}px`, top: `${e.y}px`, fontSize: `${y.boy}px`, transform: `translate(-50%,-50%) rotate(${y.aci}deg)` }}>{y.metin}</span>)}
          {nehirParcalari.length > 0 && <svg class="dunya3b-nehir">{nehirParcalari.map((p, i) => <polyline key={i} points={p.nokta} style={{ strokeWidth: p.kalinlik }} />)}</svg>}
          {c?.arazi && (d.cizimler?.length || cizim) && <svg class="dunya3b-cizimler">
            {(d.cizimler ?? []).map((z) => {
              const n = z.noktalar.map(([u, v]) => c.ekranYeri(u, v));
              if (!n.some((p) => p.gorunur)) return null;
              const nk = n.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
              return z.bicim === 'bolge' ? <polygon key={z.kod} points={nk} style={{ stroke: z.renk, fill: z.renk }} class="bolge"><title>{z.ad}</title></polygon>
                : <polyline key={z.kod} points={nk} style={{ stroke: z.renk }} class="yol"><title>{z.ad}</title></polyline>;
            })}
            {cizim && <polyline class="taslak" points={cizim.noktalar.map(([u, v]) => c.ekranYeri(u, v)).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') + (cizim.bicim === 'bolge' && cizim.noktalar.length > 2 ? ' ' + (() => { const p = c.ekranYeri(...cizim.noktalar[0]); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; })() : '')} />}
          </svg>}
          {c?.arazi && ((sinirlar && bolgeler.length > 0) || taslak.kose || taslak.yer) && <svg class="dunya3b-bolgeler">
            {sinirlar && bolgeler.flatMap((b) => sinirCizgileri(c, b).map((p, i) => <polyline key={`${b.kod}-${i}`} data-bolge={b.kod} points={p} />))}
            {taslak.yer && sinirCizgileri(c, taslak.yer).map((p, i) => <polyline key={i} class="taslak" points={p} />)}
            {taslak.kose && (() => { const p = c.ekranYeri(...taslak.kose); return p.gorunur ? <circle cx={p.x} cy={p.y} r={4} /> : null; })()}
          </svg>}
          {yolNoktalari.length > 1 && <svg class="dunya3b-yol"><polyline points={yolNoktalari.filter((p) => p.gorunur).map((p) => `${p.x},${p.y}`).join(' ')} /></svg>}
          {yolculuk.bas && c?.arazi && (() => { const p = c.ekranYeri(...yolculuk.bas); return p.gorunur ? <span class="dunya3b-uc" style={{ left: `${p.x}px`, top: `${p.y}px` }}>A</span> : null; })()}
          {yolculuk.son && c?.arazi && (() => { const p = c.ekranYeri(...yolculuk.son); return p.gorunur ? <span class="dunya3b-uc" style={{ left: `${p.x}px`, top: `${p.y}px` }}>B</span> : null; })()}
          {fircaYeri && c?.arazi && FIRCALAR.some((f) => f.tur === arac) && <svg class="dunya3b-firca"><polyline points={c.daireEkrani(fircaYeri[0], fircaYeri[1], yaricap)} /></svg>}
          {kafileYeri?.gorunur && <span class="harita-kafile" style={{ left: `${kafileYeri.x}px`, top: `${kafileYeri.y}px` }} />}
        </div>
        {yeniYazi && c?.arazi && (() => {
          const p = c.ekranYeri(yeniYazi.u, yeniYazi.v);
          const kaydet = (e: Event) => { e.preventDefault(); if (yeniYazi.metin.trim()) eylem.yazi(null, { metin: yeniYazi.metin.trim(), u: yeniYazi.u, v: yeniYazi.v, boy: 18, aci: 0 }); setYeniYazi(null); };
          return <form class="kart harita-yeni-isaret" style={{ left: `${p.x}px`, top: `${p.y}px` }} onSubmit={kaydet}>
            <input class="girdi kucuk" lang="tr" aria-label="Haritaya yazılacak ad" placeholder="Örn. Gümüş Deniz" autoFocus value={yeniYazi.metin} onInput={(e) => setYeniYazi({ ...yeniYazi, metin: (e.target as HTMLInputElement).value })} />
            <div class="satir"><button class="dugme kucuk ana">Yaz</button><button type="button" class="dugme kucuk sade" onClick={() => setYeniYazi(null)}>Vazgeç</button></div>
          </form>;
        })()}
        {yerler.filter((x) => x.y.gorunur).map(({ i, y }) => (
          <a key={i.kod} class={`harita-isaret${i.kesinlik === 'yaklasik' ? ' yaklasik' : ''}`} style={{ left: `${y.x}px`, top: `${y.y}px` }} aria-label={i.ad} href={i.adres}>
            <span class="harita-etiket">{i.ad}</span>
          </a>
        ))}
        <div class="harita-araclar" role="toolbar" aria-label="Harita araçları" aria-orientation="vertical">
          <span class="arac-grubu">Arazi</span>
          {ARAZI_ARACLARI.map(([k, ad]) => <button key={k} class="harita-araci" aria-pressed={arac === k} onClick={() => setArac(k)}>{ad}</button>)}
          <button class="harita-araci" disabled={!geriAlinabilir} title="Son arazi değişikliğini geri al (Ctrl+Z)" onClick={geriAl}>Geri al</button>
          <span class="arac-grubu">İşaretleme</span>
          {ISARET_ARACLARI.map(([k, ad]) => <button key={k} class="harita-araci" aria-pressed={arac === k} onClick={() => { setArac(k); if (k === 'yolculuk') setCekmece('yolculuk'); }}>{ad}</button>)}
        </div>
        {ilkKamera?.olcum && <div class="dunya3b-olcum" role="status">{KALITELER.find((k) => k.kod === kalite)!.ad} · {cizici.current?.son.ucgen.toLocaleString('tr-TR') ?? 0} üçgen · {kareHizi === null ? 'kare hızı için haritayı sürükleyin' : `saniyede ${kareHizi} kare`}</div>}
        {(durum || hata || oran < 1 || !arazi || bolgeDurumu) && <div class="harita-durum" role="status">{hata ? <span class="hata">{hata}</span> : oran < 1 || !arazi ? `Arazi hazırlanıyor… %${Math.round(oran * 100)}` : bolgeDurumu ? ('hata' in bolgeDurumu ? <span class="hata">{bolgeDurumu.hata}</span> : `Ayrıntılı bölge hazırlanıyor… %${Math.round(bolgeDurumu.oran * 100)}`) : cizim ? <span class="satir">{cizim.noktalar.length} nokta. <button class="dugme kucuk ana" disabled={cizim.noktalar.length < (cizim.bicim === 'bolge' ? 3 : 2)} onClick={cizimBitir}>Bitir</button><button class="dugme kucuk sade" onClick={() => setCizim(null)}>Vazgeç</button></span> : durum}</div>}
        <div class="harita-alt-sol">
          <div class="satir zaman-kaydirici" role="group" aria-label="Zaman kaydırıcısı">
            <label class="satir kucuk">Tarih <input class="girdi kucuk" lang="tr" placeholder="Örn. 412" style="width:140px" /></label>
          </div>
        </div>
        <div class="harita-yakinlik" role="group" aria-label="Yakınlık">
          <button class="dugme kucuk" aria-label="Uzaklaştır" onClick={() => { if (c) { c.kamera.uzaklik *= 1.5; setKare((n) => n + 1); } }}>−</button>
          <button class="dugme kucuk" aria-label="Yakınlaştır" onClick={() => { if (c) { c.kamera.uzaklik /= 1.5; setKare((n) => n + 1); } }}>+</button>
          <button class="dugme kucuk" aria-label="Kuzey yukarı" title="Kuzey yukarı" onClick={() => { if (c) { c.kamera.yon = 0; c.kamera.egim = 0; setKare((n) => n + 1); } }}>K</button>
          <button class="dugme kucuk" onClick={() => { if (c) { c.sigdir(); setKare((n) => n + 1); } }}>Sığdır</button>
        </div>
        {cekmece ? (
          <aside class="harita-cekmece" aria-label="Harita bilgileri">
            <button class="dugme sade kucuk cekmece-kapat" aria-label="Çekmeceyi kapat" onClick={() => setCekmece(null)}>✕</button>
            <div class="sekmeler cekmece-sekmeleri" role="tablist" aria-label="Harita bilgileri">
              {([['arazi', 'Arazi'], ['isaretler', 'İşaretler'], ['katmanlar', 'Katmanlar'], ['kunye', 'Künye']] as const).map(([k, ad]) => (
                <button key={k} class="sekme" role="tab" aria-selected={cekmece === k || (k === 'arazi' && cekmece === 'yolculuk')} onClick={() => setCekmece(k)}>{ad}</button>
              ))}
            </div>
            {cekmece === 'arazi' && arac === 'ayrinti' && <BolgeFormu sekil={d.sekil} taslak={taslak} setTaslak={setTaslak}
              merkez={() => { const k = cizici.current!.kamera; return [k.u, k.v]; }}
              ac={(b, ad) => { eylem.bolgeAc?.(b, ad); setTaslak(BOS_TASLAK); setArac('gez'); bolgeyeGit(b); }} />}
            {cekmece === 'arazi' && <AraziCekmecesi bolgeAraci={() => setArac('ayrinti')} ince={!!ince} d={d} eylem={eylem} arac={arac} yaricap={yaricap} setYaricap={setYaricap} guc={guc} setGuc={setGuc}
              karaSekli={karaSekli} setKaraSekli={(k) => { setKaraSekli(k); setArac('kara-sekli'); }} golSeviye={golSeviye} setGolSeviye={setGolSeviye} />}
            {cekmece === 'katmanlar' && <>
              <h2>Görünüş</h2>
              <label class="alan"><span class="alan-adi">Yükselti abartısı: {abarti}×</span>
                <input type="range" min={1} max={60} value={abarti} onInput={(e) => setAbarti(Number((e.target as HTMLInputElement).value))} /></label>
              <p class="soluk kucuk">Gerçek oranda dağlar bütün dünya ölçeğinde görünmez; abartı yalnız görünüşü değiştirir, hesaplar gerçek yükseklikle yapılır.</p>
              <label class="kucuk"><input type="checkbox" checked={cizgiler} onChange={() => setCizgiler(!cizgiler)} /> Enlem ve boylam çizgileri</label>
              <BolgeListesi bolgeler={bolgeler} sinirlar={sinirlar} setSinirlar={setSinirlar} git={bolgeyeGit}
                adla={(kod, ad) => eylem.bolgeAdla?.(kod, ad)}
                kaldir={(b) => { eylem.bolgeSil?.(b.kod); setKaldirilan([...kaldirilan, { kod: b.kod, islem: islemIzi }]); }} />
              <h2>Görüntü kalitesi</h2>
              <div class="bolumlu-secim" role="radiogroup" aria-label="Görüntü kalitesi">
                {KALITELER.map((k) => <button key={k.kod} role="radio" aria-checked={kalite === k.kod} class="dugme kucuk" onClick={() => setKalite(k.kod)}>{k.ad}</button>)}
              </div>
              <p class="soluk kucuk">{kaliteNotu ?? 'Yalnız bu cihazda geçerlidir. Dünyanın kendisi her cihazda aynıdır; değişen çizimin inceliğidir. Görüntü takılırsa kalite kendiliğinden bir kademe iner.'}</p>
              <h2>Altlık resmi</h2>
              {!altlikBaglami?.secenekler.length && !d.altlik ? <p class="soluk kucuk">Bu evrende yüklenmiş harita resmi yok. Haritalar sayfasından bir resim yükleyin; burada seçip üstünden çizebilirsiniz.</p> : <>
                <label class="alan"><span class="alan-adi">Resim</span>
                  <select class="girdi kucuk" value={d.altlik?.gorsel ?? ''} onChange={(e) => { const g = (e.target as HTMLSelectElement).value; setOturtma(null); eylem.ayar({ altlik: g ? { gorsel: g, donusum: null, saydam } : null }); }}>
                    <option value="">Yok</option>
                    {altlikBaglami?.secenekler.map((x) => <option key={x.gorsel} value={x.gorsel}>{x.ad}</option>)}
                    {d.altlik && !altlikBaglami?.secenekler.some((x) => x.gorsel === d.altlik!.gorsel) && <option value={d.altlik.gorsel}>Seçili resim</option>}
                  </select></label>
                {altlikBaglami?.hata && <p class="hata kucuk">{altlikBaglami.hata}</p>}
                {d.altlik && <>
                  <label class="alan"><span class="alan-adi">Saydamlık: %{Math.round((1 - saydam) * 100)}</span>
                    <input type="range" min={0} max={1} step={0.05} value={1 - saydam} onInput={(e) => setSaydam(1 - Number((e.target as HTMLInputElement).value))}
                      onChange={(e) => eylem.ayar({ altlik: { ...d.altlik!, saydam: 1 - Number((e.target as HTMLInputElement).value) } })} /></label>
                  {!oturtma ? <button class="dugme kucuk" disabled={!altlikResmi} onClick={() => { setOturtma({ ciftler: [], bekleyen: null }); setGorunus('duz'); if (cizici.current) { cizici.current.gorunus = 'duz'; cizici.current.sigdir(); } setKare((n) => n + 1); }}>Resmi oturt…</button> : <>
                    <p class="kucuk">{oturtma.bekleyen ? 'Şimdi aynı yeri haritada tıklayın.' : 'Aşağıdaki resimde tanıdık bir yeri tıklayın (bir kıyı köşesi, bir kale gibi).'} {oturtma.ciftler.length} nokta eşleşti; en az 2 gerekir, 3 nokta eğikliği de düzeltir.</p>
                    {altlikBaglami?.adres && altlikResmi && <img class="dunya3b-altlik-resmi" src={altlikBaglami.adres} alt="Oturtulacak resim" onClick={(e) => {
                      const r = (e.currentTarget as HTMLImageElement).getBoundingClientRect();
                      setOturtma({ ...oturtma, bekleyen: [(e.clientX - r.left) / r.width * altlikResmi.width, (e.clientY - r.top) / r.height * altlikResmi.height] });
                    }} />}
                    <div class="satir"><button class="dugme kucuk ana" disabled={!oturtmaDonusumu} onClick={() => oturtmaBitir(true)}>Kaydet</button><button class="dugme kucuk sade" onClick={() => oturtmaBitir(false)}>Vazgeç</button></div>
                  </>}
                </>}
                <p class="soluk kucuk">Resim yalnız altta görünür; yükseltiyi siz çizersiniz.</p>
              </>}
            </>}
            {cekmece === 'yolculuk' && <YolculukCekmecesi y={yolculuk} oynat={() => setKafile(0)} baglam={yolculukBaglami} oneri={(uv) => enYakinKayit(d, uv)} />}
            {cekmece === 'isaretler' && (d.isaretler.length
              ? <ul class="isaret-listesi">{d.isaretler.map((i) => <li key={i.kod}><a href={i.adres}>{i.ad}</a> <button class="dugme sade kucuk" onClick={() => { const c = cizici.current; if (c) { c.kamera.u = i.u; c.kamera.v = i.v; setKare((n) => n + 1); } }}>Göster</button></li>)}</ul>
              : <p class="soluk kucuk">Henüz işaret yok. Soldan "Kesin yer" ya da "Yaklaşık bölge"yi seçip haritada yeri tıklayın; sonra bağlanacak kaydı seçin.</p>)}
          </aside>
        ) : <button class="dugme kucuk cekmece-ac" onClick={() => setCekmece('arazi')}>Arazi ve işaretler</button>}
      </div>
      <div class="harita-lejanti dunya3b-lejant kucuk">
        <span class="lejant-olcek" aria-hidden="true" /> <span class="soluk">Derin deniz · kıyı · ova · yayla · dağ · kar</span>
        {gorunus === 'duz' && d.sekil.tur !== 'disk' && d.sekil.tur !== 'halka' && <span class="soluk"> · Düz haritada kutuplara doğru şekiller uzar.</span>}
        {c?.arazi && <span class="soluk"> · {d.sekil.tur === 'disk' ? `Yarıçap ${kmYaz(d.sekil.yaricap)} km` : `Çevre ${kmYaz(acilimOlcusu(d.sekil).en)} km`} · ayrıntı yaklaşık {kmYaz(acilimOlcusu(d.sekil).en / c.arazi.en)} km</span>}
      </div>
    </div>
  );
}

/** Yola en yakın işaretli yer kaydı (rota ucu önerisi). */
function enYakinKayit(d: DunyaHaritasi, uv: [number, number]): { kod: string; ad: string; tur: string } | null {
  const ac = acilimOlcusu(d.sekil);
  let en: { kod: string; ad: string; tur: string } | null = null, enKm = Infinity;
  for (const i of d.isaretler) {
    if (!i.kayit || TURLER.find((t) => t.kod === i.kayit!.tur)?.grup !== 'Yerler' || i.kayit.tur === 'rota' || i.kayit.tur === 'yolculuk') continue;
    const km = yuzeyUzakligi(d.sekil, uv, [i.u, i.v], 64);
    if (km < enKm) { enKm = km; en = i.kayit; }
  }
  // Uzaktaki bir yer uç sayılmaz.
  return enKm <= ac.en / 100 ? en : null;
}

/** Nehirler: kaynaktan ağza yumuşatılmış, ağza doğru kalınlaşan çizgiler; arkada kalan parçalar çizilmez. */
function nehirCizgileri(c: DunyaCizici, nehirler: [number, number][][]): { nokta: string; kalinlik: number }[] {
  const sonuc: { nokta: string; kalinlik: number }[] = [];
  const yakin = c.kamera.uzaklik;
  const temel = Math.max(1, Math.min(4, 3000 / yakin));
  for (const n of nehirler) {
    let y = n;
    for (let k = 0; k < 3; k++) { // Chaikin yumuşatması (u'da dünyanın öbür ucuna atlamada kırılır)
      const z: [number, number][] = [y[0]];
      for (let i = 0; i < y.length - 1; i++) {
        const [a, b] = [y[i], y[i + 1]];
        if (Math.abs(a[0] - b[0]) > 0.5) { z.push(a, b); continue; }
        z.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
      }
      z.push(y[y.length - 1]); y = z;
    }
    const PARCA = 4;
    for (let p = 0; p < PARCA; p++) {
      const bas = Math.floor(y.length * p / PARCA), son = Math.min(y.length, Math.floor(y.length * (p + 1) / PARCA) + 1);
      let cizgi: string[] = [];
      const bitir = () => { if (cizgi.length > 1) sonuc.push({ nokta: cizgi.join(' '), kalinlik: temel * (0.6 + 0.5 * p) }); cizgi = []; };
      for (let i = bas; i < son; i++) {
        const e = c.ekranYeri(y[i][0], y[i][1]);
        if (!e.gorunur || (i > bas && Math.abs(y[i][0] - y[i - 1][0]) > 0.5)) { bitir(); if (!e.gorunur) continue; }
        cizgi.push(`${e.x.toFixed(1)},${e.y.toFixed(1)}`);
      }
      bitir();
    }
  }
  return sonuc;
}

function AraziCekmecesi({ bolgeAraci, ince, d, eylem, arac, yaricap, setYaricap, guc, setGuc, karaSekli, setKaraSekli, golSeviye, setGolSeviye }: {
  bolgeAraci: () => void; ince: boolean; d: DunyaHaritasi; eylem: DunyaEylemleri; arac: Arac; yaricap: number; setYaricap: (n: number) => void; guc: number; setGuc: (n: number) => void;
  karaSekli: KaraSekliTuru; setKaraSekli: (k: KaraSekliTuru) => void; golSeviye: number; setGolSeviye: (n: number) => void;
}) {
  const s = d.sekil;
  const sekilYaz = (y: Partial<Sekil>) => eylem.ayar({ sekil: { ...s, ...y } });
  const sayiOku = (e: Event) => Number((e.target as HTMLInputElement).value);
  const uretimYaz = (y: Partial<UretimAyari>) => d.uretim && eylem.ayar({ uretim: { ...d.uretim, ...y } });
  return <>
    {FIRCALAR.some((f) => f.tur === arac) && <>
      <h2>Fırça</h2>
      <label class="alan"><span class="alan-adi">Yarıçap: {yaricap.toLocaleString('tr-TR')} km</span><input type="range" min={ince ? 1 : 10} max={1500} step={ince ? 1 : 10} value={yaricap} onInput={(e) => setYaricap(Number((e.target as HTMLInputElement).value))} /></label>
      <label class="alan"><span class="alan-adi">Güç: %{Math.round(guc * 100)}</span><input type="range" min={0.05} max={1} step={0.05} value={guc} onInput={(e) => setGuc(Number((e.target as HTMLInputElement).value))} /></label>
    </>}
    {arac === 'gol' && <label class="alan"><span class="alan-adi">Su yüzeyi (m)</span><input class="girdi kucuk" type="number" value={golSeviye} onInput={(e) => setGolSeviye(Number((e.target as HTMLInputElement).value))} /></label>}
    <h2>Kara şekilleri</h2>
    <div class="kara-sekilleri">
      {KARA_SEKILLERI.map((k) => <button key={k.tur} class="dugme kucuk" aria-pressed={arac === 'kara-sekli' && karaSekli === k.tur} onClick={() => setKaraSekli(k.tur)}>{k.ad}</button>)}
    </div>
    <h2>Dünyanın şekli</h2>
    <div class="satir">
      <select class="girdi kucuk" aria-label="Şekil" value={s.tur} onChange={(e) => sekilYaz({ tur: (e.target as HTMLSelectElement).value as Sekil['tur'] })}>
        {SEKILLER.map((x) => <option key={x.tur} value={x.tur}>{x.ad}</option>)}
      </select>
      <label class="satir kucuk">{s.tur === 'halka' ? 'Halka yarıçapı' : 'Yarıçap'} <input class="girdi kucuk" type="number" style="width:90px" min={1} value={s.yaricap} onChange={(e) => sayiOku(e) > 0 && sekilYaz({ yaricap: sayiOku(e) })} /> km</label>
    </div>
    {s.tur === 'basik' && <label class="satir kucuk">Basıklık <input class="girdi kucuk" type="number" step="0.001" style="width:90px" value={s.basiklik ?? 0.0034} onChange={(e) => sekilYaz({ basiklik: sayiOku(e) })} /></label>}
    {s.tur === 'halka' && <label class="satir kucuk">Kesit oranı <input class="girdi kucuk" type="number" step="0.05" style="width:90px" value={s.kesit ?? 0.35} onChange={(e) => sekilYaz({ kesit: sayiOku(e) })} /></label>}
    {s.tur === 'disk' && <label class="satir kucuk">Kenar <select class="girdi kucuk" value={s.kenar ?? 'ucurum'} onChange={(e) => sekilYaz({ kenar: (e.target as HTMLSelectElement).value as 'ucurum' | 'duvar' })}><option value="ucurum">Uçurum</option><option value="duvar">Duvar</option></select></label>}
    <h2>Kendiliğinden üretim</h2>
    {d.uretim ? <>
      <label class="alan"><span class="alan-adi">Kara payı: %{Math.round(d.uretim.karaOrani * 100)}</span><input type="range" min={0.05} max={0.95} step={0.05} value={d.uretim.karaOrani} onChange={(e) => uretimYaz({ karaOrani: sayiOku(e) })} /></label>
      <label class="alan"><span class="alan-adi">Dağlık: %{Math.round(d.uretim.daglik * 100)}</span><input type="range" min={0} max={1} step={0.05} value={d.uretim.daglik} onChange={(e) => uretimYaz({ daglik: sayiOku(e) })} /></label>
      <div class="satir"><span class="kucuk">Tohum {d.uretim.tohum}</span><button class="dugme kucuk" onClick={() => uretimYaz({ tohum: 1 + Math.floor(Math.random() * 1e6) })}>Başka bir dünya üret</button></div>
      <p class="soluk kucuk">Aynı tohum her cihazda aynı araziyi verir. Fırçayla yaptıklarınız ve kara şekilleri yeniden üretimde yerinde kalır.</p>
    </> : <button class="dugme kucuk" onClick={() => eylem.ayar({ uretim: { tohum: 1 + Math.floor(Math.random() * 1e6), karaOrani: 0.3, daglik: 0.5 } })}>Kendiliğinden üret</button>}
    <h2>Ayrıntılı bölgeler</h2>
    <p class="soluk kucuk">Bütün dünya yaklaşık 10 km ayrıntıdadır. Bir bölgeyi 100 metreye kadar ayrıntılı çalışmak için bölge açın.</p>
    <button class="dugme kucuk" onClick={bolgeAraci}>Ayrıntılı bölge aç</button>
  </>;
}

function YolculukCekmecesi({ y, oynat, baglam, oneri }: { y: { bas?: [number, number]; son?: [number, number]; sonuc?: YolculukSonucu | null }; oynat: () => void; baglam?: DunyaYolculukBaglami; oneri: (uv: [number, number]) => { kod: string; ad: string; tur: string } | null }) {
  const [gundeSaat, setGundeSaat] = useState(8);
  const [cikis, setCikis] = useState('');
  if (!y.bas) return <><h2>Yolculuk</h2><p class="soluk kucuk">Haritada çıkış yerini tıklayın.</p></>;
  if (!y.son) return <><h2>Yolculuk</h2><p class="soluk kucuk">Şimdi varış yerini tıklayın.</p></>;
  const s = y.sonuc;
  if (!s) return <><h2>Yolculuk</h2><p class="hata kucuk">Bu iki yer arasında yürüyerek gidilecek bir yol yok (deniz ya da göl ayırıyor).</p></>;
  const g = gunlereBol(s.saat, gundeSaat);
  const t = baglam?.takvim ?? null;
  const v = t && cikis.trim() ? varisHesapla(t, cikis, s.saat, gundeSaat) : null;
  const sayi = (x: number, b = 0) => x.toLocaleString('tr-TR', { maximumFractionDigits: b });
  const aylarVar = !!t?.aylar?.length;
  return <>
    <h2>Yolculuk: yürüyerek</h2>
    {aylarVar && <label class="alan"><span class="alan-adi">Çıkış günü</span><input class="girdi kucuk" lang="tr" placeholder={`Örn. 4 ${t!.aylar![0].ad} 412`} value={cikis} onInput={(e) => setCikis((e.target as HTMLInputElement).value)} /></label>}
    {aylarVar && cikis.trim() && !v && <p class="hata kucuk">Çıkış günü anlaşılamadı; gün, ay ve yıl yazın.</p>}
    <label class="alan"><span class="alan-adi">Günde yürünen saat: {gundeSaat}</span><input type="range" min={4} max={12} value={gundeSaat} onInput={(e) => setGundeSaat(Number((e.target as HTMLInputElement).value))} /></label>
    <dl class="yolculuk-ozeti">
      <dt>Yol</dt><dd>{sayi(s.km)} km</dd>
      <dt>Yürüyüş</dt><dd>{sayi(s.saat, 1)} saat</dd>
      <dt>Süre</dt><dd>{g.gun} gün, {g.gece} gece konaklama</dd>
      {v && <><dt>Varış</dt><dd>{v.varis}, saat {v.saat} dolayı</dd></>}
      <dt>Tırmanış / iniş</dt><dd>{sayi(s.tirmanis)} m / {sayi(s.inis)} m</dd>
    </dl>
    <h2>Yükselti profili</h2>
    <Profil s={s} />
    <div class="satir"><button class="dugme kucuk ana" onClick={oynat}>Yolculuğu oynat</button></div>
    {baglam?.rotaBolumu(s, gundeSaat, { bas: y.bas, son: y.son }, oneri)}
    <p class="soluk kucuk">Varsayım: her gün saat {String(CIKIS_SAATI).padStart(2, '0')}.00'de yola çıkılır; hız eğime göre (düzde yaklaşık 5 km/sa, dik yokuşta yavaşlar); deniz ve göl geçilmez, nehir geçişi yarım saat ekler.{!aylarVar && ' Evren takviminde ay tanımlı olmadığı için varış tarihi yazılmaz.'}</p>
  </>;
}

function Profil({ s }: { s: YolculukSonucu }) {
  const W = 290, H = 110;
  const enAz = Math.min(0, s.enAlcak), enCok = Math.max(s.enYuksek, enAz + 100);
  const x = (km: number) => 30 + (km / (s.km || 1)) * (W - 36), y = (m: number) => 8 + (1 - (m - enAz) / (enCok - enAz)) * (H - 26);
  const nk = s.profil.map((p) => `${x(p.km).toFixed(1)},${y(p.m).toFixed(1)}`).join(' ');
  return (
    <svg class="yukselti-profili" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Yükselti profili: en yüksek ${Math.round(s.enYuksek)} m`}>
      <polygon points={`30,${H - 18} ${nk} ${W - 6},${H - 18}`} class="profil-alan" />
      <polyline points={nk} class="profil-cizgi" />
      <text x="2" y={y(enCok) + 4} class="profil-yazi">{Math.round(enCok).toLocaleString('tr-TR')} m</text>
      <text x="2" y={H - 18} class="profil-yazi">{Math.round(enAz).toLocaleString('tr-TR')} m</text>
      <text x={W - 6} y={H - 4} class="profil-yazi" text-anchor="end">{Math.round(s.km).toLocaleString('tr-TR')} km</text>
      <text x="30" y={H - 4} class="profil-yazi">0</text>
    </svg>
  );
}
