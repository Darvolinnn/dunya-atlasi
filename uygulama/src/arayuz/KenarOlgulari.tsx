// Kenar olguları (K46, öneri 29): kayıtta kısa olgular ve çelişen yazılışlar; yazma ekranının kenarında sahnedeki
// çelişkiler. Yalnız harf eşleşmesi (K1): program anlam çıkarmaz, çelişen yazılışları yazar verir.
import { useEffect, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import type { KenarOlgusu, SahneOlgulari } from '../veri/api';

const olguYaz = (o: KenarOlgusu) => `${o.konu ? `${o.konu}: ` : ''}${o.dogru}`;

export function KenarOlgulariBolumu({ istemci, evren, kod, surum }: { istemci: Istemci; evren: string; kod: string; surum: number }) {
  const [l, setL] = useState<KenarOlgusu[] | null>(null);
  const [konu, setKonu] = useState('');
  const [dogru, setDogru] = useState('');
  const [celisen, setCelisen] = useState('');
  const [hata, setHata] = useState('');
  useEffect(() => { istemci.iste('kenarOlgulari', { evren, kod }).then(setL, () => setL([])); }, [evren, kod, surum]);
  if (!l) return null;
  const yaz = async (yeni: KenarOlgusu[]) => {
    setHata('');
    try { await istemci.iste('kenarOlgulariYaz', { evren, kod, olgular: yeni }); setL(await istemci.iste('kenarOlgulari', { evren, kod })); return true; }
    catch (e) { setHata(String((e as Error)?.message ?? e)); return false; }
  };
  const ekle = async (e: Event) => {
    e.preventDefault();
    if (!dogru.trim()) return;
    if (await yaz([...l, { konu, dogru, celisen: celisen.split(',') }])) { setKonu(''); setDogru(''); setCelisen(''); }
  };
  return (
    <details class="katlanir kenar-olgulari">
      <summary>Kenar olguları{l.length ? ` (${l.length})` : ''}</summary>
      <p class="soluk kucuk">Kısa, değişmeyen bilgiler: göz rengi, boy, doğduğu yer. Çelişen yazılışları da yazın; bu kaydın adı, konunun sözcüğü ve çelişen yazılış aynı cümlede geçerse yazarken kenarda ve metin denetiminde uyarı çıkar.</p>
      {l.length > 0 && (
        <ul class="olgu-listesi">
          {l.map((o, i) => (
            <li key={i}>
              <strong>{olguYaz(o)}</strong>
              {o.celisen.length > 0 ? <span class="soluk kucuk"> · çelişen: {o.celisen.join(', ')}</span> : <span class="soluk kucuk"> · çelişen yazılış yok, denetlenmez</span>}
              <button type="button" class="dugme sade kucuk" aria-label={`${olguYaz(o)} olgusunu sil`} onClick={() => yaz(l.filter((_, j) => j !== i))}>Sil</button>
            </li>
          ))}
        </ul>
      )}
      <form class="olgu-formu" onSubmit={ekle}>
        <input class="girdi" value={konu} maxLength={60} aria-label="Olgunun konusu" placeholder="Konu (ör. göz)" onInput={(e) => setKonu(e.currentTarget.value)} />
        <input class="girdi" value={dogru} maxLength={80} aria-label="Doğrusu" placeholder="Doğrusu (ör. yeşil)" onInput={(e) => setDogru(e.currentTarget.value)} />
        <input class="girdi genis-girdi" value={celisen} aria-label="Çelişen yazılışlar" placeholder="Çelişen yazılışlar, virgülle (ör. mavi, ela, kahverengi)" onInput={(e) => setCelisen(e.currentTarget.value)} />
        <button type="submit" class="dugme kucuk" disabled={!dogru.trim()}>Ekle</button>
      </form>
      {hata && <p class="hata kucuk" role="alert">{hata}</p>}
    </details>
  );
}

/** Yazma ekranının kenarı: sahnede anılan kayıtların olguları ve bu sahnedeki çelişkiler. */
export function SahneKenarOlgulari({ istemci, evren, sahne, surum }: { istemci: Istemci; evren: string; sahne: string; surum: number }) {
  const [v, setV] = useState<SahneOlgulari | null>(null);
  useEffect(() => {
    // Yazarken her harfte değil, durunca denetlenir.
    const t = setTimeout(() => { istemci.iste('sahneOlgulari', { evren, sahne }).then(setV, () => setV(null)); }, 600);
    return () => clearTimeout(t);
  }, [evren, sahne, surum]);
  if (!v || !v.kayitlar.length) return null;
  const kalan = v.bulgular.filter((b) => b.karar?.durum !== 'kabul');
  const kalsin = async (anahtar: string) => {
    await istemci.iste('metinBulguKarari', { evren, anahtar, durum: 'kabul', baslik: 'Kenar olgusu' });
    setV(await istemci.iste('sahneOlgulari', { evren, sahne }));
  };
  return (
    <section class="sahne-olgulari" aria-label="Kenar olguları">
      <h4 class="kucuk">Kenar olguları</h4>
      {kalan.map((b) => (
        <div key={b.anahtar} class="olgu-uyarisi" role="status">
          <p class="kucuk"><span class="soluk">{b.once}</span><mark>{b.isaretli}</mark><span class="soluk">{b.sonra}</span></p>
          <p class="kucuk">{b.mesaj} <button type="button" class="dugme sade kucuk" onClick={() => kalsin(b.anahtar!)}>Böyle kalsın</button></p>
        </div>
      ))}
      <ul class="olgu-ozeti kucuk">
        {v.kayitlar.map((k) => <li key={k.kod}><a href={`#/e/${evren}/k/${k.kod}`}>{k.ad}</a>: <span class="soluk">{k.olgular.map(olguYaz).join(' · ')}</span></li>)}
      </ul>
    </section>
  );
}
