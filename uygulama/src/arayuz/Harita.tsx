// Harita: yükle, işaretle, bağla (§8.1). Haritalarda, kat planlarında ve kayıt görsellerinde aynı bileşen kullanılır.
// İşaretler haritanın uzayında durur; görsel bu uzaya oturtulmuş bir katmandır. Kipler görünür biçimde seçilir (§8.7).
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import { ekranUyar, useSurukleKapat } from './surukle-kapat';
import type { HaritaAyrintisi, HaritaCizimi, HaritaIsareti, HaritaKatmani, HaritaOzeti, IliskiSatiri, IsaretGirdisi, Kayit, KayitHaritalari } from '../veri/api';
import { anaTakvim, yilYazisi } from '../alan/tarih';
import { useTakvim } from './Takvim';
import { DosemeliGorsel } from './DosemeliGorsel';
import { doselenir } from './doseme';
import { EN_AZ_YAKINLIK, EN_COK_YAKINLIK, useHaritaYakinlik } from './harita-yakinlik';
import { SinirAlani } from './Anlati';
import { hizala, ters, uygula, type Donusum, type KontrolCifti, type Nokta } from '../alan/hizalama';
import { turBul } from '../alan/turler';
import { BaglantiSecici } from './BaglantiSecici';
import { KayitSec } from './KayitBolumleri';
import { Gorsel } from './gorsel';
import { BosSayfa, KararRozeti, YeniKarti, odakla } from './ortak';
import { git } from './Uygulama';
import { BakisAciklamasi, BakisSecici } from './Bilgiler';
import type { Secim } from './BaglantiSecici';
import { HaritaKunyeBolumu } from './HaritaKunye';
import { OlcekliHaritaBolumu, OlcekliKatmanCizimi, olcekliTikla, useOlcekliKatman } from './OlcekliHarita';
import { geriAlinabilir } from './onay';
import { SayfaYardimi } from './SayfaYardimi';
import { DunyaGorunumu } from './dunya3b/DunyaGorunumu';
import { YeniDunyaFormu } from './dunya3b/YeniDunya';
import { avucMu, kalemIsaretle, parmakCizimiEngelliMi } from './kalem-durumu';

const hataYaz = (e: unknown) => (e as Error).message;
const DUNYA_SEKIL_ADI: Record<string, string> = { kure: 'Küre', basik: 'Basık küre', uzamis: 'Uzamış', disk: 'Disk', halka: 'Halka' };
const KESINLIKLER: { kod: IsaretGirdisi['kesinlik']; ad: string }[] = [
  { kod: 'kesin', ad: 'Kesin yer' }, { kod: 'yaklasik', ad: 'Yaklaşık bölge' }, { kod: 'bilinmiyor', ad: 'Yeri bilinmiyor' },
];
const kesinlikAdi = (k: string) => KESINLIKLER.find((x) => x.kod === k)?.ad ?? k;

function useYenile(istemci: Istemci, evren: string) {
  const [n, setN] = useState(0);
  useEffect(() => istemci.dinle((d) => { if (d.evren === evren) setN((x) => x + 1); }), [evren]);
  return n;
}

// ---------- Haritalar sekmesi ----------
export function HaritalarSekmesi({ istemci, evren, kod }: { istemci: Istemci; evren: string; kod: string | null }) {
  if (kod) return <HaritaGorunumu key={kod} istemci={istemci} evren={evren} kod={kod} />;
  return <HaritaListesi istemci={istemci} evren={evren} />;
}

function HaritaListesi({ istemci, evren }: { istemci: Istemci; evren: string }) {
  const n = useYenile(istemci, evren);
  const [liste, setListe] = useState<HaritaOzeti[] | null>(null);
  const [kaldirilan, setKaldirilan] = useState<HaritaOzeti[]>([]);
  const [yeniDunya, setYeniDunya] = useState(false);
  const [dunyaHatasi, setDunyaHatasi] = useState<string | null>(null);
  useEffect(() => {
    istemci.iste('haritalar', { evren }).then(setListe, () => setListe([]));
    istemci.iste('haritalar', { evren, silinmis: true }).then(setKaldirilan, () => {});
  }, [evren, n]);
  if (!liste) return <p class="soluk">Açılıyor…</p>;
  return (
    <div class="haritalar">
      <p class="soluk kucuk">Bir harita görseli yükleyin ya da üç boyutlu bir dünya oluşturun; üstüne işaretler koyun ve her işareti bir kayda bağlayın. Bir yerin haritadaki yeri bilinmiyorsa bunu da belirtebilirsiniz; efsanevi bir şehir için nokta koymanız gerekmez.</p>
      <div class="satir haritalar-eylemleri">
        <HaritaYukle istemci={istemci} evren={evren} />
        {!yeniDunya && <button class="dugme" onClick={() => setYeniDunya(true)}>Üç boyutlu dünya oluştur</button>}
      </div>
      {yeniDunya && <YeniDunyaFormu vazgec={() => setYeniDunya(false)} olustur={(y) => {
        istemci.iste('dunyaOlustur', { evren, ad: y.ad, sekil: y.sekil, uretim: y.uretim }).then(({ kod }) => git(`/e/${evren}/haritalar/${kod}`), (e) => setDunyaHatasi(hataYaz(e)));
      }} />}
      {dunyaHatasi && <p class="hata kucuk">{dunyaHatasi}</p>}
      {liste.length === 0 && <BosSayfa baslik="İlk haritanızı ekleyin" eylem={{ ad: 'Harita ekle', yap: () => odakla('.haritalar-eylemleri > button.dugme', true) }} konu={19}>
        Harita, mekânlarınızı bir görselin üstünde işaretler; yolculuk süreleri ve kimin nerede olduğu buradan hesaplanır.
      </BosSayfa>}
      <ul class="harita-izgara">
        {liste.map((h) => (
          <li key={h.kod}>
            <a class="kart harita-karti" href={`#/e/${evren}/haritalar/${h.kod}`}>
              {h.dunya ? <span class="gorsel-yer harita-onizleme dunya-onizleme" aria-hidden="true" />
                : h.gorsel ? <Gorsel istemci={istemci} evren={evren} ad={h.gorsel} alt="" sinif="harita-onizleme" /> : <span class="gorsel-yer harita-onizleme" />}
              <strong>{h.ad}</strong>
              <span class="soluk kucuk">{h.dunya ? `${DUNYA_SEKIL_ADI[h.dunya.sekil.tur]} dünya · ` : ''}{h.yer ? `${h.yer.ad} · ` : ''}{h.isaretSayisi} işaret</span>
            </a>
          </li>
        ))}
        {liste.length > 0 && <li><YeniKarti ad="Yeni harita" yap={() => odakla('.haritalar-eylemleri > button.dugme', true)} /></li>}
      </ul>
      {kaldirilan.length > 0 && (
        <details class="kaldirilan-haritalar">
          <summary class="soluk kucuk">Kaldırılan haritalar ({kaldirilan.length})</summary>
          <ul>
            {kaldirilan.map((h) => <li key={h.kod}>{h.ad} <button class="dugme sade kucuk" onClick={() => istemci.iste('haritaSil', { evren, kod: h.kod, geriYukle: true })}>Geri getir</button></li>)}
          </ul>
        </details>
      )}
    </div>
  );
}

function HaritaYukle({ istemci, evren, yer = null }: { istemci: Istemci; evren: string; yer?: { kod: string; ad: string } | null }) {
  const [acik, setAcik] = useState(false);
  const [ad, setAd] = useState('');
  const [secYer, setSecYer] = useState<{ kod: string; ad: string } | null>(yer);
  const [dosya, setDosya] = useState<File | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  if (!acik) return <button class="dugme" onClick={() => setAcik(true)}>Harita yükle</button>;
  const yukle = async (e: Event) => {
    e.preventDefault();
    if (!dosya) { setHata('Bir görsel seçin.'); return; }
    setYukleniyor(true);
    try {
      const { kod } = await istemci.iste('haritaYukle', { evren, ad: ad.trim() || dosya.name.replace(/\.[^.]+$/, ''), yer: secYer?.kod ?? null,
        dosyaAdi: dosya.name, tur: dosya.type, veri: new Uint8Array(await dosya.arrayBuffer()) });
      git(`/e/${evren}/haritalar/${kod}`);
    } catch (x) { setHata(hataYaz(x)); } finally { setYukleniyor(false); }
  };
  return (
    <form class="kart harita-yukle" onSubmit={yukle}>
      <div class="satir">
        <label class="alan" style="flex:1;min-width:200px"><span class="alan-adi">Görsel</span>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" aria-label="Harita görseli"
            onChange={(e) => { const f = (e.target as HTMLInputElement).files?.[0] ?? null; setDosya(f); if (f && !ad) setAd(f.name.replace(/\.[^.]+$/, '')); }} /></label>
        <label class="alan" style="flex:1;min-width:200px"><span class="alan-adi">Haritanın adı</span>
          <input class="girdi" lang="tr" aria-label="Haritanın adı" value={ad} onInput={(e) => setAd((e.target as HTMLInputElement).value)} /></label>
        <div class="alan"><span class="alan-adi">Gösterdiği yer (isteğe bağlı)</span>
          <span class="satir"><KayitSec istemci={istemci} evren={evren} secili={secYer} sec={setSecYer} etiket="Yer seç" />
            {secYer && <button type="button" class="dugme sade kucuk" onClick={() => setSecYer(null)}>Kaldır</button>}</span></div>
      </div>
      <p class="soluk kucuk">Büyük görseller de yüklenebilir. Fotoğraflardaki konum bilgisi silinir.</p>
      {hata && <p class="hata kucuk">{hata}</p>}
      <div class="satir">
        <button class="dugme ana" disabled={yukleniyor}>{yukleniyor ? 'Yükleniyor…' : 'Yükle'}</button>
        <button type="button" class="dugme sade" onClick={() => setAcik(false)}>Vazgeç</button>
      </div>
    </form>
  );
}

