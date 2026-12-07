// Cihaz denemesi (yalnız deneme sayfası; programa girmez): gerçek 3B harita en yüksek kalitede, kare hızıyla.
import { render } from 'preact';
import { useState } from 'preact/hooks';
import '@fontsource-variable/literata';
import '@fontsource-variable/source-sans-3';
import './arayuz/stil.css';
import { Dunya3BEkrani, type DunyaEylemleri, type DunyaHaritasi } from './arayuz/dunya3b/Dunya3B';

try { if (!localStorage.getItem('dunya3b-deneme')) { localStorage.setItem('dunya3b-kalite', 'en-yuksek'); localStorage.setItem('dunya3b-deneme', '1'); } } catch { /* yok */ }
const d0: DunyaHaritasi = {
  ad: 'Velkar (deneme)', sekil: { tur: 'basik', yaricap: 6371, basiklik: 0.0034 }, uretim: { tohum: 7, karaOrani: 0.32, daglik: 0.6 },
  islemler: [{ tur: 'nehir', kaynak: { u: 0.56, v: 0.37, halic: true } }], isaretler: [], yazilar: [], bicim: 'dogal',
};
function Deneme() {
  const [d, setD] = useState(d0);
  const eylem: DunyaEylemleri = {
    ad: (ad) => setD((x) => ({ ...x, ad })),
    ayar: (a) => setD((x) => ({ ...x, ...a })),
    islem: (i) => setD((x) => ({ ...x, islemler: [...x.islemler, i] })),
    geriAl: () => setD((x) => ({ ...x, islemler: x.islemler.slice(0, -1) })),
    yazi: (kod, deger) => setD((x) => ({ ...x, yazilar: deger ? [...x.yazilar.filter((y) => y.kod !== kod), { kod: kod ?? String(Math.random()), ...deger }] : x.yazilar.filter((y) => y.kod !== kod) })),
  };
  return <div style="padding:12px 14px"><Dunya3BEkrani d={d} eylem={eylem} ilkKamera={{ olcum: true, cekmece: 'katmanlar', u: 0.55, v: 0.4, uzaklik: 1400, yon: 20, egim: 50 }} /></div>;
}
render(<Deneme />, document.getElementById('uygulama')!);
