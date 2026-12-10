// Ayrıntılı bölgenin ekran parçaları (§8.8): açma formu, Katmanlar listesi, haritadaki sınır çizgisi ve
// yakından bakılan bölgenin arka planda hazırlanması.
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Arazi } from '../../alan/dunya3b/arazi';
import { BOLGE_BASAMAKLARI, bolgeBoyu, bolgeOlcusu, enInceBasamak, merkezden, type Bolge, type BolgeYeri } from '../../alan/dunya3b/bolge';
import type { Sekil } from '../../alan/dunya3b/sekil';
import type { DunyaCizici } from './cizici';
import type { AraziIstegi, BolgeIstegi } from './arazi-calisani';

export type DunyaBolgesi = Bolge & { kod: string; ad: string };

/** Açılmakta olan bölge: ilk köşe ya da seçilmiş yer, ad ve ayrıntı (null: sığan en ince basamak). */
export interface BolgeTaslagi { kose: [number, number] | null; yer: BolgeYeri | null; ad: string; adim: number | null }
export const BOS_TASLAK: BolgeTaslagi = { kose: null, yer: null, ad: '', adim: null };

const basamakAdi = (m: number) => m >= 1000 ? `${(m / 1000).toLocaleString('tr-TR')} km` : `${m.toLocaleString('tr-TR')} m`;
const km = (x: number) => x.toLocaleString('tr-TR', { maximumFractionDigits: x < 10 ? 1 : 0 });

let bolgeNo = 0;

/**
 * Yakından bakılan bölgenin ızgarasını arazi çalışanından ister. Bellekte yalnız son bölge durur; arazi
 * değişince yenisi gelene kadar eskisi gösterilir.
 */
export function useBolge(calisan: Worker, istek: Omit<AraziIstegi, 'no'>, bolge: DunyaBolgesi | null) {
  const [ince, setInce] = useState<{ kod: string; anahtar: string; arazi: Arazi } | null>(null);
  const [durum, setDurum] = useState<{ oran: number } | { hata: string } | null>(null);
  const anahtar = bolge ? JSON.stringify([bolge.kod, bolge.u0, bolge.v0, bolge.u1, bolge.v1, bolge.adim, istek.dunyaId, istek.sekil, istek.uretim, istek.islemKodlari, istek.islemler]) : null;
  useEffect(() => {
    setDurum(null);
    if (!bolge || !anahtar || ince?.anahtar === anahtar) return;
    const no = ++bolgeNo, kod = bolge.kod;
    const dinle = (e: MessageEvent) => {
      if (e.data.bolgeNo !== no) return;
      if (e.data.bolge) { setInce({ kod, anahtar, arazi: e.data.bolge }); setDurum(null); }
      else setDurum(e.data.hata ? { hata: e.data.hata } : { oran: e.data.oran });
    };
    calisan.addEventListener('message', dinle);
    const { u0, v0, u1, v1, adim } = bolge;
    const m: BolgeIstegi = { ...istek, no, bolge: { u0, v0, u1, v1, adim }, bolgeKodu: kod };
    setDurum({ oran: 0 });
    calisan.postMessage(m);
    return () => calisan.removeEventListener('message', dinle);
  }, [anahtar]);
  // Ekrandaki ızgara yerinde değiştirildi: artık hiçbir anahtarın sonucu değil. Geri al eski anahtara dönerse yeniden istenir.
  const bayatla = () => { if (ince) ince.anahtar = ''; };
  return { ince: bolge && ince?.kod === bolge.kod ? ince.arazi : null, durum, bayatla };
}

