// Yazma düzeni (§5.10, K24): solda gezinti çubuğu ve eser ağacı, ortada metin, sağda dar ve kapatılabilir bağlam
// paneli (sekmeler: Bağlam · Plan · Süreklilik · Bilgi). Metnin üstünde tek ince satır; seyrek işler "Sahne ⋯"
// menüsünde. Sahnenin bütün alanları kayıt sayfasındadır; buradan bir bağlantıyla açılır.
import { useEffect, useRef, useState } from 'preact/hooks';
import { BosSayfa, odakla } from './ortak';
import type { Istemci } from '../veri/istemci';
import type { AnlatiYeri, EserYapisi, EvrenBilgisi, Kayit, KaldigiYerBilgisi, KisaKayit, SahneBaglami, SahneOlayBilgisi } from '../veri/api';
import { zamanYaz } from '../alan/islem-metni';
import { EvrenKabugu } from './Kabuk';
import { MetinEditoru, type EditorDenetimi } from './MetinEditoru';
import { useKip } from './kip';
import { AcilirMenu } from './AcilirMenu';
import { SahneBirlestirPenceresi, SahneBolPenceresi } from './SahneBolme';
import { SahnePlani } from './Sablon';
import { AnlatiYolu, EserYapisiBolumu, SahneAlanlari, SahneBaglamPaneli, SahneBilgileri, sahneBaglamiBos, useSahneBaglami } from './Anlati';
import { SureklilikDefteri } from './Sureklilik';
import { TarihAlani } from './KayitBolumleri';
import { AlanGirdisi } from './KayitEkrani';
import { CatismaListesi } from './Catismalar';
import { YAZMA_TURLERI, useCalisma } from './Calisma';
import { git } from './Uygulama';
import { geriAlinabilir } from './onay';
import { SayfaYardimi } from './SayfaYardimi';
import { useSurukleKapat } from './surukle-kapat';
import { GeriIleKapat } from './geri-kapat';
import { gitVeYap, YENI_SAHNE_OLAYI } from './yonlendirme';
import { soruSetiBul } from '../alan/sablon';
import { DAKTILO_OLAYI, ODAK_OLAYI } from './kisayollar';
import { DevirUyarisi } from './Masa';
import { goreceZaman } from './Esitleme';
import { KIVRIK_TIRNAK_ANAHTARI, YAPISTIRMA_ANAHTARI, tercihAcik } from './tirnak';
import { TurGostergesi, TurMenusu } from './SureliYazma';
import { DAKTILO_ACILDI, DAKTILO_SINIFI } from './daktilo';
import { DIYALOG_SINIFI, PARAGRAF_ODAGI_SINIFI } from './okuma-suzgecleri';
import { DiyalogSeridi } from './DiyalogSeridi';
import { KesilenParcalar, SurumAdiFormu } from './Kesilenler';
import { SahneKenarOlgulari } from './KenarOlgulari';

const PLAN_SORULARI = (soruSetiBul('sahne_plani')?.sorular ?? []).slice(0, 3).map((q) => q.metin);

// Bağlam panelinin tercihi üç değerlidir: '1' kapalı, '0' açık, yoksa kullanıcı seçmemiştir. Seçmediyse panel boş
// sahnede kapalı, dolu sahnede açık durur.
const baglamAnahtari = 'dunya-atlasi:yazma-baglami-kapali';
const odakAnahtari = 'dunya-atlasi:odak-kipi';
/** Odak kipinde gizlenen alanlar; `stil.css` "Odak kipi" kurallarıyla aynı. */
const ODAK_GIZLENENLER = '.gezinti, .siradaki-adim, .yaz-baglami, .hizli-not-dugmesi, .yaz-ust .anlati-yolu .dugme, .yaz-ust > a.dugme, .yaz-ust .tehlikeli, .yaz-ust .yardim-dugmesi, .yaz-ust .islem-menusu';
/** Odak kipi (K28, §5.10): gezinti, eser ağacı, bağlam paneli ve sıradaki adım gizlenir; tercih cihazda. */
function useOdakKipi(): [boolean, (v: boolean) => void] {
  const [acik, setAcik] = useState(() => okuYerel(odakAnahtari) === '1');
  const ayarla = (v: boolean) => { setAcik(v); yazYerel(odakAnahtari, v ? '1' : '0'); };
  const ref = useRef(acik); ref.current = acik;
  useEffect(() => {
    const olay = (e: Event) => { const d = (e as CustomEvent<boolean | null>).detail; ayarla(d ?? !ref.current); };
    const tus = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && (e.key === 'f' || e.key === 'F')) { e.preventDefault(); ayarla(!ref.current); }
      else if (e.key === 'Escape' && ref.current && !document.querySelector('.perde, [role="dialog"], .secici')) ayarla(false);
    };
    addEventListener(ODAK_OLAYI, olay); addEventListener('keydown', tus);
    return () => { removeEventListener(ODAK_OLAYI, olay); removeEventListener('keydown', tus); };
  }, []);
  // Yan alanlar solarak çekilir, dönüşte solarak gelir (150 ms). Metnin genişliği canlandırılmaz: satırlar her
  // karede yeniden kırılırdı; alanlar soldıktan sonra yerleşim tek seferde değişir. İlk açılışta ve
  // "animasyonları azalt" açıkken hareket yoktur.
  const ilk = useRef(true);
  useEffect(() => {
    const kok = document.documentElement;
    const hareket = !ilk.current && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    ilk.current = false;
    const alanlar = () => [...document.querySelectorAll<HTMLElement>(ODAK_GIZLENENLER)].filter((el) => el.animate);
    if (acik && hareket) {
      const sonmeler = alanlar().map((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-out', fill: 'forwards' }));
      const t = setTimeout(() => { kok.classList.add('odak-kipi'); sonmeler.forEach((a) => a.cancel()); }, 150);
      return () => { clearTimeout(t); sonmeler.forEach((a) => a.cancel()); kok.classList.remove('odak-kipi'); };
    }
    kok.classList.toggle('odak-kipi', acik);
    if (!acik && hareket) alanlar().forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' }));
    return () => kok.classList.remove('odak-kipi');
  }, [acik]);
  return [acik, ayarla];
}

const daktiloAnahtari = 'dunya-atlasi:daktilo-kipi';
/** Daktilo kipi (K34, §5.10): yazılan satır ekranın ortasında kalır; menüden, komut paletinden ya da kısayolla açılır, tercih cihazda. */
function useDaktiloKipi(): [boolean, (v: boolean) => void] {
  const [acik, setAcik] = useState(() => okuYerel(daktiloAnahtari) === '1');
  const ayarla = (v: boolean) => { setAcik(v); yazYerel(daktiloAnahtari, v ? '1' : '0'); };
  const ref = useRef(acik); ref.current = acik;
  useEffect(() => {
    const olay = (e: Event) => { const d = (e as CustomEvent<boolean | null>).detail; ayarla(d ?? !ref.current); };
    const tus = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && (e.key === 'd' || e.key === 'D')) { e.preventDefault(); ayarla(!ref.current); }
    };
    addEventListener(DAKTILO_OLAYI, olay); addEventListener('keydown', tus);
    return () => { removeEventListener(DAKTILO_OLAYI, olay); removeEventListener('keydown', tus); };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle(DAKTILO_SINIFI, acik);
    if (acik) requestAnimationFrame(() => dispatchEvent(new Event(DAKTILO_ACILDI)));
    return () => document.documentElement.classList.remove(DAKTILO_SINIFI);
  }, [acik]);
  return [acik, ayarla];
}

