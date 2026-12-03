// Yazma istatistiği (K46, §5.10): gün gün yazılan ve silinen kelime, yazma süresi, art arda yazılan günler ve son
// 12 haftanın ısı haritası. Hedef, puan ve uyarı yoktur (K29); renk yalnız o gün ne kadar yazıldığını gösterir.
import { useEffect, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import type { YazmaIstatistigi } from '../veri/api';
import type { YazmaGunu } from '../alan/yazma-istatistigi';

const sayi = (n: number) => n.toLocaleString('tr-TR');
const sure = (dk: number) => (dk < 60 ? `${dk} dk` : `${Math.floor(dk / 60)} sa${dk % 60 ? ` ${dk % 60} dk` : ''}`);
const tarihOku = (g: string) => { const [y, a, d] = g.split('-').map(Number); return new Date(y, a - 1, d, 12); };
const iki = (n: number) => String(n).padStart(2, '0');
const gunAdi = (d: Date) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
const uzunTarih = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
const ayKisa = new Intl.DateTimeFormat('tr-TR', { month: 'short' });
const HAFTA = 12;

/** Son n günün toplamı (bugün dahil). */
function toplam(gunler: YazmaGunu[], bugun: string, n: number | null) {
  const sinir = n === null ? '' : gunAdi(new Date(tarihOku(bugun).getTime() - (n - 1) * 86_400_000));
  const l = gunler.filter((g) => g.gun >= sinir && g.gun <= bugun);
  return { yazilan: l.reduce((s, g) => s + g.yazilan, 0), silinen: l.reduce((s, g) => s + g.silinen, 0), dakika: l.reduce((s, g) => s + g.dakika, 0), gun: l.length };
}

/** Kademe 0–4: yazılan kelime, yazılan günlerin çeyreklerine göre (yazarın kendi alışkanlığına göre ölçeklenir). */
function kademeler(gunler: YazmaGunu[]) {
  const l = gunler.map((g) => g.yazilan).filter((n) => n > 0).sort((a, b) => a - b);
  const c = (p: number) => l[Math.min(l.length - 1, Math.floor(p * l.length))] ?? 0;
  const s = [c(0.25), c(0.5), c(0.75)];
  return (g: YazmaGunu | undefined) => (!g ? 0 : g.yazilan <= 0 ? 1 : g.yazilan <= s[0] ? 1 : g.yazilan <= s[1] ? 2 : g.yazilan <= s[2] ? 3 : 4);
}

export function YazmaIstatistigiSayfasi({ istemci, evren }: { istemci: Istemci; evren: string }) {
  const [r, setR] = useState<YazmaIstatistigi | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [secili, setSecili] = useState<string | null>(null);
  useEffect(() => {
    const yukle = () => istemci.iste('yazmaIstatistigi', { evren }).then(setR, (e) => setHata((e as Error).message));
    void yukle();
    return istemci.dinle((d) => { if (d.evren === evren) void yukle(); });
  }, [evren]);
  if (hata) return <p class="hata">{hata}</p>;
  if (!r) return <p class="soluk">Hesaplanıyor…</p>;

  const harita = new Map(r.gunler.map((g) => [g.gun, g]));
  const kademe = kademeler(r.gunler);
  const bugunT = tarihOku(r.bugun);
  // Isı haritası pazartesiden başlayan haftalar; son sütun bu hafta.
  const haftaBasi = new Date(bugunT); haftaBasi.setDate(bugunT.getDate() - ((bugunT.getDay() + 6) % 7));
  const ilk = new Date(haftaBasi); ilk.setDate(haftaBasi.getDate() - 7 * (HAFTA - 1));
  const sutunlar = Array.from({ length: HAFTA }, (_, h) => Array.from({ length: 7 }, (_, g) => { const d = new Date(ilk); d.setDate(ilk.getDate() + h * 7 + g); return gunAdi(d); }));
  const aylar = sutunlar.map((s, i) => { const d = tarihOku(s[0]); const onceki = i ? tarihOku(sutunlar[i - 1][0]).getMonth() : -1; return d.getMonth() !== onceki ? ayKisa.format(d) : ''; });
  const sec = secili ?? (harita.has(r.bugun) ? r.bugun : r.gunler.at(-1)?.gun ?? r.bugun);
  const g = harita.get(sec);
  const kartlar: [string, ReturnType<typeof toplam>][] = [['Bugün', toplam(r.gunler, r.bugun, 1)], ['Son 7 gün', toplam(r.gunler, r.bugun, 7)], ['Son 30 gün', toplam(r.gunler, r.bugun, 30)], ['Bütün zamanlar', toplam(r.gunler, r.bugun, null)]];

  return (
    <div class="yazma-istatistigi">
      <p class="soluk kucuk">Sahne metinlerinde yazdığınız ve sildiğiniz kelimeler, kaydedildikleri günlere göre. Bütün cihazlarınızda yazılanlar birliktedir, sayım 3 Aralık 2026'da başladı; süre, yazmaya beş dakikadan uzun ara vermediğiniz zamandır.</p>
      {!r.gunler.length ? <p class="soluk">Henüz sahne metni yazılmadı. Yazdıkça günler burada görünür.</p> : <>
        <div class="istatistik-kartlari">
          {kartlar.map(([ad, t]) => (
            <div key={ad} class="kart istatistik-karti">
              <span class="soluk kucuk">{ad}</span>
              <strong>{sayi(t.yazilan)} <span class="kucuk">kelime yazıldı</span></strong>
              <span class="kucuk">{sayi(t.silinen)} silindi · {sure(t.dakika)}{ad !== 'Bugün' ? ` · ${t.gun} gün` : ''}</span>
            </div>
          ))}
        </div>
        <p class="istatistik-seri">
          {r.seri > 0 ? <><strong>{r.seri} gündür</strong> art arda yazıyorsunuz.</> : 'Dün ve bugün yazılmadı.'}
          <span class="soluk"> En uzun seri: {r.enUzunSeri} gün.</span>
        </p>

        <section class="kart isi-haritasi-kart" aria-label="Son 12 hafta">
          <div class="isi-haritasi" role="grid" aria-label="Son 12 haftada gün gün yazılan kelime">
            <div class="isi-aylar" aria-hidden="true">{aylar.map((a, i) => <span key={i}>{a}</span>)}</div>
            <div class="isi-gun-adlari" aria-hidden="true"><span>Pzt</span><span>Sal</span><span>Çar</span><span>Per</span><span>Cum</span><span>Cmt</span><span>Paz</span></div>
            <div class="isi-izgara">
              {sutunlar.map((s, h) => (
                <div key={h} class="isi-sutun" role="row">
                  {s.map((gun) => {
                    if (gun > r.bugun) return <span key={gun} class="isi-hucre gelecek" role="gridcell" />;
                    const x = harita.get(gun);
                    const etiket = `${uzunTarih.format(tarihOku(gun))}: ${x ? `${sayi(x.yazilan)} kelime yazıldı, ${sayi(x.silinen)} silindi, ${sure(x.dakika)}` : 'yazılmadı'}`;
                    return <button key={gun} type="button" role="gridcell" class={`isi-hucre k${kademe(x)}${gun === sec ? ' secili' : ''}`} title={etiket} aria-label={etiket} aria-selected={gun === sec} onClick={() => setSecili(gun)} />;
                  })}
                </div>
              ))}
            </div>
          </div>
          <div class="isi-anahtar soluk kucuk" aria-hidden="true">Az <span class="isi-hucre k0" /><span class="isi-hucre k1" /><span class="isi-hucre k2" /><span class="isi-hucre k3" /><span class="isi-hucre k4" /> Çok</div>
        </section>

        <section class="kart istatistik-gunu" aria-label="Seçilen gün">
          <h3>{uzunTarih.format(tarihOku(sec))}</h3>
          {!g ? <p class="soluk">Bu gün sahne metni yazılmadı.</p> : <>
            <p>{sayi(g.yazilan)} kelime yazıldı · {sayi(g.silinen)} silindi · {sure(g.dakika)}</p>
            <ul class="istatistik-sahneler">
              {g.sahneler.map((s) => (
                <li key={s.kayit}><a href={`#/e/${evren}/yaz/${s.kayit}`}>{r.adlar[s.kayit] ?? 'Silinmiş sahne'}</a><span class="soluk kucuk">+{sayi(s.yazilan)} · −{sayi(s.silinen)}</span></li>
              ))}
            </ul>
          </>}
        </section>
      </>}
    </div>
  );
}
