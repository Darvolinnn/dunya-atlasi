// Programın Drive'dan güncellenmesi (K47): kabuk yeni sürümü Drive'dan kendiliğinden indirir
// (`src-tauri/src/guncelleme.rs`) ve her aşamada `guncelleme-durumu` olayı gönderir.
// Android sessiz kuruluma izin vermediği için tablette indirilince üstte bir şerit çıkar; "Güncelle"ye dokununca
// Android'in "Yükle" sorusu gelir. Windows'ta program kapanınca kendiliğinden kurulur; orada yalnız sakin bir bilgi
// şeridi "kapattığınızda kurulacak" der ve kurulumdan sonraki ilk açılışta bir kez "Güncellendi" der.
// Ayarlardaki "Güncelleme" kartı hem tablette hem Windows'ta son denetimi gösterir ve "Şimdi denetle" sunar.
import { useEffect, useState } from 'preact/hooks';
import { zamanYaz } from '../alan/islem-metni';
import { kabuk, kabukDinle } from '../veri/kabuk';

/** Android etkinliğinin sayfaya verdiği kurulum köprüsü (`MainActivity.kt`). */
type Kopru = { kur(): string };
const kopru = () => (globalThis as { DunyaGuncelleme?: Kopru }).DunyaGuncelleme;

/** Rust `app.emit` ile gönderilen güncelleme olayı. */
export const GUNCELLEME_OLAYI = 'guncelleme-durumu';

export interface GuncellemeDurumu {
  kurulu: number | null;
  hazir: number | null;
  sonDenetim: number | null;
  sonuc: 'bekleniyor' | 'denetleniyor' | 'indiriliyor' | 'guncel' | 'hazir' | 'hata';
  neden: string | null;
}

/** Olay kaçırılırsa yedek olarak bu süreyle bir yeniden sorulur. */
const YEDEK_ARALIK = 60_000;

function useGuncellemeDurumu(etkin: boolean) {
  const [durum, setDurum] = useState<GuncellemeDurumu | null>(null);

  useEffect(() => {
    const k = kabuk();
    if (!etkin || !k) return;
    let bitti = false;
    const sor = () => void k.invoke<GuncellemeDurumu | null>('guncelleme_durumu')
      .then((d) => { if (!bitti && d) setDurum(d); })
      .catch(() => {});
    sor();
    const birak = kabukDinle<GuncellemeDurumu>(GUNCELLEME_OLAYI, (d) => {
      if (!bitti && d) setDurum(d);
    });
    const z = setInterval(sor, YEDEK_ARALIK);
    const gorunur = () => { if (document.visibilityState === 'visible') sor(); };
    document.addEventListener('visibilitychange', gorunur);
    return () => { bitti = true; birak(); clearInterval(z); document.removeEventListener('visibilitychange', gorunur); };
  }, [etkin]);

  return [durum, setDurum] as const;
}

export function GuncellemeSeridi() {
  const tablet = !!kopru();
  const [durum, setDurum] = useGuncellemeDurumu(tablet);
  const [sonra, setSonra] = useState(false);
  const [not, setNot] = useState<string | null>(null);

  if (!tablet || !durum?.hazir || sonra) return null;
  const guncelle = () => {
    const s = kopru()?.kur();
    if (s === 'izin') setNot('Açılan sayfada "Bu kaynaktan izin ver"i açıp geri dönün, sonra yeniden "Güncelle"ye dokunun. Bu yalnız ilk seferde sorulur.');
    else if (s === 'yok') { setDurum((d) => d && { ...d, hazir: null }); setNot(null); }
    else setNot(null);
  };
  return (
    <div class="esitleme-seridi" role="status">
      <span>Programın yeni sürümü indirildi. Evrenleriniz olduğu gibi kalır.</span>
      <button class="dugme ana" onClick={guncelle}>Güncelle</button>
      <button class="dugme" onClick={() => setSonra(true)}>Sonra</button>
      {not && <span>{not}</span>}
    </div>
  );
}

/** Windows'ta kapatılan bilgi şeridinin derlemesi (aynı oturumda o derleme için yeniden çıkmaz). */
const KAPATILAN_ANAHTAR = 'dunya.guncelleme.kapatilan';
/** Windows'ta önceki çalışmadaki kurulu derleme: büyümüşse bir kez "Güncellendi" denir. */
const ONCEKI_ANAHTAR = 'dunya.guncelleme.oncekiKurulu';

function depoOku(d: Storage | undefined, a: string): number | null {
  try { const v = d?.getItem(a); return v ? Number(v) || null : null; } catch { return null; }
}
function depoYaz(d: Storage | undefined, a: string, v: number) {
  try { d?.setItem(a, String(v)); } catch { /* depo kapalıysa yalnız bu kez gösterilir */ }
}