/** Cihazda hatırlanan, varsayılanı açık bir yazma tercihi (K46: kıvrık tırnak, yapıştırma temizliği). */
function useAcikTercih(anahtar: string): [boolean, (v: boolean) => void] {
  const [acik, setAcik] = useState(() => tercihAcik(anahtar));
  return [acik, (v: boolean) => { setAcik(v); yazYerel(anahtar, v ? '1' : '0'); }];
}

/** Cihazda hatırlanan, `html` öğesine sınıf koyan aç/kapa tercihi (paragraf odağı, yalnız diyaloglar; K38). */
function useSinifTercihi(anahtar: string, sinif: string): [boolean, (v: boolean) => void] {
  const [acik, setAcik] = useState(() => okuYerel(anahtar) === '1');
  const ayarla = (v: boolean) => { setAcik(v); yazYerel(anahtar, v ? '1' : '0'); };
  useEffect(() => {
    document.documentElement.classList.toggle(sinif, acik);
    return () => document.documentElement.classList.remove(sinif);
  }, [acik]);
  return [acik, ayarla];
}

/** Sessiz kelime sayacı (K28): "bugün" bu cihazda, gün başındaki sayıya göre; eşitlenmez. */
function bugunEklenen(evren: string, kod: string, n: number): number {
  const g = new Date(); const gun = `${g.getFullYear()}-${g.getMonth() + 1}-${g.getDate()}`;
  const a = `dunya-atlasi:gunluk-kelime:${evren}:${kod}`;
  let kayit: { gun: string; ilk: number } | null = null;
  try { kayit = JSON.parse(okuYerel(a) ?? 'null'); } catch { kayit = null; }
  if (!kayit || kayit.gun !== gun) { kayit = { gun, ilk: n }; yazYerel(a, JSON.stringify(kayit)); }
  return n - kayit.ilk;
}
const sayiYaz = (n: number) => n.toLocaleString('tr-TR');

const okuYerel = (a: string) => { try { return localStorage.getItem(a); } catch { return null; } };
const yazYerel = (a: string, v: string) => { try { localStorage.setItem(a, v); } catch { /* yok */ } };

export function YazEkrani({ istemci, evren, kod }: { istemci: Istemci; evren: string; kod: string | null }) {
  return (
    <EvrenKabugu istemci={istemci} evren={evren} etkin="yaz" acik={kod}>
      {kod ? <YazmaAlani istemci={istemci} evren={evren} kod={kod} /> : <YaziMasasi istemci={istemci} evren={evren} />}
    </EvrenKabugu>
  );
}

