// Kitap görünümü (K38, §10.11): kapak, bölüm başı, sahne ayracı, içindekiler ve kitap sonu ekleri. PDF, Word ve
// EPUB aynı ayarları kullanır; ayarlar eser başına saklanır. Sağda ilk bölümün başı canlı önizlenir.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import { AYRAC_METNI, KAGITLAR, SUS, isbnGecerli, siraSayisi, type BaslikYeri, type IcindekilerDerinligi, type Kitap, type KitapGorunumu, type SahneAyraci } from '../alan/kitap';
import { Gorsel } from './gorsel';
import { BasiliKapak } from './BasiliKapak';

type Secenekler = { gorseller: { kayit: string; ad: string; gorsel: string }[]; haritalar: { kod: string; ad: string; gorsel: string | null }[]; sayilar: { kisiler: number; terimler: number }; takvimVar: boolean };

const AYRACLAR: [SahneAyraci, string, string][] = [['yildizlar', '⁂', 'Üç yıldız, üçgen'], ['uc-yildiz', '* * *', 'Üç yıldız, yan yana'], ['sus', SUS, 'Süs'], ['bos', 'Boş satır', 'Boş satır']];
const BASLIK_YERLERI: [BaslikYeri, string, string][] = [['ust', 'Üstte', 'Başlık sayfanın üst kısmında, metin hemen altında'], ['asagi', 'Aşağıda', 'Başlık sayfanın üçte biri aşağıda, metin altında başlar'], ['ayri', 'Ayrı sayfada', 'Başlık kendi sayfasında ortada, metin sonraki sayfada başlar']];
const ICINDEKILER: [IcindekilerDerinligi, string][] = [['bolumler', 'Bölümler'], ['sahneler', 'Bölümler ve sahneler'], ['yok', 'Yok']];

/** Görselin alternatif metni (K46): yazılınca değil, kutudan çıkınca saklanır. */
function AltMetin({ deger, etiket, ipucu, yaz }: { deger: string; etiket: string; ipucu: string; yaz: (v: string) => void }) {
  return <input class="girdi alt-metin" value={deger} maxLength={300} aria-label={etiket} placeholder={ipucu} onChange={(e) => yaz(e.currentTarget.value)} />;
}

function Secim({ secili, onClick, children, baslik }: { secili: boolean; onClick: () => void; children: preact.ComponentChildren; baslik?: string }) {
  return <button type="button" class={`cip kitap-cipi${secili ? ' aktif' : ''}`} aria-pressed={secili} title={baslik} aria-label={baslik} onClick={onClick}>{children}</button>;
}

