// Basılı kitap kapağı (K46, §10.11): arka kapak yazısı, kapak rengi ve kâğıt türü; sayfa sayısından sırt kalınlığı ve
// matbaaya verilecek kapak açılımı (PDF). Sayfa sayısı, PDF çıktısının sayfalanmasından okunur.
import { useEffect, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import type { KagitTuru, Kitap, KitapGorunumu } from '../alan/kitap';
import { indir } from './Cikti';
import { KitapModeli } from './KitapModeli';
import { gorselAdresi } from './gorsel';
import { qrSvg } from '../alan/qr';

interface Olcu { icSayfa: number; sayfa: number; sirt: number; en: number; boy: number; onPiksel: [number, number]; kapak: [number, number] | null }
const cm = (mm: number) => (mm / 10).toLocaleString('tr-TR', { maximumFractionDigits: 2 });

export function BasiliKapak({ istemci, evren, eser, sahneler, sahneBasliklari, g, degis, kagitlar, kitapAdi, guncel }: {
  istemci: Istemci; evren: string; eser: string; sahneler?: string[]; sahneBasliklari: boolean;
  g: KitapGorunumu; degis: (d: Partial<KitapGorunumu>, kaydet?: boolean) => void; kagitlar: [KagitTuru, string, number][]; kitapAdi: string; guncel: () => KitapGorunumu;
}) {
  const [olcu, setOlcu] = useState<Olcu | null>(null);
  const [calisiyor, setCalisiyor] = useState<'olc' | 'indir' | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [model, setModel] = useState(false);
  const [kapakAdresi, setKapakAdresi] = useState<string | null>(null);
  useEffect(() => {
    let iptal = false;
    setKapakAdresi(null);
    if (model && g.kapak) void gorselAdresi(istemci, evren, g.kapak, false).then((r) => { if (!iptal) setKapakAdresi(r.url); }, () => {});
    return () => { iptal = true; };
  }, [model, g.kapak, evren]);

  /** Güncel ayarlarla kitabı alır, sayfa sayısını PDF sayfalamasından okur. */
  const hazirla = async () => {
    const r = await istemci.iste('eserKitabi', { evren, eser, sahneBasliklari, sahneler });
    const [{ pdfIzi, pdfdeOlmayanlar }, { kapakOlcusu }, m] = await Promise.all([import('../alan/pdf'), import('../alan/kapak-acilimi'), import('./yazi-tipleri')]);
    let yt = await m.kitapYaziTipleri();
    if (pdfdeOlmayanlar(r.kitap, yt).length) yt = { ...yt, yedek: await m.yedekYaziTipleri() };
    const iz = await pdfIzi(r.kitap, yt);
    // Kapak görseli PDF'in ilk sayfasıdır; basılı kitapta iç sayfa sayılmaz.
    const icSayfa = iz.sayfalar.length - (r.kitap.kapak ? 1 : 0);
    const o = kapakOlcusu(icSayfa, (r.kitap.gorunum ?? g).kagit, (r.kitap.gorunum ?? g).ozelBaski.cilt);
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
  // Kâğıt ya da cilt değişince sırt, ölçülmüş sayfa sayısından yeniden hesaplanır.
  const yenidenOlc = async (kagit: KagitTuru, cilt: KitapGorunumu['ozelBaski']['cilt']) => {
    if (olcu) { const { kapakOlcusu } = await import('../alan/kapak-acilimi'); setOlcu({ ...olcu, ...kapakOlcusu(olcu.icSayfa, kagit, cilt) }); }
  };
  const kagitDegis = (kagit: KagitTuru) => { degis({ kagit }); void yenidenOlc(kagit, guncel().ozelBaski.cilt); };
  const baski = (d: Partial<KitapGorunumu['ozelBaski']>) => { const ob = { ...guncel().ozelBaski, ...d }; degis({ ozelBaski: ob }); if (d.cilt) void yenidenOlc(guncel().kagit, d.cilt); };
  const modeliAc = () => { setModel(!model); if (!model && !olcu) void olc(); };
  const qrYaz = (alan: 'adres' | 'aciklama', v: string, kaydet = true) => degis({ qr: { ...guncel().qr, [alan]: v } }, kaydet);
  const qrResmi = g.qr.adres ? qrSvg(g.qr.adres, 'QR kodun önizlemesi') : '';
  const dusuk = olcu?.kapak && (olcu.kapak[0] < olcu.onPiksel[0] || olcu.kapak[1] < olcu.onPiksel[1]);

  return (
    <div class="kitap-ayari basili-kapak">
      <span class="alan-adi">Basılı kitap kapağı</span>
      <label class="kucuk" for="arka-kapak">Arka kapak yazısı</label>
      <textarea id="arka-kapak" class="girdi" rows={4} maxLength={1500} value={g.arkaKapak} placeholder="Kitabın arkasında okura kısa tanıtım" onInput={(e) => degis({ arkaKapak: e.currentTarget.value }, false)} onChange={(e) => degis({ arkaKapak: e.currentTarget.value })} />
      <div class="satir kucuk">
        <label>Kapak rengi <input type="color" value={g.kapakRengi} aria-label="Kapak rengi" onChange={(e) => degis({ kapakRengi: e.currentTarget.value })} /></label>
        <label>Kâğıt{' '}
          <select value={g.kagit} onChange={(e) => kagitDegis((e.target as HTMLSelectElement).value as KagitTuru)}>
            {kagitlar.map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
          </select>
        </label>
      </div>
      <div class="ozel-baski kucuk" role="group" aria-label="Özel baskı">
        <span>Cilt:</span>
        <label><input type="radio" name="cilt" checked={g.ozelBaski.cilt === 'karton'} onChange={() => baski({ cilt: 'karton' })} /> Karton kapak</label>
        <label><input type="radio" name="cilt" checked={g.ozelBaski.cilt === 'sert'} onChange={() => baski({ cilt: 'sert' })} /> Sert cilt</label>
        <label><input type="checkbox" checked={g.ozelBaski.yaldiz} onChange={(e) => baski({ yaldiz: (e.target as HTMLInputElement).checked })} /> Yaldız</label>
        <label><input type="checkbox" checked={g.ozelBaski.kurdele} onChange={(e) => baski({ kurdele: (e.target as HTMLInputElement).checked })} /> Kurdele ayraç</label>
        <label><input type="checkbox" checked={g.ozelBaski.kutu} onChange={(e) => baski({ kutu: (e.target as HTMLInputElement).checked })} /> Kutu</label>
      </div>
      <div class="satir kucuk">
        <button type="button" class="dugme sade kucuk" aria-expanded={model} onClick={modeliAc}>{model ? 'Üç boyutlu kitabı kapat' : 'Kitabı üç boyutlu gör'}</button>
        <button type="button" class="dugme sade kucuk" onClick={olc} disabled={!!calisiyor}>{calisiyor === 'olc' ? 'Sayfalar sayılıyor…' : olcu ? 'Yeniden hesapla' : 'Sayfa sayısını ve sırtı hesapla'}</button>
        <button type="button" class="dugme kucuk" onClick={indirKapak} disabled={!!calisiyor}>{calisiyor === 'indir' ? 'Hazırlanıyor…' : 'Kapak açılımını indir (PDF)'}</button>
      </div>
      {olcu && (
        <p class="kucuk basili-kapak-olcu" role="status">
          {olcu.sayfa} sayfa{olcu.sayfa !== olcu.icSayfa ? ' (sona bir boş sayfa eklenir)' : ''} · sırt {olcu.sirt.toLocaleString('tr-TR')} mm · açılım {cm(olcu.en)} × {cm(olcu.boy)} cm, 3 mm taşma payıyla
          {olcu.sirt < 6 && <span class="soluk"> · Sırt 6 mm'den ince; sırta yazı konmaz.</span>}
        </p>
      )}
      {model && (olcu ? <KitapModeli g={g} ad={kitapAdi} sirt={olcu.sirt} kapakAdresi={kapakAdresi} /> : <p class="soluk kucuk">Sayfalar sayılıyor…</p>)}
      {dusuk && <p class="kucuk hata">Kapak görseli {olcu!.kapak![0]} × {olcu!.kapak![1]} piksel; baskıda net çıkması için en az {olcu!.onPiksel[0]} × {olcu!.onPiksel[1]} piksel gerekir.</p>}
      <p class="soluk kucuk">Ölçü 13,5 × 21 cm. Ön kapakta kapak görseli, yoksa ad ve yazar; sırtta ad ve yazar; arkada bu yazı ve ISBN barkodu. Sırt kalınlığı tahminidir, matbaanın verdiği ölçü esastır. Özel baskı seçimleri kapak açılımının altına matbaa için yazılır.</p>
      <span class="alan-adi">Son sayfada QR kod</span>
      <div class="qr-alanlari">
        <input class="girdi" value={g.qr.adres} maxLength={500} aria-label="QR kodun adresi" placeholder="Adres (ör. https://…): okur telefonla okutunca açılır" onInput={(e) => qrYaz('adres', e.currentTarget.value, false)} onChange={(e) => qrYaz('adres', e.currentTarget.value)} />
        {qrResmi ? <div class="qr-onizleme" dangerouslySetInnerHTML={{ __html: qrResmi }} /> : <div class="qr-onizleme" aria-hidden="true" />}
        <input class="girdi" value={g.qr.aciklama} maxLength={200} aria-label="QR kodun üstündeki yazı" placeholder="Üstündeki yazı (ör. Haritalar ve kişiler için)" onInput={(e) => qrYaz('aciklama', e.currentTarget.value, false)} onChange={(e) => qrYaz('aciklama', e.currentTarget.value)} />
        <span class="soluk kucuk">{g.qr.adres ? (/^https?:\/\//i.test(g.qr.adres) ? 'Kitabın son sayfasına konur (PDF, Word, EPUB, yazdırma).' : 'Adres “https://” ile başlamıyor; telefon bunu bağlantı olarak açmayabilir.') : 'Boşsa QR sayfası konmaz.'}</span>
      </div>
      {hata && <p class="hata kucuk" role="alert">{hata}</p>}
    </div>
  );
}
