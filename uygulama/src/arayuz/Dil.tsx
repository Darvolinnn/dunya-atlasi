// Dil tarihi, ses değişim kuralları, ad üretici (§15-4) ve dil yeterliliği. Türetilen ve üretilen adlar yalnızca
// gösterilir; yazar seçmeden hiçbir kaydın adı değişmez.
import { useEffect, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import type { AdBicimi, DilBilgisi, DilSozcugu, DilTanimi, DilYeterliligi, KisaKayit, KisiDili, SesIzi, TuretilenBicim, UretilenAd, YeterlilikDuzeyi } from '../veri/api';
import { geriAlinabilir } from './onay';
import { KayitSec } from './KayitBolumleri';
import { anlamlari, SOZCUK_SINIFLARI } from '../alan/dil-sozcugu';
import { AlfabeBolumu, AlfabeYazisi, alfabeVar } from './Alfabe';

const hataYaz = (e: unknown) => (e as Error).message;
const bag = (evren: string, k: KisaKayit) => <a href={`#/e/${evren}/k/${k.kod}`}>{k.ad}</a>;
const SOZ_TURLERI: { kod: DilSozcugu['tur']; ad: string }[] = [{ kod: 'kok', ad: 'kök' }, { kod: 'onek', ad: 'ön ek' }, { kod: 'sonek', ad: 'son ek' }];
const DUZEY_ADLARI: Record<YeterlilikDuzeyi, string> = { yok: 'hiç', az: 'az', orta: 'orta', iyi: 'iyi', ana: 'ana dili' };
const BECERILER: { kod: 'konusma' | 'anlama' | 'okuma' | 'yazma'; ad: string }[] = [{ kod: 'konusma', ad: 'Konuşma' }, { kod: 'anlama', ad: 'Anlama' }, { kod: 'okuma', ad: 'Okuma' }, { kod: 'yazma', ad: 'Yazma' }];
const liste = (evren: string, l: KisaKayit[]) => l.map((k, i) => <>{i > 0 && ', '}{bag(evren, k)}</>);

function Iz({ iz }: { iz: SesIzi[] }) {
  if (!iz.length) return <span class="soluk kucuk">hiçbir kural değiştirmedi</span>;
  return <span class="soluk kucuk">{iz.map((x) => `${x.once} → ${x.sonra} (${x.sira + 1}. kural: ${x.kural})`).join(' · ')}</span>;
}

export function DilBolumu({ istemci, evren, kod, ad = 'Bu dil', surum }: { istemci: Istemci; evren: string; kod: string; ad?: string; surum: number }) {
  const [b, setB] = useState<DilBilgisi | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [hece, setHece] = useState('');
  const [kural, setKural] = useState('');
  const [kuralNotu, setKuralNotu] = useState('');
  const [ornek, setOrnek] = useState({ kaynak: '', beklenen: '' });
  const [duzenlenen, setDuzenlenen] = useState<number | null>(null);
  const [sinif, setSinif] = useState({ ad: '', harfler: '' });
  const [dene, setDene] = useState('');
  const [deneme, setDeneme] = useState<{ sonuc: string; iz: SesIzi[] } | null>(null);
  useEffect(() => { istemci.iste('dil', { evren, kod }).then(setB, (x) => setHata(hataYaz(x))); }, [kod, surum]);
  if (!b) return hata ? <p class="hata kucuk">{hata}</p> : null;
  const t = b.tanim;
  const yaz = (yeni: Partial<DilTanimi>) => istemci.iste('dilYaz', { evren, kod, tanim: { ...t, ...yeni } }).then(() => { setHata(null); return true; }, (x) => { setHata(hataYaz(x)); return false; });
  const tasi = (i: number, d: number) => { const l = [...t.kurallar]; const [x] = l.splice(i, 1); l.splice(i + d, 0, x); void yaz({ kurallar: l }); };
  const hataOf = (i: number) => b.kuralHatalari.find((x) => x.sira === i)?.hata;
  return (
    <section class="surecler dil-bolumu" aria-label="Dil tarihi">
      <h2>Ses ve dil tarihi</h2>
      {(b.kaynaklar.length > 0 || b.turevler.length > 0) && (
        <p class="kucuk">{b.kaynaklar.length > 0 && <>Türediği ya da sözcük aldığı dil: {liste(evren, b.kaynaklar)}. </>}{b.turevler.length > 0 && <>Bu dilden türeyen ya da sözcük alan diller: {liste(evren, b.turevler)}.</>}</p>
      )}
      {!b.kaynaklar.length && <p class="soluk kucuk">Bu dilin daha eski bir dönemi ya da kaynağı varsa İlişkiler bölümünden “Türediği ya da sözcük aldığı dil” ilişkisini ekleyin. Aşağıdaki kurallar o dilden gelen sözcüklere uygulanır.</p>}
      {hata && <p class="hata kucuk">{hata}</p>}

      <h3>Ses paleti</h3>
      <p class="soluk kucuk">Ad üretirken kullanılacak heceler.</p>
      <p class="kucuk">{t.heceler.length ? t.heceler.map((h) => (
        <span class="rozet" key={h}>{h} <button class="dugme sade kucuk" aria-label={`${h} hecesini kaldır`} onClick={() => yaz({ heceler: t.heceler.filter((x) => x !== h) })}>×</button> </span>
      )) : <span class="soluk">Hece yok.</span>}</p>
      <form class="satir" onSubmit={(e) => { e.preventDefault(); const l = hece.split(/[\s,]+/).filter(Boolean); if (l.length) void yaz({ heceler: [...t.heceler, ...l] }).then((ok) => ok && setHece('')); }}>
        <input class="girdi" lang="tr" aria-label="Heceler" placeholder="ka, ven, dor…" value={hece} onInput={(e) => setHece((e.target as HTMLInputElement).value)} />
        <button class="dugme kucuk" type="submit">Hece ekle</button>
      </form>

      <h3>Ses sınıfları</h3>
      <p class="soluk kucuk">Hazır sınıflar: V ünlüleri, C ünsüzleri gösterir. Kurallarda büyük harf bir sınıfı, [ptk] adsız bir sınıfı, # sözcük sınırını gösterir. ∅, o konumda ses olmadığını gösterir: “k → ∅” k sesini siler, boşluk eklemez.</p>
      {t.siniflar.length > 0 && <ul class="toplanan-listesi">{t.siniflar.map((s, i) => (
        <li key={s.ad}>{s.ad} = {s.harfler} <button class="dugme sade kucuk" onClick={() => void geriAlinabilir('Ses sınıfı kaldırıldı.', () => yaz({ siniflar: t.siniflar.filter((_, j) => j !== i) }), () => yaz({ siniflar: t.siniflar }))}>Kaldır</button></li>
      ))}</ul>}
      <form class="satir" onSubmit={(e) => { e.preventDefault(); void yaz({ siniflar: [...t.siniflar.filter((s) => s.ad !== sinif.ad.trim()), { ad: sinif.ad.trim(), harfler: sinif.harfler }] }).then((ok) => ok && setSinif({ ad: '', harfler: '' })); }}>
        <input class="girdi" style="width:50px" aria-label="Sınıfın harfi" placeholder="L" value={sinif.ad} onInput={(e) => setSinif({ ...sinif, ad: (e.target as HTMLInputElement).value })} />
        <input class="girdi" lang="tr" aria-label="Sınıftaki sesler" placeholder="l r n" value={sinif.harfler} onInput={(e) => setSinif({ ...sinif, harfler: (e.target as HTMLInputElement).value })} />
        <button class="dugme kucuk" type="submit" disabled={!sinif.ad.trim() || !sinif.harfler.trim()}>Sınıf ekle</button>
      </form>

      <h3>Ses değişim kuralları</h3>
      <p class="soluk kucuk">Kurallar sırayla uygulanır{b.kaynaklar.length ? ` ve şu dillerden gelen sözcükleri değiştirir: ${b.kaynaklar.map((k) => k.ad).join(', ')}` : ''}. Yazılışı: a → b / sol_sağ.</p>
      {t.kurallar.length > 0 && <ol class="toplanan-listesi">{t.kurallar.map((k, i) => (
        <li key={i}><code>{k.kural}</code>{k.not && <span class="soluk kucuk"> · {k.not}</span>}
          {hataOf(i) && <span class="hata kucuk"> · {hataOf(i)}</span>}{' '}
          <button class="dugme sade kucuk" disabled={i === 0} aria-label={`${i + 1}. kuralı yukarı al`} onClick={() => tasi(i, -1)}>↑</button>
          <button class="dugme sade kucuk" disabled={i === t.kurallar.length - 1} aria-label={`${i + 1}. kuralı aşağı al`} onClick={() => tasi(i, 1)}>↓</button>
          <button class="dugme sade kucuk" onClick={() => void geriAlinabilir('Kural kaldırıldı.', () => yaz({ kurallar: t.kurallar.filter((_, j) => j !== i) }), () => yaz({ kurallar: t.kurallar }))}>Kaldır</button></li>
      ))}</ol>}
      <form class="satir" onSubmit={(e) => { e.preventDefault(); void yaz({ kurallar: [...t.kurallar, { kural, not: kuralNotu }] }).then((ok) => { if (ok) { setKural(''); setKuralNotu(''); } }); }}>
        <input class="girdi" style="width:180px" lang="tr" aria-label="Kural" placeholder="k → h / #_" value={kural} onInput={(e) => setKural((e.target as HTMLInputElement).value)} />
        <input class="girdi" style="flex:1;min-width:120px" lang="tr" aria-label="Kuralın notu" placeholder="Not (isteğe bağlı)" value={kuralNotu} onInput={(e) => setKuralNotu((e.target as HTMLInputElement).value)} />
        <button class="dugme kucuk" type="submit" disabled={!kural.trim()}>Kural ekle</button>
      </form>
      <form class="satir" onSubmit={(e) => { e.preventDefault(); istemci.iste('sesDene', { evren, dil: kod, bicim: dene }).then(setDeneme, (x) => setHata(hataYaz(x))); }}>
        <input class="girdi" lang="tr" aria-label="Denenecek sözcük" placeholder="Bir sözcük deneyin" value={dene} onInput={(e) => setDene((e.target as HTMLInputElement).value)} />
        <button class="dugme kucuk" type="submit" disabled={!dene.trim()}>Kuralları uygula</button>
        {deneme && <span class="kucuk"><strong>{deneme.sonuc}</strong> <Iz iz={deneme.iz} /></span>}
      </form>

      <h3>Örnekler</h3>
      <p class="soluk kucuk">Örnekler, kuralların beklendiği gibi işleyip işlemediğini gösterir. Tutmayan örnek işaretlenir; kuralı siz düzeltirsiniz.</p>
      {b.ornekler.length > 0 && <ul class="toplanan-listesi">{b.ornekler.map((o, i) => (
        <li key={i}>{o.kaynak} → <strong>{o.sonuc}</strong>{o.tutuyor === false && <span class="hata kucuk"> · “{o.beklenen}” bekleniyordu, tutmuyor</span>}{o.tutuyor === true && <span class="kucuk"> · tutuyor</span>}
          <div><Iz iz={o.iz} /></div>
          <button class="dugme sade kucuk" onClick={() => void geriAlinabilir('Örnek kaldırıldı.', () => yaz({ ornekler: t.ornekler.filter((_, j) => j !== i) }), () => yaz({ ornekler: t.ornekler }))}>Kaldır</button></li>
      ))}</ul>}
      <form class="satir" onSubmit={(e) => { e.preventDefault(); void yaz({ ornekler: [...t.ornekler, ornek] }).then((ok) => ok && setOrnek({ kaynak: '', beklenen: '' })); }}>
        <input class="girdi" lang="tr" aria-label="Örneğin kaynak biçimi" placeholder="kaynak biçim" value={ornek.kaynak} onInput={(e) => setOrnek({ ...ornek, kaynak: (e.target as HTMLInputElement).value })} />
        <input class="girdi" lang="tr" aria-label="Beklenen biçim" placeholder="beklenen biçim" value={ornek.beklenen} onInput={(e) => setOrnek({ ...ornek, beklenen: (e.target as HTMLInputElement).value })} />
        <button class="dugme kucuk" type="submit" disabled={!ornek.kaynak.trim()}>Örnek ekle</button>
      </form>

      <h3>Sözlük</h3>
      {t.sozluk.length > 0 && <ul class="dil-sozlugu">{t.sozluk.map((s, i) => duzenlenen === i
        ? <li key={i} class="duzenleniyor"><SozcukFormu deger={s} kaydet={(x) => yaz({ sozluk: t.sozluk.map((y, j) => (j === i ? x : y)) }).then((ok) => { if (ok) setDuzenlenen(null); return ok; })} vazgec={() => setDuzenlenen(null)} /></li>
        : (
          <li key={i}>
            <div class="satir dil-sozcugu-ust">
              <strong>{s.bicim}</strong>
              {alfabeVar(b.alfabe) && <AlfabeYazisi metin={s.bicim} alfabe={b.alfabe} etiket={`${s.bicim}, dilin alfabesiyle`} />}
              <span class="soluk kucuk">{[SOZ_TURLERI.find((x) => x.kod === s.tur)!.ad, SOZCUK_SINIFLARI.find((x) => x.kod === s.sinif)?.ad].filter(Boolean).join(', ')}</span>
              <span class="bosluk" />
              <button class="dugme sade kucuk" aria-label={`${s.bicim}: düzenle`} onClick={() => setDuzenlenen(i)}>Düzenle</button>
              <button class="dugme sade kucuk" aria-label={`${s.bicim}: kaldır`} onClick={() => void geriAlinabilir('Sözcük kaldırıldı.', () => yaz({ sozluk: t.sozluk.filter((_, j) => j !== i) }), () => yaz({ sozluk: t.sozluk }))}>Kaldır</button>
            </div>
            {anlamlari(s).length > 1 ? <ol class="dil-anlamlari">{anlamlari(s).map((a, j) => <li key={j}>{a}</li>)}</ol> : s.anlam && <div>{s.anlam}</div>}
            {s.ornek && <div class="dil-ornegi"><i lang="und">{s.ornek}</i>{s.ceviri && <span class="soluk"> · {s.ceviri}</span>}</div>}
          </li>
        ))}</ul>}
      {duzenlenen === -1
        ? <SozcukFormu deger={{ bicim: '', anlam: '', tur: 'kok' }} yeni kaydet={(x) => yaz({ sozluk: [...t.sozluk, x] })} vazgec={() => setDuzenlenen(null)} />
        : <button class="dugme kucuk" onClick={() => setDuzenlenen(-1)}>Sözcük ekle</button>}

      <AlfabeBolumu istemci={istemci} evren={evren} dil={kod} dilAdi={ad} alfabe={b.alfabe} ornek={t.sozluk[0]?.bicim ?? ad} />

      <AdUretici istemci={istemci} evren={evren} dil={kod} sozluk={t.sozluk}
        sozlugeAl={(x) => { const n = t.sozluk.length; return yaz({ sozluk: [...t.sozluk, x] }).then((ok) => { if (ok) setDuzenlenen(n); return ok; }); }} />

      <div class="koken-bolumleri">
        <KokenAgaci istemci={istemci} evren={evren} dil={kod} sozluk={t.sozluk} surum={surum} />
        <BirlesikAd istemci={istemci} evren={evren} dil={kod} dilAdi={ad} sozluk={t.sozluk} />
      </div>

      {b.bilenler.length > 0 && (
        <>
          <h3>Bu dili bilenler</h3>
          <ul class="toplanan-listesi">{b.bilenler.map((x) => <li key={x.iliski}>{bag(evren, x.kisi)} <span class="soluk kucuk">· {yeterlilikYazisi(x.yeterlilik)}</span></li>)}</ul>
        </>
      )}
    </section>
  );
}

const yeterlilikYazisi = (y: DilYeterliligi | null) => !y ? 'yeterliliği yazılmamış'
  : BECERILER.map((b) => `${b.ad.toLocaleLowerCase('tr-TR')}: ${y[b.kod] ? DUZEY_ADLARI[y[b.kod]!] : 'bilinmiyor'}`).join(', ') + (y.not ? ` · ${y.not}` : '');

/** Sözcüğün bütün alanları: biçim, tür, kelime türü, anlamlar (sırayla), örnek cümle ve çevirisi. */
function SozcukFormu({ deger, yeni = false, kaydet, vazgec }: { deger: DilSozcugu; yeni?: boolean; kaydet: (x: DilSozcugu) => Promise<boolean>; vazgec: () => void }) {
  const [s, setS] = useState<DilSozcugu>(deger);
  const [anlamlar, setAnlamlar] = useState<string[]>(() => { const l = anlamlari(deger); return l.length ? l : ['']; });
  const gonder = async () => {
    const [anlam = '', ...diger] = anlamlar.map((a) => a.trim()).filter(Boolean);
    const x: DilSozcugu = { bicim: s.bicim, anlam, tur: s.tur };
    if (s.sinif) x.sinif = s.sinif;
    if (diger.length) x.anlamlar = diger;
    if (s.ornek?.trim()) x.ornek = s.ornek;
    if (s.ceviri?.trim()) x.ceviri = s.ceviri;
    if (await kaydet(x) && yeni) { setS({ bicim: '', anlam: '', tur: s.tur }); setAnlamlar(['']); }
  };
  return (
    <form class="kart sozcuk-formu" aria-label={yeni ? 'Yeni sözcük' : `${deger.bicim}: düzenle`} onSubmit={(e) => { e.preventDefault(); void gonder(); }}>
      <div class="satir">
        <input class="girdi" style="width:130px" lang="und" aria-label="Sözcük" placeholder="kar" value={s.bicim} onInput={(e) => setS({ ...s, bicim: (e.target as HTMLInputElement).value })} />
        <select class="girdi kucuk-secim" aria-label="Kök ya da ek" value={s.tur} onChange={(e) => setS({ ...s, tur: (e.target as HTMLSelectElement).value as DilSozcugu['tur'] })}>
          {SOZ_TURLERI.map((x) => <option value={x.kod}>{x.ad}</option>)}
        </select>
        <select class="girdi kucuk-secim" aria-label="Kelime türü" value={s.sinif ?? ''} onChange={(e) => { const v = (e.target as HTMLSelectElement).value; setS({ ...s, sinif: (v || undefined) as DilSozcugu['sinif'] }); }}>
          <option value="">kelime türü yok</option>
          {SOZCUK_SINIFLARI.map((x) => <option value={x.kod}>{x.ad}</option>)}
        </select>
      </div>
      <ol class="dil-anlamlari">
        {anlamlar.map((a, i) => (
          <li key={i} class="satir">
            <input class="girdi" style="flex:1;min-width:140px" lang="tr" aria-label={`${i + 1}. anlam`} placeholder={i ? 'başka anlamı' : 'anlamı'} value={a}
              onInput={(e) => setAnlamlar(anlamlar.map((x, j) => (j === i ? (e.target as HTMLInputElement).value : x)))} />
            {anlamlar.length > 1 && <button type="button" class="dugme sade kucuk" aria-label={`${i + 1}. anlamı kaldır`} onClick={() => setAnlamlar(anlamlar.filter((_, j) => j !== i))}>×</button>}
          </li>
        ))}
      </ol>
      <button type="button" class="dugme sade kucuk" disabled={anlamlar.length >= 13} onClick={() => setAnlamlar([...anlamlar, ''])}>Başka anlam ekle</button>
      <div class="satir">
        <input class="girdi" style="flex:1;min-width:160px" lang="und" aria-label="Örnek cümle" placeholder="Örnek cümle (bu dilde)" value={s.ornek ?? ''} onInput={(e) => setS({ ...s, ornek: (e.target as HTMLInputElement).value })} />
        <input class="girdi" style="flex:1;min-width:160px" lang="tr" aria-label="Örnek cümlenin çevirisi" placeholder="Çevirisi" value={s.ceviri ?? ''} onInput={(e) => setS({ ...s, ceviri: (e.target as HTMLInputElement).value })} />
      </div>
      <div class="satir">
        <button class="dugme kucuk ana" type="submit" disabled={!s.bicim.trim()}>{yeni ? 'Sözlüğe ekle' : 'Kaydet'}</button>
        <button class="dugme sade kucuk" type="button" onClick={vazgec}>{yeni ? 'Kapat' : 'Vazgeç'}</button>
      </div>
    </form>
  );
}

function AdUretici({ istemci, evren, dil, sozluk, sozlugeAl }: { istemci: Istemci; evren: string; dil: string; sozluk: DilSozcugu[]; sozlugeAl: (x: DilSozcugu) => Promise<boolean> }) {
  const sozlukte = (ad: string) => sozluk.some((s) => s.bicim.toLocaleLowerCase('tr-TR') === ad.toLocaleLowerCase('tr-TR'));
  const [kip, setKip] = useState<'hece' | 'bicim'>('hece');
  const [enAz, setEnAz] = useState(2);
  const [enCok, setEnCok] = useState(3);
  const [l, setL] = useState<UretilenAd[] | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  return (
    <>
      <h3>Ad üretici</h3>
      <form class="satir" onSubmit={(e) => { e.preventDefault(); istemci.iste('adUret', { evren, dil, kip, enAz, enCok, adet: 12 }).then((x) => { setL(x); setHata(null); }, (x) => { setL(null); setHata(hataYaz(x)); }); }}>
        <select class="girdi kucuk-secim" aria-label="Neyden üretilsin" value={kip} onChange={(e) => setKip((e.target as HTMLSelectElement).value as 'hece' | 'bicim')}>
          <option value="hece">Ses paletinden</option>
          <option value="bicim">Sözlükteki kök ve eklerden</option>
        </select>
        {kip === 'hece' && (
          <>
            <label class="soluk kucuk" for={`en-az-${dil}`}>Hece</label>
            <input id={`en-az-${dil}`} class="girdi" style="width:55px" type="number" min={1} max={6} value={enAz} onInput={(e) => setEnAz(Number((e.target as HTMLInputElement).value))} />
            <span class="soluk kucuk">–</span>
            <input class="girdi" style="width:55px" type="number" min={1} max={6} aria-label="En çok hece" value={enCok} onInput={(e) => setEnCok(Number((e.target as HTMLInputElement).value))} />
          </>
        )}
        <button class="dugme kucuk" type="submit">Ad üret</button>
      </form>
      {hata && <p class="hata kucuk">{hata}</p>}
      {l && <p class="soluk kucuk">Sözlüğe aldığınız adın anlamını siz yazarsınız; sözlükteki parçalardan üretildiyse parçaların anlamı yazılır.</p>}
      {l && <ul class="uretilen-adlar">{l.map((x) => (
        <li key={x.ad}><strong>{x.ad}</strong>{x.parcalar.some((p) => p.anlam) && <span class="soluk kucuk"> · {x.parcalar.map((p) => `${p.bicim} (${p.anlam || '?'})`).join(' + ')}</span>}
          {x.varOlan && <span class="soluk kucuk"> · bu adla bir kayıt var</span>}
          {sozlukte(x.ad) ? <span class="soluk kucuk"> · sözlükte</span>
            : <> <button class="dugme sade kucuk" aria-label={`${x.ad}: sözlüğe al`} onClick={() => void sozlugeAl({ bicim: x.ad.toLocaleLowerCase('tr-TR'), anlam: x.parcalar.every((p) => p.anlam) && x.parcalar.length ? x.parcalar.map((p) => p.anlam).join(' + ') : '', tur: 'kok' })}>Sözlüğe al</button></>}</li>
      ))}</ul>}
    </>
  );
}

// ---------- Köken ağacı ve birleşik ad (K38, C5) ----------

const kuralYazisi = (iz: SesIzi[]) => iz.length ? iz.map((x) => x.kural).join(' · ') : 'değişmedi';
const buyut = (s: string) => (s ? s[0].toLocaleUpperCase('tr-TR') + s.slice(1) : s);
const sade = (s: string) => s.replace(/^-|-$/g, '');

type Agac = { kok: { dil: KisaKayit; bicim: string; anlam: string }; dallar: TuretilenBicim[] };
function AgacDugumu({ dil, bicim, alt, dallar, kok, secili }: { dil: KisaKayit; bicim: string; alt: string; dallar: TuretilenBicim[]; kok: string; secili: string }) {
  // Bu düğümden doğrudan türeyenler: yolun sondan bir önceki halkası bu dil.
  const cocuklar = dallar.filter((d) => d.yol.length >= 2 && d.yol[d.yol.length - 2].kod === dil.kod && (d.yol.length > 2 || dil.kod === kok));
  return (
    <div class="koken-dugum">
      <div class={`koken-kutu${dil.kod === secili ? ' secili' : ''}`}><strong>{bicim}</strong><span class="soluk kucuk">{alt}</span></div>
      {cocuklar.length > 0 && <div class="koken-cocuklar">{cocuklar.map((c) => (
        <div class="koken-dal" key={c.dil.kod}>
          <span class="koken-kural soluk kucuk" title={c.iz.map((x) => `${x.once} → ${x.sonra}`).join(' · ')}>↓ {kuralYazisi(c.iz)}</span>
          <AgacDugumu dil={c.dil} bicim={c.bicim} alt={`${c.dil.ad}${c.kayitli && c.kayitli !== c.bicim ? ` · kayıtlı: ${c.kayitli}` : ''}`} dallar={dallar} kok={kok} secili={secili} />
        </div>
      ))}</div>}
    </div>
  );
}

function KokenAgaci({ istemci, evren, dil, sozluk, surum }: { istemci: Istemci; evren: string; dil: string; sozluk: DilSozcugu[]; surum: number }) {
  const [adlar, setAdlar] = useState<{ kayit: KisaKayit; bicim: string }[]>([]);
  const [secim, setSecim] = useState('');
  const [agac, setAgac] = useState<Agac | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  useEffect(() => { istemci.iste('dilAdlari', { evren, dil }).then(setAdlar, () => setAdlar([])); }, [dil, surum]);
  useEffect(() => {
    if (!secim) { setAgac(null); return; }
    const [tur, deger] = [secim.slice(0, 1), secim.slice(2)];
    istemci.iste('kokenAgaci', tur === 'k' ? { evren, dil, kayit: deger } : { evren, dil, bicim: sade(deger) }).then((x) => { setAgac(x); setHata(null); }, (x) => { setAgac(null); setHata(hataYaz(x)); });
  }, [secim, dil, surum]);
  const baslik = agac ? (secim.startsWith('k:') ? adlar.find((a) => a.kayit.kod === secim.slice(2))?.bicim : sade(secim.slice(2))) : null;
  return (
    <section class="koken-agaci" aria-label="Köken ağacı">
      <h3>Köken ağacı{baslik ? <> · “{baslik}”</> : null}</h3>
      <select class="girdi kucuk-secim" aria-label="Sözcük ya da ad" value={secim} onChange={(e) => setSecim((e.target as HTMLSelectElement).value)}>
        <option value="">Bir sözcük ya da ad seçin</option>
        {sozluk.length > 0 && <optgroup label="Sözlük">{sozluk.map((s, i) => <option key={i} value={`s:${s.bicim}`}>{s.bicim}{s.anlam ? ` · ${s.anlam}` : ''}</option>)}</optgroup>}
        {adlar.length > 0 && <optgroup label="Bu dilde biçimi olan adlar">{adlar.map((a) => <option key={a.kayit.kod} value={`k:${a.kayit.kod}`}>{a.bicim} · {a.kayit.ad}</option>)}</optgroup>}
      </select>
      {hata && <p class="hata kucuk">{hata}</p>}
      {agac && <div class="koken-ciz">
        <AgacDugumu dil={agac.kok.dil} bicim={agac.kok.bicim} alt={`${agac.kok.dil.ad}${agac.kok.anlam ? ` · “${agac.kok.anlam}”` : ''}`} dallar={agac.dallar} kok={agac.kok.dil.kod} secili={dil} />
      </div>}
      {agac && !agac.dallar.length && <p class="soluk kucuk">{agac.kok.dil.ad} dilinden türeyen bir dil kaydı yok.</p>}
      <p class="soluk kucuk">Okun yanında o dilde uygulanan ses değişim kuralları yazar. Bir adın daha eski biçimleri, “Adın dillerdeki biçimleri”nde kaydettiğiniz türetme bağlarından izlenir; program geriye doğru ses değişimi hesaplamaz.</p>
    </section>
  );
}

function BirlesikAd({ istemci, evren, dil, dilAdi, sozluk }: { istemci: Istemci; evren: string; dil: string; dilAdi: string; sozluk: DilSozcugu[] }) {
  const [parcalar, setParcalar] = useState<number[]>([]);
  const [sec, setSec] = useState('');
  const [dallar, setDallar] = useState<TuretilenBicim[] | null>(null);
  const [kayit, setKayit] = useState<{ kod: string; ad: string } | null>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const bicim = buyut(parcalar.map((i) => sade(sozluk[i]?.bicim ?? '')).join(''));
  useEffect(() => {
    if (!bicim) { setDallar(null); return; }
    istemci.iste('adTuret', { evren, dil, bicim }).then((x) => { setDallar(x); setHata(null); }, (x) => setHata(hataYaz(x)));
  }, [bicim, dil]);
  if (!sozluk.length) return <section class="birlesik-ad" aria-label="Birleşik ad"><h3>Birleşik ad</h3><p class="soluk kucuk">Önce sözlüğe kök ya da ek ekleyin.</p></section>;
  const ekle = (d: string, b: string, kd: string | null, kb: string | null) => {
    if (!kayit) return;
    istemci.iste('adBicimiYaz', { evren, kod: kayit.kod, dil: d, bicim: b, kaynakDil: kd, kaynakBicim: kb }).then(() => { setHata(null); setBilgi(`“${b}”, ${kayit.ad} kaydının adlarına eklendi.`); }, (x) => setHata(hataYaz(x)));
  };
  const satirlar = bicim ? [{ dil: { kod: dil, ad: dilAdi, tur: 'dil' }, bicim, kd: null as string | null, kb: null as string | null }, ...(dallar ?? []).map((x) => ({ dil: x.dil, bicim: x.bicim, kd: x.yol[x.yol.length - 2].kod, kb: x.kaynakBicim }))] : [];
  return (
    <section class="birlesik-ad" aria-label="Birleşik ad">
      <h3>Birleşik ad</h3>
      <div class="birlesik-parcalar">
        {parcalar.map((i, n) => { const s = sozluk[i]; return s ? <>{n > 0 && <span class="soluk" aria-hidden="true">+</span>}
          <button type="button" class="cip kitap-cipi" title="Parçayı çıkar" onClick={() => setParcalar(parcalar.filter((_, j) => j !== n))}>{sade(s.bicim)} <span class="soluk">{s.tur === 'kok' ? `“${s.anlam}”` : `${s.anlam || ''} ${SOZ_TURLERI.find((x) => x.kod === s.tur)!.ad}`.trim()}</span></button></> : null; })}
        <select class="girdi kucuk-secim" aria-label="Parça ekle" value={sec} onChange={(e) => { const v = (e.target as HTMLSelectElement).value; if (v !== '') setParcalar([...parcalar, Number(v)].slice(0, 8)); setSec(''); }}>
          <option value="">Parça ekle</option>
          {SOZ_TURLERI.map((t) => <optgroup key={t.kod} label={t.ad}>{sozluk.map((s, i) => s.tur === t.kod ? <option key={i} value={i}>{s.bicim}{s.anlam ? ` · ${s.anlam}` : ''}</option> : null)}</optgroup>)}
        </select>
      </div>
      {bicim && <>
        <div class="satir kucuk"><span class="soluk">Eklenecek kayıt:</span><KayitSec istemci={istemci} evren={evren} secili={kayit} sec={(s) => { setKayit(s); setBilgi(null); }} etiket="Kayıt seç" /></div>
        <table class="birlesik-tablo">
          <thead><tr><th>Dil</th><th>Biçim</th><th /></tr></thead>
          <tbody>{satirlar.map((r) => <tr key={r.dil.kod}><td>{r.dil.ad}</td><td>{r.bicim}</td>
            <td><button type="button" class="baglanti-dugmesi" disabled={!kayit} title={kayit ? undefined : 'Önce kaydı seçin'} onClick={() => ekle(r.dil.kod, r.bicim, r.kd, r.kb)}>Adlara ekle</button></td></tr>)}</tbody>
        </table>
        <p class="soluk kucuk">Anlam: {parcalar.map((i) => sozluk[i]?.anlam || '?').join(' + ')}. Anlam yalnız sözlükteki parçalardan yazılır; program anlam uydurmaz.</p>
      </>}
      {bilgi && <p class="kucuk" role="status">{bilgi}</p>}
      {hata && <p class="hata kucuk">{hata}</p>}
    </section>
  );
}

// ---------- Kaydın dillerdeki biçimleri ----------

export function AdBicimleriBolumu({ istemci, evren, kod, ad, surum }: { istemci: Istemci; evren: string; kod: string; ad: string; surum: number }) {
  const [diller, setDiller] = useState<KisaKayit[]>([]);
  const [bicimler, setBicimler] = useState<AdBicimi[]>([]);
  const [kaynak, setKaynak] = useState('');
  const [bicim, setBicim] = useState(ad);
  const [turetilen, setTuretilen] = useState<TuretilenBicim[] | null>(null);
  const [elle, setElle] = useState({ dil: '', bicim: '' });
  const [hata, setHata] = useState<string | null>(null);
  useEffect(() => {
    istemci.iste('kayitlar', { evren }).then((l) => setDiller(l.filter((k) => k.tur === 'dil').map((k) => ({ kod: k.kod, ad: k.ad, tur: k.tur }))), () => {});
    istemci.iste('adBicimleri', { evren, kod }).then(setBicimler, () => {});
  }, [kod, surum]);
  useEffect(() => { setBicim(ad); }, [ad]);
  if (!diller.length) return null;
  const turet = () => istemci.iste('adTuret', { evren, dil: kaynak, bicim, kayit: kod }).then((x) => { setTuretilen(x); setHata(null); }, (x) => setHata(hataYaz(x)));
  const bagla = (dil: string, b: string, kd: string | null, kb: string | null) =>
    istemci.iste('adBicimiYaz', { evren, kod, dil, bicim: b, kaynakDil: kd, kaynakBicim: kb }).then(() => { setHata(null); if (turetilen) void turet(); }, (x) => setHata(hataYaz(x)));
  return (
    <section class="surecler" aria-label="Adın dillerdeki biçimleri">
      <details open={bicimler.length > 0}>
        <summary><h2 style="display:inline">Adın dillerdeki biçimleri</h2></summary>
        {bicimler.length > 0 && <ul class="toplanan-listesi">{bicimler.map((x) => (
          <li key={x.dil.kod}>{bag(evren, x.dil)}: <strong>{x.bicim}</strong>{x.turetildi && <span class="soluk kucuk"> · {x.turetildi.kaynakDil.ad} “{x.turetildi.kaynakBicim}” biçiminden türetildi</span>}{' '}
            <button class="dugme sade kucuk" onClick={() => void geriAlinabilir('Ad biçimi kaldırıldı.', () => istemci.iste('adBicimiYaz', { evren, kod, dil: x.dil.kod, bicim: null }), () => istemci.iste('adBicimiYaz', { evren, kod, dil: x.dil.kod, bicim: x.bicim, kaynakDil: x.turetildi?.kaynakDil.kod ?? null, kaynakBicim: x.turetildi?.kaynakBicim ?? null })).catch((e) => setHata(hataYaz(e)))}>Kaldır</button>
            <button class="dugme sade kucuk" onClick={() => istemci.iste('kayitListe', { evren, kod, liste: 'lakap', ekle: x.bicim }).then(() => setHata(null), (e) => setHata(hataYaz(e)))}>Lakaplara ekle</button></li>
        ))}</ul>}
        <form class="satir" onSubmit={(e) => { e.preventDefault(); void turet(); }}>
          <select class="girdi kucuk-secim" aria-label="Kaynak dil" value={kaynak} onChange={(e) => setKaynak((e.target as HTMLSelectElement).value)}>
            <option value="">Kaynak dili seçin</option>
            {diller.map((d) => <option value={d.kod}>{d.ad}</option>)}
          </select>
          <input class="girdi" lang="tr" aria-label="Kaynak biçim" value={bicim} onInput={(e) => setBicim((e.target as HTMLInputElement).value)} />
          <button class="dugme kucuk" type="submit" disabled={!kaynak || !bicim.trim()}>Türet</button>
        </form>
        {turetilen && (!turetilen.length ? <p class="soluk kucuk">Bu dilden türeyen bir dil kaydı yok.</p> : (
          <ul class="toplanan-listesi">{turetilen.map((x) => (
            <li key={x.dil.kod}>{bag(evren, x.dil)}: <strong>{x.bicim}</strong> <span class="soluk kucuk">· {x.yol.map((y) => y.ad).join(' → ')}</span>
              {x.hata && <span class="hata kucuk"> · {x.hata}</span>}
              <div><Iz iz={x.iz} /></div>
              {x.kayitli === x.bicim ? <span class="kucuk">Bu kaydın biçimi olarak bağlı.</span>
                : <button class="dugme sade kucuk" onClick={() => bagla(x.dil.kod, x.bicim, x.yol[x.yol.length - 2].kod, x.kaynakBicim)}>{x.kayitli ? `Bağlı biçimi (“${x.kayitli}”) bununla değiştir` : 'Bu kaydın biçimi olarak bağla'}</button>}
            </li>
          ))}</ul>
        ))}
        <form class="satir" onSubmit={(e) => { e.preventDefault(); void bagla(elle.dil, elle.bicim, null, null).then(() => setElle({ dil: '', bicim: '' })); }}>
          <select class="girdi kucuk-secim" aria-label="Elle biçim için dil" value={elle.dil} onChange={(e) => setElle({ ...elle, dil: (e.target as HTMLSelectElement).value })}>
            <option value="">Dil seçin</option>
            {diller.map((d) => <option value={d.kod}>{d.ad}</option>)}
          </select>
          <input class="girdi" lang="tr" aria-label="Elle biçim" placeholder="O dildeki biçimi" value={elle.bicim} onInput={(e) => setElle({ ...elle, bicim: (e.target as HTMLInputElement).value })} />
          <button class="dugme kucuk" type="submit" disabled={!elle.dil || !elle.bicim.trim()}>Elle ekle</button>
        </form>
        {hata && <p class="hata kucuk">{hata}</p>}
      </details>
    </section>
  );
}

// ---------- Dil yeterliliği ----------

export function KisiDilleriBolumu({ istemci, evren, kod, surum }: { istemci: Istemci; evren: string; kod: string; surum: number }) {
  const [l, setL] = useState<KisiDili[]>([]);
  const [hata, setHata] = useState<string | null>(null);
  useEffect(() => { istemci.iste('kisiDilleri', { evren, kod }).then(setL, () => {}); }, [kod, surum]);
  if (!l.length) return null;
  const yaz = (x: KisiDili, alan: keyof DilYeterliligi, v: string) => {
    const y: DilYeterliligi = { konusma: null, anlama: null, okuma: null, yazma: null, not: '', ...x.yeterlilik };
    const yeni = { ...y, [alan]: alan === 'not' ? v : (v || null) } as DilYeterliligi;
    istemci.iste('dilYeterliligiYaz', { evren, iliski: x.iliski, deger: yeni }).then(() => setHata(null), (e) => setHata(hataYaz(e)));
  };
  return (
    <section class="surecler" aria-label="Bildiği diller">
      <h2>Bildiği diller</h2>
      <p class="soluk kucuk">Dil yeterliliği tek bir değerle gösterilmez. Konuşma, anlama, okuma ve yazma ayrı ayrı değerlendirilir. Boş bırakılan beceri bilinmiyor sayılır.</p>
      <ul class="toplanan-listesi">{l.map((x) => (
        <li key={x.iliski}>{bag(evren, x.dil)}
          <div class="satir">
            {BECERILER.map((b) => (
              <label class="kucuk" key={b.kod}>{b.ad}{' '}
                <select class="girdi kucuk-secim" aria-label={`${x.dil.ad} ${b.ad.toLocaleLowerCase('tr-TR')}`} value={x.yeterlilik?.[b.kod] ?? ''} onChange={(e) => yaz(x, b.kod, (e.target as HTMLSelectElement).value)}>
                  <option value="">bilinmiyor</option>
                  {(Object.keys(DUZEY_ADLARI) as YeterlilikDuzeyi[]).map((d) => <option value={d}>{DUZEY_ADLARI[d]}</option>)}
                </select>
              </label>
            ))}
            <input class="girdi" style="flex:1;min-width:120px" lang="tr" aria-label={`${x.dil.ad} notu`} placeholder="Aksan, öğrendiği yer…" value={x.yeterlilik?.not ?? ''} onChange={(e) => yaz(x, 'not', (e.target as HTMLInputElement).value)} />
          </div>
        </li>
      ))}</ul>
      {hata && <p class="hata kucuk">{hata}</p>}
    </section>
  );
}
