// Yazarlık kanıtı (K46, §10.11): eserin sahnelerinin bütün metin kayıtları işlem günlüğünden, zaman sırasıyla okunur;
// her kaydın ardındaki metin belgenin o hâlinden çıkarılıp özetlenir. Hiçbir şey yazılmaz.
import { A } from '../alan/automerge';
import { duzMetin } from '../alan/metin-sema';
import { kelimeler } from '../alan/yazma-istatistigi';
import { dosyaDenetle, sha256, zincirBozuklugu, zincirKur, KANIT_BICIMI, type HalkaTuru, type KanitDosyasi } from '../alan/yazarlik-kaniti';
import type { KanitDogrulamasi } from '../veri/api';
import type { EvrenVt } from './evren-vt';
import { metinBelgesi } from './izdusum';
import { ciktiAgaci, gorunumOku } from './cikti';

const tur = (v: Record<string, unknown>): HalkaTuru =>
  v.ilk ? 'ilk' : v.geriYukleme ? 'geri-yukleme' : v.topluDegistirme ? 'toplu-degistirme' : v.adDuzeltme ? 'ad-duzeltme' : v.daldan ? 'kopyadan' : 'yazma';

/** Bir sahne belgesinin verilen hâlindeki düz metni; belge önbelleğiyle. */
function metinOkuyucu(e: EvrenVt) {
  const belgeler = new Map<string, A.Doc<{ t: string }> | null>();
  return (sahne: string, basliklar: string[]): string | null => {
    if (!belgeler.has(sahne)) belgeler.set(sahne, metinBelgesi(e.db, sahne, 'govde'));
    const d = belgeler.get(sahne);
    if (!d) return null;
    try { return duzMetin(A.spans(A.view(d, basliklar), ['t']) as never); } catch { return null; }
  };
}

interface HamKayit { islem: string; zaman: number; cihaz: string; veri: { kayit: string; alan: string; basliklar?: string[] } & Record<string, unknown> }
function kayitlar(e: EvrenVt, sahneler: string[], islemler?: string[]): HamKayit[] {
  if (!sahneler.length) return [];
  const sahne = new Set(sahneler);
  const l = islemler
    ? e.db.selectObjects(`SELECT kod, zaman, kurulum, veri FROM islemler WHERE tur='metin' AND kod IN (SELECT value FROM json_each(?)) ORDER BY zaman, no`, [JSON.stringify(islemler)])
    : e.db.selectObjects("SELECT kod, zaman, kurulum, veri FROM islemler WHERE tur='metin' ORDER BY zaman, no");
  return l.map((r) => ({ islem: r.kod as string, zaman: Number(r.zaman), cihaz: r.kurulum as string, veri: JSON.parse(r.veri as string) }))
    .filter((r) => r.veri.alan === 'govde' && sahne.has(r.veri.kayit) && Array.isArray(r.veri.basliklar));
}

export async function yazarlikKaniti(e: EvrenVt, eser: string): Promise<KanitDosyasi> {
  const agac = ciktiAgaci(e, eser);
  const sahneler = [...agac.dogrudan, ...agac.bolumler.flatMap((b) => b.sahneler)];
  const oku = metinOkuyucu(e);
  const ham: Parameters<typeof zincirKur>[0] = [];
  for (const r of kayitlar(e, sahneler.map((s) => s.kod))) {
    const m = oku(r.veri.kayit, r.veri.basliklar!);
    // Boş açılış kaydı (sahne oluşturuldu, metin yok) zincire girmez.
    if (m === null || (tur(r.veri) === 'ilk' && !m.trim())) continue;
    ham.push({ islem: r.islem, zaman: r.zaman, cihaz: r.cihaz, sahne: r.veri.kayit, tur: tur(r.veri), kelime: kelimeler(m).length, metin: await sha256(m) });
  }
  const halkalar = await zincirKur(ham);
  // Bugünkü metin: sahneler okuma sırasıyla, aralarında boş satır.
  const bugunkuler = sahneler.map((s) => { const d = metinBelgesi(e.db, s.kod, 'govde'); return d ? duzMetin(A.spans(d, ['t']) as never) : ''; }).filter(Boolean);
  const butun = bugunkuler.join('\n\n');
  const ad = (e.db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [eser]) as string | undefined) ?? '';
  return {
    bicim: KANIT_BICIMI, surum: 1, olusturma: new Date().toISOString(),
    eser: { kod: eser, ad }, yazar: gorunumOku(e, eser).yazar,
    sahneler: Object.fromEntries(sahneler.map((s) => [s.kod, s.ad])),
    halkalar, son: halkalar.at(-1)?.halka ?? '0'.repeat(64),
    bugun: { metin: await sha256(butun), kelime: kelimeler(butun).length },
  };
}

/** Kanıt dosyasını bu evrenin kayıt geçmişiyle karşılaştırır. */
export async function yazarlikKanitiDogrula(e: EvrenVt, v: unknown): Promise<KanitDogrulamasi> {
  const hata = dosyaDenetle(v);
  if (hata) return { durum: 'gecersiz', aciklama: hata };
  const d = v as KanitDosyasi;
  const bozuk = await zincirBozuklugu(d);
  const ortak = { eser: d.eser.ad, olusturma: d.olusturma, toplam: d.halkalar.length };
  if (bozuk !== null) return { durum: 'bozuk', ...ortak, bozukHalka: bozuk, uyusan: 0, bulunamayan: 0, farkli: [] };
  const oku = metinOkuyucu(e);
  const bulunan = new Map(kayitlar(e, [...new Set(d.halkalar.map((h) => h.sahne))], d.halkalar.map((h) => h.islem)).map((r) => [r.islem, r]));
  let uyusan = 0, bulunamayan = 0;
  const farkli: number[] = [];
  for (const h of d.halkalar) {
    const r = bulunan.get(h.islem);
    const m = r ? oku(h.sahne, r.veri.basliklar!) : null;
    if (!r || m === null) { bulunamayan++; continue; }
    if (r.veri.kayit === h.sahne && r.zaman === h.zaman && r.cihaz === h.cihaz && await sha256(m) === h.metin) uyusan++; else farkli.push(h.sira);
  }
  return { durum: uyusan === d.halkalar.length ? 'dogru' : 'eksik', ...ortak, uyusan, bulunamayan, farkli: farkli.slice(0, 50) };
}
