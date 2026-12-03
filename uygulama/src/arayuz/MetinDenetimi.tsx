// Metin denetimi (K45, §5.12) ve inceleme araçları (K46): kurala dayalı taramalar, metin ölçümleri, bulgu inceleme
// akışı ve yazım kararları. Program anlam çıkarmaz (K1); bulgular öneridir, metne dokunulmaz. Gruplar katlı gelir
// ki uzun liste sayfayı aşağı itmesin.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import type { EserYapisi, EvrenSurumu, KisaKayit, MetinBulgusu, MetinDenetimiSonucu, MetinOlcumu, OlcumKarsilastirmasi, YazimKararlari } from '../veri/api';
import { DAGILIM_ETIKETLERI, UZUN_CUMLE } from '../alan/metin-olcumu';

const GRUPLAR: [MetinBulgusu['tur'], string, string][] = [
  ['ek', 'Özel adların ekleri', 'Kayıtlı adlara kesmeyle gelen ekler, adın okunuşuna göre. Okunuş girilmemiş ve yazımdan kestirilemiyorsa yalnız aynı ekin farklı yazılışları gösterilir.'],
  ['karar', 'Yazım kararları', 'Yazım kararları listenizde kaçınılan diye yazdığınız yazılışlar.'],
  ['olgu', 'Kenar olguları', 'Kaydın adı, olgunun konusu ve sizin yazdığınız çelişen yazılış aynı cümlede. Olgular kaydın sayfasında yazılır.'],
  ['dizgi', 'Dizgi', 'Çift boşluk, noktalamadan önce boşluk, kapanmamış tırnak, ara sözde kısa çizgi; metin boyunca karışık kullanılan konuşma çizgisi, tırnak ve üç nokta.'],
  ['tekrar', 'Yakın tekrar', 'Aynı harflerle başlayan sözcükler (ansızın, bakışı, bakışları) kısa bir aralıkta üç ya da daha çok kez. Kayıt adları, sık sözcükler ve “tekrarı sorun değil” dedikleriniz sayılmaz.'],
  ['kalip', 'Kalıp tekrarlar', 'Üç–beş kelimelik aynı söz öbeği seçilen bölümde üç ya da daha çok kez.'],
  ['uzun', 'Uzun cümleler', `${UZUN_CUMLE} kelimeden uzun cümleler.`],
  ['bas', 'Cümle başı tekrarı', 'Art arda üç ya da daha çok cümle aynı sözcükle başlıyor.'],
  ['ritim', 'Tekdüze ritim', 'Art arda beş ya da daha çok cümle aşağı yukarı aynı uzunlukta.'],
];
const PENCERELER = [50, 100, 200];
const SUZGECLER = [['kalan', 'Kalanlar'], ['sonra', 'Sonra bakılacaklar'], ['kalsin', 'Böyle kalsın'], ['hepsi', 'Hepsi']] as const;
type Suzgec = typeof SUZGECLER[number][0];
const sayiYaz = (n: number) => n.toLocaleString('tr-TR');
const yuzde = (n: number) => `%${Math.round(n * 100).toLocaleString('tr-TR')}`;
const uyar = (b: MetinBulgusu, s: Suzgec) => s === 'hepsi' || (s === 'kalan' ? !b.karar : s === 'sonra' ? b.karar?.durum === 'ertelendi' : b.karar?.durum === 'kabul');