function YazmaAlani({ istemci, evren, kod }: { istemci: Istemci; evren: string; kod: string }) {
  const [kayit, setKayit] = useState<Kayit | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [surum, setSurum] = useState(0);
  const [bag, setBag] = useState<EvrenBilgisi['bag']>(null);
  const [baglamTercihi, setBaglamTercihi] = useState<boolean | null>(() => { const v = okuYerel(baglamAnahtari); return v === '1' ? true : v === '0' ? false : null; });
  const denetim = useRef<EditorDenetimi | null>(null);
  const calisma = useCalisma();
  const [baslangic] = useState(() => calisma?.konumAl(kod) ?? null);
  const [imlecParcasi, setImlecParcasi] = useState<string | null>(null);
  const [kelime, setKelime] = useState<number | null>(null);
  const [odak, setOdak] = useOdakKipi();
  const kip = useKip(evren);
  const [daktilo, setDaktilo] = useDaktiloKipi();
  const [paragrafOdagi, setParagrafOdagi] = useSinifTercihi('dunya-atlasi:paragraf-odagi', PARAGRAF_ODAGI_SINIFI);
  const [diyalog, setDiyalog] = useSinifTercihi('dunya-atlasi:yalniz-diyalog', DIYALOG_SINIFI);
  const [kivrik, setKivrik] = useAcikTercih(KIVRIK_TIRNAK_ANAHTARI);
  const [temizle, setTemizle] = useAcikTercih(YAPISTIRMA_ANAHTARI);
  const [onceki, setOnceki] = useState<string>('');
  const [adVer, setAdVer] = useState(false);
  const [ustPanel, setUstPanel] = useState<'onceki' | 'kesilen' | null>(null);
  useEffect(() => { setAdVer(false); setUstPanel(null); }, [kod]);
  const [secilenSekme, setSekme] = useBaglamSekmesi();
  // Bağlam panelinin sekmeleri kipe göre (§5.11): Sade yalnız "Bu sahne" kartı, Hikâye Bağlam ve Plan, Tam dördü.
  const kipSekmeleri = BAGLAM_SEKMELERI.filter(([k]) => kip === 'tam' || (kip === 'hikaye' && (k === 'baglam' || k === 'plan')));
  const sekme = kip !== 'sade' && kipSekmeleri.some(([k]) => k === secilenSekme) ? secilenSekme : 'baglam';
  const [cerrahi, setCerrahi] = useState<{ tur: 'bol'; konum: number; temel: string[] } | { tur: 'birlestir' } | null>(null);
  const [cerrahiHata, setCerrahiHata] = useState<string | null>(null);
  const [sonraki, setSonraki] = useState<{ kod: string; ad: string } | null>(null);
  const [yer, setYer] = useState<AnlatiYeri | null>(null);
  const [bolumBol, setBolumBol] = useState(false);
  useEffect(() => { setBolumBol(false); }, [kod]);
  useEffect(() => { setKelime(null); setCerrahi(null); setCerrahiHata(null); }, [kod]);

  useEffect(() => { istemci.iste('kayit', { evren, kod }).then((k) => { setKayit(k); setHata(null); }, (e) => setHata(e.message)); }, [evren, kod, surum]);
  useEffect(() => { istemci.iste('evrenBilgisi', { evren }).then((b) => setBag(b.bag ?? null), () => {}); }, [evren]);
  useEffect(() => istemci.dinle((d) => { if (d.evren === evren && (d.kayitlar.includes(kod) || !d.kayitlar.length)) setSurum((s) => s + 1); }), [evren, kod]);
  useEffect(() => { if (kayit) document.title = `${kayit.ad} · Dünya Atlası`; return () => { document.title = 'Dünya Atlası'; }; }, [kayit?.ad]);
  const sahne = kayit?.tur === 'sahne';
  useEffect(() => {
    setOnceki('');
    if (!sahne) return;
    istemci.iste('anlatiYeri', { evren, kod }).then((y) => y.onceki ? istemci.iste('sonParagraf', { evren, kod: y.onceki.kod }) : '').then(setOnceki, () => {});
  }, [evren, kod, sahne]);
  useEffect(() => { setSonraki(null); if (sahne) istemci.iste('sonrakiSahne', { evren, sahne: kod }).then(setSonraki, () => {}); }, [evren, kod, sahne, surum]);
  useEffect(() => { setYer(null); if (kayit && (kayit.tur === 'sahne' || kayit.tur === 'bolum')) istemci.iste('anlatiYeri', { evren, kod }).then(setYer, () => {}); }, [evren, kod, kayit?.tur, surum]);
  const sahneBaglami = useSahneBaglami(istemci, evren, sahne ? kod : null);
  const parcaBaglami = useSahneBaglami(istemci, evren, sahne && imlecParcasi ? kod : null, imlecParcasi);

  // Panel yalnız yazar açınca kayarak gelir; sahne değişince yerinde durur.
  const [baglamKaysin, setBaglamKaysin] = useState(false);
  // Panel sağa sürüklenerek de kapanır (parmak, kalem, fare); dar ekranda geri hareketi de kapatır.
  const baglamRef = useRef<HTMLElement>(null);
  useSurukleKapat(baglamRef, () => { setBaglamKaysin(false); setBaglamTercihi(true); yazYerel(baglamAnahtari, '1'); });

  if (hata) return <main class="sayfa"><p class="hata">{hata}</p></main>;
  if (!kayit) return <main class="sayfa"><p class="soluk">Açılıyor…</p></main>;
  const baglamAc = (acik: boolean) => { setBaglamKaysin(acik); setBaglamTercihi(!acik); yazYerel(baglamAnahtari, acik ? '0' : '1'); };
  const bos = sahneBaglamiBos(sahneBaglami);
  // Seçilmemişken bağlam okunana kadar panel açılmaz; dolu sahnede okununca açılır.
  // Dar ekranda panel metnin üstüne çekmece olarak açılır; bu yüzden yazar açmadıkça kendiliğinden açılmaz.
  const dar = typeof matchMedia === 'function' && matchMedia('(max-width: 1100px)').matches;
  // Sade kipte panel varsayılan kapalıdır (§5.11); yazar açarsa açık kalır.
  const baglamKapali = baglamTercihi ?? (dar || !sahneBaglami || bos || kip === 'sade');
  const baglamGorunur = sahne && !baglamKapali && !odak;
  const bugun = kelime !== null ? bugunEklenen(evren, kod, kelime) : 0;
  const planAc = () => { baglamAc(true); setOdak(false); setSekme('plan'); void gitVeYap(null, [{ odak: '.sahne-plani textarea' }]); };
  // Sade kipte boş sahnede tek ipucu (§5.11); plan soruları Hikâye ve Tam kipin Plan sekmesine aittir.
  const bosYardim = sahne && kip === 'sade' ? (
    <>
      {onceki && <p class="bos-yardim-onceki">Önceki sahne şöyle bitti: “{onceki}”</p>}
      <p>Hikâyeyi düz yazar gibi anlatın. Yeni bir kişi ya da yer adının başına @ koyarsanız (ör. @Velkar) kaydı kendiliğinden oluşur.</p>
    </>
  ) : sahne ? (
    <>
      {onceki && <p class="bos-yardim-onceki">Önceki sahne şöyle bitti: “{onceki}”</p>}
      <ul class="bos-yardim-sorular">{PLAN_SORULARI.map((q) => <li key={q}><a href="#" onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.preventDefault(); planAc(); }}>{q}</a></li>)}</ul>
      <p class="kucuk">Sorulara tıklayınca sahne planı açılır. Yazmaya başlayınca bu yazı kaybolur.</p>
    </>
  ) : undefined;
  const saltOkunur = bag?.tur === 'surum';
  const parcaVar = !!(imlecParcasi && parcaBaglami);
  const gosterilenBaglam = parcaVar ? parcaBaglami : sahneBaglami;

  return (
    <div class={baglamGorunur ? 'yaz-duzeni' : 'yaz-duzeni baglamsiz'}>
      <main class="yaz-metni">
        <div class="yaz-ust">
          {YAZMA_TURLERI.includes(kayit.tur) && kayit.tur !== 'eser' ? <AnlatiYolu istemci={istemci} evren={evren} kayit={kayit} yazma /> : <span />}
          <span class="bosluk" />
          {kelime !== null && <span class="kelime-sayaci" aria-live="off">{sahne ? 'Bu sahne ' : ''}{sayiYaz(kelime)} kelime{bugun ? ` · bugün ${bugun > 0 ? '+' : '−'}${sayiYaz(Math.abs(bugun))}` : ''}</span>}
          <TurGostergesi sahne={kod} kelime={kelime} />
          {odak && <button class="dugme kucuk odak-dugmesi secili" aria-pressed title="Odak kipinden çık (Esc)" onClick={() => setOdak(false)}>Odaktan çık</button>}
          {diyalog && <button class="dugme kucuk secili" title="Yalnız diyaloglar süzgecini kapat" onClick={() => setDiyalog(false)}>Yalnız diyaloglar ✕</button>}
          {/* Üst satır (§5.11): Görünüm ▾, Sahne ⋯, Bağlam ve sayfa rehberi. */}
          <AcilirMenu dugme="Görünüm ▾" etiket="Görünüm">
            <button class="menu-ogesi" aria-pressed={odak} title="Yalnız metin kalır (Ctrl+Shift+F); çıkmak için Esc" onClick={() => setOdak(!odak)}>{odak ? '✓ ' : ''}Odak kipi</button>
            <button class="menu-ogesi" aria-pressed={daktilo} title="Yazdığınız satır ekranın ortasında kalır (Ctrl+Shift+D)" onClick={() => setDaktilo(!daktilo)}>{daktilo ? '✓ ' : ''}Daktilo kipi</button>
            <button class="menu-ogesi" aria-pressed={paragrafOdagi} title="İmlecin olduğu paragraf parlak kalır, ötekiler soluklaşır" onClick={() => setParagrafOdagi(!paragrafOdagi)}>{paragrafOdagi ? '✓ ' : ''}Paragraf odağı</button>
            <button class="menu-ogesi" aria-pressed={diyalog} title="Konuşmayla başlayan paragraflar öne çıkar" onClick={() => setDiyalog(!diyalog)}>{diyalog ? '✓ ' : ''}Yalnız diyaloglar</button>
            <div class="menu-baslik">Yazarken</div>
            <button class="menu-ogesi" aria-pressed={kivrik} title="Düz çift tırnak yazınca “ ve ” olur; hemen ardından Geri silme düz tırnağı getirir" onClick={() => setKivrik(!kivrik)}>{kivrik ? '✓ ' : ''}Kıvrık tırnak</button>
            <button class="menu-ogesi" aria-pressed={temizle} title="Yapıştırılan metindeki görünmez karakterler ve fazla boşluklar silinir" onClick={() => setTemizle(!temizle)}>{temizle ? '✓ ' : ''}Yapıştırılanı temizle</button>
            <TurMenusu sahne={kod} kelime={kelime} />
          </AcilirMenu>
          <AcilirMenu dugme={`${TUR_ADI[kayit.tur] ?? 'Kayıt'} ⋯`} etiket={`${TUR_ADI[kayit.tur] ?? 'Kayıt'} işlemleri`}>
            {sahne && onceki && <button class="menu-ogesi" aria-pressed={ustPanel === 'onceki'} onClick={() => setUstPanel(ustPanel === 'onceki' ? null : 'onceki')}>Önceki sahnenin sonu</button>}
            {sahne && !saltOkunur && <button class="menu-ogesi" aria-pressed={ustPanel === 'kesilen'} onClick={() => setUstPanel(ustPanel === 'kesilen' ? null : 'kesilen')}>Kesilen parçalar</button>}
            {sahne && !kayit.silindi && !saltOkunur && <>
              <button class="menu-ogesi" title="İmleçten sonraki metin hemen ardından gelen yeni bir sahneye taşınır" onClick={async () => {
                setCerrahiHata(null);
                await denetim.current?.kaydet();
                const i = denetim.current?.imlec();
                if (i) setCerrahi({ tur: 'bol', ...i }); else setCerrahiHata('Metin kaydedilemedi; biraz sonra yeniden deneyin.');
              }}>İmleçten sonrasını yeni sahneye böl</button>
              <button class="menu-ogesi" disabled={!sonraki} title={sonraki ? `“${sonraki.ad}” bu sahnenin sonuna eklenir` : 'Bu bölümde bundan sonra sahne yok'} onClick={async () => {
                setCerrahiHata(null);
                await denetim.current?.kaydet();
                setCerrahi({ tur: 'birlestir' });
              }}>Sonraki sahneyle birleştir</button>
              {yer?.bolum && <button class="menu-ogesi" title="Bu sahne ve bölümde ondan sonra gelenler, hemen ardından gelen yeni bir bölüme taşınır" onClick={async () => {
                await denetim.current?.kaydet(); setBolumBol(true);
              }}>Bölümü buradan böl…</button>}
            </>}
            {kayit.tur === 'bolum' && yer?.eser && !kayit.silindi && !saltOkunur && <>
              {([['onsoz', 'Ön söz yap', 'Eserin başına taşınır; kitapta numarasız çıkar'], ['sonsoz', 'Son söz yap', 'Eserin sonuna taşınır; kitapta numarasız çıkar']] as const).map(([t, ad, ipucu]) =>
                yer.bolum?.bolumTuru !== t && <button key={t} class="menu-ogesi" title={ipucu} onClick={() => istemci.iste('bolumTuruYap', { evren, bolum: kod, tur: t }).then(() => setSurum((x) => x + 1), (e) => setCerrahiHata(e.message))}>{ad}</button>)}
              {yer.bolum?.bolumTuru && <button class="menu-ogesi" title="Bölüm numarası yeniden verilir; yeri değişmez" onClick={() => istemci.iste('bolumTuruYap', { evren, bolum: kod, tur: null }).then(() => setSurum((x) => x + 1), (e) => setCerrahiHata(e.message))}>Olağan bölüm yap</button>}
            </>}
            {!kayit.silindi && !saltOkunur && <button class="menu-ogesi" title="Metnin şimdiki hâli bu adla sürüm geçmişinde bulunur" onClick={() => setAdVer(true)}>Bu hâle ad ver…</button>}
            {!saltOkunur && <button class="menu-ogesi" title="Başka bir kaydın metni (efsane, mektup, şarkı) buraya alınır" onMouseDown={(e) => e.preventDefault()} onClick={() => denetim.current?.metinAl()}>Metin al…</button>}
            {(kayit.tur === 'eser' || kayit.tur === 'bolum') && <a class="menu-ogesi" href={`#/e/${evren}/yedek`}>Kitap çıktısı al…</a>}
            <a class="menu-ogesi" href={`#/e/${evren}/k/${kod}`}>Bütün alanlar</a>
            {!kayit.silindi && !saltOkunur && (
              <button class="menu-ogesi tehlikeli" title="Çöp kutusundan geri getirilebilir" onClick={async () => {
                await denetim.current?.kaydet();
                await geriAlinabilir(`“${kayit.ad}” çöp kutusuna taşındı.`, () => istemci.iste('kayitSil', { evren, kod }), () => istemci.iste('kayitGeriYukle', { evren, kod }).then(() => git(`/e/${evren}/yaz/${kod}`)));
                git(`/e/${evren}/yaz`);
              }}>Çöp kutusuna taşı</button>
            )}
          </AcilirMenu>
          {sahne && !odak && <button class={baglamKapali ? 'dugme sade kucuk' : 'dugme kucuk secili'} aria-pressed={!baglamKapali} title="Bağlam panelini açar ve kapatır" onClick={() => baglamAc(baglamKapali)}>Bağlam</button>}
          <SayfaYardimi sayfa="yaz" />
        </div>
        {ustPanel === 'onceki' && sahne && onceki && (
          <div class="onceki-son-kutu ust-panel" role="note"><p class="soluk kucuk">Önceki sahne şöyle bitti:</p><p>“{onceki}”</p>
            <button class="dugme sade kucuk" onClick={() => setUstPanel(null)}>Kapat</button></div>
        )}
        {ustPanel === 'kesilen' && sahne && <KesilenParcalar istemci={istemci} evren={evren} sahne={kod} denetim={denetim} kapat={() => setUstPanel(null)} />}
        {adVer && <SurumAdiFormu istemci={istemci} evren={evren} kayit={kod} denetim={denetim} kapat={() => setAdVer(false)} />}
        {cerrahiHata && <p class="hata">{cerrahiHata}</p>}
        {bolumBol && yer?.bolum && <BolumBolFormu istemci={istemci} evren={evren} sahne={kod} bolum={yer.bolum} kapat={() => setBolumBol(false)} bitti={() => { setBolumBol(false); setSurum((x) => x + 1); }} />}
        {cerrahi?.tur === 'bol' && <SahneBolPenceresi istemci={istemci} evren={evren} sahne={kod} konum={cerrahi.konum} temel={cerrahi.temel}
          kapat={() => setCerrahi(null)} bitti={() => { setCerrahi(null); void denetim.current?.yenile(); setSurum((x) => x + 1); }} />}
        {cerrahi?.tur === 'birlestir' && <SahneBirlestirPenceresi istemci={istemci} evren={evren} sahne={kod}
          kapat={() => setCerrahi(null)} bitti={() => { setCerrahi(null); void denetim.current?.yenile(); setSurum((x) => x + 1); }} />}
        {kayit.silindi && <p class="uyari">Bu kayıt çöp kutusunda. Geri getirmek için <a href={`#/e/${evren}/k/${kod}`}>kayıt sayfasını</a> açın.</p>}
        <CatismaListesi istemci={istemci} evren={evren} kod={kod} surum={surum} />
        {!odak && <BaskaCihazdaAcik istemci={istemci} evren={evren} kod={kod} />}
        <article class="yaz-kagidi">
          <div class="yaz-baslik">
            <AlanGirdisi etiket="Başlık" deger={kayit.ad} buyuk zorunlu kaydet={(v) => istemci.iste('kayitDegistir', { evren, kod, alan: 'ad', deger: v })} />
          </div>
          {diyalog && sahne && <DiyalogSeridi istemci={istemci} evren={evren} baglam={sahneBaglami} />}
          <MetinEditoru saltOkunur={saltOkunur} key={kod} istemci={istemci} evren={evren} kayit={kod} denetim={denetim} baslangic={baslangic}
            baglamParcalari={sahne} parcaDegisti={setImlecParcasi} kelimeDegisti={setKelime} bosYardim={bosYardim} metinAlMenude />
          {(kayit.tur === 'eser' || kayit.tur === 'bolum') && <EserYapisiBolumu istemci={istemci} evren={evren} kayit={kayit} />}
        </article>
      </main>
      {baglamGorunur && (
        <aside ref={baglamRef} class={baglamKaysin ? 'yaz-baglami kayarak' : 'yaz-baglami'} aria-label="Sahnenin bağlamı">
          {dar && <GeriIleKapat kapat={() => baglamAc(false)} />}
          <div class="yaz-baglami-basi">
            {kip === 'sade' ? <span /> : <div class="sekmeler baglam-sekmeleri" role="tablist" aria-label="Bağlam paneli">
              {kipSekmeleri.map(([k, ad]) => (
                <button key={k} class="sekme" role="tab" id={`baglam-sekme-${k}`} aria-selected={sekme === k} aria-controls="baglam-sekme-icerik" onClick={() => setSekme(k)}>{ad}</button>
              ))}
            </div>}
            <button class="dugme sade kucuk" aria-label="Bağlam panelini kapat" onClick={() => baglamAc(false)}>×</button>
          </div>
          <div key={sekme} id="baglam-sekme-icerik" role="tabpanel" aria-labelledby={`baglam-sekme-${sekme}`} class="baglam-sekme-icerik">
            {sekme === 'baglam' && <>
              <SahneOzeti istemci={istemci} evren={evren} kayit={kayit} baglam={sahneBaglami} bos={bos} />
              {sahne && <SahneKenarOlgulari istemci={istemci} evren={evren} sahne={kod} surum={surum} />}
              {kip !== 'sade' && <SahneBaglamPaneli evren={evren} baglam={gosterilenBaglam} parca={parcaVar} bos={bos && !parcaVar} bilgisiz />}
            </>}
            {sekme === 'plan' && <SahnePlani istemci={istemci} evren={evren} kod={kod} acik bosMetin="Bu sahnenin şablonunda plan soruları yok." />}
            {sekme === 'sureklilik' && <SahneSurekliligi istemci={istemci} evren={evren} kod={kod} surum={surum} />}
            {sekme === 'bilgi' && (gosterilenBaglam ? <SahneBilgileri evren={evren} baglam={gosterilenBaglam} /> : <p class="soluk kucuk">Açılıyor…</p>)}
          </div>
          <a class="kucuk" href={`#/e/${evren}/k/${kod}`}>Sahnedekiler, süreklilik ve bütün alanlar →</a>
        </aside>
      )}
    </div>
  );
}