// ---------- Harita görünümü ----------
type Kip = { tur: 'gez' } | { tur: 'koy'; kesinlik: 'kesin' | 'yaklasik' } | { tur: 'tasi'; isaret: string; kesinlik: 'kesin' | 'yaklasik' }
  | { tur: 'hizala'; katman: string; ciftler: KontrolCifti[]; bekleyen: Nokta | null }
  | { tur: 'ciz'; bicim: 'bolge' | 'yol'; noktalar: Nokta[]; cizim: string | null };

/** Kayda göre sabit renk: aynı kaydın bölgeleri her haritada aynı renktedir. */
const kayitRengi = (kod: string) => { let h = 0; for (const c of kod) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 55% 42%)`; };

/** Katmanın CSS dönüşümü: öteleme katmanın kendi boyuna göre yüzde, doğrusal kısım matris (§8.5). */
const katmanStili = (k: HaritaKatmani, d: Donusum, h: { en: number }, saydamlik: number) => ({
  left: 0, top: 0, width: `${(k.en / h.en) * 100}%`, opacity: saydamlik, transformOrigin: '0 0',
  transform: `translate(${(d[4] / k.en) * 100}%, ${(d[5] / k.boy) * 100}%) matrix(${d[0]}, ${d[1]}, ${d[2]}, ${d[3]}, 0, 0)`,
});

function HaritaGorunumu({ istemci, evren, kod }: { istemci: Istemci; evren: string; kod: string }) {
  const n = useYenile(istemci, evren);
  const [h, setH] = useState<HaritaAyrintisi | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [yakinlik, setYakinlik] = useState(1);
  const [kip, setKip] = useState<Kip>({ tur: 'gez' });
  const [secili, setSecili] = useState<string | null>(null);
  const [yeni, setYeni] = useState<{ x: number; y: number; ekran: { left: number; top: number } } | null>(null);
  const [bilinmeyenEkle, setBilinmeyenEkle] = useState<{ left: number; top: number } | null>(null);
  const [bakis, setBakis] = useState<Secim | null>(null);
  const [gizli, setGizli] = useState<Set<string>>(new Set());
  const [saydamlik, setSaydamlik] = useState<Record<string, number>>({});
  const [gizliTurler, setGizliTurler] = useState<Set<string>>(new Set());
  const [seciliCizim, setSeciliCizim] = useState<string | null>(null);
  const [cizimKaydi, setCizimKaydi] = useState<{ left: number; top: number } | null>(null);
  const [bolgeKipi, setBolgeKipi] = useState<'denetim' | 'iddia'>('denetim');
  const [an, setAn] = useState('');
  const [cekmece, setCekmece] = useState(true);
  // Çekmece sağa sürüklenerek de kapanır; dar ekranda haritanın altına indiği için orada sürüklenmez.
  const cekmeceRef = useRef<HTMLElement>(null);
  useSurukleKapat(cekmeceRef, () => setCekmece(false), { yon: () => (ekranUyar('(max-width: 900px)') ? null : 'sag') });
  const [cekmeceSekmesi, setCekmeceSekmesi] = useState<'isaretler' | 'katmanlar' | 'kunye'>('isaretler');
  const [arama, setArama] = useState('');
  const z = useTakvim(istemci, evren);
  const yuzey = useRef<HTMLDivElement>(null);
  // Harita tuvali bütün alanı kaplar; "Sığdır" haritayı tuvalin içine bütünüyle sığdırır (%100).
  const tuval = useRef<HTMLDivElement>(null);
  const [tuvalBoyu, setTuvalBoyu] = useState<{ w: number; h: number }>({ w: 800, h: 560 });
  useLayoutEffect(() => {
    const t = tuval.current; if (!t) return;
    const olc = () => setTuvalBoyu({ w: t.clientWidth, h: t.clientHeight });
    olc();
    const g = new ResizeObserver(olc); g.observe(t);
    return () => g.disconnect();
  }, [!!h]);
  useHaritaYakinlik(tuval, yakinlik, setYakinlik, kip.tur === 'gez');
  const olcekli = useOlcekliKatman(istemci, evren, h);
  useEffect(() => { istemci.iste('harita', { evren, kod, bakis: bakis?.kod ?? null, an: an || null }).then((x) => { setH(x); setHata(null); }, (e) => setHata(hataYaz(e))); }, [kod, bakis?.kod, n, an]);
  useEffect(() => {
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') { setKip((k) => (k.tur === 'hizala' && k.bekleyen ? { ...k, bekleyen: null } : { tur: 'gez' })); setYeni(null); setCizimKaydi(null); } };
    addEventListener('keydown', tus);
    return () => removeEventListener('keydown', tus);
  }, []);
  if (hata) return <p class="hata">{hata} <a href={`#/e/${evren}/haritalar`}>Haritalara dön</a></p>;
  if (!h) return <p class="soluk">Açılıyor…</p>;
  if (h.dunya) return <DunyaGorunumu istemci={istemci} evren={evren} h={h} />;

  const iste = <T,>(p: Promise<T>) => p.then((x) => { setHata(null); return x; }, (e) => { setHata(hataYaz(e)); return null; });
  const uzayNoktasi = (e: MouseEvent) => {
    const r = yuzey.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * h.en, y: ((e.clientY - r.top) / r.height) * h.boy };
  };
  // Çizim kipinde kalemle sürükleyerek de bölge ya da yol çizilir (§12.2, Taslak 3); kalem etkinken parmak nokta koymaz.
  const kalemCizgi = useRef<[number, number] | null>(null);
  const kalemCizdi = useRef(false);
  const sonPointerTuru = useRef<string>('mouse');
  const kalemBasla = (e: PointerEvent) => {
    sonPointerTuru.current = e.pointerType;
    if (e.pointerType === 'pen') kalemIsaretle();
    if (kip.tur !== 'ciz') return;
    if (e.pointerType === 'pen' && (e.buttons & 2 || e.buttons & 32)) {
      e.preventDefault();
      kalemCizdi.current = true;
      setKip((k) => (k.tur === 'ciz' && k.noktalar.length ? { ...k, noktalar: k.noktalar.slice(0, -1) } : k));
      return;
    }
    if (e.pointerType !== 'pen' || e.button !== 0) return;
    if (!(e.target === e.currentTarget || (e.target as HTMLElement).closest('.harita-katmanlar'))) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const p = uzayNoktasi(e);
    kalemCizgi.current = [p.x, p.y];
    kalemCizdi.current = false;
    setKip((k) => (k.tur === 'ciz' ? { ...k, noktalar: [...k.noktalar, [p.x, p.y]] } : k));
  };
  const kalemSur = (e: PointerEvent) => {
    const son = kalemCizgi.current;
    if (!son || kip.tur !== 'ciz') return;
    const p = uzayNoktasi(e);
    if (Math.hypot(p.x - son[0], p.y - son[1]) < Math.max(h.en, h.boy) / (120 * yakinlik)) return;
    kalemCizgi.current = [p.x, p.y];
    kalemCizdi.current = true;
    setKip((k) => (k.tur === 'ciz' ? { ...k, noktalar: [...k.noktalar, [p.x, p.y]] } : k));
  };
  const kalemBitir = () => { if (kalemCizgi.current) { kalemCizgi.current = null; kalemCizdi.current = true; } };
  const tikla = async (e: MouseEvent) => {
    if (kip.tur === 'gez' && olcekliTikla(olcekli, (({ x, y }) => [x, y] as [number, number])(uzayNoktasi(e)))) return;
    if (kip.tur === 'gez') { setSecili(null); setSeciliCizim(null); return; }
    const p = uzayNoktasi(e);
    if (kip.tur === 'ciz') {
      if (sonPointerTuru.current === 'touch' && parmakCizimiEngelliMi({ pointerType: 'touch' })) return;
      setKip({ ...kip, noktalar: [...kip.noktalar, [p.x, p.y]] });
      return;
    }
    if (kip.tur === 'hizala') {
      const k = h.katmanlar.find((x) => x.kod === kip.katman);
      if (!k) return;
      if (!kip.bekleyen) {
        const t = ters(onizleme(k));
        if (t) setKip({ ...kip, bekleyen: uygula(t, [p.x, p.y]) });
      } else setKip({ ...kip, ciftler: [...kip.ciftler, { gorsel: kip.bekleyen, uzay: [p.x, p.y] }], bekleyen: null });
      return;
    }
    if (kip.tur === 'koy') { setYeni({ ...p, ekran: { left: e.clientX, top: e.clientY + 8 } }); return; }
    const eski = h.isaretler.find((x) => x.kod === kip.isaret);
    await iste(istemci.iste('isaretDegistir', { evren, kod: kip.isaret, alan: 'konum', deger: { kesinlik: kip.kesinlik, x: p.x, y: p.y, yaricap: eski?.konum.yaricap ?? null } }));
    setKip({ tur: 'gez' });
  };
  const yeniKoy = async (kayit: string) => {
    if (!yeni || kip.tur !== 'koy') return;
    const r = await iste(istemci.iste('isaretKoy', { evren, harita: kod, kayit, konum: { kesinlik: kip.kesinlik, x: yeni.x, y: yeni.y, yaricap: null } }));
    setYeni(null);
    if (r) setSecili(r.kod);
  };
  // Hizalanan katman önizlemeyle gösterilir; uygulanana kadar hiçbir şey yazılmaz.
  const hzSonuc = kip.tur === 'hizala' && kip.ciftler.length >= 2 ? hizala(kip.ciftler) : null;
  const onizleme = (k: HaritaKatmani): Donusum => (kip.tur === 'hizala' && kip.katman === k.kod && hzSonuc ? hzSonuc.donusum : k.donusum);
  const turler = [...new Set(h.isaretler.map((i) => i.kayit.tur))];
  const yerlesen = h.isaretler.filter((i) => i.konum.kesinlik !== 'bilinmiyor' && !gizliTurler.has(i.kayit.tur));
  const bilinmeyen = h.isaretler.filter((i) => i.konum.kesinlik === 'bilinmiyor');
  const sec = h.isaretler.find((i) => i.kod === secili) ?? null;
  const yuzde = (v: number, toplam: number) => `${(v / toplam) * 100}%`;
  const sigan = Math.max(120, Math.min(tuvalBoyu.w, tuvalBoyu.h * (h.en / h.boy)));
  const yuzeyStili = { width: `${sigan * yakinlik}px`, aspectRatio: `${h.en} / ${h.boy}` };

  const durumYazisi = kip.tur === 'ciz' ? `${kip.bicim === 'bolge' ? 'Bölgenin sınırı' : 'Yol'} boyunca haritaya sırayla tıklayın ya da kalemle çizin. Bitince sağdaki düğmeye basın. Vazgeçmek için Esc tuşuna basın.`
    : kip.tur === 'hizala' ? (kip.bekleyen ? 'Şimdi bu noktanın haritada olması gereken yere tıklayın.' : 'Hizalanan görselde tanıdık bir noktaya tıklayın (bir kıyı köşesi, bir kale gibi).')
    : kip.tur === 'koy' ? 'Haritada bir yere tıklayın, sonra bağlanacak kaydı seçin. Bitirmek için “Gez ve seç”e ya da Esc tuşuna basın.'
    : kip.tur === 'tasi' ? `“${h.isaretler.find((x) => x.kod === kip.isaret)?.kayit.ad}” için yeni yere tıklayın. Vazgeçmek için Esc tuşuna basın.`
      : null;
  const araclar: [string, boolean, () => void][] = [
    ['Gez ve seç', kip.tur === 'gez', () => setKip({ tur: 'gez' })],
    ['Kesin yer', kip.tur === 'koy' && kip.kesinlik === 'kesin', () => setKip({ tur: 'koy', kesinlik: 'kesin' })],
    ['Yaklaşık bölge', kip.tur === 'koy' && kip.kesinlik === 'yaklasik', () => setKip({ tur: 'koy', kesinlik: 'yaklasik' })],
    ['Bölge çiz', kip.tur === 'ciz' && kip.bicim === 'bolge' && !kip.cizim, () => { setSecili(null); setSeciliCizim(null); setKip({ tur: 'ciz', bicim: 'bolge', noktalar: [], cizim: null }); }],
    ['Yol çiz', kip.tur === 'ciz' && kip.bicim === 'yol' && !kip.cizim, () => { setSecili(null); setSeciliCizim(null); setKip({ tur: 'ciz', bicim: 'yol', noktalar: [], cizim: null }); }],
  ];
  const ara = arama.trim().toLocaleLowerCase('tr-TR');
  const uyar = (s: string) => !ara || s.toLocaleLowerCase('tr-TR').includes(ara);
  const cekmeceIcerigi = kip.tur === 'ciz' ? (
    <CizimTaslagi kip={kip} bolgeKipi={bolgeKipi} setBolgeKipi={setBolgeKipi} setKip={setKip}
      bitir={async (e) => {
        if (kip.cizim) {
          const r = await iste(istemci.iste('cizimDegistir', { evren, kod: kip.cizim, alan: 'noktalar', deger: kip.noktalar }));
          if (r !== null) { setSeciliCizim(kip.cizim); setKip({ tur: 'gez' }); }
        } else { const b = (e.currentTarget as HTMLElement).getBoundingClientRect(); setCizimKaydi({ left: Math.min(b.left, innerWidth - 340), top: b.bottom + 4 }); }
      }} />
  ) : seciliCizim && h.cizimler.some((c) => c.kod === seciliCizim) ? (
    <CizimPaneli istemci={istemci} evren={evren} c={h.cizimler.find((c) => c.kod === seciliCizim)!} kapat={() => setSeciliCizim(null)} hata={setHata}
      yenidenCiz={(c) => setKip({ tur: 'ciz', bicim: c.bicim, noktalar: [], cizim: c.kod })} />
  ) : kip.tur === 'hizala' ? <HizalamaPaneli istemci={istemci} evren={evren} h={h} kip={kip} sonuc={hzSonuc} setKip={setKip} hata={setHata} />
    : sec ? <>
      <YerKarti istemci={istemci} evren={evren} i={sec} h={h} n={n} secCizim={(k) => { setSecili(null); setSeciliCizim(k); }} />
      <IsaretPaneli istemci={istemci} evren={evren} i={sec} enBuyuk={Math.max(h.en, h.boy)} kapat={() => setSecili(null)}
        tasi={(k) => setKip({ tur: 'tasi', isaret: sec.kod, kesinlik: k })} hata={setHata} kartli />
    </>
    : (
      <>
        <div class="sekmeler cekmece-sekmeleri" role="tablist" aria-label="Harita bilgileri">
          {([['isaretler', 'İşaretler'], ['katmanlar', 'Katmanlar'], ['kunye', 'Künye']] as const).map(([k, ad]) => (
            <button key={k} class="sekme" role="tab" aria-selected={cekmeceSekmesi === k} onClick={() => setCekmeceSekmesi(k)}>{ad}</button>
          ))}
        </div>
        {cekmeceSekmesi === 'isaretler' && <>
          <input class="girdi" type="search" lang="tr" aria-label="İşaretlerde ara" placeholder="Ara…" value={arama} onInput={(e) => setArama((e.target as HTMLInputElement).value)} />
          {h.an && (
            <section aria-label="Bu tarihte">
              <h2>{h.an.ifade} itibarıyla</h2>
              {!h.an.gecerli && <p class="hata kucuk">Bu tarih takvime uymuyor.</p>}
              {h.kafileler.map((k, n) => (
                <div key={n} class="bu-tarihte-satiri">
                  <p class="kucuk"><strong>Süren yolculuk:</strong> <a href={`#/e/${evren}/k/${k.yolculuk.kod}`}>{k.yolculuk.ad}</a>{k.yolcular.length ? ` · ${k.yolcular.join(', ')}` : ''} · {k.nereden} → {k.nereye}{k.planlanan ? ' (planlanan)' : ''}</p>
                  <p class="soluk kucuk">{[k.gun && `${k.gun.kacinci}. gün / ${k.gun.toplam}`, k.rota && `rota “${k.rota}”`,
                    k.nokta ? 'tahmini yer' : k.aralik ? 'tarih kesin olmadığı için yol üstünde bir aralık' : k.rota ? 'rota bu haritada çizilmemiş' : 'rotası seçilmemiş'].filter(Boolean).join(' · ')}</p>
                </div>
              ))}
              {(['henuz-yok', 'yikilmis'] as const).map((d) => {
                const l = h.isaretler.filter((i) => i.varlik?.durum === d);
                return l.length > 0 && <p key={d} class="kucuk bu-tarihte-satiri"><strong>{d === 'henuz-yok' ? 'Henüz yok:' : 'Yıkılmış:'}</strong> {l.map((i, n) => <span key={i.kod}>{n ? ', ' : ''}{i.kayit.ad} <span class="soluk">({d === 'henuz-yok' ? `kuruluşu ${i.varlik!.kurulus}` : `yıkılışı ${i.varlik!.yikilis}`})</span></span>)}</p>;
              })}
              {h.an.gecerli && !h.buTarihte.some((o) => o.tur !== 'yolculuk') && <p class="soluk kucuk">Bu tarihe denk gelen ve yeri bu haritada işaretli bir olay ya da sahne yok.</p>}
              <ul class="isaret-listesi">{h.buTarihte.filter((o) => o.tur !== 'yolculuk' || !h.kafileler.some((k) => k.yolculuk.kod === o.kod)).map((o, n) => <li key={`${o.kod}${n}`}><a href={`#/e/${evren}/k/${o.kod}`}>{o.ad}</a> <span class="soluk kucuk">{o.yer} · {o.tarih}</span></li>)}</ul>
              <p class="soluk kucuk">Kuruluş ya da yıkılış tarihi girilmemiş yer her tarihte görünür. Rotası haritada çizilmemiş yolculuk yalnız burada yazılır.</p>
            </section>
          )}
          <h2>İşaretler</h2>
          {h.isaretler.length === 0 && <p class="soluk kucuk">Henüz işaret yok. Soldaki “Kesin yer” ya da “Yaklaşık bölge” ile haritaya tıklayın.</p>}
          <ul class="isaret-listesi">
            {yerlesen.filter((i) => uyar(i.kayit.ad)).map((i) => (
              <li key={i.kod}><span class={`lejant-isaret ${i.konum.kesinlik}`} aria-hidden="true" /><button class="dugme sade kucuk" onClick={() => setSecili(i.kod)}>{i.kayit.ad}</button>
                <span class="soluk kucuk">{turBul(i.kayit.tur).ad}{i.konum.kesinlik === 'yaklasik' ? ' · yaklaşık' : ''}</span> <KararRozeti karar={i.karar} /></li>
            ))}
          </ul>
          {h.cizimler.length > 0 && (
            <>
              <h2>Bölgeler ve yollar</h2>
              <ul class="isaret-listesi">
                {h.cizimler.filter((c) => uyar(c.kayit.ad)).map((c) => (
                  <li key={c.kod} class={c.gecerli === 'hayir' ? 'soluk' : ''}><span class="renk-kutusu" style={{ background: kayitRengi(c.kayit.kod) }} aria-hidden="true" />
                    <button class="dugme sade kucuk" onClick={() => setSeciliCizim(c.kod)}>{c.kayit.ad}</button>
                    <span class="soluk kucuk">{c.bicim === 'yol' ? 'yol' : c.kip === 'iddia' ? 'iddia edilen bölge' : 'bölge'}{c.gecerli === 'hayir' ? ' · bu tarihte yok' : c.gecerli === 'belirsiz' ? ' · bu tarihte belirsiz' : ''}</span></li>
                ))}
              </ul>
            </>
          )}
          <h2>Yeri bilinmeyenler ({bilinmeyen.length})</h2>
          <p class="soluk kucuk">Bu haritada olduğu bilinen ama yeri belli olmayan kayıtlar.</p>
          <ul class="isaret-listesi">
            {bilinmeyen.filter((i) => uyar(i.kayit.ad)).map((i) => (
              <li key={i.kod}><button class="dugme sade kucuk" onClick={() => setSecili(i.kod)}>{i.kayit.ad}</button> <KararRozeti karar={i.karar} /></li>
            ))}
          </ul>
          {!h.silindi && <button class="dugme kucuk" onClick={(e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); setBilinmeyenEkle({ left: Math.min(r.left, innerWidth - 340), top: r.bottom + 4 }); }}>Yeri bilinmeyen kayıt ekle</button>}
        </>}
        {cekmeceSekmesi === 'katmanlar' && <>
          <BakisSecici istemci={istemci} evren={evren} bakis={bakis} sec={setBakis} />
          <BakisAciklamasi bakis={h.bakis} />
          <KatmanPaneli istemci={istemci} evren={evren} h={h} gizli={gizli} setGizli={setGizli} saydamlik={saydamlik} setSaydamlik={setSaydamlik}
            hizala={(k) => { setSecili(null); setKip({ tur: 'hizala', katman: k.kod, ciftler: k.noktalar, bekleyen: null }); }} hata={setHata} />
          {turler.length > 1 && (
            <fieldset class="katman-turleri"><legend class="alan-adi">Gösterilen kayıt türleri</legend>
              {turler.map((t) => (
                <label key={t} class="kucuk"><input type="checkbox" checked={!gizliTurler.has(t)}
                  onChange={() => setGizliTurler((g) => { const y = new Set(g); if (y.has(t)) y.delete(t); else y.add(t); return y; })} /> {turBul(t).ad}</label>
              ))}
            </fieldset>
          )}
          <OlcekliHaritaBolumu istemci={istemci} evren={evren} h={h} d={olcekli} />
        </>}
        {cekmeceSekmesi === 'kunye' && <>
          <HaritaKunyeBolumu istemci={istemci} evren={evren} harita={h.kod} saltOkunur={h.silindi} />
          {!h.silindi && <button class="dugme sade kucuk tehlikeli" onClick={() => void geriAlinabilir(`“${h.ad}” haritası kaldırıldı.`, () => istemci.iste('haritaSil', { evren, kod: h.kod }), () => istemci.iste('haritaSil', { evren, kod: h.kod, geriYukle: true }))}>Haritayı kaldır</button>}
        </>}
      </>
    );

  return (
    <div class="harita-gorunumu">
      <div class="satir harita-ust">
        <a href={`#/e/${evren}/haritalar`} class="dugme sade kucuk">← Haritalar</a>
        {h.ustHaritalar.map((u) => <a key={u.kod} class="dugme sade kucuk" href={`#/e/${evren}/haritalar/${u.kod}`}>↑ {u.ad}</a>)}
        <HaritaBasligi istemci={istemci} evren={evren} h={h} />
        <SayfaYardimi sayfa="haritalar" />
      </div>
      {h.silindi && <p class="uyari">Bu harita kaldırılmış. <button class="dugme kucuk" onClick={() => iste(istemci.iste('haritaSil', { evren, kod, geriYukle: true }))}>Geri getir</button></p>}

      <div class={`harita-sahne${cekmece ? ' cekmeceli' : ''}`}>
        <div class="harita-tuval" ref={tuval}>
          <div ref={yuzey} class={`harita-yuzey${kip.tur !== 'gez' ? ' isaretleme' : ''}${kip.tur === 'hizala' ? ' hizalama' : ''}${olcekli.k.acik && olcekli.k.hedef !== 'yok' && kip.tur === 'gez' ? ' olcekli-secim' : ''}`} style={yuzeyStili}
            onContextMenu={(e) => { if (kip.tur === 'ciz' && sonPointerTuru.current === 'pen') e.preventDefault(); }}
            onPointerDown={kalemBasla} onPointerMove={(e) => { if (!avucMu(e)) kalemSur(e); }} onPointerUp={kalemBitir} onPointerCancel={kalemBitir}
            onClick={(e) => { if (kalemCizdi.current) { kalemCizdi.current = false; return; } if (e.target === e.currentTarget || (e.target as HTMLElement).closest('.harita-katmanlar')) void tikla(e); }}>
            <div class="harita-katmanlar">{h.katmanlar.filter((k) => !k.silindi && !gizli.has(k.kod)).map((k) => (
              <div key={k.kod} class={`harita-katman${kip.tur === 'hizala' && kip.katman === k.kod ? ' hizalanan' : ''}`}
                style={katmanStili(k, onizleme(k), h, kip.tur === 'hizala' && kip.katman === k.kod ? 0.6 : saydamlik[k.kod] ?? 1)}>
                {doselenir(k.en, k.boy)
                  ? <DosemeliGorsel istemci={istemci} evren={evren} ad={k.gorsel} en={k.en} boy={k.boy} alt={k.ad}
                    olcek={(sigan * yakinlik / h.en) * Math.sqrt(Math.abs(onizleme(k)[0] * onizleme(k)[3] - onizleme(k)[1] * onizleme(k)[2])) || 1} />
                  : <Gorsel istemci={istemci} evren={evren} ad={k.gorsel} onizleme={false} alt={k.ad} />}
              </div>
            ))}</div>
            {kip.tur === 'hizala' && (() => {
              const k = h.katmanlar.find((x) => x.kod === kip.katman);
              if (!k) return null;
              const d = onizleme(k);
              const nokta = (q: Nokta, sinif: string, etiket: string) => <span class={`hizalama-noktasi ${sinif}`} style={{ left: yuzde(q[0], h.en), top: yuzde(q[1], h.boy) }} aria-hidden="true">{etiket}</span>;
              return (
                <>
                  {kip.ciftler.map((c, i) => <span key={i}>{nokta(uygula(d, c.gorsel), 'gorsel', String(i + 1))}{nokta(c.uzay, 'uzay', String(i + 1))}</span>)}
                  {kip.bekleyen && nokta(uygula(d, kip.bekleyen), 'gorsel bekleyen', String(kip.ciftler.length + 1))}
                </>
              );
            })()}
            <svg class={`harita-cizimler${kip.tur === 'gez' ? ' secilebilir' : ''}`} viewBox={`0 0 ${h.en} ${h.boy}`} preserveAspectRatio="none" aria-hidden="true">
              {h.cizimler.filter((c) => c.gecerli !== 'hayir' && !gizliTurler.has(c.kayit.tur) && !(kip.tur === 'ciz' && kip.cizim === c.kod)).map((c) => {
                const renk = kayitRengi(c.kayit.kod);
                const nk = c.noktalar.map((p) => p.join(',')).join(' ');
                const sinif = `cizim ${c.bicim} ${c.kip ?? ''}${c.kod === seciliCizim ? ' secili' : ''}${c.gecerli === 'belirsiz' ? ' belirsiz' : ''}${c.inanc ? ' inanc' : ''} karar-${c.karar}`;
                const sec = (e: MouseEvent) => { e.stopPropagation(); if (kip.tur === 'gez') { setSecili(null); setSeciliCizim(c.kod); setCekmece(true); } };
                return c.bicim === 'bolge'
                  ? <polygon key={c.kod} class={sinif} points={nk} style={{ stroke: renk, fill: renk }} vector-effect="non-scaling-stroke" onClick={sec}><title>{c.kayit.ad}</title></polygon>
                  : <polyline key={c.kod} class={sinif} points={nk} style={{ stroke: renk }} vector-effect="non-scaling-stroke" onClick={sec}><title>{c.kayit.ad}</title></polyline>;
              })}
              {h.kafileler.filter((k) => k.aralik).map((k, n) => <polyline key={`kafile${n}`} class="kafile-araligi" points={k.aralik!.map((p) => p.join(',')).join(' ')} vector-effect="non-scaling-stroke" />)}
              {kip.tur === 'ciz' && kip.noktalar.length > 0 && (
                kip.bicim === 'bolge' && kip.noktalar.length >= 3
                  ? <polygon class="cizim taslak" points={kip.noktalar.map((p) => p.join(',')).join(' ')} vector-effect="non-scaling-stroke" />
                  : <polyline class="cizim taslak" points={kip.noktalar.map((p) => p.join(',')).join(' ')} vector-effect="non-scaling-stroke" />
              )}
            </svg>
            {kip.tur === 'ciz' && kip.noktalar.map((p, i) => <span key={i} class="cizim-noktasi" style={{ left: yuzde(p[0], h.en), top: yuzde(p[1], h.boy) }} aria-hidden="true" />)}
            {h.cizimler.filter((c) => c.bicim === 'bolge' && c.gecerli !== 'hayir' && !gizliTurler.has(c.kayit.tur)).map((c) => {
              const [x, y] = c.noktalar.reduce((t, p) => [t[0] + p[0] / c.noktalar.length, t[1] + p[1] / c.noktalar.length], [0, 0]);
              return <span key={c.kod} class={`cizim-etiketi${c.kip === 'iddia' ? ' iddia' : ''}`} style={{ left: yuzde(x, h.en), top: yuzde(y, h.boy) }} aria-hidden="true">{c.kayit.ad}{c.kip === 'iddia' ? ' (iddia)' : ''}</span>;
            })}
            <OlcekliKatmanCizimi h={h} d={olcekli} />
            {yerlesen.map((i) => (
              <IsaretGorseli key={i.kod} i={i} h={h} secili={i.kod === secili} sec={() => { if (kip.tur === 'gez') { setSecili(i.kod); setCekmece(true); } }} />
            ))}
            {h.kafileler.map((k, n) => {
              const p = k.nokta ?? (k.aralik ? k.aralik[Math.floor(k.aralik.length / 2)] : null);
              if (!p) return null;
              const oran = k.oran ? (k.nokta ? `yolun yaklaşık ${yuzdeYaz((k.oran[0] + k.oran[1]) / 2)} kadarı` : `yolun ${yuzdeYaz(k.oran[0])}–${yuzdeYaz(k.oran[1])} arası`) : '';
              return <span key={`kafile${n}`} class={`harita-kafile${k.nokta ? '' : ' aralikta'}`} style={{ left: yuzde(p[0], h.en), top: yuzde(p[1], h.boy) }} role="img"
                aria-label={`${k.yolculuk.ad}: ${oran}`}><span class="harita-etiket">{k.yolculuk.ad}{oran ? ` · ${oran}` : ''}</span></span>;
            })}
            {yeni && <span class="harita-isaret yeni" style={{ left: yuzde(yeni.x, h.en), top: yuzde(yeni.y, h.boy) }} aria-hidden="true" />}
          </div>
        </div>
        <div class="harita-araclar" role="toolbar" aria-label="Harita araçları" aria-orientation="vertical">
          {araclar.map(([ad, basili, yap], i) => (
            <button key={ad} class="harita-araci" aria-pressed={basili} disabled={i > 0 && h.silindi} onClick={yap}>{ad}</button>
          ))}
        </div>
        {(durumYazisi || hata) && (
          <div class="harita-durum satir" role="status">
            <span>{hata ? <span class="hata">{hata}</span> : durumYazisi}</span>
            {kip.tur === 'ciz' && kip.noktalar.length > 0 && (
              <button type="button" class="dugme kucuk" onClick={() => setKip({ ...kip, noktalar: kip.noktalar.slice(0, -1) })}>Geri al</button>
            )}
            {kip.tur !== 'gez' && (
              <button type="button" class="dugme sade kucuk" onClick={() => { setKip({ tur: 'gez' }); setYeni(null); setCizimKaydi(null); }}>Vazgeç</button>
            )}
          </div>
        )}
        <div class="harita-alt-sol"><ZamanKaydirici h={h} an={an} setAn={setAn} yilYaz={(y) => yilYazisi(y, anaTakvim(z))} /></div>
        <div class="harita-yakinlik" role="group" aria-label="Yakınlık">
          <button class="dugme kucuk" aria-label="Uzaklaştır" disabled={yakinlik <= EN_AZ_YAKINLIK} onClick={() => setYakinlik((x) => Math.max(EN_AZ_YAKINLIK, x / 1.5))}>−</button>
          <span class="kucuk">%{Math.round(yakinlik * 100)}</span>
          <button class="dugme kucuk" aria-label="Yakınlaştır" disabled={yakinlik >= EN_COK_YAKINLIK} onClick={() => setYakinlik((x) => Math.min(EN_COK_YAKINLIK, x * 1.5))}>+</button>
          <button class="dugme kucuk" onClick={() => setYakinlik(1)}>Sığdır</button>
        </div>
        {cekmece ? (
          <aside ref={cekmeceRef} class="harita-cekmece" aria-label="Harita bilgileri">
            <button class="dugme sade kucuk cekmece-kapat" aria-label="Çekmeceyi kapat" onClick={() => setCekmece(false)}>✕</button>
            {cekmeceIcerigi}
          </aside>
        ) : <button class="dugme kucuk cekmece-ac" aria-expanded={false} onClick={() => setCekmece(true)}>İşaretler ve katmanlar</button>}
      </div>
      <HaritaLejanti h={h} bilinmeyen={bilinmeyen.length} />
      {yeni && <BaglantiSecici istemci={istemci} evren={evren} sorgu="" konum={yeni.ekran} sec={(s) => void yeniKoy(s.kod)} kapat={() => setYeni(null)} />}
      {cizimKaydi && kip.tur === 'ciz' && <BaglantiSecici istemci={istemci} evren={evren} sorgu="" konum={cizimKaydi}
        sec={(s) => {
          setCizimKaydi(null);
          void iste(istemci.iste('cizimEkle', { evren, harita: kod, kayit: s.kod, bicim: kip.bicim, kip: kip.bicim === 'bolge' ? bolgeKipi : null, noktalar: kip.noktalar }))
            .then((r) => { if (r) { setKip({ tur: 'gez' }); setSeciliCizim(r.kod); } });
        }}
        kapat={() => setCizimKaydi(null)} />}
      {bilinmeyenEkle && <BaglantiSecici istemci={istemci} evren={evren} sorgu="" konum={bilinmeyenEkle}
        sec={(s) => { setBilinmeyenEkle(null); void iste(istemci.iste('isaretKoy', { evren, harita: kod, kayit: s.kod, konum: { kesinlik: 'bilinmiyor', x: null, y: null, yaricap: null } })); }}
        kapat={() => setBilinmeyenEkle(null)} />}
    </div>
  );
}