export function MetinDenetimiSekmesi({ istemci, evren, surum }: { istemci: Istemci; evren: string; surum: number }) {
  const [eserler, setEserler] = useState<KisaKayit[] | null>(null);
  const [eser, setEser] = useState('');
  const [yapi, setYapi] = useState<EserYapisi | null>(null);
  const [bolum, setBolum] = useState('');
  const [pencere, setPencere] = useState(100);
  const [sonuc, setSonuc] = useState<{ veri: MetinDenetimiSonucu; surum: number; kapsam: string } | null>(null);
  const [mesgul, setMesgul] = useState(false);
  const [hata, setHata] = useState('');
  const [suzgec, setSuzgec] = useState<Suzgec>('kalan');
  const [kararlar, setKararlar] = useState<YazimKararlari | null>(null);
  /** Kendi kararımızdan sonra gelen değişiklik bildirimi denetimi yeniler ("metin değişti" demez). */
  const bekleyen = useRef(false);
  useEffect(() => {
    istemci.iste('eserler', { evren }).then((l) => { setEserler(l); setEser((s) => (s && l.some((x) => x.kod === s) ? s : l[0]?.kod ?? '')); }, () => setEserler([]));
    istemci.iste('yazimKararlari', { evren }).then(setKararlar, () => {});
  }, [evren, surum]);
  useEffect(() => { setBolum(''); setYapi(null); if (eser) istemci.iste('eserYapisi', { evren, eser }).then(setYapi, () => {}); }, [evren, eser]);
  const kapsam = bolum || eser;
  const denetle = async (sessiz = false) => {
    if (!sessiz) { setMesgul(true); setHata(''); }
    try { setSonuc({ veri: await istemci.iste('metinDenetimi', { evren, kapsam, pencere }), surum, kapsam }); }
    catch (x) { setHata((x as Error).message); if (!sessiz) setSonuc(null); }
    finally { if (!sessiz) setMesgul(false); }
  };
  useEffect(() => { if (bekleyen.current && sonuc) { bekleyen.current = false; void denetle(true); } }, [surum]);
  const yap = (is: Promise<unknown>) => { bekleyen.current = true; is.catch((x) => { bekleyen.current = false; setHata((x as Error).message); }); };
  const karar = (b: MetinBulgusu, durum: 'kabul' | 'ertelendi' | null, not?: string) =>
    yap(istemci.iste('metinBulguKarari', { evren, anahtar: b.anahtar!, durum, not: not ?? b.karar?.not ?? '', baslik: `${GRUPLAR.find(([t]) => t === b.tur)?.[1]}: ${b.isaretli.slice(0, 60)}` }));
  const kararlariYaz = (l: YazimKararlari) => { setKararlar(l); yap(istemci.iste('yazimKararlariYaz', { evren, liste: l })); };
  const serbestEkle = (s: string) => { if (kararlar && !kararlar.serbest.includes(s)) kararlariYaz({ ...kararlar, serbest: [...kararlar.serbest, s] }); };

  if (eserler && !eserler.length) return <p class="soluk">Denetlenecek bir eser yok. Önce Yaz sayfasında bir eser ve sahne yazın.</p>;
  const v = sonuc?.veri;
  const toplam = v?.bulgular.length ?? 0;
  const bakilan = v?.bulgular.filter((b) => b.karar?.durum === 'kabul').length ?? 0;
  const sayi = (s: Suzgec) => v?.bulgular.filter((b) => uyar(b, s)).length ?? 0;
  return (
    <section class="metin-denetimi" aria-label="Metin denetimi">
      <p class="soluk">Program yalnız harflere, işaretlere ve kayıtlı adlarınıza bakar; cümlenin anlamını çıkarmaz. Her bulgu bir öneridir, metne dokunulmaz.</p>
      <div class="satir denetim-secimi">
        <label class="kucuk">Eser{' '}
          <select class="girdi" value={eser} onChange={(e) => { setEser(e.currentTarget.value); setSonuc(null); }}>
            {(eserler ?? []).map((x) => <option key={x.kod} value={x.kod}>{x.ad}</option>)}
          </select>
        </label>
        {!!yapi?.bolumler.length && (
          <label class="kucuk">Bölüm{' '}
            <select class="girdi" value={bolum} onChange={(e) => { setBolum(e.currentTarget.value); setSonuc(null); }}>
              <option value="">Bütün eser</option>
              {yapi.bolumler.map((b) => <option key={b.kod} value={b.kod}>{b.ad}</option>)}
            </select>
          </label>
        )}
        <label class="kucuk">Tekrar aralığı{' '}
          <select class="girdi" value={pencere} onChange={(e) => { setPencere(Number(e.currentTarget.value)); setSonuc(null); }}>
            {PENCERELER.map((p) => <option key={p} value={p}>{p} kelime</option>)}
          </select>
        </label>
        <button class="dugme ana" disabled={!kapsam || mesgul} onClick={() => denetle()}>{mesgul ? 'Denetleniyor…' : 'Denetle'}</button>
      </div>
      {hata && <p class="hata" role="alert">{hata}</p>}
      {v && (
        <>
          <p class="kucuk" role="status">
            {sayiYaz(v.sahne)} sahne, {sayiYaz(v.kelime)} kelime tarandı · {toplam ? `${sayiYaz(toplam)} bulgu` : 'bulgu yok'}
            {v.kesildi && ' (ilk 1.500 bulgu gösteriliyor)'}
            {sonuc.surum !== surum && !bekleyen.current && <span class="soluk"> · metin değişti, yeniden denetleyin</span>}
          </p>
          <Olcumler o={v.olcum} evren={evren}>
            <SurumKarsilastirmasi istemci={istemci} evren={evren} kapsam={sonuc.kapsam} surum={surum} oncesi={() => { bekleyen.current = true; }} />
          </Olcumler>
          {toplam > 0 && (
            <div class="inceleme-ilerleme">
              <div class="satir">
                <strong class="kucuk">Gözden geçirme</strong>
                <span class="kucuk soluk">{sayiYaz(bakilan)} / {sayiYaz(toplam)} bulguya “böyle kalsın” dediniz ({yuzde(bakilan / toplam)}). Düzelttiğiniz bulgu yeniden denetleyince listeden çıkar.</span>
              </div>
              <div class="ilerleme-cubugu" role="progressbar" aria-valuemin={0} aria-valuemax={toplam} aria-valuenow={bakilan} aria-label="Gözden geçirilen bulgular"><span style={{ width: `${(bakilan / toplam) * 100}%` }} /></div>
              <div class="satir" role="group" aria-label="Bulguları süz">
                {SUZGECLER.map(([k, ad]) => <button key={k} type="button" class={suzgec === k ? 'suzgec-cipi secili' : 'suzgec-cipi'} aria-pressed={suzgec === k} onClick={() => setSuzgec(k)}>{ad} · {sayiYaz(sayi(k))}</button>)}
              </div>
            </div>
          )}
          {GRUPLAR.map(([tur, ad, aciklama]) => {
            const hepsi = v.bulgular.filter((b) => b.tur === tur);
            const l = hepsi.filter((b) => uyar(b, suzgec));
            if ((tur === 'karar' || tur === 'olgu') && !hepsi.length) return null;
            return (
              <details key={`${sonuc.kapsam}-${tur}`} class="katlanir denetim-grubu">
                <summary><strong>{ad}</strong> <span class="soluk kucuk">· {l.length ? sayiYaz(l.length) : 'yok'}{l.length !== hepsi.length && ` (bütünü ${sayiYaz(hepsi.length)})`}</span></summary>
                <p class="soluk kucuk">{aciklama}</p>
                {l.length > 0 && <BulguListesi evren={evren} l={l} karar={karar} serbest={serbestEkle} />}
              </details>
            );
          })}
        </>
      )}
      {kararlar && <KararListesi k={kararlar} yaz={kararlariYaz} />}
    </section>
  );
}

