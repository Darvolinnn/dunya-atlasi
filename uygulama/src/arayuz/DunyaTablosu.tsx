// Dünya tablosu (K46, §7): bir türün bütün kayıtları hesap tablosu gibi. Hücreye dokununca yerinde düzenlenir;
// değişiklik her zamanki isteklerle işlem günlüğünden geçer. Hesaplanan sütun yalnız sayı alanlarıyla dört işlem yapar.
// Seçilen kayıtlar yan yana karşılaştırılır; hesap tablosundan kopyalanan tablo önizlenip tek seferde kayda çevrilir.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import type { DunyaTablosu, TabloAktarimi } from '../veri/api';
import type { SablonAlani } from '../alan/sablon';
import { formulCoz, formulHesapla, tabloOku, type Aralik, type HesapSutunu } from '../alan/dunya-tablosu';
import { sayiDegeriMi } from '../alan/nicelik';
import { katla, turkceKarsilastir } from '../alan/turkce';
import { KARARLAR, turBul } from '../alan/turler';
import { degerMetni } from './Sablon';
import { TurSecici } from './ortak';

const turAnahtari = (evren: string) => `dunya-atlasi:dunya-tablosu:${evren}`;
const oku = (a: string) => { try { return localStorage.getItem(a); } catch { return null; } };
const yazYerel = (a: string, v: string) => { try { localStorage.setItem(a, v); } catch { /* yok */ } };
const hataYaz = (e: unknown) => (e as Error).message;
const sayiYaz = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: Math.abs(n) < 10 ? 2 : Math.abs(n) < 1000 ? 1 : 0 });
const araligiYaz = (r: Aralik | null) => (r ? (r[0] === r[1] ? sayiYaz(r[0]) : `${sayiYaz(r[0])}–${sayiYaz(r[1])}`) : '');

type Satir = DunyaTablosu['satirlar'][number];
/** Tablonun sütunu: sabit (ad, karar, özet), şablon alanı ya da hesaplanan. */
type Sutun = { kod: string; ad: string; tur: 'ad' | 'karar' | 'ozet' | 'hesap' | SablonAlani['tur']; alan?: SablonAlani; hesap?: HesapSutunu };

function sayisi(s: Satir, kod: string): Aralik | null {
  const d = s.degerler[kod];
  return sayiDegeriMi(d) ? [d.enAz, d.enCok] : null;
}

