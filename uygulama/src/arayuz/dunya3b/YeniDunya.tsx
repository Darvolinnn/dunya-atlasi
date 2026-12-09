// Yeni üç boyutlu dünya haritası (§8.8): şekil, büyüklük ve başlangıç.
import { useState } from 'preact/hooks';
import { SEKILLER, DUNYA_YARICAPI, acilimOlcusu, izgaraBoyutu, type Sekil, type SekilTuru } from '../../alan/dunya3b/sekil';
import type { UretimAyari } from '../../alan/dunya3b/arazi';

export interface YeniDunya { ad: string; sekil: Sekil; uretim: UretimAyari | null }

const HAZIR: { ad: string; yaricap: number }[] = [{ ad: 'Dünya', yaricap: DUNYA_YARICAPI }, { ad: 'Mars', yaricap: 3390 }, { ad: 'Ay', yaricap: 1737 }];

function SekilResmi({ tur }: { tur: SekilTuru }) {
  const c = { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6 };
  return (
    <svg viewBox="0 0 48 32" width="48" height="32" aria-hidden="true">
      {tur === 'kure' && <><circle cx="24" cy="16" r="13" {...c} /><ellipse cx="24" cy="16" rx="13" ry="4" {...c} opacity="0.5" /></>}
      {tur === 'basik' && <><ellipse cx="24" cy="16" rx="15" ry="11.5" {...c} /><ellipse cx="24" cy="16" rx="15" ry="3.5" {...c} opacity="0.5" /></>}
      {tur === 'uzamis' && <><ellipse cx="24" cy="16" rx="19" ry="10" transform="rotate(-12 24 16)" {...c} /><ellipse cx="24" cy="16" rx="6" ry="10" transform="rotate(-12 24 16)" {...c} opacity="0.5" /></>}
      {tur === 'disk' && <><ellipse cx="24" cy="13" rx="19" ry="6" {...c} /><path d="M5 13v5c0 3.3 8.5 6 19 6s19-2.7 19-6v-5" {...c} /></>}
      {tur === 'halka' && <><ellipse cx="24" cy="16" rx="19" ry="9" {...c} /><ellipse cx="24" cy="15" rx="8" ry="3" {...c} /></>}
    </svg>
  );
}

