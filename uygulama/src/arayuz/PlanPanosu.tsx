// Plan araçları (K46): bölüm nabzı, mantar pano, sahne amaçları ve gerilim çizgisi. Gerilim ve amaç yazarın
// elle verdiğidir; program metinden puan ya da amaç çıkarmaz (K1). Bakış açısı sahnelerdeki "bakış" bağıdır.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import type { EserPanosu, KisaKayit, OlayOrgusu } from '../veri/api';
import { bolumEtiketi } from '../veri/api';
import { SAHNE_CALISMA } from '../alan/sablon';
import { useYukle } from './Anlati';

const hataYaz = (e: unknown) => (e as Error).message;
const RENKLER = ['mavi', 'kirmizi', 'yesil', 'mor', 'altin', 'deniz', 'gul'];
const sayiYaz = (n: number) => n.toLocaleString('tr-TR');

/** Bakış açısı karakterlerine sabit renk: eserde ilk görünme sırasıyla. */
function renkHaritasi(p: EserPanosu) {
  const m = new Map<string, string>();
  for (const b of p.bolumler) for (const k of b.bakis) if (!m.has(k.kod)) m.set(k.kod, RENKLER[m.size % RENKLER.length]);
  return m;
}

/** Gerilimi 0–10 arası seçtiren küçük düğme dizisi. */
export function GerilimSecici({ deger, sec }: { deger: number | null; sec: (v: number | null) => void }) {
  return (
    <span class="gerilim-secici" role="group" aria-label="Gerilim, 0 sakin, 10 en gergin">
      {Array.from({ length: 11 }, (_, i) => (
        <button key={i} type="button" class="gerilim-dugme" aria-pressed={deger === i} onClick={() => sec(deger === i ? null : i)}>{i}</button>
      ))}
    </span>
  );
}

/** Amaç girdisi: yazıp çıkınca (ya da Enter) kaydedilir. Girdi kendi metnini tutar; dışarıdan gelen değer yalnız
 *  girdi odakta değilken yazılır, böylece yazarken gelen bir yenileme yazılanı silmez. */
export function AmacGirdisi({ deger, kaydet, etiket, yer, cok = false }: { deger: string; kaydet: (v: string) => void; etiket: string; yer: string; cok?: boolean }) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  useEffect(() => { const g = ref.current; if (g && document.activeElement !== g && g.value !== deger) g.value = deger; }, [deger]);
  const degisti = (e: Event) => { const v = (e.target as HTMLInputElement).value; if (v !== deger) kaydet(v); };
  if (cok) return (
    <textarea ref={ref} class="girdi kucuk-girdi amac-girdisi" lang="tr" rows={2} maxLength={300} aria-label={etiket} placeholder={yer} defaultValue={deger}
      onChange={degisti}
      onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } }} />
  );
  return (
    <input ref={ref} class="girdi kucuk-girdi amac-girdisi" lang="tr" maxLength={300} aria-label={etiket} placeholder={yer} defaultValue={deger}
      onChange={degisti}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
  );
}

/** Masanın gerilim satırındaki bir hücre: komşularla birleşen çizgi parçası. */
export function GerilimHucresi({ onceki, simdi, sonraki }: { onceki: number | null; simdi: number | null; sonraki: number | null }) {
  if (simdi === null) return null;
  const y = (v: number) => 50 - v * 4.6;
  const c = y(simdi);
  return (
    <span class="gerilim-hucresi" title={`Gerilim ${simdi}`}>
      <svg viewBox="0 0 100 54" preserveAspectRatio="none" aria-hidden="true">
        {onceki !== null && <line x1="0" y1={(y(onceki) + c) / 2} x2="50" y2={c} />}
        {sonraki !== null && <line x1="50" y1={c} x2="100" y2={(c + y(sonraki)) / 2} />}
        {onceki === null && sonraki === null && <line x1="40" y1={c} x2="60" y2={c} />}
      </svg>
      <span class="gerilim-sayi">{simdi}</span>
    </span>
  );
}

