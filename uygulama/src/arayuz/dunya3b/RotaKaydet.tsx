// 3B haritadaki yolculuktan Rota kaydı (§8.8, §4.2): iki uç seçilir; mesafe, hesaplanan süre ve varsayımlar yazılır.
import { useState } from 'preact/hooks';
import { rotaTaslagi, type YolculukSonucu } from '../../alan/dunya3b/yolculuk';
import type { Istemci } from '../../veri/istemci';
import { KayitSec } from '../KayitBolumleri';

type Uc = { kod: string; ad: string } | null;

export function RotaKaydet({ istemci, evren, sonuc, gundeSaat, basOneri, sonOneri }: {
  istemci: Istemci; evren: string; sonuc: YolculukSonucu; gundeSaat: number; basOneri: Uc; sonOneri: Uc;
}) {
  const [a, setA] = useState<Uc>(basOneri);
  const [b, setB] = useState<Uc>(sonOneri);
  const [hata, setHata] = useState<string | null>(null);
  const [kayit, setKayit] = useState<{ kod: string; ad: string } | null>(null);
  const [yaziliyor, setYaziliyor] = useState(false);
  const kaydet = async () => {
    if (!a || !b) return;
    if (a.kod === b.kod) { setHata('Rotanın iki ucu aynı yer olamaz.'); return; }
    setYaziliyor(true); setHata(null);
    try {
      const { rota, ozet } = rotaTaslagi(sonuc, gundeSaat, a.kod, b.kod);
      const ad = `${a.ad} – ${b.ad} yolu`;
      const { kod } = await istemci.iste('kayitOlustur', { evren, ad, tur: 'rota', ozet });
      await istemci.iste('rotaYaz', { evren, kod, rota });
      setKayit({ kod, ad });
    } catch (e) { setHata((e as Error).message); }
    setYaziliyor(false);
  };
  return <>
    <h2>Rota kaydı</h2>
    <div class="satir"><span class="kucuk">Çıkış</span><KayitSec istemci={istemci} evren={evren} secili={a} sec={setA} etiket="Yer seç" /></div>
    <div class="satir"><span class="kucuk">Varış</span><KayitSec istemci={istemci} evren={evren} secili={b} sec={setB} etiket="Yer seç" /></div>
    {kayit ? <p class="kucuk">Kaydedildi: <a href={`#/e/${evren}/k/${kayit.kod}`}>{kayit.ad}</a></p>
      : <button class="dugme kucuk" disabled={!a || !b || yaziliyor} onClick={kaydet}>Rota olarak kaydet</button>}
    {hata && <p class="hata kucuk" role="alert">{hata}</p>}
  </>;
}
