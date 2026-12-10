// Kayıtlı 3B dünya haritası (§8.8): harita isteğinden ekranın verisini kurar, ekranın her değişikliğini tek bir
// kayıtlı değişiklik olarak yazar. Arazi, ayar ve işlemlerden her cihazda yeniden kurulur.
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Istemci } from '../../veri/istemci';
import type { HaritaAyrintisi } from '../../veri/api';
import { BaglantiSecici } from '../BaglantiSecici';
import type { Takvim } from '../../alan/tarih';
import { RotaKaydet } from './RotaKaydet';
import { Dunya3BEkrani, type DunyaEylemleri, type DunyaHaritasi } from './Dunya3B';

/** Kayda göre sabit renk: aynı kaydın bölgeleri her haritada aynı renktedir (resimli haritayla aynı). */
const kayitRengi = (kod: string) => { let h = 0; for (const c of kod) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 55% 42%)`; };

export function DunyaGorunumu({ istemci, evren, h }: { istemci: Istemci; evren: string; h: HaritaAyrintisi }) {
  const [hata, setHata] = useState<string | null>(null);
  const [yeniCizim, setYeniCizim] = useState<Parameters<NonNullable<DunyaEylemleri['cizimBitti']>>[0] | null>(null);
  const [yeni, setYeni] = useState<Parameters<NonNullable<DunyaEylemleri['isaretYeri']>>[0] | null>(null);
  const w = h.dunya!;
  const [takvim, setTakvim] = useState<Takvim | null>(null);
  const [surum, setSurum] = useState(0);
  useEffect(() => istemci.dinle((x) => { if (x.evren === evren) setSurum((n) => n + 1); }), [evren]);
  useEffect(() => { istemci.iste('takvim', { evren }).then(setTakvim, () => setTakvim(null)); }, [evren, surum]);
  // Altlık: evrendeki resimli haritaların görselleri; seçili olan çözülüp çiziciye verilir.
  const [secenekler, setSecenekler] = useState<{ gorsel: string; ad: string }[]>([]);
  useEffect(() => { istemci.iste('haritalar', { evren }).then((l) => setSecenekler(l.filter((x) => !x.dunya && x.gorsel).map((x) => ({ gorsel: x.gorsel!, ad: x.ad }))), () => setSecenekler([])); }, [evren, surum]);
  const [altlik, setAltlik] = useState<{ resim: ImageBitmap | null; adres: string | null; hata: string | null }>({ resim: null, adres: null, hata: null });
  useEffect(() => {
    const ad = w.altlik?.gorsel;
    let bitti = false, adres: string | null = null;
    setAltlik({ resim: null, adres: null, hata: null });
    if (ad) istemci.iste('gorsel', { evren, ad }).then(async (g) => {
      if (g.durum !== 'var') throw new Error(g.durum === 'indirilmemis' ? 'Resim bu cihaza henüz inmedi.' : 'Resim bulunamadı.');
      const blob = new Blob([g.veri as BlobPart], { type: g.tur });
      const resim = await createImageBitmap(blob);
      if (bitti) return;
      adres = URL.createObjectURL(blob);
      setAltlik({ resim, adres, hata: null });
    }).catch((e) => { if (!bitti) setAltlik({ resim: null, adres: null, hata: (e as Error).message }); });
    return () => { bitti = true; if (adres) URL.revokeObjectURL(adres); };
  }, [evren, w.altlik?.gorsel]);
  const islemAnahtari = w.islemler.map((x) => x.kod).join();
  const islemKodlari = useMemo(() => w.islemler.map((x) => x.kod), [islemAnahtari]);
  const islemler = useMemo(() => w.islemler.map((x) => x.islem), [islemAnahtari]);
  const d: DunyaHaritasi = {
    kod: `${evren}/${h.kod}`, islemKodlari,
    ad: h.ad, sekil: w.sekil, uretim: w.uretim, bicim: w.bicim, altlik: w.altlik, islemler,
    isaretler: h.isaretler.filter((i) => i.konum.x !== null && i.konum.y !== null)
      .map((i) => ({ kod: i.kod, ad: i.kayit.ad, tur: i.kayit.tur, adres: `#/e/${evren}/k/${i.kayit.kod}`, u: i.konum.x!, v: i.konum.y!, kesinlik: i.konum.kesinlik === 'yaklasik' ? 'yaklasik' : 'kesin', kayit: i.kayit })),
    yazilar: w.yazilar,
    bolgeler: w.bolgeler,
    cizimler: h.cizimler.filter((z) => z.gecerli !== 'hayir').map((z) => ({ kod: z.kod, ad: z.kayit.ad, bicim: z.bicim, noktalar: z.noktalar, renk: kayitRengi(z.kayit.kod), adres: `#/e/${evren}/k/${z.kayit.kod}` })),
  };
  const yap = (p: Promise<unknown>) => { p.then(() => setHata(null), (e) => setHata((e as Error).message)); };
  const eylem: DunyaEylemleri = {
    ad: (ad) => yap(istemci.iste('haritaDegistir', { evren, kod: h.kod, alan: 'ad', deger: ad })),
    ayar: (a) => yap(istemci.iste('dunyaYaz', { evren, kod: h.kod, ...a })),
    islem: (islem) => yap(istemci.iste('dunyaIslemi', { evren, harita: h.kod, islem })),
    geriAl: () => yap(istemci.iste('dunyaIslemiSil', { evren, harita: h.kod })),
    yazi: (kod, deger) => yap(istemci.iste('dunyaYazisiYaz', { evren, harita: h.kod, kod, deger })),
    bolgeAc: (bolge, ad) => yap(istemci.iste('dunyaBolgesiAc', { evren, harita: h.kod, bolge, ad })),
    bolgeAdla: (kod, ad) => yap(istemci.iste('dunyaBolgesiAdla', { evren, harita: h.kod, kod, ad })),
    bolgeSil: (kod) => yap(istemci.iste('dunyaBolgesiSil', { evren, harita: h.kod, kod })),
    bolgeGeri: (kod) => yap(istemci.iste('dunyaBolgesiSil', { evren, harita: h.kod, kod, geriYukle: true })),
    isaretYeri: (a) => setYeni(a),
    cizimBitti: (a) => setYeniCizim(a),
  };
  const cizimKaydet = (kayit: string) => {
    if (!yeniCizim) return;
    yap(istemci.iste('cizimEkle', { evren, harita: h.kod, kayit, bicim: yeniCizim.bicim, kip: yeniCizim.bicim === 'bolge' ? 'denetim' : null, noktalar: yeniCizim.noktalar }));
    setYeniCizim(null);
  };
  const koy = (kayit: string) => {
    if (!yeni) return;
    yap(istemci.iste('isaretKoy', { evren, harita: h.kod, kayit, konum: { kesinlik: yeni.kesinlik, x: yeni.u, y: yeni.v, yaricap: yeni.yaricap } }));
    setYeni(null);
  };
  return <>
    {hata && <p class="hata kucuk" role="alert">{hata}</p>}
    <Dunya3BEkrani d={d} eylem={eylem} altlikBaglami={{ secenekler, ...altlik }} yolculukBaglami={{ takvim, rotaBolumu: (s, gundeSaat, uclar, oneri) =>
      <RotaKaydet key={`${uclar.bas}-${uclar.son}`} istemci={istemci} evren={evren} sonuc={s} gundeSaat={gundeSaat} basOneri={oneri(uclar.bas)} sonOneri={oneri(uclar.son)} /> }} />
    {yeniCizim && <BaglantiSecici istemci={istemci} evren={evren} sorgu="" konum={yeniCizim.ekran} sec={(k) => cizimKaydet(k.kod)} kapat={() => setYeniCizim(null)} />}
    {yeni && <BaglantiSecici istemci={istemci} evren={evren} sorgu="" konum={yeni.ekran} sec={(k) => koy(k.kod)} kapat={() => setYeni(null)} />}
  </>;
}