/** Haritanın altında işaret ve çizgi anlamları (taslak 4B). */
function HaritaLejanti({ h, bilinmeyen }: { h: HaritaAyrintisi; bilinmeyen: number }) {
  const yol = h.cizimler.some((c) => c.bicim === 'yol'), bolge = h.cizimler.some((c) => c.bicim === 'bolge'), iddia = h.cizimler.some((c) => c.kip === 'iddia');
  return (
    <div class="harita-lejant" aria-label="Lejant">
      <span><span class="lejant-isaret kesin" aria-hidden="true" /> Kesin yer</span>
      <span><span class="lejant-isaret yaklasik" aria-hidden="true" /> Yaklaşık bölge</span>
      {yol && <span><span class="lejant-cizgi yol" aria-hidden="true" /> Yol</span>}
      {bolge && <span><span class="lejant-cizgi bolge" aria-hidden="true" /> Bölge</span>}
      {iddia && <span><span class="lejant-cizgi iddia" aria-hidden="true" /> İddia edilen bölge</span>}
      <span class="soluk">Yeri bilinmeyen: {bilinmeyen}</span>
      <span class="soluk">Renkler kayda göredir: aynı kaydın bölgesi her haritada aynı renktedir.</span>
    </div>
  );
}

/** Seçili yerin kartı (taslak 4B): kısa özet, burada geçen sahneler, buradaki bağlar ve buradan geçen yollar. Sahneler
 *  ve bağlar kayıtlı ilişkilerden, yollar haritadaki çizgilerin bu işarete değmesinden gelir. */