/** Sahne amaçları: okuma sırasıyla bütün sahneler, amaçları yerinde yazılır (masanın verisinden). */
export function SahneAmaclari({ istemci, evren, o }: { istemci: Istemci; evren: string; o: OlayOrgusu }) {
  const [hata, setHata] = useState<string | null>(null);
  const yaz = (kod: string, alan: 'amac' | 'gerilim', deger: string | number | null) =>
    istemci.iste('planAlaniYaz', { evren, kod, alan, deger }).then(() => setHata(null), (x) => setHata(hataYaz(x)));
  const seride = o.kapsam.tur === 'seri';
  const bos = o.sutunlar.filter((s) => !s.amac).length;
  return (
    <div class="sahne-amaclari">
      <p class="soluk kucuk">Her sahnenin ne işe yaradığı, okuma sırasıyla. {bos ? `${bos} sahnenin amacı yazılmamış.` : 'Bütün sahnelerin amacı yazılmış.'}</p>
      {hata && <p class="hata">{hata}</p>}
      <ol class="amac-listesi">
        {o.sutunlar.map((s, i) => {
          const yeni = i === 0 || o.sutunlar[i - 1].ust !== s.ust;
          return (
            <>
              {yeni && <li key={`b${s.ust}`} class="amac-bolumu" aria-hidden="true">{seride ? `${s.eser.ad}${s.bolum ? ` · ${s.bolum}` : ''}` : s.bolum ?? 'Bölümsüz'}</li>}
              <li key={s.kod} class="amac-satiri">
                <span class="amac-sira soluk">{s.sira}.</span>
                <a href={`#/e/${evren}/k/${s.kod}`} class="amac-adi">{s.ad}</a>
                <AmacGirdisi deger={s.amac} kaydet={(v) => yaz(s.kod, 'amac', v)} etiket={`${s.ad}: sahnenin amacı`} yer="Bu sahne ne işe yarıyor?" />
                <span class="amac-gerilim soluk kucuk" title="Gerilim">{s.gerilim === null ? '' : `gerilim ${s.gerilim}`}</span>
              </li>
            </>
          );
        })}
      </ol>
    </div>
  );
}

