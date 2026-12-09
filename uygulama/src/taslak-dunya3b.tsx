// Görünüş taslağı (yalnız geliştirme sunucusunda; programa girmez). Adres: /taslak/dunya3b.html#<sahne>
import { render } from 'preact';
import { useState } from 'preact/hooks';
import '@fontsource-variable/literata';
import '@fontsource-variable/literata/wght-italic.css';
import '@fontsource-variable/source-sans-3';
import './arayuz/stil.css';
import { Dunya3BEkrani, type DunyaEylemleri, type DunyaHaritasi } from './arayuz/dunya3b/Dunya3B';
import { YeniDunyaFormu } from './arayuz/dunya3b/YeniDunya';
import type { Bicim } from './arayuz/dunya3b/cizici';
import type { SekilTuru } from './alan/dunya3b/sekil';

const p = new URLSearchParams(location.hash.slice(1));
const sekil = (p.get('sekil') ?? 'basik') as SekilTuru;
const yaricap = Number(p.get('r') ?? (sekil === 'disk' ? 3000 : sekil === 'halka' ? 5000 : 6371));
const d0: DunyaHaritasi = {
  ad: p.get('ad') ?? 'Velkar',
  sekil: { tur: sekil, yaricap, basiklik: 0.0034, kesit: 0.35, kenar: (p.get('kenar') as 'ucurum' | 'duvar') ?? 'ucurum' },
  uretim: { tohum: Number(p.get('tohum') ?? 7), karaOrani: Number(p.get('kara') ?? 0.32), daglik: 0.6 },
  islemler: p.get('nehir') ? JSON.parse(p.get('nehir')!) : [],
  isaretler: p.get('isaret') ? JSON.parse(p.get('isaret')!) : [],
  yazilar: p.get('yazi') ? JSON.parse(p.get('yazi')!) : [],
  bicim: (p.get('bicim') ?? 'dogal') as Bicim,
};
const kamera = p.get('kamera') ? JSON.parse(p.get('kamera')!) : (p.get('olcum') ? {} : undefined);
if (kamera && p.get('olcum')) kamera.olcum = true;
if (p.get('kalite')) localStorage.setItem('dunya3b-kalite', p.get('kalite')!);
function Taslak() {
  const [d, setD] = useState(d0);
  if (p.get('form')) return <div class="sayfa" style="padding:24px 32px;max-width:1100px"><h1>Haritalar</h1><p class="soluk kucuk">Bir harita görseli yükleyin ya da üç boyutlu bir dünya oluşturun.</p><div class="satir" style="margin-bottom:12px"><button class="dugme">Harita yükle</button><button class="dugme ana">Üç boyutlu dünya oluştur</button></div><YeniDunyaFormu olustur={() => {}} vazgec={() => {}} /></div>;
  const eylem: DunyaEylemleri = {
    ad: (ad) => setD((x) => ({ ...x, ad })),
    ayar: (a) => setD((x) => ({ ...x, ...a })),
    islem: (i) => setD((x) => ({ ...x, islemler: [...x.islemler, i] })),
    geriAl: () => setD((x) => ({ ...x, islemler: x.islemler.slice(0, -1) })),
    yazi: (kod, deger) => setD((x) => ({ ...x, yazilar: deger ? [...x.yazilar.filter((y) => y.kod !== kod), { kod: kod ?? String(Math.random()), ...deger }] : x.yazilar.filter((y) => y.kod !== kod) })),
  };
  return <div style="padding:16px 20px"><Dunya3BEkrani d={d} eylem={eylem} ilkKamera={kamera} /></div>;
}
render(<Taslak />, document.getElementById('uygulama')!);
