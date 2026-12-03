// Yazma istatistiği (K46, §5.10): sahne metninin her kaydı (`metin` işlemi) gördüğü hâli (`temel`) ve yazdığı hâli
// (`basliklar`) taşır; ikisi metnin bugünkü belgesinden okunup kelime farkı alınır. Ayrı veri yazılmaz: işlemler
// cihazlar arasında eşitlendiği için bütün cihazların yazdığı birlikte görünür. Sayım 3 Aralık 2026'da başlar
// (kullanıcı kararı); daha önceki kayıtlar ölçülmez. Ölçülen işlem
// bu cihazda `yazma_olcumleri` tablosunda saklanır; her açılışta yalnız yeni işlemler ölçülür.
import { A } from '../alan/automerge';
import { duzMetin } from '../alan/metin-sema';
import { baslangicZamani, gunAdi, gunlereTopla, kelimeFarki, seriler, type YazmaOlcumu } from '../alan/yazma-istatistigi';
import type { YazmaIstatistigi } from '../veri/api';
import type { EvrenVt } from './evren-vt';
import { metinBelgesi } from './izdusum';

/** Yazarın elinden çıkmayan metin kayıtları: ilk boş hâl, eski sürümü geri getirme, toplu değiştirme, ad düzeltme, kopyadan alma. */
const yazmaDegil = (v: Record<string, unknown>) => !!(v.ilk || v.geriYukleme || v.topluDegistirme || v.adDuzeltme || v.daldan);

function olc(e: EvrenVt) {
  const db = e.db;
  db.exec('CREATE TABLE IF NOT EXISTS yazma_olcumleri(islem TEXT PRIMARY KEY, zaman INTEGER NOT NULL, kayit TEXT NOT NULL, yazilan INTEGER NOT NULL, silinen INTEGER NOT NULL)');
  const yeni = db.selectObjects(`SELECT i.kod, i.zaman, i.veri FROM islemler i WHERE i.tur='metin' AND i.zaman >= ?
    AND NOT EXISTS (SELECT 1 FROM yazma_olcumleri o WHERE o.islem=i.kod) ORDER BY i.no`, [baslangicZamani()]);
  if (!yeni.length) return;
  const sahne = new Set(db.selectObjects("SELECT kod FROM kayitlar WHERE tur='sahne'").map((r) => r.kod as string));
  const metinler = new Map<string, string>();
  const metin = (d: A.Doc<{ t: string }>, b: string[]) => {
    const k = b.slice().sort().join(',');
    let m = metinler.get(k);
    if (m === undefined) { m = duzMetin(A.spans(A.view(d, b), ['t']) as never); metinler.set(k, m); }
    return m;
  };
  const belgeler = new Map<string, A.Doc<{ t: string }> | null>();
  db.exec('SAVEPOINT yazma_olcumu');
  try {
    for (const r of yeni) {
      const v = JSON.parse(r.veri as string) as { kayit: string; alan: string; basliklar?: string[]; temel?: string[] } & Record<string, unknown>;
      let olcum = { yazilan: 0, silinen: 0 };
      if (v.alan === 'govde' && sahne.has(v.kayit) && !yazmaDegil(v) && Array.isArray(v.temel) && Array.isArray(v.basliklar)) {
        if (!belgeler.has(v.kayit)) belgeler.set(v.kayit, metinBelgesi(db, v.kayit, 'govde'));
        const d = belgeler.get(v.kayit);
        // Belge bu hâli henüz içermiyorsa ölçülmez, sonraki açılışta yeniden denenir.
        if (!d) continue;
        try { olcum = kelimeFarki(metin(d, v.temel), metin(d, v.basliklar)); } catch { continue; }
      }
      db.exec({ sql: 'INSERT OR REPLACE INTO yazma_olcumleri(islem, zaman, kayit, yazilan, silinen) VALUES(?,?,?,?,?)',
        bind: [r.kod as string, Number(r.zaman), v.kayit ?? '', olcum.yazilan, olcum.silinen] });
    }
    db.exec('RELEASE yazma_olcumu');
  } catch (x) { db.exec('ROLLBACK TO yazma_olcumu'); db.exec('RELEASE yazma_olcumu'); throw x; }
}

export function yazmaIstatistigi(e: EvrenVt): YazmaIstatistigi {
  olc(e);
  const l = e.db.selectObjects('SELECT zaman, kayit, yazilan, silinen FROM yazma_olcumleri WHERE (yazilan>0 OR silinen>0) AND zaman >= ?', [baslangicZamani()])
    .map((r) => ({ zaman: Number(r.zaman), kayit: r.kayit as string, yazilan: Number(r.yazilan), silinen: Number(r.silinen) }) satisfies YazmaOlcumu);
  const gunler = gunlereTopla(l);
  const bugun = gunAdi(Date.now());
  const s = seriler(gunler.map((g) => g.gun), bugun);
  const kodlar = [...new Set(gunler.flatMap((g) => g.sahneler.map((x) => x.kayit)))];
  const adlar: Record<string, string> = {};
  for (const r of e.db.selectObjects(`SELECT kod, ad FROM kayitlar WHERE kod IN (${kodlar.map(() => '?').join(',') || "''"})`, kodlar)) adlar[r.kod as string] = r.ad as string;
  return { bugun, gunler, seri: s.simdiki, enUzunSeri: s.enUzun, adlar };
}
