// Yazarlık kanıtı (K46, §10.11): seçilen eserin yazılış sürecinden zincirli kanıt; sertifika (PDF) ve metin içermeyen
// kanıt dosyası indirilir. "Kanıtı doğrula" bir kanıt dosyasını bu evrenin kayıt geçmişiyle karşılaştırır.
import { useEffect, useState } from 'preact/hooks';
import type { Istemci } from '../veri/istemci';
import type { KanitDogrulamasi, KisaKayit } from '../veri/api';
import { kanitOzeti, ozetGruplari, type KanitDosyasi } from '../alan/yazarlik-kaniti';
import { katla } from '../alan/turkce';
import { indir } from './Cikti';

const sayi = (n: number) => n.toLocaleString('tr-TR');
const tarih = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const kok = (ad: string) => katla(ad).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'eser';

export function YazarlikKanitiSayfasi({ istemci, evren }: { istemci: Istemci; evren: string }) {
  const [eserler, setEserler] = useState<KisaKayit[] | null>(null);
  const [eser, setEser] = useState('');
  const [kanit, setKanit] = useState<KanitDosyasi | null>(null);
  const [calisiyor, setCalisiyor] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [dogrulama, setDogrulama] = useState<KanitDogrulamasi | null>(null);
  useEffect(() => {
    istemci.iste('eserler', { evren }).then((l) => { setEserler(l); setEser((e) => e || l[0]?.kod || ''); }, (e) => setHata((e as Error).message));
  }, [evren]);
  useEffect(() => { setKanit(null); }, [eser]);

  const calis = (ad: string, is: () => Promise<void>) => async () => {
    setHata(null); setCalisiyor(ad);
    try { await is(); } catch (e) { setHata((e as Error).message); } finally { setCalisiyor(null); }
  };
  const hazirla = calis('hazirla', async () => { setKanit(await istemci.iste('yazarlikKaniti', { evren, eser })); });
  const sertifika = calis('sertifika', async () => {
    const [{ yazarlikSertifikasi }, m] = await Promise.all([import('../alan/yazarlik-sertifikasi'), import('./yazi-tipleri')]);
    indir(`${kok(kanit!.eser.ad)}-yazarlik-sertifikasi.pdf`, await yazarlikSertifikasi(kanit!, await m.kitapYaziTipleri()), 'application/pdf');
  });
  const dosya = () => indir(`${kok(kanit!.eser.ad)}-yazarlik-kaniti.json`, new TextEncoder().encode(JSON.stringify(kanit, null, 1)), 'application/json');
  const dogrula = (f: File | undefined) => f && void calis('dogrula', async () => {
    setDogrulama(null);
    let v: unknown;
    try { v = JSON.parse(await f.text()); } catch { setDogrulama({ durum: 'gecersiz', aciklama: 'Bu dosya okunamadı; bir yazarlık kanıtı dosyası seçin.' }); return; }
    setDogrulama(await istemci.iste('yazarlikKanitiDogrula', { evren, dosya: v }));
  })();

  if (!eserler) return hata ? <p class="hata">{hata}</p> : <p class="soluk">Eserler okunuyor…</p>;
  const o = kanit ? kanitOzeti(kanit) : null;
  return (
    <div class="yazarlik-kaniti">
      <p class="soluk kucuk">Eserin sahne metinlerinin her kaydı, zamanı ve o andaki metnin özetiyle bir zincire bağlanır; zincir sonradan değiştirilemez. Kanıt dosyası metninizi içermez, doğrulama eserin kendi kayıt geçmişiyle yapılır. Bu, programın kendi kaydıdır; noter onayı ya da resmî zaman damgası yerine geçmez.</p>
      {!eserler.length ? <p class="soluk">Henüz eser yok. Bir eser ve sahne yazınca kanıtı burada hazırlayabilirsiniz.</p> : <>
        <div class="satir">
          <label class="kucuk">Eser{' '}
            <select value={eser} onChange={(e) => setEser((e.target as HTMLSelectElement).value)}>{eserler.map((x) => <option key={x.kod} value={x.kod}>{x.ad}</option>)}</select>
          </label>
          <button type="button" class="dugme" onClick={hazirla} disabled={!eser || !!calisiyor}>{calisiyor === 'hazirla' ? 'Kayıtlar okunuyor…' : kanit ? 'Yeniden hazırla' : 'Kanıtı hazırla'}</button>
        </div>
        {kanit && o && (
          <section class="kart kanit-karti" aria-label="Yazarlık kanıtı">
            <h3>{kanit.eser.ad}{kanit.yazar && <span class="soluk"> · {kanit.yazar}</span>}</h3>
            {!o.kayit ? <p class="soluk">Bu eserin sahnelerinde henüz kaydedilmiş metin yok.</p> : <>
              <dl class="kanit-bilgileri">
                <dt>İlk kayıt</dt><dd>{tarih.format(o.ilk!)}</dd>
                <dt>Son kayıt</dt><dd>{tarih.format(o.son!)}</dd>
                <dt>Kayıt</dt><dd>{sayi(o.kayit)} <span class="soluk">({sayi(o.yazma)} tanesi yazarken)</span></dd>
                <dt>Yazılan gün</dt><dd>{sayi(o.gun)}</dd>
                <dt>Sahne · cihaz</dt><dd>{sayi(o.sahne)} · {sayi(o.cihaz)}</dd>
                <dt>Bugünkü metin</dt><dd>{sayi(kanit.bugun.kelime)} kelime</dd>
                <dt>Zincirin son halkası</dt><dd class="kanit-ozeti">{ozetGruplari(kanit.son)}</dd>
              </dl>
              <div class="satir">
                <button type="button" class="dugme kucuk" onClick={sertifika} disabled={!!calisiyor}>{calisiyor === 'sertifika' ? 'Hazırlanıyor…' : 'Sertifikayı indir (PDF)'}</button>
                <button type="button" class="dugme kucuk" onClick={dosya} disabled={!!calisiyor}>Kanıt dosyasını indir</button>
              </div>
              <p class="soluk kucuk">İkisini birlikte saklayın. Sertifikadaki “zincirin son halkası”, dosyanın son halkasıyla aynıdır.</p>
            </>}
          </section>
        )}
      </>}
      <section class="kart kanit-karti" aria-label="Kanıtı doğrula">
        <h3>Kanıtı doğrula</h3>
        <p class="soluk kucuk">Bir kanıt dosyası seçin: zincirin bozulmadığı ve her kaydın bu evrendeki metinle uyuştuğu denetlenir.</p>
        <label class="dugme sade kucuk">{calisiyor === 'dogrula' ? 'Denetleniyor…' : 'Kanıt dosyası seç'}<input type="file" accept=".json,application/json" hidden onChange={(e) => { const t = e.target as HTMLInputElement; dogrula(t.files?.[0]); t.value = ''; }} /></label>
        {dogrulama && <DogrulamaSonucu d={dogrulama} />}
      </section>
      {hata && <p class="hata kucuk" role="alert">{hata}</p>}
    </div>
  );
}

