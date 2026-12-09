// Eserin ya da bölümün kesintisiz okunuşu (K39, öneri 1): sahneler okuma sırasıyla art arda, salt okunur. Bir
// paragrafa çift tıklamak (ya da sahne başlığına tıklamak) o sahneyi yazma ekranında açar. Windows'ta metin
// bilgisayarın Türkçe sesiyle dinlenebilir (K45, SesliOkuma).
import { bolumEtiketi } from '../veri/api';
import type { Istemci } from '../veri/istemci';
import type { OkumaParcasi } from '../veri/api';
import { MetinGorunumu } from './MetinEditoru';
import { git } from './Uygulama';
import { useEffect, useRef, useState } from 'preact/hooks';
import { SesliOkuma, sesliOkumaVarMi } from './SesliOkuma';
import { BaglamMenusu } from './BaglamMenusu';
import { useUzunBasma } from './uzun-basma';

export function KesintisizOkuma({ istemci, evren, kapsam }: { istemci: Istemci; evren: string; kapsam: string }) {
  const [l, setL] = useState<OkumaParcasi[] | null>(null);
  const [hata, setHata] = useState('');
  const [menu, setMenu] = useState<{ kod: string; ad: string; konum: { x: number; y: number } } | null>(null);
  const kap = useRef<HTMLDivElement>(null);
  useEffect(() => { istemci.iste('okumaMetni', { evren, kapsam }).then(setL, (x) => setHata((x as Error).message)); }, [evren, kapsam]);
  const ac = (kod: string) => git(`/e/${evren}/yaz/${kod}`);
  const uzun = useUzunBasma((konum, e) => {
    const bolum = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-sahne-kod]');
    const kod = bolum?.dataset.sahneKod;
    const ad = bolum?.dataset.sahneAd ?? 'Sahne';
    if (kod) setMenu({ kod, ad, konum });
  });
  if (hata) return <p class="hata kucuk">{hata}</p>;
  if (!l) return <p class="soluk kucuk">Açılıyor…</p>;
  if (!l.length) return <p class="soluk">Henüz sahne yok.</p>;
  return (
    <div class="kesintisiz-okuma" ref={kap}>
      <p class="soluk kucuk">Okuma sırasıyla bütün sahneler. Bir paragrafa çift tıklayınca (dokunmatikte uzun basınca) o sahne yazma ekranında açılır.</p>
      {sesliOkumaVarMi() && <SesliOkuma kap={kap} />}
      {l.map((x, i) => (
        <section key={x.sahne.kod} class="okuma-sahnesi" data-sahne-kod={x.sahne.kod} data-sahne-ad={x.sahne.ad}
          onDblClick={() => ac(x.sahne.kod)}
          onPointerDown={uzun.onPointerDown} onPointerMove={uzun.onPointerMove} onPointerUp={uzun.onPointerUp} onPointerCancel={uzun.onPointerCancel} onClick={uzun.onClick}>
          {x.bolum && x.bolum.kod !== l[i - 1]?.bolum?.kod && <h3 class="okuma-bolumu">{bolumEtiketi(x.bolum)}: {x.bolum.ad}</h3>}
          <div class="okuma-sahne-basi"><a href={`#/e/${evren}/yaz/${x.sahne.kod}`}>{x.sahne.ad}</a></div>
          {x.spans.length ? <MetinGorunumu spans={x.spans} /> : <p class="soluk kucuk">Bu sahne henüz yazılmadı.</p>}
        </section>
      ))}
      {menu && (
        <BaglamMenusu baslik={menu.ad} konum={menu.konum} kapat={() => setMenu(null)} ogeler={[
          { ad: 'Sahneyi yazma ekranında aç', yap: () => ac(menu.kod) },
        ]} />
      )}
    </div>
  );
}