/** Bölgenin kenarlarının ekrandaki parçaları; arkada kalan yerler çizilmez. */
export function sinirCizgileri(c: DunyaCizici, b: BolgeYeri): string[] {
  const N = 32;
  const kose: [number, number][] = [[b.u0, b.v0], [b.u1, b.v0], [b.u1, b.v1], [b.u0, b.v1], [b.u0, b.v0]];
  const parcalar: string[] = [];
  let cizgi: string[] = [];
  const bitir = () => { if (cizgi.length > 1) parcalar.push(cizgi.join(' ')); cizgi = []; };
  for (let k = 0; k < 4; k++) for (let i = 0; i <= N; i++) {
    const [au, av] = kose[k], [bu, bv] = kose[k + 1];
    let u = au + (bu - au) * i / N, v = av + (bv - av) * i / N;
    // Dikişin üstündeki bölge: sarılan yönde 1'i geçen değerler öbür uca döner.
    if (u > 1) u -= 1;
    if (v > 1) v -= 1;
    const p = c.ekranYeri(u, v);
    const onceki = cizgi[cizgi.length - 1]?.split(',').map(Number);
    // Düz görünüşte dikişi geçen kenar haritanın bir ucundan öbürüne çizgi çekmesin.
    if (!p.gorunur || (onceki && Math.abs(p.x - onceki[0]) > c.tuval.clientWidth)) bitir();
    if (p.gorunur) cizgi.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  bitir();
  return parcalar;
}

export function BolgeFormu({ sekil, taslak, setTaslak, merkez, ac }: {
  sekil: Sekil; taslak: BolgeTaslagi; setTaslak: (t: BolgeTaslagi) => void; merkez: () => [number, number]; ac: (b: Bolge, ad: string) => void;
}) {
  const [kenar, setKenar] = useState(100);
  const yer = taslak.yer;
  // Kayıtta bir kenar yüzeyin yarısını geçemez (`bolgeTemizle`); sessizce kırpılmasın diye seçim baştan geri çevrilir.
  const genis = !!yer && Math.max(yer.u1 - yer.u0, yer.v1 - yer.v0) > 0.5 + 1e-9;
  const bilgi = useMemo(() => {
    if (!yer) return null;
    const adim = taslak.adim ?? enInceBasamak(sekil, yer) ?? BOLGE_BASAMAKLARI[BOLGE_BASAMAKLARI.length - 1];
    return { adim, boy: bolgeBoyu(sekil, yer), sigmadi: bolgeOlcusu(sekil, { ...yer, adim })?.sigmadi !== false };
  }, [JSON.stringify([sekil, yer, taslak.adim])]);
  return (
    <form class="bolge-formu" onSubmit={(e) => { e.preventDefault(); if (yer && bilgi && !bilgi.sigmadi && !genis) ac({ ...yer, adim: bilgi.adim }, taslak.ad); }}>
      <h2>Yeni ayrıntılı bölge</h2>
      <p class="soluk kucuk">{yer ? 'Yer seçildi. Başka bir yer için haritaya yeniden tıklayın.' : taslak.kose ? 'Şimdi karşı köşeyi tıklayın.' : 'Haritada bölgenin bir köşesini, sonra karşı köşesini tıklayın. İsterseniz kenar uzunluğu da yazabilirsiniz.'}</p>
      <div class="satir">
        <label class="satir kucuk">Kenar <input class="girdi kucuk" type="number" min={1} style="width:80px" value={kenar} onInput={(e) => setKenar(Number((e.target as HTMLInputElement).value))} /> km</label>
        <button type="button" class="dugme kucuk" disabled={!(kenar > 0)} onClick={() => { const [u, v] = merkez(); setTaslak({ ...taslak, kose: null, yer: merkezden(sekil, u, v, kenar) }); }}>Görünümün ortasına kur</button>
      </div>
      {bilgi && <>
        <p class="kucuk">Yaklaşık {km(bilgi.boy.en)} × {km(bilgi.boy.boy)} km</p>
        <label class="alan"><span class="alan-adi">Ad</span><input class="girdi kucuk" lang="tr" aria-label="Ad" placeholder="Örn. Gümüş Koyu" value={taslak.ad} onInput={(e) => setTaslak({ ...taslak, ad: (e.target as HTMLInputElement).value })} /></label>
        <label class="alan"><span class="alan-adi">Ayrıntı</span><select class="girdi kucuk" aria-label="Ayrıntı" value={String(bilgi.adim)} onChange={(e) => setTaslak({ ...taslak, adim: Number((e.target as HTMLSelectElement).value) })}>
          {BOLGE_BASAMAKLARI.map((m) => <option key={m} value={String(m)}>{basamakAdi(m)}</option>)}
        </select></label>
        {genis && <p class="hata kucuk" role="alert">Bu yer yüzeyin yarısından geniş; bir bölge en çok yarısı kadar olabilir. Köşeleri birbirine daha yakın seçin.</p>}
        {bilgi.sigmadi && <p class="hata kucuk" role="alert">Bu yer seçilen ayrıntı için çok büyük. Daha küçük bir yer seçin ya da daha kaba bir ayrıntı seçin.</p>}
      </>}
      <div class="satir">
        <button class="dugme kucuk ana" disabled={!yer || !!bilgi?.sigmadi || genis}>Bölgeyi aç</button>
        {(taslak.kose || yer) && <button type="button" class="dugme kucuk sade" onClick={() => setTaslak(BOS_TASLAK)}>Vazgeç</button>}
      </div>
    </form>
  );
}

export function BolgeListesi({ bolgeler, sinirlar, setSinirlar, git, adla, kaldir }: {
  bolgeler: DunyaBolgesi[]; sinirlar: boolean; setSinirlar: (x: boolean) => void;
  git: (b: DunyaBolgesi) => void; adla: (kod: string, ad: string) => void; kaldir: (b: DunyaBolgesi) => void;
}) {
  return <>
    <h2>Ayrıntılı bölgeler</h2>
    <label class="kucuk"><input type="checkbox" checked={sinirlar} onChange={() => setSinirlar(!sinirlar)} /> Bölge sınırları</label>
    {bolgeler.length ? <ul class="isaret-listesi" aria-label="Ayrıntılı bölgeler">{bolgeler.map((b) => <li key={b.kod}>
      <input class="girdi kucuk" lang="tr" aria-label="Bölgenin adı" value={b.ad} onChange={(e) => adla(b.kod, (e.target as HTMLInputElement).value)} />
      <span class="soluk kucuk">{basamakAdi(b.adim)}</span>
      <button class="dugme sade kucuk" onClick={() => git(b)}>Git</button>
      <button class="dugme sade kucuk" onClick={() => { if (confirm(`“${b.ad}” ayrıntılı bölgesi kaldırılsın mı? Arazide yaptıklarınız silinmez; Geri al ile bölge geri gelir.`)) kaldir(b); }}>Kaldır</button>
    </li>)}</ul> : <p class="soluk kucuk">Henüz ayrıntılı bölge yok. Soldan "Ayrıntılı bölge"yi seçin.</p>}
  </>;
}