function YerKarti({ istemci, evren, i, h, n, secCizim }: { istemci: Istemci; evren: string; i: HaritaIsareti; h: HaritaAyrintisi; n: number; secCizim: (k: string) => void }) {
  const [k, setK] = useState<Kayit | null>(null);
  const [iliskiler, setIliskiler] = useState<IliskiSatiri[]>([]);
  useEffect(() => {
    istemci.iste('kayit', { evren, kod: i.kayit.kod }).then(setK, () => setK(null));
    istemci.iste('iliskiler', { evren, kod: i.kayit.kod }).then(setIliskiler, () => setIliskiler([]));
  }, [i.kayit.kod, n]);
  const sahneler = iliskiler.filter((r) => r.grup === 'Sahne ve olay' && ['sahne', 'olay'].includes(r.karsi.tur));
  const baglar = iliskiler.filter((r) => !sahneler.includes(r) && r.grup !== 'Yazarlık');
  const yollar = i.konum.x === null ? [] : h.cizimler.filter((c) => c.bicim === 'yol' && c.noktalar.some((p) => Math.hypot(p[0] - i.konum.x!, p[1] - i.konum.y!) <= Math.max(h.en, h.boy) * 0.03));
  return (
    <section class="yer-karti" aria-label="Seçili yer">
      <div class="etiket-baslik">Seçili yer</div>
      <h2 class="yer-karti-ad"><a href={`#/e/${evren}/k/${i.kayit.kod}`}>{i.kayit.ad}</a></h2>
      <p class="soluk kucuk">{turBul(i.kayit.tur).ad} · {kesinlikAdi(i.konum.kesinlik).toLocaleLowerCase('tr-TR')}</p>
      {k?.ozet && <p class="kucuk">{k.ozet}</p>}
      {sahneler.length > 0 && <>
        <div class="etiket-baslik">Burada geçenler</div>
        <ul class="isaret-listesi">{sahneler.map((r) => <li key={r.kod}><a href={`#/e/${evren}/${r.karsi.tur === 'sahne' ? 'yaz' : 'k'}/${r.karsi.kod}`}>{r.karsi.ad}</a> <span class="soluk kucuk">{turBul(r.karsi.tur).ad}</span></li>)}</ul>
      </>}
      {baglar.length > 0 && <>
        <div class="etiket-baslik">Bağlar</div>
        <ul class="isaret-listesi">{baglar.map((r) => <li key={r.kod}><span class="soluk kucuk">{r.etiket}:</span> <a href={`#/e/${evren}/k/${r.karsi.kod}`}>{r.karsi.ad}</a></li>)}</ul>
      </>}
      {yollar.length > 0 && <>
        <div class="etiket-baslik">Buradan geçen yollar</div>
        <ul class="isaret-listesi">{yollar.map((c) => <li key={c.kod}><span class="renk-kutusu" style={{ background: kayitRengi(c.kayit.kod) }} aria-hidden="true" /><button class="dugme sade kucuk" onClick={() => secCizim(c.kod)}>{c.kayit.ad}</button></li>)}</ul>
      </>}
      {!sahneler.length && !baglar.length && !yollar.length && !k?.ozet && <p class="soluk kucuk">Bu yer için kayıtlı özet, sahne ya da bağ yok.</p>}
    </section>
  );
}

