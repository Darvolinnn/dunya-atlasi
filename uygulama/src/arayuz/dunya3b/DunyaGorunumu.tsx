// Kayıtlı 3B dünya haritası (§8.8): harita isteğinden ekranın verisini kurar, ekranın her değişikliğini tek bir
// kayıtlı değişiklik olarak yazar. Arazi, ayar ve işlemlerden her cihazda yeniden kurulur.
import { useMemo, useState } from 'preact/hooks';
import type { Istemci } from '../../veri/istemci';
import type { HaritaAyrintisi } from '../../veri/api';
import { Dunya3BEkrani, type DunyaEylemleri, type DunyaHaritasi } from './Dunya3B';

export function DunyaGorunumu({ istemci, evren, h }: { istemci: Istemci; evren: string; h: HaritaAyrintisi }) {
  const [hata, setHata] = useState<string | null>(null);
  const w = h.dunya!;
  const islemAnahtari = w.islemler.map((x) => x.kod).join();
  const islemler = useMemo(() => w.islemler.map((x) => x.islem), [islemAnahtari]);
  const d: DunyaHaritasi = {
    ad: h.ad, sekil: w.sekil, uretim: w.uretim, bicim: w.bicim, islemler,
    isaretler: h.isaretler.filter((i) => i.konum.x !== null && i.konum.y !== null)
      .map((i) => ({ kod: i.kod, ad: i.kayit.ad, tur: i.kayit.tur, u: i.konum.x!, v: i.konum.y!, kesinlik: i.konum.kesinlik === 'yaklasik' ? 'yaklasik' : 'kesin' })),
    yazilar: w.yazilar,
  };
  const yap = (p: Promise<unknown>) => { p.then(() => setHata(null), (e) => setHata((e as Error).message)); };
  const eylem: DunyaEylemleri = {
    ad: (ad) => yap(istemci.iste('haritaDegistir', { evren, kod: h.kod, alan: 'ad', deger: ad })),
    ayar: (a) => yap(istemci.iste('dunyaYaz', { evren, kod: h.kod, ...a })),
    islem: (islem) => yap(istemci.iste('dunyaIslemi', { evren, harita: h.kod, islem })),
    geriAl: () => yap(istemci.iste('dunyaIslemiSil', { evren, harita: h.kod })),
    yazi: (kod, deger) => yap(istemci.iste('dunyaYazisiYaz', { evren, harita: h.kod, kod, deger })),
  };
  return <>
    {hata && <p class="hata kucuk" role="alert">{hata}</p>}
    <Dunya3BEkrani d={d} eylem={eylem} />
  </>;
}