const TUR_ADI: Record<string, string> = { sahne: 'Sahne', bolum: 'Bölüm', eser: 'Eser', seri: 'Seri' };

/**
 * Çalışma devri (F47, K40): bu kayıt öbür cihazda da açıksa (son 30 dakikada, eşitlemeyle gelen bilgi) bilgi olarak
 * söylenir. Kilit yoktur; iki yerde yazılanlar eşitlenince birleşir.
 */
function BaskaCihazdaAcik({ istemci, evren, kod }: { istemci: Istemci; evren: string; kod: string }) {
  const [b, setB] = useState<KaldigiYerBilgisi['baskaCihazda']>(null);
  useEffect(() => {
    const yukle = () => { istemci.iste('kaldigiYer', { evren }).then((k) => setB(k?.baskaCihazda ?? null), () => setB(null)); };
    yukle();
    const z = setInterval(yukle, 60_000);
    return () => clearInterval(z);
  }, [evren, kod]);
  if (!b || b.kayit !== kod) return null;
  return <p class="soluk kucuk baska-cihazda" role="note">Bu kayıt {b.cihaz} cihazında da açık (son görülme: {goreceZaman(b.zaman)}). Kilit yok; iki yerde yazılanlar eşitlenince birleşir.</p>;
}


const BAGLAM_SEKMELERI = [['baglam', 'Bağlam'], ['plan', 'Plan'], ['sureklilik', 'Süreklilik'], ['bilgi', 'Bilgi']] as const;
type BaglamSekmesi = typeof BAGLAM_SEKMELERI[number][0];
const sekmeAnahtari = 'dunya-atlasi:yazma-baglam-sekmesi';
/** Bağlam panelinde seçili sekme cihazda hatırlanır. */
function useBaglamSekmesi(): [BaglamSekmesi, (s: BaglamSekmesi) => void] {
  const [sekme, setSekme] = useState<BaglamSekmesi>(() => {
    const v = okuYerel(sekmeAnahtari);
    return BAGLAM_SEKMELERI.some(([k]) => k === v) ? v as BaglamSekmesi : 'baglam';
  });
  return [sekme, (s) => { setSekme(s); yazYerel(sekmeAnahtari, s); }];
}