function KatmanPaneli({ istemci, evren, h, gizli, setGizli, saydamlik, setSaydamlik, hizala: hizalaBasla, hata }: {
  istemci: Istemci; evren: string; h: HaritaAyrintisi; gizli: Set<string>; setGizli: (f: (s: Set<string>) => Set<string>) => void;
  saydamlik: Record<string, number>; setSaydamlik: (f: (s: Record<string, number>) => Record<string, number>) => void;
  hizala: (k: HaritaKatmani) => void; hata: (s: string | null) => void;
}) {
  const [yukleniyor, setYukleniyor] = useState(false);
  // Hata olursa false döner: "Geri al" şeridi çıkmaz, panel açık kalır.
  const iste = (p: Promise<unknown>) => p.then(() => { hata(null); return true; }, (e) => { hata(hataYaz(e)); return false as const; });
  const dosyaOku = async (f: File) => ({ dosyaAdi: f.name, tur: f.type, veri: new Uint8Array(await f.arrayBuffer()) });
  const ekle = async (f: File | undefined) => {
    if (!f) return;
    setYukleniyor(true);
    await iste(istemci.iste('katmanEkle', { evren, harita: h.kod, ad: f.name.replace(/\.[^.]+$/, ''), ...(await dosyaOku(f)) }));
    setYukleniyor(false);
  };
  const acik = h.katmanlar.filter((k) => !k.silindi), kaldirilan = h.katmanlar.filter((k) => k.silindi);
  return (
    <section class="katmanlar" aria-label="Katmanlar">
      <h2>Katmanlar</h2>
      <ul class="katman-listesi">
        {acik.map((k) => (
          <li key={k.kod} class="katman-satiri">
            <label class="satir"><input type="checkbox" checked={!gizli.has(k.kod)} aria-label={`${k.ad} görünsün`}
              onChange={() => setGizli((g) => { const y = new Set(g); if (y.has(k.kod)) y.delete(k.kod); else y.add(k.kod); return y; })} />
              <KatmanAdi istemci={istemci} evren={evren} h={h} k={k} hata={hata} /></label>
            {acik.length > 1 && <input type="range" min={0.1} max={1} step={0.05} value={saydamlik[k.kod] ?? 1} aria-label={`${k.ad} saydamlığı`}
              onInput={(e) => { const v = Number((e.target as HTMLInputElement).value); setSaydamlik((x) => ({ ...x, [k.kod]: v })); }} />}
            {!h.silindi && (
              <div class="satir">
                <button class="dugme kucuk" onClick={() => hizalaBasla(k)}>Hizala</button>
                <label class="dugme sade kucuk">Görseli değiştir
                  <input type="file" class="gizli-dosya" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" aria-label={`${k.ad}: yeni görsel`}
                    onChange={async (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) await iste(istemci.iste('katmanGorseli', { evren, harita: h.kod, katman: k.kod, ...(await dosyaOku(f)) })); }} /></label>
                {acik.length > 1 && <button class="dugme sade kucuk tehlikeli" onClick={() => void geriAlinabilir(`“${k.ad}” katmanı kaldırıldı.`, () => iste(istemci.iste('katmanDegistir', { evren, harita: h.kod, katman: k.kod, alan: 'silindi', deger: true })), () => istemci.iste('katmanDegistir', { evren, harita: h.kod, katman: k.kod, alan: 'silindi', deger: false }))}>Kaldır</button>}
              </div>
            )}
            {k.gozdenGecir.length > 0 && (
              <p class="uyari kucuk">Hizalamada bazı noktaların hatası büyük; o kısımlar yeniden çizilmiş olabilir. Gözden geçirin: {k.gozdenGecir.map((i) => i.ad).join(', ')}.</p>
            )}
          </li>
        ))}
      </ul>
      {!h.silindi && (
        <label class="dugme kucuk">{yukleniyor ? 'Yükleniyor…' : 'Katman ekle'}
          <input type="file" class="gizli-dosya" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" aria-label="Katman görseli"
            onChange={(e) => void ekle((e.target as HTMLInputElement).files?.[0])} /></label>
      )}
      <p class="soluk kucuk">Eski bir haritayı, bir eskizi ya da haritanın yeniden çizilmiş hâlini katman olarak üste bindirebilirsiniz. İşaretler görsele değil haritaya bağlıdır; görsel değişse de yerinden oynamaz.</p>
      {kaldirilan.length > 0 && (
        <details><summary class="soluk kucuk">Kaldırılan katmanlar ({kaldirilan.length})</summary>
          <ul>{kaldirilan.map((k) => <li key={k.kod}>{k.ad} <button class="dugme sade kucuk" onClick={() => iste(istemci.iste('katmanDegistir', { evren, harita: h.kod, katman: k.kod, alan: 'silindi', deger: false }))}>Geri getir</button></li>)}</ul>
        </details>
      )}
    </section>
  );
}