export function KitapGorunumuAyarlari({ istemci, evren, eser, sahneler, sahneBasliklari = false }: { istemci: Istemci; evren: string; eser: string; sahneler?: string[]; sahneBasliklari?: boolean }) {
  const [g, setG] = useState<KitapGorunumu | null>(null);
  const [s, setS] = useState<Secenekler | null>(null);
  const [kitap, setKitap] = useState<Kitap | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [kapakSecimi, setKapakSecimi] = useState(false);
  /** Görsel seçilen bölüm (K46); null: kapak. */
  const [bolumSecimi, setBolumSecimi] = useState<string | null>(null);
  const dosyaHedefi = useRef<string | null>(null);
  const dosya = useRef<HTMLInputElement>(null);
  const son = useRef<KitapGorunumu | null>(null);
  const anahtar = sahneler?.join(',') ?? '';
  useEffect(() => {
    let iptal = false;
    istemci.iste('kitapGorunumu', { evren, eser, sahneler }).then(({ gorunum, ...x }) => { if (!iptal) { son.current = gorunum; setG(gorunum); setS(x); } }, (e) => setHata((e as Error).message));
    istemci.iste('eserKitabi', { evren, eser, sahneler }).then((r) => { if (!iptal) setKitap(r.kitap); }, () => { if (!iptal) setKitap(null); });
    return () => { iptal = true; };
  }, [evren, eser, anahtar]);
  if (!g || !s) return hata ? <p class="hata kucuk">{hata}</p> : null;

  // Son hâl ref'te: art arda iki değişiklikte ikincisi, ekran yenilenmeden önce gelse de ilkini silmez.
  // Yazarken (kaydet false) yalnız ekrandaki hâl güncellenir: araya giren bir yenileme yazılanı geri almaz.
  const degis = (d: Partial<KitapGorunumu>, kaydet = true) => {
    const yeni = { ...(son.current ?? g), ...d };
    son.current = yeni;
    setG(yeni);
    if (!kaydet) return;
    setHata(null);
    istemci.iste('kitapGorunumuYaz', { evren, eser, gorunum: yeni }).catch((e) => setHata((e as Error).message));
  };
  const kunyeYaz = (alan: keyof KitapGorunumu['kunye'], v: string, kaydet = true) => degis({ kunye: { ...(son.current ?? g).kunye, [alan]: v } }, kaydet);
  const dosyadan = async (f: File | undefined) => {
    if (!f) return;
    try {
      const r = await istemci.iste('gorselEkle', { evren, kod: eser, dosyaAdi: f.name, tur: f.type, veri: new Uint8Array(await f.arrayBuffer()) });
      const hedef = dosyaHedefi.current;
      if (hedef) { degis({ bolumGorselleri: { ...g.bolumGorselleri, [hedef]: r.ad } }); setBolumSecimi(null); }
      else { degis({ kapak: r.ad }); setKapakSecimi(false); }
    } catch (e) { setHata((e as Error).message); }
  };
  const altYaz = (gorsel: string, v: string) => {
    const { [gorsel]: _, ...kalan } = (son.current ?? g).altMetinler;
    degis({ altMetinler: v.trim() ? { ...kalan, [gorsel]: v.trim() } : kalan });
  };
  const haritaGorseli = g.harita ? s.haritalar.find((h) => h.kod === g.harita)?.gorsel ?? null : null;
  const tekGorseller = s.gorseller.filter((x, i, l) => l.findIndex((y) => y.gorsel === x.gorsel) === i);

  // Önizleme: ilk bölümün adı ve ilk iki sahnesinin başı.
  const bolum = kitap?.bolumler[0];
  const bolumler = (kitap?.bolumler ?? []).filter((b) => b.kod);
  const sahneMetni = (i: number) => bolum?.sahneler[i]?.bloklar.find((b) => b.tur === 'paragraf')?.parcalar.map((p) => p.metin).join('') ?? '';
  const ilk = sahneMetni(0).slice(0, 260), ikinci = sahneMetni(1).slice(0, 120);
  const kitapAdi = kitap?.ad ?? '';
  return (
    <details class="kitap-gorunumu" open>
      <summary class="kucuk"><strong>Kitap görünümü</strong> <span class="soluk">PDF, Word ve EPUB aynı ayarları kullanır; bu eser için saklanır.</span></summary>
      <div class="kitap-gorunumu-ic">
        <div class="kitap-ayarlari">
          <div class="kitap-ayari">
            <label class="alan-adi" for="kitap-yazari">Yazar adı</label>
            <input id="kitap-yazari" class="girdi" value={g.yazar} maxLength={120} placeholder="Kapakta ve kitap bilgisinde görünür" onInput={(e) => degis({ yazar: e.currentTarget.value }, false)} onChange={(e) => degis({ yazar: e.currentTarget.value })} />
          </div>
          <div class="kitap-ayari">
            <span class="alan-adi">Kapak görseli</span>
            <div class="satir">
              <button type="button" class="dugme kucuk" aria-expanded={kapakSecimi} onClick={() => setKapakSecimi(!kapakSecimi)} disabled={!tekGorseller.length}>Kayıtların görsellerinden seç</button>
              <button type="button" class="dugme kucuk" onClick={() => { dosyaHedefi.current = null; dosya.current?.click(); }}>Dosyadan</button>
              <input ref={dosya} type="file" accept="image/*" hidden onChange={(e) => { const t = e.target as HTMLInputElement; void dosyadan(t.files?.[0]); t.value = ''; }} />
              {g.kapak ? <button type="button" class="dugme sade kucuk" onClick={() => degis({ kapak: null })}>Kapak görselini kaldır</button>
                : <span class="soluk kucuk">Seçilmezse yalnız ad ve yazar yazılı sade kapak</span>}
            </div>
            {g.kapak && <AltMetin deger={g.altMetinler[g.kapak] ?? ''} etiket="Kapağın alternatif metni" ipucu={`Alternatif metin: kapakta ne görünüyor? (yazılmazsa “${kitapAdi}”)`} yaz={(v) => altYaz(g.kapak!, v)} />}
            {kapakSecimi && (
              <div class="kapak-secenekleri" role="listbox" aria-label="Kapak görseli">
                {tekGorseller.map((x) => (
                  <button key={x.gorsel} type="button" role="option" aria-selected={g.kapak === x.gorsel} class={g.kapak === x.gorsel ? 'aktif' : ''} title={x.ad}
                    onClick={() => { degis({ kapak: x.gorsel }); setKapakSecimi(false); }}>
                    <Gorsel istemci={istemci} evren={evren} ad={x.gorsel} alt={x.ad} />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div class="kitap-ayari">
            <span class="alan-adi">Bölüm başı</span>
            <div class="liste">
              <Secim secili={g.basHarf} onClick={() => degis({ basHarf: !g.basHarf })}>Büyük baş harf</Secim>
              <Secim secili={g.sus} onClick={() => degis({ sus: true })}>Süs: {SUS}</Secim>
              <Secim secili={!g.sus} onClick={() => degis({ sus: false })}>Süs yok</Secim>
              <Secim secili={g.bolumYaziyla} onClick={() => degis({ bolumYaziyla: !g.bolumYaziyla })}>Bölüm numarası yazıyla (“Birinci Bölüm”)</Secim>
            </div>
          </div>
          <div class="kitap-ayari">
            <span class="alan-adi">Bölüm başlığının yeri</span>
            <div class="liste">{BASLIK_YERLERI.map(([k, ad, aciklama]) => <Secim key={k} secili={g.baslikYeri === k} baslik={aciklama} onClick={() => degis({ baslikYeri: k })}>{ad}</Secim>)}</div>
          </div>
          {bolumler.length > 0 && <div class="kitap-ayari">
            <span class="alan-adi">Bölümden önce tam sayfa görsel</span>
            {bolumler.map((b) => { const gr = g.bolumGorselleri[b.kod!]; return (
              <div key={b.kod} class="bolum-gorsel-satiri">
                <div class="satir kucuk">
                  {gr ? <Gorsel istemci={istemci} evren={evren} ad={gr} alt="" sinif="bolum-gorsel-kucuk" /> : <span class="bolum-gorsel-bos" aria-hidden="true" />}
                  <span class="bolum-gorsel-adi">{b.numara ? `${b.numara}: ` : ''}{b.baslik}</span>
                  <button type="button" class="dugme sade kucuk" aria-expanded={bolumSecimi === b.kod} disabled={!tekGorseller.length} onClick={() => setBolumSecimi(bolumSecimi === b.kod ? null : b.kod!)}>Görsellerden seç</button>
                  <button type="button" class="dugme sade kucuk" onClick={() => { dosyaHedefi.current = b.kod!; dosya.current?.click(); }}>Dosyadan</button>
                  {gr && <button type="button" class="dugme sade kucuk" onClick={() => { const { [b.kod!]: _, ...kalan } = g.bolumGorselleri; degis({ bolumGorselleri: kalan }); }}>Kaldır</button>}
                </div>
                {gr && <AltMetin deger={g.altMetinler[gr] ?? ''} etiket={`${b.baslik}: görselin alternatif metni`} ipucu="Alternatif metin (yazılmazsa süs sayılır)" yaz={(v) => altYaz(gr, v)} />}
                {bolumSecimi === b.kod && (
                  <div class="kapak-secenekleri" role="listbox" aria-label={`${b.baslik}: görsel`}>
                    {tekGorseller.map((x) => (
                      <button key={x.gorsel} type="button" role="option" aria-selected={gr === x.gorsel} class={gr === x.gorsel ? 'aktif' : ''} title={x.ad}
                        onClick={() => { degis({ bolumGorselleri: { ...g.bolumGorselleri, [b.kod!]: x.gorsel } }); setBolumSecimi(null); }}>
                        <Gorsel istemci={istemci} evren={evren} ad={x.gorsel} alt={x.ad} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ); })}
          </div>}
          <div class="kitap-ayari">
            <span class="alan-adi">Sahne ayracı</span>
            <div class="liste">{AYRACLAR.map(([k, yazi, ad]) => <Secim key={k} secili={g.ayrac === k} baslik={ad} onClick={() => degis({ ayrac: k })}>{yazi}</Secim>)}</div>
          </div>
          <div class="kitap-ayari">
            <span class="alan-adi">İçindekiler</span>
            <div class="liste">{ICINDEKILER.map(([k, ad]) => <Secim key={k} secili={g.icindekiler === k} onClick={() => degis({ icindekiler: k })}>{ad}</Secim>)}</div>
          </div>
          <div class="kitap-ayari">
            <span class="alan-adi">Notlar</span>
            <div class="liste">
              <Secim secili={g.notlar === 'dipnot'} baslik="Her not, numarasının bulunduğu sayfanın altında" onClick={() => degis({ notlar: 'dipnot' })}>Sayfa altında (dipnot)</Secim>
              <Secim secili={g.notlar === 'sonnot'} baslik="Bütün notlar kitabın sonunda, bölüm bölüm" onClick={() => degis({ notlar: 'sonnot' })}>Kitabın sonunda (son not)</Secim>
            </div>
          </div>
          <div class="kitap-ayari">
            <span class="alan-adi">Kitap sonu ekleri</span>
            <label class="kucuk"><input type="checkbox" checked={g.kisiler} onChange={(e) => degis({ kisiler: (e.target as HTMLInputElement).checked })} /> Kişiler dizini <span class="soluk">(çıktıda geçen {s.sayilar.kisiler} karakter, kısa özetleriyle)</span></label>
            <label class="kucuk"><input type="checkbox" checked={g.terimler} onChange={(e) => degis({ terimler: (e.target as HTMLInputElement).checked })} /> Terimler sözlüğü <span class="soluk">(Sözlük'ten, geçen {s.sayilar.terimler} terim)</span></label>
            <label class="kucuk"><input type="checkbox" checked={g.takvim} disabled={!s.takvimVar && !g.takvim} onChange={(e) => degis({ takvim: (e.target as HTMLInputElement).checked })} /> Takvim <span class="soluk">({s.takvimVar ? 'ay ve gün adları' : 'takvim tanımlanmamış'})</span></label>
            <div class="satir kucuk">
              <label><input type="checkbox" checked={!!g.harita} disabled={!s.haritalar.length} onChange={(e) => degis({ harita: (e.target as HTMLInputElement).checked ? s.haritalar[0]?.kod ?? null : null })} /> Harita:</label>
              {s.haritalar.length ? (
                <select value={g.harita ?? s.haritalar[0].kod} onChange={(e) => degis({ harita: (e.target as HTMLSelectElement).value })}>
                  {s.haritalar.map((h) => <option key={h.kod} value={h.kod}>{h.ad}</option>)}
                </select>
              ) : <span class="soluk">harita yok</span>}
            </div>
            {haritaGorseli && <AltMetin deger={g.altMetinler[haritaGorseli] ?? ''} etiket="Haritanın alternatif metni" ipucu="Haritanın alternatif metni (yazılmazsa harita adı)" yaz={(v) => altYaz(haritaGorseli, v)} />}
            <p class="soluk kucuk">Ekler yalnız çıktıya giren sahnelerde geçen kayıtlarla kitabın sonuna eklenir.</p>
          </div>
          <div class="kitap-ayari">
            <span class="alan-adi">Künye</span>
            <div class="kunye-alanlari">
              <input class="girdi" value={g.kunye.yayinevi} maxLength={200} aria-label="Yayınevi" placeholder="Yayınevi (yoksa boş bırakın)" onInput={(e) => kunyeYaz('yayinevi', e.currentTarget.value, false)} onChange={(e) => kunyeYaz('yayinevi', e.currentTarget.value)} />
              <input class="girdi" value={g.kunye.isbn} maxLength={40} aria-label="ISBN" placeholder="ISBN" aria-describedby="isbn-durumu" onInput={(e) => kunyeYaz('isbn', e.currentTarget.value, false)} onChange={(e) => kunyeYaz('isbn', e.currentTarget.value)} />
              <input class="girdi" value={g.kunye.baski} maxLength={200} aria-label="Baskı" placeholder="Baskı (ör. 1. baskı, Aralık 2026)" onInput={(e) => kunyeYaz('baski', e.currentTarget.value, false)} onChange={(e) => kunyeYaz('baski', e.currentTarget.value)} />
              <input class="girdi" value={g.kunye.telif} maxLength={300} aria-label="Telif" placeholder={`Telif (ör. © 2026 ${g.yazar || 'Yazar Adı'})`} onInput={(e) => kunyeYaz('telif', e.currentTarget.value, false)} onChange={(e) => kunyeYaz('telif', e.currentTarget.value)} />
            </div>
            <span id="isbn-durumu" class={`kucuk ${isbnGecerli(g.kunye.isbn) === false ? 'hata' : 'soluk'}`}>{isbnGecerli(g.kunye.isbn) === null ? 'Doldurulan bilgiler ad sayfasının arkasında künye sayfası olur.' : isbnGecerli(g.kunye.isbn) ? 'ISBN doğru; basılı kapağa barkodu konur.' : 'ISBN’nin son rakamı tutmuyor; yanlış yazılmış olabilir.'}</span>
          </div>
          <div class="kitap-ayari">
            <label class="alan-adi" for="yazar-hakkinda">Yazar hakkında</label>
            <textarea id="yazar-hakkinda" class="girdi" rows={3} maxLength={3000} value={g.yazarHakkinda} placeholder="Kitabın sonunda kendi sayfasında çıkar; boşsa sayfa konmaz." onInput={(e) => degis({ yazarHakkinda: e.currentTarget.value }, false)} onChange={(e) => degis({ yazarHakkinda: e.currentTarget.value })} />
          </div>
          <BasiliKapak istemci={istemci} evren={evren} eser={eser} sahneler={sahneler} sahneBasliklari={sahneBasliklari} g={g} degis={degis} kagitlar={KAGITLAR} kitapAdi={kitapAdi} guncel={() => son.current ?? g} />
          {hata && <p class="hata kucuk" role="alert">{hata}</p>}
        </div>
        <div class="kitap-onizleme" aria-label="Önizleme">
          <div class="kitap-kapak">
            {g.kapak && <Gorsel istemci={istemci} evren={evren} ad={g.kapak} alt="" sinif="kitap-kapak-gorseli" />}
            <strong>{kitapAdi}</strong>
          </div>
          <div class={`kitap-sayfa baslik-${g.baslikYeri}`} lang="tr">
            {bolum ? <>
              {g.bolumYaziyla && <p class="kitap-numara">{siraSayisi(1)} Bölüm</p>}
              <h4>{bolum.baslik}</h4>
              {g.sus && <p class="kitap-sus" aria-hidden="true">{SUS}</p>}
              <p class={g.basHarf ? 'bas-harfli' : ''}>{ilk || <span class="soluk">Bu bölümün metni henüz yok.</span>}{sahneMetni(0).length > 260 ? '…' : ''}</p>
              {ikinci && <>
                {g.ayrac === 'bos' ? <p class="kitap-ayrac" aria-hidden="true">&nbsp;</p> : <p class="kitap-ayrac" aria-hidden="true">{AYRAC_METNI[g.ayrac]}</p>}
                <p>{ikinci}{sahneMetni(1).length > 120 ? '…' : ''}</p>
              </>}
            </> : <p class="soluk kucuk">Önizleme için çıktıya giren bir bölüm gerekiyor.</p>}
          </div>
        </div>
      </div>
    </details>
  );
}