export function YeniDunyaFormu({ olustur, vazgec }: { olustur: (y: YeniDunya) => void; vazgec: () => void }) {
  const [ad, setAd] = useState('');
  const [tur, setTur] = useState<SekilTuru>('basik');
  const [yaricap, setYaricap] = useState(DUNYA_YARICAPI);
  const [basiklik, setBasiklik] = useState(0.0034);
  const [kesit, setKesit] = useState(0.35);
  const [kenar, setKenar] = useState<'ucurum' | 'duvar'>('ucurum');
  const [baslangic, setBaslangic] = useState<'uret' | 'bos'>('uret');
  const [kara, setKara] = useState(0.3);
  const [daglik, setDaglik] = useState(0.5);
  const sekil: Sekil = { tur, yaricap, basiklik, kesit, kenar, oranB: 0.75, oranC: 0.55 };
  const ac = acilimOlcusu(sekil), iz = izgaraBoyutu(sekil);
  const km = (x: number) => Math.round(x).toLocaleString('tr-TR');
  return (
    <form class="kart yeni-dunya" onSubmit={(e) => { e.preventDefault(); olustur({ ad: ad.trim() || 'Yeni dünya', sekil, uretim: baslangic === 'uret' ? { tohum: 1 + Math.floor(Math.random() * 1e6), karaOrani: kara, daglik } : null }); }}>
      <h2>Üç boyutlu dünya</h2>
      <label class="alan"><span class="alan-adi">Adı</span><input class="girdi" lang="tr" value={ad} placeholder="Örn. Velkar" onInput={(e) => setAd((e.target as HTMLInputElement).value)} /></label>
      <fieldset class="sekil-secimi"><legend class="alan-adi">Şekli</legend>
        {SEKILLER.map((s) => (
          <label key={s.tur} class={`sekil-karti${tur === s.tur ? ' secili' : ''}`}>
            <input type="radio" name="sekil" checked={tur === s.tur} onChange={() => setTur(s.tur)} />
            <SekilResmi tur={s.tur} /><strong>{s.ad}</strong><span class="soluk kucuk">{s.aciklama}</span>
          </label>
        ))}
      </fieldset>
      <div class="satir">
        <label class="alan"><span class="alan-adi">{tur === 'halka' ? 'Halkanın yarıçapı' : tur === 'disk' ? 'Diskin yarıçapı' : tur === 'uzamis' ? 'En uzun yarıçap' : 'Yarıçap'} (km)</span>
          <input class="girdi" type="number" min={50} max={70000} value={yaricap} style="width:140px" onInput={(e) => setYaricap(Number((e.target as HTMLInputElement).value) || DUNYA_YARICAPI)} /></label>
        {tur !== 'disk' && tur !== 'halka' && <span class="satir hazir-boyutlar">{HAZIR.map((h) => <button type="button" key={h.ad} class="dugme sade kucuk" onClick={() => setYaricap(h.yaricap)}>{h.ad} kadar</button>)}</span>}
        {tur === 'basik' && <label class="alan"><span class="alan-adi">Basıklık</span><input class="girdi" type="number" step="0.001" min={0} max={0.5} value={basiklik} style="width:110px" onInput={(e) => setBasiklik(Number((e.target as HTMLInputElement).value))} /></label>}
        {tur === 'halka' && <label class="alan"><span class="alan-adi">Kesit / halka oranı</span><input class="girdi" type="number" step="0.05" min={0.05} max={0.9} value={kesit} style="width:110px" onInput={(e) => setKesit(Number((e.target as HTMLInputElement).value))} /></label>}
        {tur === 'disk' && <label class="alan"><span class="alan-adi">Kenarı</span><select class="girdi" value={kenar} onChange={(e) => setKenar((e.target as HTMLSelectElement).value as 'ucurum' | 'duvar')}><option value="ucurum">Uçurum</option><option value="duvar">Duvar</option></select></label>}
      </div>
      <p class="soluk kucuk">{tur === 'disk' ? `Çapı ${km(ac.en)} km.` : `Çevresi ${km(ac.en)} km.`} Bütün yüzey yaklaşık {km(ac.en / iz.en)} km ayrıntıyla tutulur; istediğiniz bölgeleri sonra 100 metreye kadar ayrıntılandırabilirsiniz. Şekli ve büyüklüğü sonra da değiştirebilirsiniz; arazi yerinde kalır.</p>
      <fieldset class="katman-turleri"><legend class="alan-adi">Başlangıç</legend>
        <label class="kucuk"><input type="radio" name="baslangic" checked={baslangic === 'uret'} onChange={() => setBaslangic('uret')} /> Kıtaları kendiliğinden üret</label>
        <label class="kucuk"><input type="radio" name="baslangic" checked={baslangic === 'bos'} onChange={() => setBaslangic('bos')} /> Boş okyanusla başla (karayı kendim çizeceğim)</label>
      </fieldset>
      {baslangic === 'uret' && <div class="satir">
        <label class="alan" style="flex:1;min-width:180px"><span class="alan-adi">Kara payı: %{Math.round(kara * 100)}</span><input type="range" min={0.05} max={0.95} step={0.05} value={kara} onInput={(e) => setKara(Number((e.target as HTMLInputElement).value))} /></label>
        <label class="alan" style="flex:1;min-width:180px"><span class="alan-adi">Dağlık: %{Math.round(daglik * 100)}</span><input type="range" min={0} max={1} step={0.05} value={daglik} onInput={(e) => setDaglik(Number((e.target as HTMLInputElement).value))} /></label>
      </div>}
      <div class="satir"><button class="dugme ana">Oluştur</button><button type="button" class="dugme sade" onClick={vazgec}>Vazgeç</button></div>
    </form>
  );
}