/** Sahnenin tarihi, mekânı, bakış açısı ve sahnedekiler okunacak bir kartta; kutular yalnız "Düzenle" ile açılır.
 *  Boş sahnede kutular açık gelir. */
function SahneOzeti({ istemci, evren, kayit, baglam, bos }: { istemci: Istemci; evren: string; kayit: Kayit; baglam: SahneBaglami | null; bos: boolean }) {
  const [duzenle, setDuzenle] = useState(false);
  useEffect(() => { setDuzenle(false); }, [kayit.kod]);
  const acik = duzenle || bos || !baglam;
  const bag = (k: { kod: string; ad: string } | null) => k ? <a href={`#/e/${evren}/k/${k.kod}`}>{k.ad}</a> : <span class="soluk">yok</span>;
  const tarih = baglam?.tarih?.ifade ?? null;
  const satirlar: [string, preact.ComponentChildren][] = [
    ['Ne zaman', tarih ?? <span class="soluk">tarih yok</span>],
    ['Nerede', bag(baglam?.yer ?? null)],
    ['Kimin gözünden', bag(baglam?.bakis ?? null)],
  ];
  if (baglam?.anlatici) satirlar.push(['Anlatıcı', bag(baglam.anlatici)]);
  if (baglam?.odak) satirlar.push(['Odak karakter', bag(baglam.odak)]);
  if (baglam?.katilimcilar.length) satirlar.push(['Sahnede', baglam.katilimcilar.map((k, i) => <span key={k.kod}>{i ? ', ' : ''}{bag(k)}</span>)]);
  return (
    <section class="sahne-ozeti" aria-label="Bu sahne">
      <div class="satir">
        <span class="etiket">Bu sahne</span>
        <span class="bosluk" />
        {!bos && baglam && <button class="dugme sade kucuk" aria-expanded={acik} onClick={() => setDuzenle(!duzenle)}>{duzenle ? 'Bitti' : 'Düzenle'}</button>}
      </div>
      {acik ? <div class="sahne-ozeti-duzen">
        <TarihAlani istemci={istemci} evren={evren} kayit={kayit} />
        <SahneAlanlari istemci={istemci} evren={evren} kayit={kayit} baglam={baglam} />
        <a class="kucuk" href={`#/e/${evren}/k/${kayit.kod}`}>Sahnedekileri ekle →</a>
      </div> : (
        <dl class="sahne-ozeti-liste">
          {satirlar.map(([ad, deger]) => <div key={ad}><dt>{ad}</dt><dd>{deger}</dd></div>)}
        </dl>
      )}
    </section>
  );
}

