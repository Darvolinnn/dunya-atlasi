// Okunabilir dışa aktarma (§10.11): evrenin Markdown klasörü; eserin PDF'i, Word dosyası, EPUB'u ve yazdırılabilir sayfası.
import { CihazOnizlemesi } from './CihazOnizlemesi';
import { useEffect, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import type { CiktiAgaci, CiktiDenetimMaddesi, CiktiSahnesi } from '../veri/api';
import { SAHNE_CALISMA } from '../alan/sablon';
import { KitapGorunumuAyarlari } from './KitapGorunumu';
import { dosyaKaydet } from '../veri/indir';

/** Tablet uygulamasında dosyanın nereye kaydedildiği söylenir. */
export const kaydedildiMetni = (ad: string) => `Tabletin İndirilenler klasörüne kaydedildi: ${ad}`;

const hataYaz = (e: unknown) => (e as Error).message;
/** Dosyayı verir: tarayıcıda/Windows'ta indirme başlatır, tablet uygulamasında İndirilenler'e yazar (kaydedilen ad döner). */
export const indir = (ad: string, veri: Uint8Array, tur: string): Promise<string | null> => dosyaKaydet(ad, veri, tur);

/** Sayfayı görünmez bir çerçevede açıp yazdırma penceresini getirir; oradan "PDF olarak kaydet" seçilir. */
export function yazdir(html: string) {
  const c = document.createElement('iframe');
  c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  c.srcdoc = html;
  c.onload = () => { c.contentWindow?.focus(); c.contentWindow?.print(); setTimeout(() => c.remove(), 60_000); };
  document.body.appendChild(c);
}

export function MarkdownCiktisi({ istemci, evren }: { istemci: Istemci; evren: string }) {
  const [durum, setDurum] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [calisiyor, setCalisiyor] = useState(false);
  const al = async () => {
    setHata(null); setCalisiyor(true);
    try {
      const r = await istemci.iste('markdownDisaAktar', { evren });
      const yer = await dosyaKaydet(r.dosyaAdi, r.veri, 'application/zip');
      setDurum(`${r.kayitSayisi} kayıt ${yer ? `dışa aktarıldı. ${kaydedildiMetni(yer)}.` : 'indirildi.'}${r.eksikGorsel ? ` ${r.eksikGorsel} görsel bu cihazda olmadığı için eklenemedi.` : ''}`);
    } catch (e) { setHata(hataYaz(e)); } finally { setCalisiyor(false); }
  };
  return (
    <div class="kart" style="margin-top:12px">
      <h3>Okumak için dışa aktar (Markdown)</h3>
      <p>Her kayıt ayrı bir Markdown dosyası olur. Bağlantılar [[Ad]] biçiminde korunur; dosyalar Obsidian gibi programlarda açılabilir.</p>
      <p class="soluk kucuk">Bu çıktı okumak içindir. Değişiklik geçmişi, tarihli inançlar, haritalar, takvim hesapları ve hesap kuralları buna girmez; eksiklerin tam listesi klasördeki OKUBENI dosyasındadır. Her şeyi kayıpsız taşımak için yukarıdaki tam yedeği kullanın.</p>
      <div class="satir"><button class="dugme" onClick={al} disabled={calisiyor}>{calisiyor ? 'Hazırlanıyor…' : 'Markdown olarak indir'}</button></div>
      {durum && <p class="kucuk" role="status">{durum}</p>}
      {hata && <p class="hata" role="alert">{hata}</p>}
    </div>
  );
}

const ACIKLAMA = 'Yalnız eserin metni çıkar: bölümler ve sahneler okuma sırasıyla, sahnelerin arasında ayraç. Kayıtlar ve notlar girmez; vazgeçilmiş sahneler de girmez. Word dosyası Word, LibreOffice ya da Google Dokümanlar\'da düzenlenebilir.';

const secimAnahtari = (evren: string, eser: string) => `dunya-atlasi:cikti-disarida:${evren}:${eser}`;
/** Çıktı seçimi bu cihazda eser başına hatırlanır; dışarıda bırakılanlar saklanır ki yeni sahneler kendiliğinden girsin. */
function disaridakileriOku(a: string): Set<string> {
  try { const v = JSON.parse(localStorage.getItem(a) ?? '[]'); return new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []); } catch { return new Set(); }
}
const durumAdi = (k: string | null) => SAHNE_CALISMA.find((d) => d.kod === k)?.ad ?? null;

/** Eserin PDF, Word, EPUB ve yazdırma düğmeleri, girecek sahnelerin seçimiyle; eserin sayfasında ve Yedek sekmesinde aynı. */
const IMLER: Record<CiktiDenetimMaddesi['tur'], [string, string]> = { tamam: ['✓', 'Tamam'], uyari: ['!', 'Bakılmalı'], bilgi: ['i', 'Bilgi'] };

