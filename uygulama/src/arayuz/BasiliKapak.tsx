// Basılı kitap kapağı (K46, §10.11): arka kapak yazısı, kapak rengi ve kâğıt türü; sayfa sayısından sırt kalınlığı ve
// matbaaya verilecek kapak açılımı (PDF). Sayfa sayısı, PDF çıktısının sayfalanmasından okunur.
import { useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import type { KagitTuru, Kitap, KitapGorunumu } from '../alan/kitap';
import { indir } from './Cikti';

interface Olcu { icSayfa: number; sayfa: number; sirt: number; en: number; boy: number; onPiksel: [number, number]; kapak: [number, number] | null }
const cm = (mm: number) => (mm / 10).toLocaleString('tr-TR', { maximumFractionDigits: 2 });

export function BasiliKapak({ istemci, evren, eser, sahneler, sahneBasliklari, g, degis, kagitlar }: {
  istemci: Istemci; evren: string; eser: string; sahneler?: string[]; sahneBasliklari: boolean;
  g: KitapGorunumu; degis: (d: Partial<KitapGorunumu>, kaydet?: boolean) => void; kagitlar: [KagitTuru, string, number][];
}) {
  const [olcu, setOlcu] = useState<Olcu | null>(null);
  const [calisiyor, setCalisiyor] = useState<'olc' | 'indir' | null>(null);
  const [hata, setHata] = useState<string | null>(null);

  /** Güncel ayarlarla kitabı alır, sayfa sayısını PDF sayfalamasından okur. */
  const hazirla = async () => {
    const r = await istemci.iste('eserKitabi', { evren, eser, sahneBasliklari, sahneler });
    const [{ pdfIzi, pdfdeOlmayanlar }, { kapakOlcusu }, m] = await Promise.all([import('../alan/pdf'), import('../alan/kapak-acilimi'), import('./yazi-tipleri')]);
    let yt = await m.kitapYaziTipleri();
    if (pdfdeOlmayanlar(r.kitap, yt).length) yt = { ...yt, yedek: await m.yedekYaziTipleri() };
    const iz = await pdfIzi(r.kitap, yt);
    // Kapak görseli PDF'in ilk sayfasıdır; basılı kitapta iç sayfa sayılmaz.
    const icSayfa = iz.sayfalar.length - (r.kitap.kapak ? 1 : 0);
    const o = kapakOlcusu(icSayfa, (r.kitap.gorunum ?? g).kagit);
    const k = r.kitap.kapak;
    setOlcu({ icSayfa, ...o, kapak: k && k.en ? [k.en, k.boy] : null });
    return { kitap: r.kitap as Kitap, yt, icSayfa, dosyaKoku: r.dosyaKoku as string };
  };
  const calis = (ad: 'olc' | 'indir', is: () => Promise<void>) => async () => {
    setHata(null); setCalisiyor(ad);
    try { await is(); } catch (e) { setHata((e as Error).message); } finally { setCalisiyor(null); }
  };
  const olc = calis('olc', async () => { await hazirla(); });
  const indirKapak = calis('indir', async () => {
    const h = await hazirla();
    const { kapakAcilimiYaz } = await import('../alan/kapak-acilimi');
    indir(`${h.dosyaKoku}-kapak.pdf`, await kapakAcilimiYaz(h.kitap, h.yt, h.icSayfa), 'application/pdf');
  });
  // Kâğıt değişince sırt, ölçülmüş sayfa sayısından yeniden hesaplanır.
  const kagitDegis = async (kagit: KagitTuru) => {
    degis({ kagit });
    if (olcu) { const { kapakOlcusu } = await import('../alan/kapak-acilimi'); setOlcu({ ...olcu, ...kapakOlcusu(olcu.icSayfa, kagit) }); }
  };
  const dusuk = olcu?.kapak && (olcu.kapak[0] < olcu.onPiksel[0] || olcu.kapak[1] < olcu.onPiksel[1]);

  return (
    <div class="kitap-ayari basili-kapak">
      <span class="alan-adi">Basılı kitap kapağı</span>
      <label class="kucuk" for="arka-kapak">Arka kapak yazısı</label>
      <textarea id="arka-kapak" class="girdi" rows={4} maxLength={1500} value={g.arkaKapak} placeholder="Kitabın arkasında okura kısa tanıtım" onInput={(e) => degis({ arkaKapak: e.currentTarget.value }, false)} onChange={(e) => degis({ arkaKapak: e.currentTarget.value })} />
      <div class="satir kucuk">
        <label>Kapak rengi <input type="color" value={g.kapakRengi} aria-label="Kapak rengi" onChange={(e) => degis({ kapakRengi: e.currentTarget.value })} /></label>
        <label>Kâğıt{' '}
          <select value={g.kagit} onChange={(e) => void kagitDegis((e.target as HTMLSelectElement).value as KagitTuru)}>
            {kagitlar.map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
          </select>
        </label>
      </div>
      <div class="satir kucuk">
        <button type="button" class="dugme sade kucuk" onClick={olc} disabled={!!calisiyor}>{calisiyor === 'olc' ? 'Sayfalar sayılıyor…' : olcu ? 'Yeniden hesapla' : 'Sayfa sayısını ve sırtı hesapla'}</button>
        <button type="button" class="dugme kucuk" onClick={indirKapak} disabled={!!calisiyor}>{calisiyor === 'indir' ? 'Hazırlanıyor…' : 'Kapak açılımını indir (PDF)'}</button>
      </div>
      {olcu && (
        <p class="kucuk basili-kapak-olcu" role="status">
          {olcu.sayfa} sayfa{olcu.sayfa !== olcu.icSayfa ? ' (sona bir boş sayfa eklenir)' : ''} · sırt {olcu.sirt.toLocaleString('tr-TR')} mm · açılım {cm(olcu.en)} × {cm(olcu.boy)} cm, 3 mm taşma payıyla
          {olcu.sirt < 6 && <span class="soluk"> · Sırt 6 mm'den ince; sırta yazı konmaz.</span>}
        </p>
      )}
      {dusuk && <p class="kucuk hata">Kapak görseli {olcu!.kapak![0]} × {olcu!.kapak![1]} piksel; baskıda net çıkması için en az {olcu!.onPiksel[0]} × {olcu!.onPiksel[1]} piksel gerekir.</p>}
      <p class="soluk kucuk">Ölçü 13,5 × 21 cm. Ön kapakta kapak görseli, yoksa ad ve yazar; sırtta ad ve yazar; arkada bu yazı ve ISBN barkodu. Sırt kalınlığı tahminidir, matbaanın verdiği ölçü esastır.</p>
      {hata && <p class="hata kucuk" role="alert">{hata}</p>}
    </div>
  );
}