/** Windows (Tauri masaüstü kabuğu, Android köprüsü yok): "indi, kapatınca kurulacak" ve "Güncellendi" bilgisi. */
export function WindowsGuncellemeSeridi() {
  const windows = !!kabuk() && !kopru();
  const [durum] = useGuncellemeDurumu(windows);
  const [kapatilan, setKapatilan] = useState(() => depoOku(globalThis.sessionStorage, KAPATILAN_ANAHTAR));
  const [guncellendi, setGuncellendi] = useState<number | null>(null);
  const kurulu = durum?.kurulu ?? null;

  useEffect(() => {
    if (!windows || kurulu == null) return;
    const onceki = depoOku(globalThis.localStorage, ONCEKI_ANAHTAR);
    if (onceki != null && kurulu > onceki) setGuncellendi(kurulu);
    if (onceki !== kurulu) depoYaz(globalThis.localStorage, ONCEKI_ANAHTAR, kurulu);
  }, [windows, kurulu]);

  if (!windows) return null;
  const hazir = durum?.sonuc === 'hazir' && durum.hazir != null && durum.hazir !== kapatilan ? durum.hazir : null;
  if (hazir == null && guncellendi == null) return null;
  const kapat = () => {
    if (hazir != null) { depoYaz(globalThis.sessionStorage, KAPATILAN_ANAHTAR, hazir); setKapatilan(hazir); }
    setGuncellendi(null);
  };
  return (
    <div class="esitleme-seridi" role="status">
      <span>
        {hazir != null
          ? `Yeni sürüm (derleme ${hazir}) indi. Programı kapattığınızda kurulacak.`
          : `Program güncellendi: derleme ${guncellendi}.`}
      </span>
      <button class="dugme" onClick={kapat}>Tamam</button>
    </div>
  );
}

/** Ayarlar ("Eşitleme ve cihazlar") sayfasındaki güncelleme kartı: hem tablette hem Windows'ta görünür. */
export function GuncellemeKarti() {
  const k = kabuk();
  const [durum, setDurum] = useGuncellemeDurumu(!!k);
  const [istekSuruyor, setIstekSuruyor] = useState(false);
  const [kurNot, setKurNot] = useState<string | null>(null);
  if (!k) return null;

  const suruyor = istekSuruyor || durum?.sonuc === 'denetleniyor' || durum?.sonuc === 'indiriliyor';
  const simdiDenetle = async () => {
    setIstekSuruyor(true);
    setKurNot(null);
    try {
      const d = await k.invoke<GuncellemeDurumu>('guncelleme_denetle');
      if (d) setDurum(d);
    } catch {
      setDurum((eski) => ({
        kurulu: eski?.kurulu ?? null,
        hazir: eski?.hazir ?? null,
        sonDenetim: Date.now(),
        sonuc: 'hata',
        neden: 'Güncelleme denetlenemedi.',
      }));
    } finally {
      setIstekSuruyor(false);
    }
  };

  const tablet = !!kopru();
  const kur = () => {
    const s = kopru()?.kur();
    if (s === 'izin') setKurNot('Açılan sayfada "Bu kaynaktan izin ver"i açıp geri dönün, sonra yeniden "Güncelle"ye dokunun.');
    else if (s === 'yok') { setDurum((d) => d && { ...d, hazir: null, sonuc: d.sonuc === 'hazir' ? 'bekleniyor' : d.sonuc }); setKurNot('İndirilen kurulum dosyası bulunamadı. Yeniden denetleyin.'); }
    else setKurNot(null);
  };

  let sonucYazisi = 'Açılıştan kısa süre sonra kendiliğinden bakılacak.';
  if (durum) {
    if (durum.sonuc === 'denetleniyor') sonucYazisi = 'Yeni sürüm aranıyor…';
    else if (durum.sonuc === 'indiriliyor') sonucYazisi = durum.neden ?? 'Yeni sürüm indiriliyor…';
    else if (durum.sonuc === 'guncel') sonucYazisi = 'Program güncel.';
    else if (durum.sonuc === 'hazir' && durum.hazir != null) {
      sonucYazisi = tablet
        ? `Yeni sürüm hazır (derleme ${durum.hazir}).`
        : `Yeni sürüm hazır (derleme ${durum.hazir}); program kapandığında kendiliğinden kurulacak.`;
    } else if (durum.sonuc === 'hata') {
      sonucYazisi = durum.neden ?? 'Güncelleme denetlenemedi.';
    }
  }

  return (
    <div class="kart" style="margin-top:12px">
      <h3>Güncelleme</h3>
      <p>
        Kurulu sürüm: <strong>{durum?.kurulu != null ? `derleme ${durum.kurulu}` : 'belirtilmemiş'}</strong>
        {' · '}
        Son denetim: {durum?.sonDenetim != null ? zamanYaz(durum.sonDenetim) : 'henüz bakılmadı'}
      </p>
      <p class={durum?.sonuc === 'hata' ? 'hata' : 'soluk kucuk'} role={durum?.sonuc === 'hata' ? 'alert' : undefined}>
        {sonucYazisi}
      </p>
      {durum?.sonuc === 'hata' && durum.hazir != null && (
        <p class="soluk kucuk">Daha önce indirilen sürüm hazır (derleme {durum.hazir}).</p>
      )}
      <div class="satir">
        <button class="dugme" onClick={() => void simdiDenetle()} disabled={suruyor}>
          {suruyor ? 'Denetleniyor…' : 'Şimdi denetle'}
        </button>
        {tablet && durum?.hazir != null && (
          <button class="dugme ana" onClick={kur}>Güncelle</button>
        )}
      </div>
      {kurNot && <p class="soluk kucuk">{kurNot}</p>}
    </div>
  );
}
