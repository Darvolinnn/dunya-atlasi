// Dosyaya yedek, yedekten geri yükleme ve dışarıdan içe aktarma ekranları (§10.11).
import { useEffect, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import type { DonemselYedekDurumu, DriveYedegi, GeriYuklemeSonucu, IceAktarimRaporu, YedekBilgisi, YedekDogrulamasi, YerelYedekDurumu } from '../veri/api';
import { androidYedek, kabuk, yedekKlasoruDurumu, yedekKlasoruSec, yedekKlasorunuAc, YEDEK_IZIN_YOK_ILETISI, type AndroidYedekDurumu } from '../veri/kabuk';
import { useEsitleme } from './Esitleme';
import { zamanYaz } from '../alan/islem-metni';
import { turBul } from '../alan/turler';
import { git } from './Uygulama';
import { dosyaKaydet, tabletUygulamasi } from '../veri/indir';
import { kaydedildiMetni } from './Cikti';

type IceDosya = { yol: string; metin?: string; veri?: Uint8Array; tur?: string };

const METIN = /\.(md|markdown|txt|json)$/i;
const GORSEL = /\.(jpe?g|png|webp|gif|avif)$/i;
const EN_BUYUK = 60 * 1024 * 1024;

const hataMetni = (e: unknown) => (e instanceof Error ? e.message : String(e));

// ---------- Evren ekranındaki "Yedek" sekmesi ----------
export function YedekSekmesi({ istemci, evren, surum }: { istemci: Istemci; evren: string; surum: number }) {
  const [son, setSon] = useState<number | null>(null);
  const [durum, setDurum] = useState<'bos' | 'aliniyor' | 'alindi'>('bos');
  const [kaydedilen, setKaydedilen] = useState<string | null>(null);
  const [eksikGorsel, setEksikGorsel] = useState(0);
  const [hata, setHata] = useState<string | null>(null);
  useEffect(() => { istemci.iste('sonYedek', { evren }).then(setSon); }, [evren, surum, durum]);

  const al = async () => {
    setHata(null); setDurum('aliniyor'); setEksikGorsel(0);
    try {
      const { dosyaAdi, veri, eksikGorsel } = await istemci.iste('yedekAl', { evren });
      setKaydedilen(await dosyaKaydet(dosyaAdi, veri, 'application/zip'));
      setEksikGorsel(eksikGorsel);
      setDurum('alindi');
    } catch (e) { setHata(hataMetni(e)); setDurum('bos'); }
  };

  return (
    <div class="kart" style="margin-top:12px">
      <h3>Dosyaya tam yedek</h3>
      <p>Bu evrenin bütün kayıtları, metinleri, ilişkileri ve sürüm geçmişi tek bir dosyaya yazılır; bu cihazda bulunan görseller de eklenir. Eksik görsel olursa yedek alınırken söylenir. Dosyayı istediğiniz yerde saklayın (bir bellek ya da başka bir disk).</p>
      <p class="soluk kucuk">Yedeği “Evrenler” sayfasındaki “Yedekten geri yükle” ile geri yükleyebilirsiniz; yedeğe giren her şey geri gelir. Evren bu cihazda hâlâ duruyorsa ona dokunulmaz, yedek ayrı bir evren olarak açılır.</p>
      <div class="satir" style="margin-top:8px">
        <button class="dugme ana" onClick={al} disabled={durum === 'aliniyor'}>{durum === 'aliniyor' ? 'Yedek hazırlanıyor…' : 'Yedek al'}</button>
        <span class="soluk kucuk">{son ? `Son hazırlanan yedek dosyası: ${zamanYaz(son)}` : 'Bu evrenin bu cihazdan alınmış yedeği yok.'}</span>
      </div>
      {durum === 'alindi' && kaydedilen && <p class="kucuk" role="status">Yedek dosyası hazırlandı. {kaydedildiMetni(kaydedilen)}.</p>}
      {durum === 'alindi' && !kaydedilen && <p class="kucuk" role="status">Yedek dosyası hazırlandı ve indirme başlatıldı. Dosyanın kaydedildiğini tarayıcının indirilenler klasöründen denetleyin; program bunu göremez.</p>}
      {durum === 'alindi' && eksikGorsel > 0 && (
        <p class="uyari kucuk" role="alert">Bu yedek eksik: {eksikGorsel} görsel bu cihazda olmadığı için yedeğe girmedi ve bu dosyadan geri gelmez. Kayıtlar ve metinler eksiksiz. Görsellerin bulunduğu cihazdan yeniden yedek alın.</p>
      )}
      {hata && <p class="hata" role="alert">{hata}</p>}
    </div>
  );
}

const gunMetni = (gun: string) => new Date(gun + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

/** Drive'daki dönemsel yedekler (§10.10): son yedek, liste, elle yedek, geri yükleme ve saklama süresi. */
export function DriveYedekleri({ istemci, evren, surum }: { istemci: Istemci; evren: string; surum: number }) {
  const es = useEsitleme();
  const [d, setD] = useState<DonemselYedekDurumu | null>(null);
  const [liste, setListe] = useState<DriveYedegi[] | null>(null);
  const [mesgul, setMesgul] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [sonuc, setSonuc] = useState<GeriYuklemeSonucu | null>(null);
  const [ayar, setAyar] = useState<{ gun: string; ay: string } | null>(null);
  const bagli = !!es?.durum?.bagli;

  const yukle = async () => {
    const x = await istemci.iste('donemselYedekDurumu', { evren });
    setD(x);
    if (x.bagli && x.esitlenir) istemci.iste('driveYedekleri', { evren }).then(setListe, (e) => setHata(hataMetni(e)));
  };
  useEffect(() => { void yukle(); }, [evren, surum, bagli]);

  const simdi = async () => {
    setHata(null); setMesgul('yedekleniyor');
    try { setD(await istemci.iste('drivedaYedekAl', { evren })); setListe(await istemci.iste('driveYedekleri', { evren })); }
    catch (e) { setHata(hataMetni(e)); void yukle(); }
    setMesgul(null);
  };
  const geriYukle = async (y: DriveYedegi) => {
    setHata(null); setMesgul(y.id);
    try { setSonuc(await istemci.iste('drivedanGeriYukle', { id: y.id })); }
    catch (e) { setHata(hataMetni(e)); }
    setMesgul(null);
  };
  const ayarKaydet = async () => {
    if (!ayar) return;
    setHata(null);
    // Boş bırakılan kutu 0 sayılmaz (0 ay, ay başı yedeklerinin hepsini sildirirdi); geçersiz sayı olarak reddedilir.
    const sayi = (s: string) => (s.trim() ? Number(s) : NaN);
    try { await istemci.iste('yedekAyarlari', { gunSayisi: sayi(ayar.gun), aySayisi: sayi(ayar.ay) }); setAyar(null); void yukle(); }
    catch (e) { setHata(hataMetni(e)); }
  };

  if (!d) return null;
  return (
    <div class="kart" style="margin-top:12px">
      <h3>Drive'daki yedekler</h3>
      <p class="soluk kucuk">Google Drive'ınızdaki “Dünya Atlası yedekleri” klasörüne her gün bir yedek alınır. Görseller bu klasörün içindeki “medya” klasöründe tek kopya olarak saklanır.
        Günlük yedekler {d.gunSayisi} gün, her ayın ilk yedeği {d.aySayisi} ay saklanır.</p>
      {!d.esitlenir
        ? <p class="kucuk">Bu evren Drive ile eşitlenmediği için Drive'a yedeği de alınmaz. Eşitlemeyi “Eşitleme ve cihazlar” sayfasından açabilirsiniz.</p>
        : <p class="kucuk">{d.son
            ? <>Son yedek: <strong>{zamanYaz(d.son.zaman)}</strong>{d.son.dogrulandi ? ' · geri okunup doğrulandı' : ' · doğrulanamadı'}
              {d.son.eksikGorsel ? ` · ${d.son.eksikGorsel} görsel bu cihazda olmadığı için yedekte yok` : ''}</>
            : 'Bu evrenin Drive\'da yedeği henüz yok.'}</p>}
      {d.hata && <p class="uyari kucuk">Son yedekleme denemesi başarısız oldu: {d.hata}</p>}
      {!bagli && d.esitlenir && <p class="soluk kucuk">Yedekler Google Drive'a bağlıyken alınır. Bağlı değilken alınamayan yedek, bağlandığınızda alınır.</p>}
      {bagli && d.esitlenir && (
        <div class="satir" style="margin-top:8px">
          <button class="dugme" onClick={simdi} disabled={!!mesgul}>{mesgul === 'yedekleniyor' ? 'Yedekleniyor…' : 'Şimdi Drive\'a yedekle'}</button>
        </div>
      )}
      {sonuc && (
        <div style="margin-top:12px" role="status">
          <p>{sonuc.ayri ? 'Yedek ayrı bir evren olarak açıldı. Bu evrene dokunulmadı.' : 'Evren geri yüklendi.'}</p>
          <GorselUyarisi sonuc={sonuc} nerede="yedek klasöründe" />
          <button class="dugme ana" onClick={() => git(`/e/${sonuc.kod}`)}>Evreni aç</button>
        </div>
      )}
      {bagli && liste && liste.length > 0 && (
        <ul style="margin-top:12px;list-style:none;padding:0">
          {liste.map((y) => (
            <li key={y.id} class="satir">
              <span>{gunMetni(y.gun)} <span class="soluk kucuk">{y.zaman ? saatMetni(y.zaman) : ''}</span></span>
              <span class="bosluk" />
              <button class="dugme sade" onClick={() => geriYukle(y)} disabled={!!mesgul}
                title="Bu evren değişmez, yedek ayrı bir evren olarak açılır.">{mesgul === y.id ? 'Geri yükleniyor…' : 'Ayrı evren olarak aç'}</button>
            </li>
          ))}
        </ul>
      )}
      {bagli && liste && liste.length > 0 && <YedekleriDogrula istemci={istemci} evren={evren} yer="drive" />}
      <details style="margin-top:8px">
        <summary class="kucuk">Saklama süresi</summary>
        <div class="satir" style="margin-top:8px">
          <label class="kucuk">Günlük yedekler <input type="number" min={1} max={3650} style="width:5em" value={ayar?.gun ?? d.gunSayisi}
            onInput={(e) => setAyar({ gun: (e.target as HTMLInputElement).value, ay: ayar?.ay ?? String(d.aySayisi) })} /> gün</label>
          <label class="kucuk">Ay başı yedekleri <input type="number" min={0} max={120} style="width:5em" value={ayar?.ay ?? d.aySayisi}
            onInput={(e) => setAyar({ ay: (e.target as HTMLInputElement).value, gun: ayar?.gun ?? String(d.gunSayisi) })} /> ay</label>
          <button class="dugme sade" onClick={ayarKaydet} disabled={!ayar}>Kaydet</button>
        </div>
        <p class="soluk kucuk">Süresi dolan yedekler bir sonraki yedekte klasörden kaldırılır. Bu ayar bu cihaz için geçerlidir.</p>
      </details>
      {hata && <p class="hata" role="alert">{hata}</p>}
    </div>
  );
}

const saatMetni = (t: number) => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });


/** Geri yüklemenin sonucu: gelmeyen görseller sessizce atlanmaz (§10.10). */
function GorselUyarisi({ sonuc, nerede = 'yedekte' }: { sonuc: GeriYuklemeSonucu; nerede?: string }) {
  const dallar = sonuc.gelmeyenDallar ?? [];
  if (!sonuc.eksikGorseller.length && !sonuc.bozukGorseller.length && !dallar.length) return null;
  return (
    <>
      {(sonuc.eksikGorseller.length > 0 || sonuc.bozukGorseller.length > 0) && <p class="uyari kucuk">Kayıtlar ve metinler eksiksiz geldi, ama {[
        sonuc.eksikGorseller.length ? `${sonuc.eksikGorseller.length} görsel ${nerede} bulunamadı` : '',
        sonuc.bozukGorseller.length ? `${sonuc.bozukGorseller.length} görsel bozuk olduğu için alınmadı` : '',
      ].filter(Boolean).join(', ')}. Bu görsellerin yerinde “görsel yok” görünür.</p>}
      {dallar.length > 0 && <p class="uyari kucuk">Şu deneme kopyalarındaki değişiklikler geri yüklenemedi: {dallar.join(', ')}. Bu deneme kopyaları açıldıkları andaki hâlleriyle görünür.</p>}
    </>
  );
}

/** Bu bilgisayardaki / cihazdaki günlük yedekler (K31, §10.10): Windows'ta sabit klasör, Android'de SAF klasörü. */
export function YerelYedekler({ istemci, evren, surum }: { istemci: Istemci; evren: string; surum: number }) {
  const [d, setD] = useState<YerelYedekDurumu | null>(null);
  const [androidDurum, setAndroidDurum] = useState<AndroidYedekDurumu | null>(() => yedekKlasoruDurumu());
  const [liste, setListe] = useState<DriveYedegi[] | null>(null);
  const [mesgul, setMesgul] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [sonuc, setSonuc] = useState<GeriYuklemeSonucu | null>(null);

  const yukle = async () => {
    const ad = yedekKlasoruDurumu();
    setAndroidDurum(ad);
    if (ad && ad.durum === 'hazir') {
      await istemci.iste('yerelKlasorBagla', { yer: ad.ad }).catch(() => {});
    }
    const x = await istemci.iste('yerelYedekDurumu', { evren });
    setD(x);
    if (x.var && (!ad || ad.durum === 'hazir')) {
      istemci.iste('yerelYedekleri', { evren }).then(setListe, (e) => {
        const m = hataMetni(e);
        if (ad && m === YEDEK_IZIN_YOK_ILETISI) { setAndroidDurum(yedekKlasoruDurumu()); setListe(null); return; }
        setHata(m);
      });
    } else {
      setListe(null);
    }
  };
  useEffect(() => { void yukle(); }, [evren, surum]);

  const simdi = async () => {
    setHata(null); setMesgul('yedekleniyor');
    try { setD(await istemci.iste('yerelYedekAl', { evren })); setListe(await istemci.iste('yerelYedekleri', { evren })); }
    catch (e) {
      const m = hataMetni(e);
      if (androidYedek() && m === YEDEK_IZIN_YOK_ILETISI) { setAndroidDurum(yedekKlasoruDurumu()); setListe(null); }
      else setHata(m);
      void yukle();
    }
    setMesgul(null);
  };
  const ac = async (acik: boolean) => {
    setHata(null);
    try { setD(await istemci.iste('yerelYedekAyari', { evren, acik })); } catch (e) { setHata(hataMetni(e)); }
  };
  const klasor = async () => {
    setHata(null);
    try { await yedekKlasorunuAc(); } catch (e) { setHata(hataMetni(e)); }
  };
  const klasorSec = async () => {
    setHata(null); setMesgul('seciliyor');
    try {
      const r = await yedekKlasoruSec();
      if ('durum' in r && r.durum === 'hazir') {
        await istemci.iste('yerelKlasorBagla', { yer: r.ad });
        await yukle();
      }
    } catch (e) { setHata(hataMetni(e)); }
    setMesgul(null);
  };
  const geriYukle = async (y: DriveYedegi) => {
    setHata(null); setMesgul(y.id);
    try { setSonuc(await istemci.iste('yereldenGeriYukle', { id: y.id })); }
    catch (e) {
      const m = hataMetni(e);
      if (androidYedek() && m === YEDEK_IZIN_YOK_ILETISI) { setAndroidDurum(yedekKlasoruDurumu()); setListe(null); }
      else setHata(m);
    }
    setMesgul(null);
  };

  // Android SAF: 3 durumlu kart (klasör seçilmemiş / seçili / erişim yok).
  if (androidDurum) {
    if (androidDurum.durum === 'secilmedi') {
      return (
        <div class="kart" style="margin-top:12px">
          <h3>Bu cihazdaki yedekler</h3>
          <p class="soluk kucuk">Program her gün seçtiğiniz klasöre bu evrenin yedeğini alır; internet gerekmez. Görseller o klasörün içindeki “medya” klasöründe tek kopya olarak saklanır. Uygulama silinse bile seçtiğiniz klasördeki yedekleriniz cihazda kalır.</p>
          <p class="soluk kucuk">Günlük yedeklerin kaydedileceği klasör henüz seçilmedi. Önerilen yer: <strong>Belgeler › Dünya Atlası yedekleri</strong>.</p>
          <div class="satir" style="margin-top:8px">
            <button class="dugme ana" onClick={klasorSec} disabled={!!mesgul}>{mesgul === 'seciliyor' ? 'Klasör seçiliyor…' : 'Yedek klasörü seç'}</button>
          </div>
          {hata && <p class="hata" role="alert">{hata}</p>}
        </div>
      );
    }
    if (androidDurum.durum === 'izin_yok') {
      return (
        <div class="kart" style="margin-top:12px">
          <h3>Bu cihazdaki yedekler</h3>
          <p class="soluk kucuk">Program her gün seçtiğiniz klasöre bu evrenin tam yedeğini alır; internet gerekmez.</p>
          <div class="uyari kucuk" role="alert" style="margin:8px 0">
            <p style="margin:0 0 4px"><strong>Yedek klasörüne erişim yok — yeniden seçin.</strong></p>
            <p style="margin:0">Önceki klasör izni kalkmış olabilir (örneğin uygulama kaldırılıp yeniden kurulduysa ya da klasör taşındıysa). Aynı klasörü yeniden seçtiğinizde eski yedekleriniz ve görselleriniz olduğu gibi görünür; hiçbir veri silinmez.</p>
          </div>
          {(androidDurum.sonAd || d?.son) && (
            <p class="soluk kucuk">
              {androidDurum.sonAd && <>Son bilinen klasör: <strong>{androidDurum.sonAd}</strong></>}
              {androidDurum.sonAd && d?.son && ' · '}
              {d?.son && <>Son yedek: <strong>{zamanYaz(d.son.zaman)}</strong></>}
            </p>
          )}
          <div class="satir" style="margin-top:8px">
            <button class="dugme ana" onClick={klasorSec} disabled={!!mesgul}>{mesgul === 'seciliyor' ? 'Klasör seçiliyor…' : 'Yedek klasörünü yeniden seç'}</button>
            <button class="dugme" disabled>Şimdi yedekle</button>
          </div>
          {hata && <p class="hata" role="alert">{hata}</p>}
        </div>
      );
    }
    if (!d) return null;
    return (
      <div class="kart" style="margin-top:12px">
        <h3>Bu cihazdaki yedekler</h3>
        <p class="soluk kucuk">Program her gün seçtiğiniz klasöre bu evrenin tam yedeğini alır; internet gerekmez. Görseller “medya” alt klasöründe tek kopya olarak saklanır. Günlük yedekler {d.gunSayisi} gün, her ayın ilk yedeği {d.aySayisi} ay saklanır.</p>
        <p class="kucuk" style="margin:8px 0"><span class="cip">Klasör: <strong>{androidDurum.ad}</strong></span></p>
        <label class="kucuk" style="display:flex;gap:8px;align-items:center">
          <input type="checkbox" checked={d.acik} onChange={(e) => void ac((e.target as HTMLInputElement).checked)} /> Her gün kendiliğinden yedek al
        </label>
        <p class="kucuk">{d.son
          ? <>Son yedek: <strong>{zamanYaz(d.son.zaman)}</strong>{d.son.dogrulandi ? ' · geri okunup doğrulandı' : ' · doğrulanamadı'}
            {d.son.eksikGorsel ? ` · ${d.son.eksikGorsel} görsel bu cihazda olmadığı için yedekte yok` : ''}</>
          : 'Bu evrenin bu cihazda günlük yedeği henüz yok.'}</p>
        {!d.acik && <p class="soluk kucuk">Bu evren için günlük yedek kapalı. Elle yedek yine alınabilir.</p>}
        {d.hata && d.hata !== YEDEK_IZIN_YOK_ILETISI && <p class="uyari kucuk">Son yedekleme denemesi başarısız oldu: {d.hata}</p>}
        <div class="satir" style="margin-top:8px">
          <button class="dugme" onClick={simdi} disabled={!!mesgul}>{mesgul === 'yedekleniyor' ? 'Yedekleniyor…' : 'Şimdi yedekle'}</button>
          <button class="dugme sade" onClick={klasorSec} disabled={!!mesgul}>Klasörü değiştir</button>
        </div>
        {sonuc && (
          <div style="margin-top:12px" role="status">
            <p>{sonuc.ayri ? 'Yedek ayrı bir evren olarak açıldı. Bu evrene dokunulmadı.' : 'Evren geri yüklendi.'}</p>
            <GorselUyarisi sonuc={sonuc} nerede="yedek klasöründe" />
            <button class="dugme ana" onClick={() => git(`/e/${sonuc.kod}`)}>Evreni aç</button>
          </div>
        )}
        {liste && liste.length > 0 && (
          <ul style="margin-top:12px;list-style:none;padding:0">
            {liste.map((y) => (
              <li key={y.id} class="satir">
                <span>{gunMetni(y.gun)} <span class="soluk kucuk">{y.zaman ? saatMetni(y.zaman) : ''}</span></span>
                <span class="bosluk" />
                <button class="dugme sade" onClick={() => geriYukle(y)} disabled={!!mesgul}
                  title="Bu evren değişmez, yedek ayrı bir evren olarak açılır.">{mesgul === y.id ? 'Geri yükleniyor…' : 'Ayrı evren olarak aç'}</button>
              </li>
            ))}
          </ul>
        )}
        {liste && liste.length > 0 && <YedekleriDogrula istemci={istemci} evren={evren} yer="yerel" />}
        {hata && <p class="hata" role="alert">{hata}</p>}
      </div>
    );
  }

  if (!d?.var) return null;
  const tablet = tabletUygulamasi();
  return (
    <div class="kart" style="margin-top:12px">
      <h3>{tablet ? 'Bu tabletteki yedekler' : 'Bu bilgisayardaki yedekler'}</h3>
      {tablet
        ? <p class="soluk kucuk">Program her gün bu tablette, uygulamanın kendi klasörüne bu evrenin tam yedeğini alır; internet gerekmez.
          Günlük yedekler {d.gunSayisi} gün, her ayın ilk yedeği {d.aySayisi} ay saklanır. Uygulama tabletten kaldırılırsa bu yedekler de silinir;
          kalıcı bir kopya için yukarıdaki “Yedek al”ı kullanın.</p>
        : <p class="soluk kucuk">Program her gün bu bilgisayarın Belgeler klasöründeki “Dünya Atlası yedekleri” klasörüne bu evrenin tam yedeğini alır; internet gerekmez.
          Görseller bu klasörün içindeki “medya” klasöründe tek kopya olarak saklanır. Günlük yedekler {d.gunSayisi} gün, her ayın ilk yedeği {d.aySayisi} ay saklanır.</p>}
      <label class="kucuk" style="display:flex;gap:8px;align-items:center">
        <input type="checkbox" checked={d.acik} onChange={(e) => void ac((e.target as HTMLInputElement).checked)} /> Her gün kendiliğinden yedek al
      </label>
      <p class="kucuk">{d.son
        ? <>Son yedek: <strong>{zamanYaz(d.son.zaman)}</strong>{d.son.dogrulandi ? ' · geri okunup doğrulandı' : ' · doğrulanamadı'}
          {d.son.eksikGorsel ? ` · ${d.son.eksikGorsel} görsel bu cihazda olmadığı için yedekte yok` : ''}</>
        : `Bu evrenin bu ${tablet ? 'tablette' : 'bilgisayarda'} günlük yedeği henüz yok.`}</p>
      {!d.acik && <p class="soluk kucuk">Bu evren için günlük yedek kapalı. Elle yedek yine alınabilir.</p>}
      {d.hata && <p class="uyari kucuk">Son yedekleme denemesi başarısız oldu: {d.hata}</p>}
      <div class="satir" style="margin-top:8px">
        <button class="dugme" onClick={simdi} disabled={!!mesgul}>{mesgul === 'yedekleniyor' ? 'Yedekleniyor…' : 'Şimdi yedekle'}</button>
        {!tablet && <button class="dugme sade" onClick={klasor} title={d.yer ?? undefined}>Klasörü aç</button>}
      </div>
      {sonuc && (
        <div style="margin-top:12px" role="status">
          <p>{sonuc.ayri ? 'Yedek ayrı bir evren olarak açıldı. Bu evrene dokunulmadı.' : 'Evren geri yüklendi.'}</p>
          <GorselUyarisi sonuc={sonuc} nerede="yedek klasöründe" />
          <button class="dugme ana" onClick={() => git(`/e/${sonuc.kod}`)}>Evreni aç</button>
        </div>
      )}
      {liste && liste.length > 0 && (
        <ul style="margin-top:12px;list-style:none;padding:0">
          {liste.map((y) => (
            <li key={y.id} class="satir">
              <span>{gunMetni(y.gun)} <span class="soluk kucuk">{y.zaman ? saatMetni(y.zaman) : ''}</span></span>
              <span class="bosluk" />
              <button class="dugme sade" onClick={() => geriYukle(y)} disabled={!!mesgul}
                title="Bu evren değişmez, yedek ayrı bir evren olarak açılır.">{mesgul === y.id ? 'Geri yükleniyor…' : 'Ayrı evren olarak aç'}</button>
            </li>
          ))}
        </ul>
      )}
      {liste && liste.length > 0 && <YedekleriDogrula istemci={istemci} evren={evren} yer="yerel" />}
      {hata && <p class="hata" role="alert">{hata}</p>}
    </div>
  );
}

/** K38: bütün yedekleri açıp okur, görsellerin içeriğini denetler; hiçbir şeyi değiştirmez. */
function YedekleriDogrula({ istemci, evren, yer }: { istemci: Istemci; evren: string; yer: 'yerel' | 'drive' }) {
  const [sonuc, setSonuc] = useState<YedekDogrulamasi | null>(null);
  const [suruyor, setSuruyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  useEffect(() => { setSonuc(null); setHata(null); }, [evren]);
  const dogrula = async () => {
    setSuruyor(true); setHata(null); setSonuc(null);
    try { setSonuc(await istemci.iste('yedekleriDogrula', { evren, yer })); } catch (e) { setHata(hataMetni(e)); }
    setSuruyor(false);
  };
  const bozukYedek = sonuc?.yedekler.filter((y) => !y.saglam) ?? [];
  return (
    <div style="margin-top:8px">
      <button class="dugme sade" onClick={dogrula} disabled={suruyor}
        title="Her yedek açılıp baştan sona okunur ve görsellerin bozulmadığı denetlenir. Hiçbir şey değişmez.">{suruyor ? 'Doğrulanıyor…' : 'Bütün yedekleri doğrula'}</button>
      {sonuc && (
        <div role="status" class="kucuk" style="margin-top:6px">
          <p>{bozukYedek.length ? `${sonuc.yedekler.length} yedekten ${bozukYedek.length} tanesi okunamadı.` : `${sonuc.yedekler.length} yedeğin hepsi baştan sona okundu, sağlam.`}
            {' '}{sonuc.gorseller.bozuk.length ? `${sonuc.gorseller.denetlenen} görselden ${sonuc.gorseller.bozuk.length} tanesi bozuk.` : sonuc.gorseller.denetlenen ? `${sonuc.gorseller.denetlenen} görselin hepsi sağlam.` : ''}</p>
          {bozukYedek.length > 0 && <ul class="uyari">{bozukYedek.map((y) => <li key={y.id}>{gunMetni(y.gun)}: {y.ileti}</li>)}</ul>}
          {sonuc.gorseller.bozuk.length > 0 && <p class="uyari">Bozuk görseller geri yüklemede kullanılmaz; o görsel geri yüklemede eksik olarak bildirilir.</p>}
        </div>
      )}
      {hata && <p class="hata" role="alert">{hata}</p>}
    </div>
  );
}

/** Android dosya seçicisi .zip dosyalarını x-zip-compressed ya da octet-stream diye verebilir; hiçbiri soluk kalmasın. */
export const YEDEK_DOSYA_TURLERI = '.zip,application/zip,application/x-zip-compressed,application/octet-stream';

// ---------- Evrenler ekranı: yedekten geri yükleme ----------
export function YedektenGeriYukle({ istemci, kapat, yenile }: { istemci: Istemci; kapat: () => void; yenile: () => void }) {
  const [veri, setVeri] = useState<Blob | null>(null);
  const [bilgi, setBilgi] = useState<YedekBilgisi | null>(null);
  const [sonuc, setSonuc] = useState<GeriYuklemeSonucu | null>(null);
  const [mesgul, setMesgul] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  const sec = async (e: Event) => {
    const girdi = e.target as HTMLInputElement;
    const f = girdi.files?.[0];
    girdi.value = '';
    setHata(null); setBilgi(null); setSonuc(null); setVeri(null);
    if (!f) return;
    setMesgul(true);
    try {
      // Dosyanın kendisi verilir: içi istendikçe okunur, çok büyük yedek de belleğe tek seferde alınmaz.
      setBilgi(await istemci.iste('yedekIncele', { veri: f }));
      setVeri(f);
    } catch (err) { setHata(hataMetni(err)); }
    setMesgul(false);
  };

  const yukle = async () => {
    if (!veri) return;
    setMesgul(true); setHata(null);
    try { const r = await istemci.iste('yedektenYukle', { veri }); setSonuc(r); yenile(); }
    catch (err) { setHata(hataMetni(err)); }
    setMesgul(false);
  };

  const yerineKoy = async () => {
    if (!sonuc || !bilgi?.mevcut) return;
    try { await istemci.iste('evrenYerineKoy', { kopya: sonuc.kod, asil: bilgi.mevcut.kod }); yenile(); git(`/e/${sonuc.kod}`); }
    catch (err) { setHata(hataMetni(err)); }
  };

  return (
    <div class="kart" style="margin-top:16px">
      <div class="satir"><h3>Yedekten geri yükle</h3><span class="bosluk" /><button class="dugme sade" onClick={kapat}>Kapat</button></div>
      {!sonuc && (
        <>
          <p class="soluk kucuk">“Yedek al” ile indirdiğiniz dosyayı seçin. Önce içinde ne olduğu gösterilir, siz onaylamadan hiçbir şey yazılmaz.</p>
          <label class="dugme">Yedek dosyasını seç<input type="file" accept={YEDEK_DOSYA_TURLERI} style="display:none" onChange={sec} /></label>
          {kabuk() && !tabletUygulamasi() && (
            <div style="margin-top:10px">
              <p class="soluk kucuk">Bu bilgisayarın günlük yedekleri Belgeler › Dünya Atlası yedekleri klasöründedir. Oradaki bir dosyayı seçerseniz görseller de o klasörden alınır.</p>
              <button class="dugme sade" onClick={() => yedekKlasorunuAc().catch((e) => setHata(hataMetni(e)))}>Klasörü aç</button>
            </div>
          )}
        </>
      )}
      {mesgul && <p class="soluk" role="status">Okunuyor…</p>}
      {bilgi && !sonuc && (
        <div style="margin-top:12px">
          <p><strong>{bilgi.evrenAdi}</strong></p>
          <p class="kucuk">Yedeğin alındığı an: {zamanYaz(bilgi.tarih)}<br />
            {bilgi.kayitSayisi} kayıt · {bilgi.islemSayisi} değişiklik · {bilgi.medyaSayisi} görsel</p>
          {bilgi.eksikMedya > 0 && <p class="uyari kucuk">Bu yedekte {bilgi.eksikMedya} görsel eksik; bu görseller geri gelmeyecek. Kayıtlar ve metinler yine geri yüklenebilir.</p>}
          {bilgi.denemeKopyalariEksik && <p class="uyari kucuk">Bu yedek programın eski bir sürümüyle alınmış. Deneme kopyalarında yaptığınız değişiklikler içinde yok; deneme kopyaları açıldıkları andaki hâlleriyle gelir. Ana evrenin kayıtları ve metinleri eksiksiz geri yüklenir.</p>}
          {bilgi.mevcut
            ? <p class="uyari kucuk">Bu evren bu cihazda zaten var (“{bilgi.mevcut.ad}”). Var olan evren değişmez, yedek <strong>ayrı bir evren</strong> olarak açılır. İnceledikten sonra isterseniz asıl evrenin yerine koyabilirsiniz.</p>
            : <p class="kucuk">Bu evren bu cihazda yok, olduğu gibi geri yüklenecek.</p>}
          <button class="dugme ana" onClick={yukle} disabled={mesgul}>Geri yükle</button>
        </div>
      )}
      {sonuc && (
        <div style="margin-top:12px" role="status">
          <p>{sonuc.ayri ? 'Yedek ayrı bir evren olarak açıldı. Asıl evrene dokunulmadı.' : 'Evren geri yüklendi.'}</p>
          <GorselUyarisi sonuc={sonuc} />
          <div class="satir">
            <button class="dugme ana" onClick={() => git(`/e/${sonuc.kod}`)}>Evreni aç</button>
            {sonuc.ayri && bilgi?.mevcut && (
              <button class="dugme" onClick={yerineKoy} title="Hiçbir şey silinmez; asıl evren “eski” adıyla kalır.">Asıl evrenin yerine koy</button>
            )}
          </div>
          {sonuc.ayri && <p class="soluk kucuk">“Asıl evrenin yerine koy” hiçbir şeyi silmez. Yedekten gelen evren asıl adı alır, şimdiki evren “eski” adıyla listede kalır.</p>}
        </div>
      )}
      {hata && <p class="hata" role="alert">{hata}</p>}
    </div>
  );
}

// ---------- Evrenler ekranı: Markdown ya da prototip verisini içe aktarma ----------
export function IceAktar({ istemci, kapat, yenile }: { istemci: Istemci; kapat: () => void; yenile: () => void }) {
  const [dosyalar, setDosyalar] = useState<IceDosya[] | null>(null);
  const [rapor, setRapor] = useState<IceAktarimRaporu | null>(null);
  const [evrenAdi, setEvrenAdi] = useState('');
  const [sonuc, setSonuc] = useState<{ kod: string; gorselHatalari: string[] } | null>(null);
  const [mesgul, setMesgul] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(null);

  const sec = async (e: Event) => {
    const liste = [...((e.target as HTMLInputElement).files ?? [])];
    (e.target as HTMLInputElement).value = '';
    if (!liste.length) return;
    setHata(null); setRapor(null); setSonuc(null);
    setMesgul('Dosyalar okunuyor…');
    try {
      const okunan: IceDosya[] = [];
      for (const f of liste) {
        const yol = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
        if (/(^|\/)\./.test(yol)) continue; // gizli dosya ve klasörler
        if (METIN.test(yol) && f.size < EN_BUYUK) okunan.push({ yol, metin: await f.text() });
        else if (GORSEL.test(yol) && f.size < EN_BUYUK) okunan.push({ yol, veri: new Uint8Array(await f.arrayBuffer()), tur: f.type });
        else okunan.push({ yol });
      }
      const r = await istemci.iste('iceAktarIncele', { dosyalar: okunan });
      setDosyalar(okunan); setRapor(r);
      const ust = okunan[0]?.yol.includes('/') ? okunan[0].yol.split('/')[0] : '';
      setEvrenAdi((a) => a || ust || 'İçe alınan evren');
    } catch (err) { setHata(hataMetni(err)); }
    setMesgul(null);
  };

  const aktar = async (e: Event) => {
    e.preventDefault();
    if (!dosyalar) return;
    setMesgul('İçe aktarılıyor…'); setHata(null);
    try {
      const r = await istemci.iste('iceAktar', { dosyalar, evrenAdi });
      setSonuc({ kod: r.kod, gorselHatalari: r.gorselHatalari }); yenile();
    } catch (err) { setHata(hataMetni(err)); }
    setMesgul(null);
  };

  return (
    <div class="kart" style="margin-top:16px">
      <div class="satir"><h3>Dışarıdan içe aktar</h3><span class="bosluk" /><button class="dugme sade" onClick={kapat}>Kapat</button></div>
      {!sonuc && (
        <>
          <p class="soluk kucuk">Markdown notlarını (.md, .txt, örneğin bir Obsidian klasörü) ya da programın eski deneme hâlinden dışa aktarılan .json dosyasını seçin. Görselleri de seçebilirsiniz. İçe alınanlar <strong>yeni ve ayrı bir evrene</strong> yazılır, var olan evrenler değişmez.</p>
          <div class="satir">
            <label class="dugme">Dosyaları seç<input type="file" multiple accept=".md,.markdown,.txt,.json,image/*" style="display:none" onChange={sec} /></label>
            <label class="dugme">Klasör seç<input type="file" {...{ webkitdirectory: '' }} multiple style="display:none" onChange={sec} /></label>
          </div>
        </>
      )}
      {mesgul && <p class="soluk" role="status">{mesgul}</p>}
      {rapor && <RaporGorunumu rapor={rapor} />}
      {rapor && !sonuc && rapor.kayitSayisi > 0 && (
        <form class="satir" style="margin-top:12px" onSubmit={aktar}>
          <label for="ice-evren-adi" class="soluk">Yeni evrenin adı</label>
          <input id="ice-evren-adi" class="girdi" style="flex:1;min-width:200px" value={evrenAdi} onInput={(e) => setEvrenAdi((e.target as HTMLInputElement).value)} />
          <button class="dugme ana" type="submit" disabled={!evrenAdi.trim() || !!mesgul}>İçe aktar</button>
        </form>
      )}
      {sonuc && (
        <div style="margin-top:12px" role="status">
          <p>İçe aktarım bitti.</p>
          {sonuc.gorselHatalari.length > 0 && (
            <details><summary class="kucuk">{sonuc.gorselHatalari.length} görsel eklenemedi</summary>
              <ul class="kucuk">{sonuc.gorselHatalari.map((h) => <li>{h}</li>)}</ul></details>
          )}
          <button class="dugme ana" onClick={() => git(`/e/${sonuc.kod}`)}>Evreni aç</button>
        </div>
      )}
      {hata && <p class="hata" role="alert">{hata}</p>}
    </div>
  );
}

function RaporGorunumu({ rapor }: { rapor: IceAktarimRaporu }) {
  const ayrinti = (baslik: string, liste: string[]) => liste.length > 0 && (
    <details><summary class="kucuk">{baslik} ({liste.length})</summary>
      <ul class="kucuk">{liste.slice(0, 200).map((x) => <li>{x}</li>)}{liste.length > 200 && <li>… ve {liste.length - 200} tane daha</li>}</ul></details>
  );
  if (!rapor.kayitSayisi) {
    return <div style="margin-top:12px"><p>İçe alınacak kayıt bulunamadı.</p>{ayrinti('Okunamayan dosyalar', rapor.okunamayan)}</div>;
  }
  return (
    <div style="margin-top:12px">
      <p><strong>{rapor.kayitSayisi} kayıt</strong> bulundu · {rapor.baglantiSayisi} bağlantı · {rapor.gorselSayisi} görsel</p>
      <p class="kucuk">{rapor.turler.map(([t, n]) => `${turBul(t).ad}: ${n}`).join(' · ')}</p>
      {rapor.bahsedilenler.length > 0 && <p class="kucuk">Bağlantı verilmiş ama dosyası olmayan {rapor.bahsedilenler.length} ad <strong>fikir</strong> olarak oluşturulacak.</p>}
      {ayrinti('Fikir olarak oluşturulacak adlar', rapor.bahsedilenler)}
      {ayrinti('Aynı adlı kayıtlar (ikisi de alınır, bağlantılar ilkine gider)', rapor.tekrarAdlar)}
      {ayrinti('Tanınmayan türler (etiket olarak saklanacak)', rapor.taninmayanTurler)}
      {ayrinti('Tanınmayan alanlar (metnin sonuna yazılacak)', rapor.digerAlanlar)}
      {ayrinti('Düz metne dönüşecek biçimlendirmeler', rapor.kayiplar)}
      {ayrinti('Bulunamayan görseller', rapor.eksikGorseller)}
      {ayrinti('Okunamayan dosyalar', rapor.okunamayan)}
    </div>
  );
}