/** Süreklilik sekmesi: sahnenin süreklilik defteri (§5.6). */
function SahneSurekliligi({ istemci, evren, kod, surum }: { istemci: Istemci; evren: string; kod: string; surum: number }) {
  const [olaylar, setOlaylar] = useState<SahneOlayBilgisi[] | null>(null);
  useEffect(() => { istemci.iste('sahneOlaylari', { evren, sahne: kod }).then(setOlaylar, () => setOlaylar([])); }, [evren, kod, surum]);
  if (!olaylar) return <p class="soluk kucuk">Açılıyor…</p>;
  return <SureklilikDefteri istemci={istemci} evren={evren} sahne={kod} olaylar={olaylar} surum={surum} />;
}

/** Yaz seçilip henüz bir parça açılmamışken: kaldığın yer ve eserler. */
function YaziMasasi({ istemci, evren }: { istemci: Istemci; evren: string }) {
  const calisma = useCalisma();
  const [kaldigi, setKaldigi] = useState<KaldigiYerBilgisi | null | undefined>(undefined);
  const [eserler, setEserler] = useState<(KisaKayit & { yapi: EserYapisi })[] | null>(null);
  const [ad, setAd] = useState('');
  const [hata, setHata] = useState<string | null>(null);
  const [surum, setSurum] = useState(0);
  useEffect(() => istemci.dinle((d) => { if (d.evren === evren) setSurum((s) => s + 1); }), [evren]);
  useEffect(() => { istemci.iste('kaldigiYer', { evren }).then(setKaldigi, () => setKaldigi(null)); }, [evren]);
  useEffect(() => {
    istemci.iste('eserler', { evren }).then((l) => Promise.all(l.map(async (e) => ({ ...e, yapi: await istemci.iste('eserYapisi', { evren, eser: e.kod }) }))))
      .then(setEserler, () => setEserler([]));
  }, [evren, surum]);
  const olustur = async (e: Event) => {
    e.preventDefault();
    try {
      const { kod } = await istemci.iste('kayitOlustur', { evren, ad, tur: 'eser' }); setAd(''); git(`/e/${evren}/yaz/${kod}`);
      // Yeni eserin ardından ilk sahnenin adı sorulur (K26).
      void gitVeYap(null, [{ bekle: `.eser-agaci a[href$="/yaz/${kod}"]`, olay: YENI_SAHNE_OLAYI, detay: kod }]);
    }
    catch (x) { setHata((x as Error).message); }
  };
  if (!eserler || kaldigi === undefined) return <main class="sayfa"><p class="soluk">Açılıyor…</p></main>;
  const sahneSayisi = (y: EserYapisi) => y.dogrudan.length + y.bolumler.reduce((n, b) => n + b.sahneler.length, 0);

  return (
    <main class="sayfa yazi-masasi">
      <div class="baslik-satiri sayfa-basligi"><h1>Yaz</h1><SayfaYardimi sayfa="yaz" /></div>
      {kaldigi?.kayit && kaldigi.kayitAdi && (
        <section class="kart kaldigin-yer">
          <div class="soluk kucuk">Kaldığınız yer · {zamanYaz(kaldigi.zaman)}{kaldigi.cihaz ? ` · ${kaldigi.cihaz} cihazında` : ''}</div>
          <div class="satir">
            <strong class="kaldigin-ad">{kaldigi.kayitAdi}</strong>
            <span class="bosluk" />
            <button class="dugme ana" onClick={() => calisma?.devamEt({ kayit: kaldigi.kayit, konum: kaldigi.konum, yanPanel: kaldigi.yanPanel, tur: kaldigi.kayitTuru })}>Devam et</button>
          </div>
          <DevirUyarisi kaldigi={kaldigi} />
          {kaldigi.not && <p class="soluk kucuk">{kaldigi.not}</p>}
        </section>
      )}
      <h2 class="ara-baslik">Eserler</h2>
      {!eserler.length && <BosSayfa baslik="İlk eserinizi ekleyin" eylem={{ ad: 'Eser ekle', yap: () => odakla('input[aria-label="Yeni eserin adı"]') }} konu={23}>
        Romanınızın ya da öykünüzün adını aşağıya yazarak başlayın. Bölümleri ve sahneleri soldaki listeden eklersiniz.
      </BosSayfa>}
      <div class="kartlar">
        {eserler.map((e) => (
          <a class="kart eser-karti" key={e.kod} href={`#/e/${evren}/yaz/${e.kod}`}>
            <h3>{e.ad}</h3>
            <div class="soluk kucuk">{e.yapi.bolumler.length} bölüm · {sahneSayisi(e.yapi)} sahne</div>
          </a>
        ))}
      </div>
      <form class="satir yeni-eser" onSubmit={olustur}>
        <input class="girdi" style="flex:1;min-width:220px" lang="tr" aria-label="Yeni eserin adı" placeholder="Yeni eserin adı" value={ad} onInput={(e) => setAd((e.target as HTMLInputElement).value)} />
        <button class="dugme ana" type="submit" disabled={!ad.trim()}>Eser oluştur</button>
      </form>
      {hata && <p class="hata">{hata}</p>}
    </main>
  );
}