function DogrulamaSonucu({ d }: { d: KanitDogrulamasi }) {
  if (d.durum === 'gecersiz') return <p class="hata kucuk" role="status">{d.aciklama}</p>;
  const ms = Date.parse(d.olusturma);
  const bas = `“${d.eser}”, ${Number.isFinite(ms) ? `${tarih.format(ms)} tarihli` : 'tarihsiz'} kanıt, ${sayi(d.toplam)} kayıt.`;
  if (d.durum === 'bozuk') return <p class="hata kucuk" role="status">{bas} Zincir {sayi(d.bozukHalka!)}. kayıtta bozuk: dosya sonradan değiştirilmiş.</p>;
  if (d.durum === 'dogru') return <p class="kanit-dogru kucuk" role="status">✓ {bas} Zincir sağlam; bütün kayıtlar bu evrendeki metinle uyuşuyor.</p>;
  return (
    <p class="hata kucuk" role="status">
      {bas} Zincir sağlam, ama {sayi(d.uyusan)} kayıt uyuşuyor
      {d.bulunamayan > 0 && <>; {sayi(d.bulunamayan)} kayıt bu evrende bulunamadı (başka bir evren ya da eşitlenmemiş bir cihaz olabilir)</>}
      {d.farkli.length > 0 && <>; {sayi(d.farkli.length)} kayıt farklı ({d.farkli.slice(0, 8).join(', ')}{d.farkli.length > 8 ? '…' : ''}. kayıtlar)</>}.
    </p>
  );
}