function KatmanAdi({ istemci, evren, h, k, hata }: { istemci: Istemci; evren: string; h: HaritaAyrintisi; k: HaritaKatmani; hata: (s: string | null) => void }) {
  const [ad, setAd] = useState(k.ad);
  useEffect(() => setAd(k.ad), [k.ad]);
  return <input class="girdi kucuk" lang="tr" aria-label="Katmanın adı" value={ad} onInput={(e) => setAd((e.target as HTMLInputElement).value)}
    onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
    onBlur={() => { if (ad.trim() && ad.trim() !== k.ad) istemci.iste('katmanDegistir', { evren, harita: h.kod, katman: k.kod, alan: 'ad', deger: ad }).then(() => hata(null), (e) => { hata(hataYaz(e)); setAd(k.ad); }); }} />;
}

/** Hizalama (§8.5): nokta çiftleri, yöntem ve her çiftin hatası; uygulanana kadar yalnızca önizlemedir. */
function HizalamaPaneli({ istemci, evren, h, kip, sonuc, setKip, hata }: {
  istemci: Istemci; evren: string; h: HaritaAyrintisi; kip: Extract<Kip, { tur: 'hizala' }>; sonuc: ReturnType<typeof hizala>;
  setKip: (k: Kip) => void; hata: (s: string | null) => void;
}) {
  const k = h.katmanlar.find((x) => x.kod === kip.katman);
  if (!k) return null;
  const birim = Math.max(h.en, h.boy) / 100;
  const bitir = () => setKip({ tur: 'gez' });
  const yaz = (p: Promise<unknown>) => p.then(() => { hata(null); bitir(); }, (e) => hata(hataYaz(e)));
  return (
    <div class="hizalama-paneli" aria-label="Hizalama">
      <h2>“{k.ad}” hizalanıyor</h2>
      <p class="soluk kucuk">Her çift için önce bu görselde bir noktaya, sonra o noktanın haritada olması gereken yere tıklayın. İki çift, görseli taşımaya, döndürmeye ve büyütmeye yeter. Üç çift, eğikliği ve farklı oranlı esnemeyi de düzeltir. Daha fazla çift eklerseniz her noktanın hatası ayrıca gösterilir.</p>
      {kip.ciftler.length === 0 && !kip.bekleyen && <p class="kucuk">Henüz nokta yok.</p>}
      <ol class="hizalama-ciftleri">
        {kip.ciftler.map((_, i) => (
          <li key={i}>{i + 1}. çift{sonuc ? ` · hata ${(sonuc.hatalar[i] / birim).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} birim` : ''}
            <button class="dugme sade kucuk" aria-label={`${i + 1}. çifti sil`} onClick={() => setKip({ ...kip, ciftler: kip.ciftler.filter((_, j) => j !== i) })}>✕</button></li>
        ))}
        {kip.bekleyen && <li class="soluk">{kip.ciftler.length + 1}. çift: haritadaki yeri bekleniyor</li>}
      </ol>
      {sonuc && <p class="kucuk">{sonuc.yontem === 'afin' ? 'Genel hizalama (eğme ve esnemeyle)' : 'Taşıma, döndürme ve ölçek'}. Ortalama hata {(sonuc.ortalama / birim).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} birim (haritanın uzun kenarı 100 birim).</p>}
      {kip.ciftler.length >= 2 && !sonuc && <p class="hata kucuk">Bu noktalarla hizalama yapılamıyor; noktalar birbirinden ayrı olmalı.</p>}
      <div class="satir">
        <button class="dugme ana kucuk" disabled={!sonuc} onClick={() => yaz(istemci.iste('katmanHizala', { evren, harita: h.kod, katman: k.kod, noktalar: kip.ciftler }))}>Uygula</button>
        <button class="dugme sade kucuk" onClick={bitir}>Vazgeç</button>
      </div>
      {k.onceki && <button class="dugme sade kucuk" onClick={() => yaz(istemci.iste('katmanHizala', { evren, harita: h.kod, katman: k.kod, noktalar: null, donusum: k.onceki }))}>Önceki hizalamaya dön</button>}
    </div>
  );
}