/** Çıktı öncesi denetim (K46): açılınca ve istenince yeniden denetler; indirmeyi engellemez. */
function CiktiDenetimi({ istemci, evren, eser, sahneler }: { istemci: Istemci; evren: string; eser: string; sahneler?: string[] }) {
  const [l, setL] = useState<CiktiDenetimMaddesi[] | null>(null);
  const [acik, setAcik] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const denetle = () => { setHata(null); istemci.iste('ciktiDenetimi', { evren, eser, sahneler }).then(setL, (e) => setHata((e as Error).message)); };
  const anahtar = sahneler?.join(',') ?? '';
  useEffect(() => { if (acik) denetle(); else setL(null); }, [acik, evren, eser, anahtar]);
  const uyari = l?.filter((x) => x.tur === 'uyari').length ?? 0;
  return (
    <details class="cikti-denetimi" onToggle={(e) => setAcik((e.currentTarget as HTMLDetailsElement).open)}>
      <summary class="kucuk"><strong>Çıktıdan önce denetle</strong> <span class="soluk">{l ? (uyari ? `${uyari} madde bakılmalı` : 'bakılacak madde yok') : 'yazar adı, künye, kapak, alternatif metin, boş bölüm, dizgi'}</span></summary>
      {hata && <p class="hata kucuk">{hata}</p>}
      {l && (
        <ul class="cikti-denetim-listesi">
          {l.map((x, i) => (
            <li key={i} class={`denetim-${x.tur}`}>
              <span class="denetim-imi" role="img" aria-label={IMLER[x.tur][1]}>{IMLER[x.tur][0]}</span>
              <span><strong class="kucuk">{x.baslik}</strong>{x.aciklama && <span class="soluk kucuk"> · {x.aciklama}</span>}
                {x.bag === 'metin-denetimi' && <> <a class="kucuk" href={`#/e/${evren}/metin-denetimi`}>Metin denetimini aç</a></>}</span>
            </li>
          ))}
        </ul>
      )}
      {l && <button type="button" class="dugme sade kucuk" onClick={denetle}>Yeniden denetle</button>}
    </details>
  );
}