export function DunyaTablosuSayfasi({ istemci, evren }: { istemci: Istemci; evren: string }) {
  const [tur, setTurDurumu] = useState(() => oku(turAnahtari(evren)) ?? 'karakter');
  const setTur = (t: string) => { setTurDurumu(t); yazYerel(turAnahtari(evren), t); setSecili([]); setSirala(null); };
  const [t, setT] = useState<DunyaTablosu | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [n, setN] = useState(0);
  const [ara, setAra] = useState('');
  const [sirala, setSirala] = useState<{ kod: string; ters: boolean } | null>(null);
  const [secili, setSecili] = useState<string[]>([]);
  const [duzenlenen, setDuzenlenen] = useState<{ kod: string; sutun: string } | null>(null);
  const [panel, setPanel] = useState<'hesap' | 'karsilastir' | 'yapistir' | null>(null);
  useEffect(() => istemci.dinle((d) => { if (d.evren === evren) setN((x) => x + 1); }), [evren]);
  useEffect(() => { istemci.iste('dunyaTablosu', { evren, tur }).then((x) => { setT(x); setHata(null); }, (e) => setHata(hataYaz(e))); }, [evren, tur, n]);

  const sutunlar: Sutun[] = useMemo(() => !t ? [] : [
    { kod: 'ad', ad: 'Ad', tur: 'ad' }, { kod: 'karar', ad: 'Karar', tur: 'karar' }, { kod: 'ozet', ad: 'Kısa özet', tur: 'ozet' },
    ...t.alanlar.map((a) => ({ kod: a.kod, ad: a.ad, tur: a.tur, alan: a })),
    ...t.hesaplar.map((h) => ({ kod: `=${h.ad}`, ad: h.ad, tur: 'hesap' as const, hesap: h })),
  ], [t]);
  // Hesaplanan sütunların formülü bir kez okunur; okunamayan formül sütunda nedeniyle görünür.
  const formuller = useMemo(() => new Map<string, ReturnType<typeof formulCoz> | string>((t?.hesaplar ?? []).map((h) => {
    try { return [h.ad, formulCoz(h.formul)]; } catch (e) { return [h.ad, hataYaz(e)]; }
  })), [t]);
  const hesapla = (s: Satir, h: HesapSutunu): Aralik | null => {
    const f = formuller.get(h.ad);
    if (!f || typeof f === 'string') return null;
    return formulHesapla(f.agac, (ad) => {
      const a = t!.alanlar.find((x) => (ad.startsWith('#') ? x.kod === ad.slice(1) : katla(x.ad) === katla(ad)));
      return a ? sayisi(s, a.kod) : null;
    });
  };
  const yazi = (s: Satir, c: Sutun): string => c.tur === 'ad' ? s.ad : c.tur === 'ozet' ? s.ozet : c.tur === 'karar' ? KARARLAR.find((k) => k.kod === s.karar)?.ad ?? s.karar
    : c.hesap ? araligiYaz(hesapla(s, c.hesap)) : degerMetni(c.alan, s.degerler[c.kod]);
  const siraDegeri = (s: Satir, c: Sutun): number | string | null => {
    if (c.hesap) return hesapla(s, c.hesap)?.[0] ?? null;
    if (c.tur === 'sayi') return sayisi(s, c.kod)?.[0] ?? null;
    if (c.tur === 'tarih') { const d = s.degerler[c.kod] as { eksen?: { enErken: number | null } } | null; return d?.eksen?.enErken ?? null; }
    return yazi(s, c) || null;
  };

  if (hata && !t) return <p class="hata">{hata}</p>;
  if (!t) return <p class="soluk">Açılıyor…</p>;
  const k = katla(ara.trim());
  let satirlar = k ? t.satirlar.filter((s) => katla(s.ad).includes(k) || katla(s.ozet).includes(k)) : t.satirlar;
  if (sirala) {
    const c = sutunlar.find((x) => x.kod === sirala.kod);
    if (c) satirlar = [...satirlar].sort((a, b) => {
      const x = siraDegeri(a, c), y = siraDegeri(b, c);
      if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1; // Boşlar her zaman sonda.
      const r = typeof x === 'number' && typeof y === 'number' ? x - y : turkceKarsilastir(String(x), String(y));
      return sirala.ters ? -r : r;
    });
  }
  const toplam = (c: Sutun): string => {
    if (c.tur !== 'sayi' && c.tur !== 'hesap') return '';
    const l = satirlar.map((s) => (c.hesap ? hesapla(s, c.hesap) : sayisi(s, c.kod))).filter((x): x is Aralik => !!x);
    if (!l.length) return '';
    const t0 = l.reduce((a, x) => a + x[0], 0), t1 = l.reduce((a, x) => a + x[1], 0);
    const ort = `ort. ${araligiYaz([t0 / l.length, t1 / l.length])}`;
    // Hesaplanan sütunun toplamı çoğu zaman anlamsızdır (yoğunlukların toplamı); yalnız ortalaması yazılır.
    return c.hesap ? ort : `${araligiYaz([t0, t1])}${c.alan?.birim ? ` ${c.alan.birim}` : ''} · ${ort}`;
  };
  const seciliSatirlar = t.satirlar.filter((s) => secili.includes(s.kod));
  const basligaTikla = (c: Sutun) => setSirala(sirala?.kod === c.kod ? (sirala.ters ? null : { kod: c.kod, ters: true }) : { kod: c.kod, ters: false });
  const hucreYaz = async (s: Satir, c: Sutun, v: unknown) => {
    try {
      if (c.tur === 'ad' || c.tur === 'ozet' || c.tur === 'karar') await istemci.iste('kayitDegistir', { evren, kod: s.kod, alan: c.tur, deger: String(v ?? '') });
      else await istemci.iste('kayitAlanYaz', { evren, kod: s.kod, alan: c.kod, deger: v });
      // Yalnız bu hücre hâlâ açıksa kapanır; kayıt sürerken açılan başka bir hücre kapanmaz.
      setHata(null); setDuzenlenen((d) => (d && d.kod === s.kod && d.sutun === c.kod ? null : d));
    } catch (e) { setHata(hataYaz(e)); }
  };

  return (
    <div class="dunya-tablosu">
      <div class="satir dunya-tablosu-ust">
        <span style="min-width:180px"><TurSecici deger={tur} onDegis={setTur} etiket="Hangi kayıtlar" /></span>
        <input class="girdi" style="flex:1;min-width:140px;max-width:280px" type="search" aria-label="Tabloda ara" placeholder="Ada ya da özete göre süz" value={ara} onInput={(e) => setAra((e.target as HTMLInputElement).value)} />
        <span class="soluk kucuk">{satirlar.length} kayıt</span>
        <span class="bosluk" />
        <button class="dugme kucuk" aria-pressed={panel === 'hesap'} onClick={() => setPanel(panel === 'hesap' ? null : 'hesap')}>Hesaplanan sütunlar</button>
        <button class="dugme kucuk" disabled={secili.length < 2} aria-pressed={panel === 'karsilastir'} onClick={() => setPanel(panel === 'karsilastir' ? null : 'karsilastir')}>Yan yana karşılaştır{secili.length ? ` (${secili.length})` : ''}</button>
        <button class="dugme kucuk" aria-pressed={panel === 'yapistir'} onClick={() => setPanel(panel === 'yapistir' ? null : 'yapistir')}>Tablo yapıştır</button>
      </div>
      {hata && <p class="hata kucuk" role="alert">{hata}</p>}
      {panel === 'hesap' && <HesapPaneli istemci={istemci} evren={evren} t={t} kapat={() => setPanel(null)} />}
      {panel === 'karsilastir' && seciliSatirlar.length >= 2 && <Karsilastirma satirlar={seciliSatirlar} sutunlar={sutunlar.filter((c) => c.kod !== 'ad')} yazi={yazi} kapat={() => setPanel(null)} />}
      {panel === 'yapistir' && <YapistirPaneli istemci={istemci} evren={evren} t={t} kapat={() => setPanel(null)} />}

      {!t.satirlar.length ? <p class="soluk">Bu türde kayıt yok. “Tablo yapıştır” ile hesap tablosundan toplu kayıt ekleyebilirsiniz.</p> : (
        <div class="dunya-tablosu-kap">
          <table class="dunya-tablosu-tablo">
            <thead>
              <tr>
                <th class="secim-sutunu"><input type="checkbox" aria-label="Hepsini seç" checked={satirlar.length > 0 && satirlar.every((s) => secili.includes(s.kod))}
                  onChange={(e) => setSecili((e.target as HTMLInputElement).checked ? satirlar.map((s) => s.kod) : [])} /></th>
                {sutunlar.map((c) => (
                  <th key={c.kod} class={c.hesap ? 'hesap-sutunu' : c.tur === 'sayi' ? 'sayi-sutunu' : undefined} aria-sort={sirala?.kod === c.kod ? (sirala.ters ? 'descending' : 'ascending') : undefined}>
                    <button class="baslik-dugmesi" title={c.hesap ? `= ${c.hesap.formul}` : c.alan?.ipucu} onClick={() => basligaTikla(c)}>
                      {c.hesap && <span class="soluk" aria-hidden="true">ƒ </span>}{c.ad}{c.alan?.tur === 'sayi' && c.alan.birim ? <span class="soluk"> ({c.alan.birim})</span> : ''}
                      {sirala?.kod === c.kod && <span aria-hidden="true">{sirala.ters ? ' ↓' : ' ↑'}</span>}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {satirlar.map((s) => (
                <tr key={s.kod} class={secili.includes(s.kod) ? 'secili' : undefined}>
                  <td class="secim-sutunu"><input type="checkbox" aria-label={`${s.ad}: seç`} checked={secili.includes(s.kod)} onChange={(e) => setSecili((e.target as HTMLInputElement).checked ? [...secili, s.kod] : secili.filter((x) => x !== s.kod))} /></td>
                  {sutunlar.map((c) => {
                    const acik = duzenlenen?.kod === s.kod && duzenlenen.sutun === c.kod;
                    const metin = yazi(s, c);
                    if (c.hesap) {
                      const f = formuller.get(c.hesap.ad);
                      return <td key={c.kod} class="hesap-sutunu" title={typeof f === 'string' ? f : undefined}>{typeof f === 'string' ? <span class="hata kucuk">hesaplanamadı</span> : metin || <span class="soluk">—</span>}</td>;
                    }
                    return (
                      <td key={c.kod} class={`${c.tur === 'sayi' ? 'sayi-sutunu' : ''}${acik ? ' duzenleniyor' : ''}`}>
                        {acik ? <HucreGirdisi s={s} c={c} yaz={(v) => hucreYaz(s, c, v)} vazgec={() => setDuzenlenen(null)} />
                          : <button class="hucre" aria-label={`${s.ad}, ${c.ad}: ${metin || 'boş'}. Düzenle`} onClick={() => setDuzenlenen({ kod: s.kod, sutun: c.kod })}>
                              {c.kod === 'ad' ? <strong>{metin}</strong> : c.tur === 'onay' ? (s.degerler[c.kod] === true ? '✓' : '') : metin}
                            </button>}
                        {c.kod === 'ad' && !acik && <a class="hucre-ac soluk kucuk" href={`#/e/${evren}/k/${s.kod}`} aria-label={`${s.ad}: kaydı aç`}>↗</a>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
            {sutunlar.some((c) => toplam(c)) && (
              <tfoot>
                <tr>
                  <td class="secim-sutunu" />
                  {sutunlar.map((c, i) => <td key={c.kod} class={c.tur === 'sayi' || c.hesap ? 'sayi-sutunu' : undefined}>{i === 0 ? <span class="soluk">Toplam</span> : toplam(c)}</td>)}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
      <p class="soluk kucuk">Bir hücreye dokunarak düzenleyin; Enter kaydeder, Esc vazgeçer. Sütun başlığı sıralar. Seçtiğiniz kayıtları yan yana karşılaştırabilirsiniz. {turBul(tur).ad} türünün alanlarını Şablonlar sayfasında değiştirirsiniz.</p>
    </div>
  );
}

/** Hücrenin yerinde düzenlenmesi: alanın türüne göre giriş. */
function HucreGirdisi({ s, c, yaz, vazgec }: { s: Satir; c: Sutun; yaz: (v: unknown) => void; vazgec: () => void }) {
  const ilk = c.tur === 'ad' ? s.ad : c.tur === 'ozet' ? s.ozet : c.alan ? degerMetni(c.alan, s.degerler[c.kod]) : '';
  const [v, setV] = useState(ilk);
  const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); vazgec(); } else if (e.key === 'Enter' && !(e.target instanceof HTMLTextAreaElement && e.shiftKey)) { e.preventDefault(); bitir(); } };
  // Enter ile bitince girdi kapanırken gelen blur ikinci kez kaydetmesin.
  const bitti = useRef(false);
  const bitir = () => { if (bitti.current) return; bitti.current = true; if (v.trim() === ilk.trim()) vazgec(); else yaz(v); };
  if (c.tur === 'karar') {
    return <select class="girdi" autoFocus aria-label={c.ad} value={s.karar} onChange={(e) => yaz((e.target as HTMLSelectElement).value)} onBlur={vazgec} onKeyDown={tus}>
      {KARARLAR.map((k) => <option value={k.kod}>{k.ad}</option>)}
    </select>;
  }
  if (c.tur === 'secim') {
    return <select class="girdi" autoFocus aria-label={c.ad} value={(s.degerler[c.kod] as string) ?? ''} onChange={(e) => yaz((e.target as HTMLSelectElement).value || null)} onBlur={vazgec} onKeyDown={tus}>
      <option value="">—</option>
      {c.alan!.secenekler!.map((x) => <option value={x.kod}>{x.ad}</option>)}
    </select>;
  }
  if (c.tur === 'onay') {
    return <label class="satir kucuk"><input type="checkbox" autoFocus checked={s.degerler[c.kod] === true} onChange={(e) => yaz((e.target as HTMLInputElement).checked)} onBlur={vazgec} onKeyDown={tus} /> {c.alan?.ipucu ?? 'Evet'}</label>;
  }
  return <input class="girdi" autoFocus lang="tr" aria-label={c.ad} value={v} placeholder={c.tur === 'sayi' ? (c.alan?.birim ? `Sayı ya da aralık (${c.alan.birim})` : 'Sayı ya da aralık') : c.alan?.ipucu}
    onInput={(e) => setV((e.target as HTMLInputElement).value)} onBlur={bitir} onKeyDown={tus} />;
}

function HesapPaneli({ istemci, evren, t, kapat }: { istemci: Istemci; evren: string; t: DunyaTablosu; kapat: () => void }) {
  const [l, setL] = useState<HesapSutunu[]>(t.hesaplar.length ? t.hesaplar : [{ ad: '', formul: '' }]);
  const [hata, setHata] = useState<string | null>(null);
  const sayilar = t.alanlar.filter((a) => a.tur === 'sayi');
  const [odak, setOdak] = useState(0);
  const ekle = (ad: string) => setL(l.map((h, i) => (i === odak ? { ...h, formul: `${h.formul}${h.formul && !/[\s(]$/.test(h.formul) ? ' ' : ''}{${ad}}` } : h)));
  const kaydet = () => istemci.iste('tabloHesaplariYaz', { evren, tur: t.tur, sutunlar: l.filter((h) => h.ad.trim() || h.formul.trim()) }).then(() => { setHata(null); kapat(); }, (e) => setHata(hataYaz(e)));
  return (
    <section class="kart dunya-tablosu-panel" aria-label="Hesaplanan sütunlar">
      <h3>Hesaplanan sütunlar</h3>
      <p class="soluk kucuk">Sayı alanlarıyla dört işlem: {'{Nüfus} / {Yüzölçümü}'}. Alanı süslü ayraçla yazın ya da aşağıdan ekleyin. Bir alan boşsa sonuç boş kalır; aralıklı değerin sonucu da aralıktır. Program başka hesap yapmaz.</p>
      {!sayilar.length && <p class="soluk kucuk">Bu türün şablonunda sayı alanı yok. Şablonlar sayfasından birimli sayı alanı ekleyebilirsiniz.</p>}
      {l.map((h, i) => (
        <div class="satir" key={i}>
          <input class="girdi" style="width:170px" lang="tr" aria-label={`${i + 1}. sütunun adı`} placeholder="Sütunun adı" value={h.ad} onInput={(e) => setL(l.map((x, j) => (j === i ? { ...x, ad: (e.target as HTMLInputElement).value } : x)))} />
          <span class="soluk">=</span>
          <input class="girdi" style="flex:1;min-width:200px" lang="tr" aria-label={`${i + 1}. sütunun formülü`} placeholder="{Nüfus} / {Yüzölçümü}" value={h.formul} onFocus={() => setOdak(i)}
            onInput={(e) => setL(l.map((x, j) => (j === i ? { ...x, formul: (e.target as HTMLInputElement).value } : x)))} />
          <button class="dugme sade kucuk" aria-label={`${i + 1}. sütunu kaldır`} onClick={() => setL(l.filter((_, j) => j !== i))}>Kaldır</button>
        </div>
      ))}
      {sayilar.length > 0 && <p class="kucuk">Alan ekle: {sayilar.map((a) => <button key={a.kod} class="cip" onClick={() => ekle(a.ad)}>{a.ad}</button>)}</p>}
      {hata && <p class="hata kucuk">{hata}</p>}
      <div class="satir">
        <button class="dugme sade kucuk" disabled={l.length >= 10} onClick={() => { setL([...l, { ad: '', formul: '' }]); setOdak(l.length); }}>Sütun ekle</button>
        <span class="bosluk" />
        <button class="dugme kucuk" onClick={kapat}>Vazgeç</button>
        <button class="dugme ana kucuk" onClick={() => void kaydet()}>Kaydet</button>
      </div>
    </section>
  );
}

function Karsilastirma({ satirlar, sutunlar, yazi, kapat }: { satirlar: Satir[]; sutunlar: Sutun[]; yazi: (s: Satir, c: Sutun) => string; kapat: () => void }) {
  const [farkli, setFarkli] = useState(false);
  const satirlarim = sutunlar.map((c) => ({ c, l: satirlar.map((s) => yazi(s, c)) })).filter(({ l }) => l.some(Boolean));
  const fark = (l: string[]) => new Set(l.map((x) => x.trim())).size > 1;
  const gorunen = farkli ? satirlarim.filter(({ l }) => fark(l)) : satirlarim;
  return (
    <section class="kart dunya-tablosu-panel" aria-label="Yan yana karşılaştırma">
      <div class="satir"><h3 style="margin:0">Yan yana</h3><span class="bosluk" />
        <label class="satir kucuk"><input type="checkbox" checked={farkli} onChange={(e) => setFarkli((e.target as HTMLInputElement).checked)} /> Yalnız farklı olanlar</label>
        <button class="dugme sade kucuk" onClick={kapat}>Kapat</button></div>
      <div class="dunya-tablosu-kap">
        <table class="dunya-tablosu-tablo karsilastirma-tablosu">
          <thead><tr><th /> {satirlar.map((s) => <th key={s.kod}>{s.ad}</th>)}</tr></thead>
          <tbody>
            {gorunen.map(({ c, l }) => (
              <tr key={c.kod} class={fark(l) ? 'farkli' : undefined}>
                <th scope="row">{c.ad}</th>
                {l.map((x, i) => <td key={i}>{x || <span class="soluk">—</span>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!gorunen.length && <p class="soluk kucuk">{farkli ? 'Dolu alanların hepsi aynı.' : 'Bu kayıtların dolu alanı yok.'}</p>}
      <p class="soluk kucuk">Farklı değerli satırlar işaretlidir. Yalnız yazılan değerler karşılaştırılır; anlamları yorumlanmaz.</p>
    </section>
  );
}

const DURUM_ADI: Record<TabloAktarimi['satirlar'][number]['durum'], string> = { yeni: 'Yeni kayıt', guncellenecek: 'Güncellenecek', atlandi: 'Atlanacak', hatali: 'Alınamaz' };

function YapistirPaneli({ istemci, evren, t, kapat }: { istemci: Istemci; evren: string; t: DunyaTablosu; kapat: () => void }) {
  const [metin, setMetin] = useState('');
  const [guncelle, setGuncelle] = useState(false);
  const [on, setOn] = useState<TabloAktarimi | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [bitti, setBitti] = useState<string | null>(null);
  const satirlar = () => tabloOku(metin);
  const onizle = (g = guncelle) => istemci.iste('tabloAktar', { evren, tur: t.tur, satirlar: satirlar(), guncelle: g, dene: true }).then((x) => { setOn(x); setHata(null); }, (e) => { setOn(null); setHata(hataYaz(e)); });
  const aktar = () => istemci.iste('tabloAktar', { evren, tur: t.tur, satirlar: satirlar(), guncelle, dene: false }).then((x) => {
    setBitti(`${x.yeni} kayıt eklendi${x.guncellenen ? `, ${x.guncellenen} kayıt güncellendi` : ''}.`); setOn(null); setMetin('');
  }, (e) => setHata(hataYaz(e)));
  const yazilacak = on ? on.yeni + on.guncellenen : 0;
  return (
    <section class="kart dunya-tablosu-panel" aria-label="Tablo yapıştır">
      <h3>Tablo yapıştır</h3>
      <p class="soluk kucuk">Hesap tablosundan kopyaladığınız satırları ya da CSV metnini yapıştırın. İlk satır başlıktır ve “Ad” sütunu gerekir; öbür başlıklar {turBul(t.tur).ad} şablonundaki alan adlarıyla eşlenir (Kısa özet, {t.alanlar.slice(0, 3).map((a) => a.ad).join(', ') || 'alanlar'}…). Eşlenmeyen sütun alınmaz. Önce önizlenir; onaylayınca tek değişiklik olarak yazılır ve geri alınabilir.</p>
      <textarea class="girdi" rows={6} aria-label="Yapıştırılacak tablo" placeholder={`Ad\tKısa özet${t.alanlar[0] ? `\t${t.alanlar[0].ad}` : ''}\n…`} value={metin}
        onInput={(e) => { setMetin((e.target as HTMLTextAreaElement).value); setOn(null); setBitti(null); }} />
      <div class="satir">
        <label class="satir kucuk"><input type="checkbox" checked={guncelle} onChange={(e) => { const g = (e.target as HTMLInputElement).checked; setGuncelle(g); if (on) void onizle(g); }} /> Aynı adlı kayıt varsa onu güncelle (boş hücreler değiştirmez)</label>
        <span class="bosluk" />
        <button class="dugme kucuk" onClick={kapat}>Kapat</button>
        <button class="dugme kucuk" disabled={!metin.trim()} onClick={() => void onizle()}>Önizle</button>
      </div>
      {hata && <p class="hata kucuk">{hata}</p>}
      {bitti && <p class="kucuk" role="status">{bitti}</p>}
      {on && (
        <>
          <p class="kucuk">Sütunlar: {on.sutunlar.map((s, i) => <span key={i} class={`rozet${s.alan ? '' : ' soluk'}`}>{s.baslik || '(boş)'} → {s.ad ?? 'alınmaz'}</span>)}</p>
          <div class="dunya-tablosu-kap kisa">
            <table class="dunya-tablosu-tablo">
              <thead><tr><th>Satır</th><th>Ad</th><th>Durum</th></tr></thead>
              <tbody>{on.satirlar.map((s) => <tr key={s.sira} class={`aktarim-${s.durum}`}><td>{s.sira}</td><td>{s.ad || <span class="soluk">—</span>}</td><td>{DURUM_ADI[s.durum]}{s.hata ? `: ${s.hata}` : ''}</td></tr>)}</tbody>
            </table>
          </div>
          <div class="satir">
            <span class="kucuk">{on.yeni} yeni · {on.guncellenen} güncellenecek · {on.atlanan} atlanacak · {on.hatali} alınamaz</span>
            <span class="bosluk" />
            <button class="dugme ana kucuk" disabled={!yazilacak} onClick={() => void aktar()}>{yazilacak ? `${yazilacak} kaydı yaz` : 'Yazılacak kayıt yok'}</button>
          </div>
        </>
      )}
    </section>
  );
}