/** Zaman kaydırıcısı (§8.2): harita seçilen tarihteki hâliyle gösterilir. Tarih yazılır ya da çizimlerin yılları arasında kaydırılır. */
function ZamanKaydirici({ h, an, setAn, yilYaz }: { h: HaritaAyrintisi; an: string; setAn: (s: string) => void; yilYaz: (y: number) => string }) {
  const [girdi, setGirdi] = useState(an);
  const [yil, setYil] = useState<number | null>(null);
  useEffect(() => setGirdi(an), [an]);
  const ar = h.zamanAraligi;
  if (!ar && !an && !h.cizimler.length && !h.isaretler.some((i) => i.varlik)) return null;
  return (
    <div class="satir zaman-kaydirici" role="group" aria-label="Zaman kaydırıcısı">
      <label class="satir kucuk">Tarih
        <input class="girdi kucuk" lang="tr" aria-label="Haritayı bu tarihte göster" placeholder="Ör. 412" value={girdi} style="width:140px"
          onInput={(e) => setGirdi((e.target as HTMLInputElement).value)} onKeyDown={(e) => { if (e.key === 'Enter') setAn(girdi.trim()); }} onBlur={() => setAn(girdi.trim())} /></label>
      {ar && ar.enBuyuk > ar.enKucuk && (
        <input type="range" min={ar.enKucuk - 1} max={ar.enBuyuk + 1} step={1} value={yil ?? ar.enKucuk - 1} aria-label="Yıl" style="flex:1;min-width:160px"
          onInput={(e) => setYil(Number((e.target as HTMLInputElement).value))} onChange={(e) => setAn(yilYaz(Number((e.target as HTMLInputElement).value)))} />
      )}
      {an && <button class="dugme sade kucuk" onClick={() => { setAn(''); setYil(null); }}>Bütün zamanlar</button>}
      {an && <span class="soluk kucuk">Bu tarihte olmayan {h.cizimler.filter((c) => c.gecerli === 'hayir').length} çizim gizlendi; tarihi kesin olmayanlar soluk gösteriliyor.</span>}
    </div>
  );
}

function CizimTaslagi({ kip, bolgeKipi, setBolgeKipi, setKip, bitir }: {
  kip: Extract<Kip, { tur: 'ciz' }>; bolgeKipi: 'denetim' | 'iddia'; setBolgeKipi: (k: 'denetim' | 'iddia') => void; setKip: (k: Kip) => void; bitir: (e: MouseEvent) => void;
}) {
  const yeter = kip.noktalar.length >= (kip.bicim === 'bolge' ? 3 : 2);
  return (
    <div class="hizalama-paneli" aria-label="Çizim">
      <h2>{kip.cizim ? 'Sınır yeniden çiziliyor' : kip.bicim === 'bolge' ? 'Yeni bölge' : 'Yeni yol'}</h2>
      <p class="kucuk">{kip.noktalar.length} nokta{yeter ? '' : ` · en az ${kip.bicim === 'bolge' ? 3 : 2} gerekir`}</p>
      {kip.bicim === 'bolge' && !kip.cizim && (
        <fieldset class="katman-turleri"><legend class="alan-adi">Bölgenin türü</legend>
          <label class="kucuk"><input type="radio" name="bolge-kipi" checked={bolgeKipi === 'denetim'} onChange={() => setBolgeKipi('denetim')} /> Fiilî denetim</label>
          <label class="kucuk"><input type="radio" name="bolge-kipi" checked={bolgeKipi === 'iddia'} onChange={() => setBolgeKipi('iddia')} /> İddia edilen</label>
        </fieldset>
      )}
      <p class="soluk kucuk">Bölgeler örtüşebilir. Tartışmalı toprakta her tarafın iddiasını ayrı bir bölge olarak çizin.</p>
      <div class="satir">
        <button class="dugme ana kucuk" disabled={!yeter} onClick={bitir}>{kip.cizim ? 'Kaydet' : 'Bitir ve kayda bağla'}</button>
        <button class="dugme sade kucuk" disabled={!kip.noktalar.length} onClick={() => setKip({ ...kip, noktalar: kip.noktalar.slice(0, -1) })}>Son noktayı sil</button>
        <button class="dugme sade kucuk" onClick={() => setKip({ tur: 'gez' })}>Vazgeç</button>
      </div>
    </div>
  );
}

function CizimPaneli({ istemci, evren, c, kapat, hata, yenidenCiz }: {
  istemci: Istemci; evren: string; c: HaritaCizimi; kapat: () => void; hata: (s: string | null) => void; yenidenCiz: (c: HaritaCizimi) => void;
}) {
  const iste = (p: Promise<unknown>) => p.then(() => hata(null), (e) => { hata(hataYaz(e)); throw e; });
  const degistir = (alan: 'kayit' | 'kip' | 'baslangic' | 'bitis', deger: unknown) => iste(istemci.iste('cizimDegistir', { evren, kod: c.kod, alan, deger }));
  return (
    <div class="isaret-paneli" aria-label="Seçili çizim">
      <div class="satir"><h2 style="flex:1"><a href={`#/e/${evren}/k/${c.kayit.kod}`}>{c.kayit.ad}</a></h2>
        <button class="dugme sade kucuk" onClick={kapat} aria-label="Seçimi kapat">✕</button></div>
      <p class="soluk kucuk">{c.bicim === 'yol' ? 'Yol' : 'Bölge'} · {turBul(c.kayit.tur).ad} <KararRozeti karar={c.karar} /></p>
      {c.bicim === 'bolge' && (
        <label class="alan"><span class="alan-adi">Bölgenin türü</span>
          <select class="girdi" value={c.kip ?? 'denetim'} onChange={(e) => void degistir('kip', (e.target as HTMLSelectElement).value).catch(() => {})}>
            <option value="denetim">Fiilî denetim</option><option value="iddia">İddia edilen</option>
          </select></label>
      )}
      <SinirAlani istemci={istemci} evren={evren} etiket="Başlangıç" deger={c.baslangic} kaydet={(v) => degistir('baslangic', v)} />
      <SinirAlani istemci={istemci} evren={evren} etiket="Bitiş" deger={c.bitis} kaydet={(v) => degistir('bitis', v)} />
      <p class="soluk kucuk">Başlangıç ya da bitiş boş bırakılırsa sınırsız sayılır. Bir olaya bağlanan sınır, olayın tarihi değişince kendiliğinden güncellenir.</p>
      <div class="satir">
        <button class="dugme kucuk" onClick={() => yenidenCiz(c)}>Sınırı yeniden çiz</button>
        <KayitSec istemci={istemci} evren={evren} secili={null} etiket="Başka kayda bağla" sec={(s) => { if (s) void degistir('kayit', s.kod).catch(() => {}); }} />
        <button class="dugme sade kucuk tehlikeli" onClick={() => { void geriAlinabilir('Çizim kaldırıldı.', () => iste(istemci.iste('cizimSil', { evren, kod: c.kod })), () => istemci.iste('cizimSil', { evren, kod: c.kod, geriYukle: true })).then(kapat, () => {}); }}>Kaldır</button>
      </div>
    </div>
  );
}