function CiktiDugmeleri({ istemci, evren, eser }: { istemci: Istemci; evren: string; eser: string | null }) {
  const [basliklar, setBasliklar] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [calisiyor, setCalisiyor] = useState<string | null>(null);
  const [eksikHarf, setEksikHarf] = useState<string[]>([]);
  // Ağaç gelmeden ya da gelemezse çıktı alınmaz: hatırlanan seçim atlanıp bütün eser çıkmasın.
  const [agac, setAgac] = useState<CiktiAgaci | null>(null);
  const [agacHatasi, setAgacHatasi] = useState<string | null>(null);
  const [surum, setSurum] = useState(0);
  const [onizleme, setOnizleme] = useState(false);
  const [disarida, setDisarida] = useState<Set<string>>(() => eser ? disaridakileriOku(secimAnahtari(evren, eser)) : new Set());
  useEffect(() => {
    if (!eser) return;
    istemci.iste('ciktiAgaci', { evren, eser }).then((a) => { setAgac(a); setAgacHatasi(null); }, (e) => setAgacHatasi(hataYaz(e)));
  }, [evren, eser, surum]);
  // Aynı sayfada sahne eklenir ya da esere taşınırsa ağaç yenilenir; dışarıda bırakılanlar korunur, yeni sahne seçili gelir.
  useEffect(() => istemci.dinle((d) => { if (d.evren === evren) setSurum((x) => x + 1); }), [evren]);
  useEffect(() => { setDisarida(eser ? disaridakileriOku(secimAnahtari(evren, eser)) : new Set()); }, [evren, eser]);
  const kaydet = (d: Set<string>) => { setDisarida(d); if (eser) try { localStorage.setItem(secimAnahtari(evren, eser), JSON.stringify([...d])); } catch { /* yok */ } };

  const tum = agac ? [...agac.dogrudan, ...agac.bolumler.flatMap((b) => b.sahneler)] : [];
  const secililer = tum.filter((x) => !disarida.has(x.kod));
  // Bütün sahneler seçiliyse süzgeç gönderilmez: çıktı bütün eserdir.
  const sahneler = disarida.size && tum.some((x) => disarida.has(x.kod)) ? secililer.map((x) => x.kod) : undefined;
  const degistir = (kodlar: string[], gir: boolean) => { const d = new Set(disarida); for (const k of kodlar) if (gir) d.delete(k); else d.add(k); kaydet(d); };
  const hizli = (sec: (x: CiktiSahnesi) => boolean) => kaydet(new Set(tum.filter((x) => !sec(x)).map((x) => x.kod)));

  const [kaydedilen, setKaydedilen] = useState<string | null>(null);
  const calistir = (ad: string, is: (eser: string) => Promise<string | null | void>) => async () => {
    if (!eser) return;
    setHata(null); setEksikHarf([]); setKaydedilen(null); setCalisiyor(ad);
    try { setKaydedilen((await is(eser)) ?? null); } catch (e) { setHata(hataYaz(e)); } finally { setCalisiyor(null); }
  };
  const pdf = calistir('pdf', async (eser) => {
    const r = await istemci.iste('eserKitabi', { evren, eser, sahneBasliklari: basliklar, sahneler });
    const [{ pdfYaz, pdfdeOlmayanlar }, m] = await Promise.all([import('../alan/pdf'), import('./yazi-tipleri')]);
    let yt = await m.kitapYaziTipleri();
    // Literata'da olmayan harf varsa (ses yazısı işaretleri gibi) yedek yazı tipi de gömülür.
    if (pdfdeOlmayanlar(r.kitap, yt).length) yt = { ...yt, yedek: await m.yedekYaziTipleri() };
    const yer = await dosyaKaydet(`${r.dosyaKoku}.pdf`, await pdfYaz(r.kitap, yt), 'application/pdf');
    setEksikHarf(pdfdeOlmayanlar(r.kitap, yt));
    return yer;
  });
  const docx = calistir('docx', async (eser) => {
    const r = await istemci.iste('docxYaz', { evren, eser, sahneBasliklari: basliklar, sahneler });
    return dosyaKaydet(r.dosyaAdi, r.veri, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  });
  const epub = calistir('epub', async (eser) => {
    const r = await istemci.iste('epubYaz', { evren, eser, sahneBasliklari: basliklar, sahneler });
    return dosyaKaydet(r.dosyaAdi, r.veri, 'application/epub+zip');
  });
  const yazdirma = calistir('yazdir', async (eser) => yazdir((await istemci.iste('eserBaskiSayfasi', { evren, eser, sahneBasliklari: basliklar, sahneler })).html));
  const sahneSatiri = (x: CiktiSahnesi) => (
    <li key={x.kod}>
      <label><input type="checkbox" checked={!disarida.has(x.kod)} onChange={(e) => degistir([x.kod], (e.target as HTMLInputElement).checked)} /> {x.ad}</label>
      {' '}{durumAdi(x.calisma) && <span class="rozet">{durumAdi(x.calisma)}</span>}
      {!x.metinli && <span class="soluk kucuk"> · metni yok</span>}
    </li>
  );
  const bos = tum.length > 0 && !secililer.length;
  const kapali = !eser || !agac || bos || !!calisiyor;
  return (
    <>
      {agac && tum.length > 0 && (
        <details class="cikti-secimi">
          <summary class="kucuk">Nelerin gireceğini seçin <span class="soluk">({secililer.length === tum.length ? `${tum.length} sahnenin hepsi seçili` : `${tum.length} sahneden ${secililer.length} tanesi seçili`})</span></summary>
          <div class="satir kucuk">
            <span class="soluk">Hızlı seçim:</span>
            <button class="dugme sade kucuk" onClick={() => hizli(() => true)}>Hepsi</button>
            <button class="dugme sade kucuk" onClick={() => hizli((x) => x.calisma === 'gozden_gecirildi')}>Yalnız “Gözden geçirildi”</button>
            <button class="dugme sade kucuk" onClick={() => hizli((x) => x.calisma !== 'planlandi')}>“Planlandı” hariç</button>
          </div>
          <ul class="cikti-agaci kucuk">
            {agac.dogrudan.length > 0 && <li><strong>{agac.bolumler.length ? 'Giriş' : 'Sahneler'}</strong><ul>{agac.dogrudan.map(sahneSatiri)}</ul></li>}
            {agac.bolumler.map((b) => {
              const kodlar = b.sahneler.map((x) => x.kod);
              const secili = kodlar.filter((k) => !disarida.has(k)).length;
              return (
                <li key={b.kod}>
                  <label><input type="checkbox" checked={kodlar.length > 0 && secili === kodlar.length} disabled={!kodlar.length}
                    ref={(el) => { if (el) el.indeterminate = secili > 0 && secili < kodlar.length; }}
                    onChange={(e) => degistir(kodlar, (e.target as HTMLInputElement).checked)} /> <strong>{b.ad}</strong></label>
                  {kodlar.length ? <ul>{b.sahneler.map(sahneSatiri)}</ul> : <span class="soluk kucuk"> · sahnesi yok</span>}
                </li>
              );
            })}
          </ul>
          <p class="soluk kucuk">Seçim bu cihazda bu eser için hatırlanır. Sonradan eklenen sahneler kendiliğinden seçili gelir.</p>
        </details>
      )}
      {eser && agac && tum.length > 0 && !bos && <KitapGorunumuAyarlari istemci={istemci} evren={evren} eser={eser} sahneler={sahneler} sahneBasliklari={basliklar} />}
      {eser && agac && tum.length > 0 && !bos && <CiktiDenetimi istemci={istemci} evren={evren} eser={eser} sahneler={sahneler} />}
      <div class="satir">
        <label class="kucuk"><input type="checkbox" checked={basliklar} onChange={(e) => setBasliklar((e.target as HTMLInputElement).checked)} /> Sahne adlarını başlık olarak yaz</label>
      </div>
      <div class="satir">
        <button class="dugme kucuk" onClick={pdf} disabled={kapali}>{calisiyor === 'pdf' ? 'Hazırlanıyor…' : 'PDF indir'}</button>
        <button class="dugme kucuk" onClick={docx} disabled={kapali}>{calisiyor === 'docx' ? 'Hazırlanıyor…' : 'Word (.docx) indir'}</button>
        <button class="dugme kucuk" onClick={epub} disabled={kapali}>{calisiyor === 'epub' ? 'Hazırlanıyor…' : 'EPUB indir'}</button>
        <button class="dugme kucuk" onClick={yazdirma} disabled={kapali}>Yazdır</button>
        <button class="dugme kucuk" onClick={() => setOnizleme(true)} disabled={kapali}>Cihazda önizle</button>
        {bos && <span class="soluk kucuk">Çıktıya girecek sahne seçilmedi.</span>}
        {eser && !agac && !agacHatasi && <span class="soluk kucuk">Bölümler okunuyor…</span>}
      </div>
      {onizleme && eser && <CihazOnizlemesi istemci={istemci} evren={evren} eser={eser} sahneBasliklari={basliklar} sahneler={sahneler} kapat={() => setOnizleme(false)} />}
      {agacHatasi && <p class="hata kucuk">Bölüm ve sahneler okunamadı, çıktı alınamıyor: {agacHatasi}</p>}
      {kaydedilen && <p class="kucuk" role="status">{kaydedildiMetni(kaydedilen)}.</p>}
      {hata && <p class="hata kucuk" role="alert">{hata}</p>}
      {eksikHarf.length > 0 && <p class="soluk kucuk" role="status">PDF'nin yazı tipinde olmayan karakterler boş çıktı: {eksikHarf.slice(0, 12).join(' ')}{eksikHarf.length > 12 ? ' …' : ''}. Word ve EPUB çıktısında görünürler.</p>}
    </>
  );
}

export function EserCiktisi({ istemci, evren, eser }: { istemci: Istemci; evren: string; eser: string }) {
  return (
    <section class="surecler" aria-label="Eserin çıktısı">
      <h2>Çıktı</h2>
      <p class="soluk kucuk">{ACIKLAMA}</p>
      <CiktiDugmeleri istemci={istemci} evren={evren} eser={eser} />
    </section>
  );
}

/** Yedek sekmesinde: bir eser seçilip metni dışa aktarılır. */
export function EserDisaAktarma({ istemci, evren, surum }: { istemci: Istemci; evren: string; surum: number }) {
  const [eserler, setEserler] = useState<{ kod: string; ad: string }[] | null>(null);
  const [secili, setSecili] = useState<string | null>(null);
  useEffect(() => {
    istemci.iste('eserler', { evren }).then((l) => { setEserler(l); setSecili((s) => s && l.some((x) => x.kod === s) ? s : l[0]?.kod ?? null); }, () => setEserler([]));
  }, [istemci, evren, surum]);
  return (
    <div class="kart" style="margin-top:12px">
      <h3>Eseri dışa aktar (PDF, Word, EPUB)</h3>
      <p>{ACIKLAMA}</p>
      {eserler && !eserler.length ? <p class="soluk kucuk">Henüz eser yok. Yaz sayfasından bir eser oluşturun.</p> : (
        <>
          {eserler?.length === 1 && <p class="kucuk">Eser: <strong>{eserler[0].ad}</strong></p>}
          {eserler && eserler.length > 1 && (
            <div class="satir"><label class="kucuk">Eser <select value={secili ?? ''} onChange={(e) => setSecili((e.target as HTMLSelectElement).value)}>
              {eserler.map((x) => <option key={x.kod} value={x.kod}>{x.ad}</option>)}
            </select></label></div>
          )}
          <CiktiDugmeleri key={secili ?? ''} istemci={istemci} evren={evren} eser={secili} />
        </>
      )}
    </div>
  );
}