/** Bölümü buradan böl (K46): yeni bölümün adı sorulur; sahne ve sonrakiler yeni bölüme geçer. Geri alınabilir. */
function BolumBolFormu({ istemci, evren, sahne, bolum, kapat, bitti }: { istemci: Istemci; evren: string; sahne: string; bolum: { kod: string; ad: string }; kapat: () => void; bitti: () => void }) {
  const [ad, setAd] = useState('');
  const [hata, setHata] = useState('');
  const gonder = async (e: Event) => {
    e.preventDefault();
    try {
      let yeni = '';
      await geriAlinabilir(`“${bolum.ad}” bölündü; bu sahne artık “${ad.trim() || 'Yeni bölüm'}” bölümünün başında.`,
        () => istemci.iste('bolumBol', { evren, sahne, ad }).then((r) => { yeni = r.kod; }), () => istemci.iste('bolumBolGeriAl', { evren, yeni, eski: bolum.kod }));
      bitti();
    } catch (x) { setHata((x as Error).message); }
  };
  return (
    <form class="satir surum-adi-formu" onSubmit={gonder}>
      <input class="girdi" lang="tr" autoFocus aria-label="Yeni bölümün adı" placeholder="Yeni bölümün adı" maxLength={120} value={ad}
        onInput={(e) => setAd((e.target as HTMLInputElement).value)} onKeyDown={(e) => { if (e.key === 'Escape') kapat(); }} />
      <button class="dugme" type="submit">Bölümü böl</button>
      <button class="dugme sade" type="button" onClick={kapat}>Vazgeç</button>
      {hata && <span class="hata kucuk">{hata}</span>}
    </form>
  );
}