function HaritaBasligi({ istemci, evren, h }: { istemci: Istemci; evren: string; h: HaritaAyrintisi }) {
  const [ad, setAd] = useState(h.ad);
  const [hata, setHata] = useState<string | null>(null);
  useEffect(() => setAd(h.ad), [h.ad]);
  const yaz = (alan: 'ad' | 'yer', deger: unknown) => istemci.iste('haritaDegistir', { evren, kod: h.kod, alan, deger }).then(() => setHata(null), (e) => { setHata(hataYaz(e)); setAd(h.ad); });
  return (
    <div class="satir harita-basligi">
      <input class="girdi buyuk" lang="tr" aria-label="Haritanın adı" value={ad} style="flex:1;min-width:200px"
        onInput={(e) => setAd((e.target as HTMLInputElement).value)} onBlur={() => { if (ad.trim() !== h.ad) void yaz('ad', ad); }}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
      <span class="soluk kucuk">Gösterdiği yer:</span>
      {h.yer && <a href={`#/e/${evren}/k/${h.yer.kod}`}>{h.yer.ad}</a>}
      <KayitSec istemci={istemci} evren={evren} secili={null} sec={(s) => { if (s) void yaz('yer', s.kod); }} etiket={h.yer ? 'Değiştir' : 'Yer seç'} />
      {h.yer && <button class="dugme sade kucuk" onClick={() => void yaz('yer', null)}>Bağı kaldır</button>}
      {hata && <span class="hata kucuk">{hata}</span>}
    </div>
  );
}

/** Seçilen tarihte kaydın henüz kurulmamış ya da yıkılmış olduğunu söyleyen ek (K38). */
function varlikEki(i: HaritaIsareti, h: HaritaAyrintisi): string {
  if (!h.an || !i.varlik) return '';
  const v = i.varlik;
  return v.durum === 'henuz-yok' ? `henüz kurulmadı (${v.kurulus})` : v.durum === 'yikilmis' ? `yıkılmış (${v.yikilis})` : v.durum === 'belirsiz' ? 'bu tarihte var mı belirsiz' : '';
}
const yuzdeYaz = (x: number) => `%${Math.round(x * 100)}`;

function IsaretGorseli({ i, h, secili, sec }: { i: HaritaIsareti; h: HaritaAyrintisi; secili: boolean; sec: () => void }) {
  const { x, y, yaricap } = i.konum;
  const sol = `${(x! / h.en) * 100}%`, ust = `${(y! / h.boy) * 100}%`;
  return (
    <>
      {i.konum.kesinlik === 'yaklasik' && yaricap && (
        <span class={`harita-bolge${secili ? ' secili' : ''}`} aria-hidden="true"
          style={{ left: `${((x! - yaricap) / h.en) * 100}%`, top: `${((y! - yaricap) / h.boy) * 100}%`, width: `${((2 * yaricap) / h.en) * 100}%`, height: `${((2 * yaricap) / h.boy) * 100}%` }} />
      )}
      <button class={`harita-isaret ${i.konum.kesinlik}${secili ? ' secili' : ''}${i.inanc ? ' inanc' : ''} karar-${i.karar}${h.an && i.varlik ? ` varlik-${i.varlik.durum}` : ''}`} style={{ left: sol, top: ust }}
        aria-label={`${i.kayit.ad} (${kesinlikAdi(i.konum.kesinlik).toLocaleLowerCase('tr-TR')}${varlikEki(i, h) ? `, ${varlikEki(i, h)}` : ''})`} aria-pressed={secili}
        onClick={(e) => { e.stopPropagation(); sec(); }}>
        <span class="harita-etiket">{i.kayit.ad}{varlikEki(i, h) && <span class="varlik-eki"> · {varlikEki(i, h)}</span>}</span>
      </button>
    </>
  );
}

/** Seçili işaretin ayarları. Yer kartının altında durduğunda (`kartli`) kaydın adı ve türü yeniden yazılmaz. */
function IsaretPaneli({ istemci, evren, i, enBuyuk, kapat, tasi, hata, kartli = false }: {
  istemci: Istemci; evren: string; i: HaritaIsareti; enBuyuk: number; kapat: () => void; tasi: (k: 'kesin' | 'yaklasik') => void; hata: (s: string | null) => void; kartli?: boolean;
}) {
  // Hata olursa false döner: "Geri al" şeridi çıkmaz, panel açık kalır.
  const iste = (p: Promise<unknown>) => p.then(() => { hata(null); return true; }, (e) => { hata(hataYaz(e)); return false as const; });
  const konumYaz = (k: Partial<IsaretGirdisi>) => iste(istemci.iste('isaretDegistir', { evren, kod: i.kod, alan: 'konum', deger: { ...i.konum, ...k } }));
  const [yaricap, setYaricap] = useState(i.konum.yaricap ?? 0);
  useEffect(() => setYaricap(i.konum.yaricap ?? 0), [i.konum.yaricap]);
  return (
    <div class="isaret-paneli" aria-label="Seçili işaret">
      {kartli ? <div class="satir"><span class="etiket-baslik" style="flex:1">İşaret</span><KararRozeti karar={i.karar} />
        <button class="dugme sade kucuk" onClick={kapat}>Seçimi kaldır</button></div> : <>
        <div class="satir"><h2 style="flex:1"><a href={`#/e/${evren}/k/${i.kayit.kod}`}>{i.kayit.ad}</a></h2>
          <button class="dugme sade kucuk" onClick={kapat} aria-label="Seçimi kapat">✕</button></div>
        <p class="soluk kucuk">{turBul(i.kayit.tur).ad} <KararRozeti karar={i.karar} /></p>
      </>}
      {i.altHarita && <p><a class="dugme kucuk" href={`#/e/${evren}/haritalar/${i.altHarita}`}>Bu yerin haritasını aç</a></p>}
      <label class="alan"><span class="alan-adi">Kesinlik</span>
        <select class="girdi" value={i.konum.kesinlik} onChange={(e) => {
          const k = (e.target as HTMLSelectElement).value as IsaretGirdisi['kesinlik'];
          if (k === 'bilinmiyor') void konumYaz({ kesinlik: 'bilinmiyor', x: null, y: null, yaricap: null });
          else if (i.konum.kesinlik === 'bilinmiyor') tasi(k);
          else void konumYaz({ kesinlik: k, yaricap: k === 'yaklasik' ? i.konum.yaricap : null });
        }}>
          {KESINLIKLER.map((k) => <option value={k.kod}>{k.ad}</option>)}
        </select></label>
      {i.konum.kesinlik === 'yaklasik' && (
        <label class="alan"><span class="alan-adi">Bölgenin genişliği</span>
          <input type="range" min={1} max={Math.max(2, Math.round(enBuyuk / 2))} value={yaricap} aria-label="Bölgenin genişliği"
            onInput={(e) => setYaricap(Number((e.target as HTMLInputElement).value))} onChange={() => void konumYaz({ yaricap })} /></label>
      )}
      <div class="satir">
        <button class="dugme kucuk" onClick={() => tasi(i.konum.kesinlik === 'yaklasik' ? 'yaklasik' : 'kesin')}>{i.konum.kesinlik === 'bilinmiyor' ? 'Haritada yerini göster' : 'Taşı'}</button>
        <KayitSec istemci={istemci} evren={evren} secili={null} etiket="Başka kayda bağla"
          sec={(s) => { if (s) void iste(istemci.iste('isaretDegistir', { evren, kod: i.kod, alan: 'kayit', deger: s.kod })); }} />
        <button class="dugme sade kucuk tehlikeli" onClick={() => { void geriAlinabilir('İşaret kaldırıldı.', () => iste(istemci.iste('isaretSil', { evren, kod: i.kod })), () => istemci.iste('isaretSil', { evren, kod: i.kod, geriYukle: true })).then((r) => { if (r !== false) kapat(); }, () => {}); }}>İşareti kaldır</button>
      </div>
    </div>
  );
}

// ---------- Kayıt sayfası ----------
export function KayitHaritaBolumu({ istemci, evren, kayit }: { istemci: Istemci; evren: string; kayit: Kayit }) {
  const n = useYenile(istemci, evren);
  const [v, setV] = useState<KayitHaritalari | null>(null);
  useEffect(() => { istemci.iste('kayitHaritalari', { evren, kod: kayit.kod }).then(setV, () => setV(null)); }, [kayit.kod, n]);
  if (!v || (!v.isaretler.length && !v.haritalar.length && !v.cizimler.length)) return null;
  return (
    <section class="kayit-haritalari" aria-label="Haritalar">
      <h2>Haritalar</h2>
      <ul>
        {v.haritalar.map((h) => <li key={h.kod}><a href={`#/e/${evren}/haritalar/${h.kod}`}>{h.ad}</a> <span class="soluk kucuk">bu yerin haritası</span></li>)}
        {v.isaretler.map((i) => <li key={i.kod}><a href={`#/e/${evren}/haritalar/${i.harita}`}>{i.haritaAd}</a> <span class="soluk kucuk">{kesinlikAdi(i.kesinlik).toLocaleLowerCase('tr-TR')}</span></li>)}
        {v.cizimler.map((c) => <li key={c.kod}><a href={`#/e/${evren}/haritalar/${c.harita}`}>{c.haritaAd}</a> <span class="soluk kucuk">{c.bicim === 'yol' ? 'yol' : c.kip === 'iddia' ? 'iddia ettiği bölge' : 'bölgesi'}</span></li>)}
      </ul>
    </section>
  );
}

/** Kayıt görselinden işaretleme yüzeyi açar (kat planı, eşya, karakter görseli). */
export async function gorseldeIsaretle(istemci: Istemci, evren: string, kayit: string, gorsel: string) {
  const { kod } = await istemci.iste('gorseldenHarita', { evren, kayit, gorsel });
  git(`/e/${evren}/haritalar/${kod}`);
}