/** Bölüm nabzı ve mantar pano: bir eserin bölümleri kart olarak; kartlar sürüklenerek ya da oklarla sıralanır. */
export function MantarPano({ istemci, evren, eser }: { istemci: Istemci; evren: string; eser: string }) {
  const [p] = useYukle<EserPanosu | null>(istemci, evren, () => istemci.iste('eserPanosu', { evren, eser }), [eser]);
  const [hata, setHata] = useState<string | null>(null);
  const [surukle, setSurukle] = useState<string | null>(null);
  if (!p) return <p class="soluk">Açılıyor…</p>;
  if (!p.bolumler.length) return <p class="soluk">Bu eserde henüz bölüm yok. Pano bölümleri kart olarak gösterir; Yazma ekranından bölüm ekleyebilirsiniz.</p>;
  const renk = renkHaritasi(p);
  const yaz = (kod: string, alan: 'amac' | 'calisma', deger: string | null) =>
    istemci.iste('planAlaniYaz', { evren, kod, alan, deger }).then(() => setHata(null), (x) => setHata(hataYaz(x)));
  const olagan = p.bolumler.filter((b) => !b.bolumTuru);
  /** Olağan bölüm, olağan bölümler arasında `sira`ya taşınır; önsöz ve sonsöz yerinde kalır. */
  const tasi = (kod: string, sira: number) => {
    const once = p.bolumler.filter((b) => b.bolumTuru === 'onsoz').length;
    const kardes = p.bolumler.filter((b) => b.kod !== kod);
    const n = Math.max(0, Math.min(olagan.length - 1, sira));
    istemci.iste('anlatiYerlestir', { evren, kod, ust: eser, sira: Math.min(kardes.length, once + n) }).then(() => setHata(null), (x) => setHata(hataYaz(x)));
  };
  const enUzun = Math.max(1, ...p.bolumler.map((b) => b.kelime));
  const kisiler = [...renk].map(([kod, r]) => ({ kod, r, ad: p.bolumler.flatMap((b) => b.bakis).find((k) => k.kod === kod)!.ad }));
  const bakisYaz = (l: KisaKayit[]) => (l.length ? l.map((k) => k.ad).join(', ') : 'bakış açısı yok');
  return (
    <div class="mantar-pano">
      <section class="bolum-nabzi" aria-label="Bölüm nabzı">
        <h3 class="kucuk">Bölüm nabzı</h3>
        <div class="nabiz-serit">
          {p.bolumler.map((b) => (
            <a key={b.kod} href={`#/e/${evren}/k/${b.kod}`} class={`nabiz-cubuk${b.bakis[0] ? ` bakis-${renk.get(b.bakis[0].kod)}` : ''}`}
              style={{ flexGrow: Math.max(b.kelime, enUzun / 40) }} title={`${bolumEtiketi(b)}: ${b.ad} · ${sayiYaz(b.kelime)} kelime · ${bakisYaz(b.bakis)}`}>
              <span class="nabiz-etiket">{b.bolumTuru ? bolumEtiketi(b) : b.sira}</span>
            </a>
          ))}
        </div>
        <p class="soluk kucuk">Çubuğun genişliği bölümün uzunluğu, rengi en çok yazılan bakış açısıdır.
          {kisiler.map((k) => <span key={k.kod} class="nabiz-anahtar"><span class={`nabiz-renk bakis-${k.r}`} aria-hidden="true" />{k.ad}</span>)}
          {p.bolumler.some((b) => !b.bakis.length) && <span class="nabiz-anahtar"><span class="nabiz-renk" aria-hidden="true" />bakış açısı yok</span>}
        </p>
      </section>
      {hata && <p class="hata">{hata}</p>}
      <p class="soluk kucuk">Kartı sürükleyip başka bir kartın üstüne bırakırsanız bölüm onun yerine geçer. Ön söz ve son söz yerinde kalır.</p>
      <ol class="pano-kartlari">
        {p.bolumler.map((b) => {
          const i = olagan.indexOf(b);
          const tasinir = !b.bolumTuru;
          return (
            <li key={b.kod} class={`pano-karti${surukle && surukle !== b.kod && tasinir ? ' birakilabilir' : ''}${surukle === b.kod ? ' suruklenen' : ''}`}
              draggable={tasinir} onDragStart={(e) => { setSurukle(b.kod); e.dataTransfer?.setData('text/plain', b.kod); }} onDragEnd={() => setSurukle(null)}
              onDragOver={(e) => { if (surukle && tasinir) e.preventDefault(); }}
              onDrop={(e) => { e.preventDefault(); if (surukle && surukle !== b.kod && tasinir) tasi(surukle, i); setSurukle(null); }}>
              <div class="satir pano-karti-ust">
                <span class="soluk kucuk">{bolumEtiketi(b)}</span>
                <span class="bosluk" />
                {b.bakis.map((k) => <span key={k.kod} class="bakis-cipi kucuk"><span class={`nabiz-renk bakis-${renk.get(k.kod)}`} aria-hidden="true" />{k.ad}</span>)}
              </div>
              <a class="pano-karti-adi" href={`#/e/${evren}/k/${b.kod}`}>{b.ad}</a>
              <AmacGirdisi deger={b.amac} kaydet={(v) => yaz(b.kod, 'amac', v)} etiket={`${b.ad}: bölümün amacı`} yer="Bu bölüm ne yapıyor?" cok />
              <div class="satir pano-karti-alt">
                <select class="girdi kucuk-secim" aria-label={`${b.ad}: çalışma durumu`} value={b.calisma ?? ''} onChange={(e) => yaz(b.kod, 'calisma', (e.target as HTMLSelectElement).value || null)}>
                  <option value="">Durum seçilmedi</option>
                  {SAHNE_CALISMA.map((x) => <option key={x.kod} value={x.kod}>{x.ad}</option>)}
                </select>
                <span class="soluk kucuk">{b.sahneler.length} sahne · {sayiYaz(b.kelime)} kelime</span>
              </div>
              {b.sahneler.some((s) => s.gerilim !== null) && <GerilimIzi degerler={b.sahneler.map((s) => s.gerilim)} />}
              {tasinir && (
                <div class="satir pano-karti-oklar">
                  <button type="button" class="dugme sade kucuk" disabled={i === 0} aria-label={`${b.ad}: öne al`} onClick={() => tasi(b.kod, i - 1)}>←</button>
                  <button type="button" class="dugme sade kucuk" disabled={i === olagan.length - 1} aria-label={`${b.ad}: sonraya al`} onClick={() => tasi(b.kod, i + 1)}>→</button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Kartın altındaki küçük gerilim çizgisi (bölümün sahneleri). */
function GerilimIzi({ degerler }: { degerler: (number | null)[] }) {
  const n = degerler.length;
  const x = (i: number) => (n === 1 ? 50 : 4 + (i * 92) / (n - 1));
  const y = (v: number) => 22 - v * 2;
  const parcalar: string[] = [];
  let d = '';
  degerler.forEach((v, i) => {
    if (v === null) { if (d) parcalar.push(d); d = ''; return; }
    d += `${d ? 'L' : 'M'}${x(i)} ${y(v)}`;
  });
  if (d) parcalar.push(d);
  // Tek noktalı parça görünsün diye kısa bir çizgi olur.
  const gorunur = parcalar.map((q) => (q.includes('L') ? q : `${q}h0.5`));
  return (
    <svg class="gerilim-izi" viewBox="0 0 100 24" preserveAspectRatio="none" role="img" aria-label={`Sahnelerin gerilimi: ${degerler.map((v) => v ?? '–').join(', ')}`}>
      {gorunur.map((q, i) => <path key={i} d={q} />)}
    </svg>
  );
}