function Olcumler({ o, evren, children }: { o: MetinOlcumu; evren: string; children?: preact.ComponentChildren }) {
  const enCok = Math.max(1, ...o.dagilim);
  const kutular: [string, string, string?][] = [
    ['Ortalama cümle', `${sayiYaz(o.ortCumle)} kelime`, `En uzunu ${sayiYaz(o.enUzunCumle)}`],
    ['Ortalama paragraf', `${sayiYaz(o.ortParagraf)} kelime`, `${sayiYaz(o.paragraf)} paragraf`],
    ['Diyalog', yuzde(o.diyalog), 'Konuşma içindeki kelimeler'],
    ['Okunabilirlik', o.okunabilirlik === null ? '–' : sayiYaz(o.okunabilirlik), o.okunabilirlikDuzeyi],
    ['Kelime çeşitliliği', yuzde(o.cesitlilik), 'Her 100 kelimede farklı kelime'],
    ['Dolgu sözcükleri', `binde ${sayiYaz(o.dolguBinde)}`, o.dolgu.slice(0, 3).map((x) => x.kelime).join(', ') || 'yok'],
  ];
  return (
    <details class="katlanir denetim-grubu olcumler" open>
      <summary><strong>Ölçümler</strong> <span class="soluk kucuk">· {sayiYaz(o.cumle)} cümle</span></summary>
      <div class="olcum-kutulari">
        {kutular.map(([ad, deger, alt]) => <div key={ad} class="olcum-kutusu"><span class="soluk kucuk">{ad}</span><strong>{deger}</strong>{alt && <span class="soluk kucuk">{alt}</span>}</div>)}
      </div>
      <p class="soluk kucuk">Okunabilirlik Ateşman'ın Türkçe ölçüsüdür (0–100; yüksek, kolay okunur): kelimedeki hece ve cümledeki kelime sayısından hesaplanır. Ritmin çeşitliliği: cümle uzunluklarının sapması {sayiYaz(o.sapma)} kelime.</p>
      <div class="olcum-ikili">
        <div>
          <h4 class="kucuk">Cümle uzunluğu</h4>
          <div class="dagilim" role="img" aria-label={`Cümle uzunluğu dağılımı: ${DAGILIM_ETIKETLERI.map((e, i) => `${e} kelime ${o.dagilim[i]}`).join(', ')}`}>
            {o.dagilim.map((n, i) => (
              <div key={i} class="dagilim-satiri"><span class="kucuk soluk">{DAGILIM_ETIKETLERI[i]}</span><span class="dagilim-cubugu"><span style={{ width: `${(n / enCok) * 100}%` }} /></span><span class="kucuk">{sayiYaz(n)}</span></div>
            ))}
          </div>
        </div>
        <div>
          <h4 class="kucuk">Sık kelimeler</h4>
          <p class="sik-kelimeler">{o.sikKelimeler.slice(0, 18).map((x) => <span key={x.kelime} class="etiket">{x.kelime} <span class="soluk">{sayiYaz(x.sayi)}</span></span>)}</p>
          {o.dolgu.length > 0 && <><h4 class="kucuk">Dolgu sözcükleri</h4><p class="sik-kelimeler">{o.dolgu.map((x) => <span key={x.kelime} class="etiket">{x.kelime} <span class="soluk">{sayiYaz(x.sayi)}</span></span>)}</p></>}
        </div>
      </div>
      {o.sahneler.length > 1 && (
        <div class="tablo-kap">
          <table class="matris olcum-tablosu">
            <thead><tr><th scope="col">Sahne</th><th scope="col">Kelime</th><th scope="col">Ortalama cümle</th><th scope="col">Diyalog</th><th scope="col">Okunabilirlik</th></tr></thead>
            <tbody>{o.sahneler.map((s) => (
              <tr key={s.kod}><th scope="row"><a href={`#/e/${evren}/yaz/${s.kod}`}>{s.ad}</a></th><td>{sayiYaz(s.kelime)}</td><td>{sayiYaz(s.ortCumle)}</td><td>{yuzde(s.diyalog)}</td><td>{s.okunabilirlik ?? '–'}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {children}
    </details>
  );
}

const KIYAS: [string, (o: MetinOlcumu) => number | null, (n: number) => string, boolean?][] = [
  ['Kelime', (o) => o.kelime, sayiYaz],
  ['Cümle', (o) => o.cumle, sayiYaz],
  ['Ortalama cümle (kelime)', (o) => o.ortCumle, sayiYaz],
  ['En uzun cümle (kelime)', (o) => o.enUzunCumle, sayiYaz],
  ['Ritmin çeşitliliği (sapma)', (o) => o.sapma, sayiYaz],
  ['Diyalog', (o) => o.diyalog, yuzde, true],
  ['Okunabilirlik', (o) => o.okunabilirlik, sayiYaz],
  ['Kelime çeşitliliği', (o) => o.cesitlilik, yuzde, true],
  ['Dolgu sözcükleri (binde)', (o) => o.dolguBinde, sayiYaz],
];
const tarihYaz = (t: number) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

/** Taslakları ölçümle karşılaştırma (K46, öneri 17): adlandırılmış sürümle bugünkü metin. */
function SurumKarsilastirmasi({ istemci, evren, kapsam, surum, oncesi }: { istemci: Istemci; evren: string; kapsam: string; surum: number; oncesi: () => void }) {
  const [surumler, setSurumler] = useState<EvrenSurumu[] | null>(null);
  const [secili, setSecili] = useState('');
  const [k, setK] = useState<OlcumKarsilastirmasi | null>(null);
  const [ad, setAd] = useState('');
  const [hata, setHata] = useState('');
  useEffect(() => { istemci.iste('surumler', { evren }).then(setSurumler, () => setSurumler(null)); }, [evren, surum]);
  useEffect(() => {
    setK(null); setHata('');
    if (secili) istemci.iste('metinOlcumuKarsilastir', { evren, kapsam, surum: secili }).then(setK, (e) => setHata(String(e?.message ?? e)));
  }, [secili, kapsam, surum]);
  if (!surumler) return null;
  const sakla = async () => {
    setHata('');
    oncesi();
    try { const r = await istemci.iste('surumOlustur', { evren, ad: ad.trim() || `Taslak, ${tarihYaz(Date.now())}` }); setAd(''); setSecili(r.kod); }
    catch (e) { setHata(String((e as Error)?.message ?? e)); }
  };
  return (
    <div class="olcum-kiyasi">
      <h4 class="kucuk">Taslakla karşılaştır</h4>
      <p class="soluk kucuk">Düzeltmeye başlamadan önce bugünkü hâli adlandırılmış sürüm olarak saklayın; sonra o sürümü seçip ölçümlerin nasıl değiştiğini görün.</p>
      <div class="satir">
        <label class="kucuk">Sürüm{' '}
          <select class="girdi" value={secili} onChange={(e) => setSecili(e.currentTarget.value)}>
            <option value="">Seçin</option>
            {surumler.map((s) => <option key={s.kod} value={s.kod}>{s.ad} · {tarihYaz(s.olusturma)}</option>)}
          </select>
        </label>
        <input class="girdi" value={ad} placeholder="Sürüm adı (ör. İlk taslak)" maxLength={120} aria-label="Yeni sürümün adı" onInput={(e) => setAd(e.currentTarget.value)} />
        <button type="button" class="dugme" onClick={sakla}>Bugünkü hâli sakla</button>
      </div>
      {hata && <p class="hata" role="alert">{hata}</p>}
      {k && !k.once && <p class="soluk kucuk">Bu eser ya da bölüm “{k.surum.ad}” sürümünde yok.</p>}
      {k?.once && (
        <div class="tablo-kap">
          <table class="matris olcum-tablosu">
            <thead><tr><th scope="col">Ölçüm</th><th scope="col">{k.surum.ad}</th><th scope="col">Bugün</th><th scope="col">Değişim</th></tr></thead>
            <tbody>{KIYAS.map(([etiket, al, yaz, oran]) => {
              const a = al(k.once!), b = al(k.simdi);
              const f = a === null || b === null ? null : Math.round((b - a) * (oran ? 1000 : 10)) / (oran ? 1000 : 10);
              return (
                <tr key={etiket}><th scope="row">{etiket}</th><td>{a === null ? '–' : yaz(a)}</td><td>{b === null ? '–' : yaz(b)}</td>
                  <td class={f ? 'olcum-farki' : 'soluk'}>{f === null ? '–' : f === 0 ? 'aynı' : `${f > 0 ? '+' : '−'}${oran ? `${sayiYaz(Math.round(Math.abs(f) * 1000) / 10)} puan` : sayiYaz(Math.abs(f))}`}</td></tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function BulguListesi({ evren, l, karar, serbest }: { evren: string; l: MetinBulgusu[]; karar: (b: MetinBulgusu, d: 'kabul' | 'ertelendi' | null, not?: string) => void; serbest: (s: string) => void }) {
  const sahneler = [...new Map(l.map((b) => [b.sahne.kod, b.sahne])).values()];
  return (
    <div class="bul-sonuclari">
      {sahneler.map((s) => (
        <section key={s.kod}>
          <h3><a href={`#/e/${evren}/yaz/${s.kod}`}>{s.ad}</a></h3>
          {l.filter((b) => b.sahne.kod === s.kod).map((b) => <Bulgu key={b.anahtar} b={b} evren={evren} karar={karar} serbest={serbest} />)}
        </section>
      ))}
    </div>
  );
}

function Bulgu({ b, evren, karar, serbest }: { b: MetinBulgusu; evren: string; karar: (b: MetinBulgusu, d: 'kabul' | 'ertelendi' | null, not?: string) => void; serbest: (s: string) => void }) {
  const [notAcik, setNotAcik] = useState(false);
  const [not, setNot] = useState(b.karar?.not ?? '');
  return (
    <div class={`bul-eslesme denetim-bulgusu${b.karar ? ` karar-${b.karar.durum}` : ''}`}>
      <span>{b.once}<mark>{b.isaretli.replace(/ /g, ' ') || ' '}</mark>{b.sonra}</span>
      <span class="soluk kucuk">{b.mesaj}{b.kayit && <> · <a href={`#/e/${evren}/k/${b.kayit}`}>Kaydı aç</a></>}</span>
      {b.karar?.not && !notAcik && <span class="kucuk bulgu-notu">Not: {b.karar.not}</span>}
      {b.anahtar && (
        <span class="satir bulgu-eylemleri">
          <a class="dugme sade kucuk" href={`#/e/${evren}/yaz/${b.sahne.kod}`}>Düzelt</a>
          {b.karar?.durum !== 'kabul' && <button type="button" class="dugme sade kucuk" onClick={() => karar(b, 'kabul')}>Böyle kalsın</button>}
          {b.karar?.durum !== 'ertelendi' && <button type="button" class="dugme sade kucuk" onClick={() => karar(b, 'ertelendi')}>Sonra bak</button>}
          {b.karar && <button type="button" class="dugme sade kucuk" onClick={() => karar(b, null, '')}>Kararı kaldır</button>}
          <button type="button" class="dugme sade kucuk" aria-expanded={notAcik} onClick={() => setNotAcik(!notAcik)}>{b.karar?.not ? 'Notu düzenle' : 'Not ekle'}</button>
          {b.tur === 'tekrar' && b.sozcuk && <button type="button" class="dugme sade kucuk" onClick={() => serbest(b.sozcuk!)}>“{b.sozcuk}” tekrarı sorun değil</button>}
          {b.karar && <span class={`etiket karar-cipi karar-${b.karar.durum}`}>{b.karar.durum === 'kabul' ? 'Böyle kalsın' : 'Sonra bakılacak'}</span>}
        </span>
      )}
      {notAcik && (
        <span class="satir bulgu-not-formu">
          <input class="girdi kucuk-girdi" lang="tr" maxLength={500} aria-label="Bulguya not" placeholder="Bu bulgu için notunuz" value={not} onInput={(e) => setNot((e.target as HTMLInputElement).value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { karar(b, b.karar?.durum ?? 'ertelendi', not); setNotAcik(false); } }} />
          <button type="button" class="dugme kucuk" onClick={() => { karar(b, b.karar?.durum ?? 'ertelendi', not); setNotAcik(false); }}>Kaydet</button>
        </span>
      )}
    </div>
  );
}

/** Yazım kararları listesi ve "tekrarı sorun değil" sözcükleri (K46). */
function KararListesi({ k, yaz }: { k: YazimKararlari; yaz: (l: YazimKararlari) => void }) {
  const [dogru, setDogru] = useState('');
  const [yanlis, setYanlis] = useState('');
  const [not, setNot] = useState('');
  const [sozcuk, setSozcuk] = useState('');
  const ekle = () => {
    if (!dogru.trim()) return;
    yaz({ ...k, kararlar: [...k.kararlar.filter((x) => x.dogru.toLocaleLowerCase('tr-TR') !== dogru.trim().toLocaleLowerCase('tr-TR')), { dogru: dogru.trim(), yanlislar: yanlis.split(',').map((x) => x.trim()).filter(Boolean), not: not.trim() }] });
    setDogru(''); setYanlis(''); setNot('');
  };
  return (
    <details class="katlanir denetim-grubu yazim-kararlari">
      <summary><strong>Yazım kararlarınız</strong> <span class="soluk kucuk">· {k.kararlar.length ? sayiYaz(k.kararlar.length) : 'yok'}</span></summary>
      <p class="soluk kucuk">Bir sözcüğü hep nasıl yazacağınızı ve hangi yazılışlardan kaçındığınızı yazın; denetim kaçınılan yazılışları bulur. Liste bütün evren içindir.</p>
      {k.kararlar.length > 0 && (
        <ul class="karar-listesi">{k.kararlar.map((x) => (
          <li key={x.dogru} class="satir">
            <strong>{x.dogru}</strong>
            {x.yanlislar.length > 0 && <span class="soluk kucuk">değil: {x.yanlislar.join(', ')}</span>}
            {x.not && <span class="kucuk">· {x.not}</span>}
            <span class="bosluk" />
            <button type="button" class="dugme sade kucuk" aria-label={`${x.dogru} kararını sil`} onClick={() => yaz({ ...k, kararlar: k.kararlar.filter((y) => y !== x) })}>Sil</button>
          </li>
        ))}</ul>
      )}
      <div class="satir karar-formu">
        <input class="girdi kucuk-girdi" lang="tr" aria-label="Doğru yazılış" placeholder="Doğrusu (ör. e-posta)" value={dogru} onInput={(e) => setDogru((e.target as HTMLInputElement).value)} />
        <input class="girdi kucuk-girdi" lang="tr" aria-label="Kaçınılan yazılışlar" placeholder="Kaçınılanlar, virgülle (eposta, e posta)" value={yanlis} onInput={(e) => setYanlis((e.target as HTMLInputElement).value)} />
        <input class="girdi kucuk-girdi" lang="tr" aria-label="Kararın notu" placeholder="Not (isteğe bağlı)" value={not} onInput={(e) => setNot((e.target as HTMLInputElement).value)} onKeyDown={(e) => { if (e.key === 'Enter') ekle(); }} />
        <button type="button" class="dugme kucuk" disabled={!dogru.trim()} onClick={ekle}>Ekle</button>
      </div>
      <h4 class="kucuk">Tekrarı sorun olmayan sözcükler</h4>
      <p class="sik-kelimeler">
        {k.serbest.map((s) => <span key={s} class="etiket">{s} <button type="button" class="baglanti-dugme" aria-label={`${s} sözcüğünü listeden çıkar`} onClick={() => yaz({ ...k, serbest: k.serbest.filter((x) => x !== s) })}>×</button></span>)}
        {!k.serbest.length && <span class="soluk kucuk">Henüz yok. Yakın tekrar bulgusundan ya da buradan ekleyebilirsiniz.</span>}
      </p>
      <div class="satir">
        <input class="girdi kucuk-girdi" lang="tr" aria-label="Tekrarı sorun olmayan sözcük" placeholder="Sözcük" value={sozcuk} onInput={(e) => setSozcuk((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && sozcuk.trim()) { yaz({ ...k, serbest: [...k.serbest, sozcuk.trim().toLocaleLowerCase('tr-TR')] }); setSozcuk(''); } }} />
        <button type="button" class="dugme sade kucuk" disabled={!sozcuk.trim()} onClick={() => { yaz({ ...k, serbest: [...k.serbest, sozcuk.trim().toLocaleLowerCase('tr-TR')] }); setSozcuk(''); }}>Ekle</button>
      </div>
    </details>
  );
}
