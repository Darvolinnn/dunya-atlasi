// Anlık görüntü (§10.1): sonuç tablolarının belli bir işlemdeki hâli aynı veritabanında saklanır. Başka cihazdan
// daha önceye düşen bir işlem gelince tablolar baştan değil, o işlemden önceki en yakın görüntüden kurulur; yalnızca
// görüntüden sonraki işlemler yeniden uygulanır. Görüntü yalnızca bir hızlandırmadır: veri günlükte durur, görüntü
// silinse ya da kullanılamasa tablolar yine günlükten baştan kurulur.
//
// İki yuva tutulur (en son iki görüntü); böylece birkaç günlük çevrimdışı çalışmanın işlemleri de görüntülerden
// birinin sonrasına düşer. Satırların eklenme sırası (rowid) korunur; bazı listeler eşitlikte ona göre sıralanır.
import type { Database } from '@sqlite.org/sqlite-wasm';
import { IZDUSUM_SURUMU, IZDUSUM_TABLOLARI } from './izdusum';

export type Anahtar = [number, string, number];
const karsilastir = (a: Anahtar, b: Anahtar) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0) || a[2] - b[2];

export interface Goruntu { yuva: number; anahtar: Anahtar; islem: number }

export function goruntuSemasi(db: Database) {
  db.exec(`CREATE TABLE IF NOT EXISTS goruntuler(
    yuva INTEGER PRIMARY KEY, saat INTEGER NOT NULL, kurulum TEXT NOT NULL, sira INTEGER NOT NULL,
    islem INTEGER NOT NULL, surum INTEGER NOT NULL)`);
}

function goruntuler(db: Database): Goruntu[] {
  return db.selectObjects('SELECT * FROM goruntuler WHERE surum=? ORDER BY islem', [IZDUSUM_SURUMU]).map((r) => ({
    yuva: Number(r.yuva), anahtar: [Number(r.saat), String(r.kurulum), Number(r.sira)] as Anahtar, islem: Number(r.islem),
  }));
}

/** Son görüntünün alındığı andaki işlem sayısı (görüntü yoksa 0). */
export function sonGoruntuIslemi(db: Database): number {
  return Number(db.selectValue('SELECT max(islem) FROM goruntuler WHERE surum=?', [IZDUSUM_SURUMU]) ?? 0);
}

const tabloAdi = (yuva: number, t: string) => `goruntu${yuva}_${t}`;

function yuvayiSil(db: Database, yuva: number) {
  for (const t of IZDUSUM_TABLOLARI) db.exec(`DROP TABLE IF EXISTS ${tabloAdi(yuva, t)}`);
  db.exec({ sql: 'DELETE FROM goruntuler WHERE yuva=?', bind: [yuva] });
}

/** Tabloların şimdiki hâlini (son uygulanan işlem: anahtar) en eski yuvanın yerine kaydeder. Açık bir veritabanı işleminde çağrılır. */
export function goruntuAl(db: Database, anahtar: Anahtar, islem: number) {
  const mevcut = goruntuler(db);
  const yuva = mevcut.length < 2 ? [1, 2].find((y) => !mevcut.some((g) => g.yuva === y))! : mevcut[0].yuva;
  yuvayiSil(db, yuva);
  for (const t of IZDUSUM_TABLOLARI) db.exec(`CREATE TABLE ${tabloAdi(yuva, t)} AS SELECT rowid AS goruntu_rowid, * FROM ${t}`);
  db.exec({ sql: 'INSERT INTO goruntuler(yuva, saat, kurulum, sira, islem, surum) VALUES(?,?,?,?,?,?)', bind: [yuva, ...anahtar, islem, IZDUSUM_SURUMU] });
}

/** Evrenin adını taşımayan (boş ya da boş tabandan türemiş) görüntü var mı? */
export function bosGoruntuVar(db: Database): boolean {
  return goruntuler(db).some((g) => db.selectValue(`SELECT 1 FROM ${tabloAdi(g.yuva, 'evren')} WHERE k='ad'`) === undefined);
}

/** Anahtardan kesin önce alınmış en yeni görüntü. */
export function goruntuBul(db: Database, once: Anahtar): Goruntu | null {
  return goruntuler(db).filter((g) => karsilastir(g.anahtar, once) < 0).pop() ?? null;
}

/** Anahtarda ya da sonrasında alınmış görüntüleri siler (oraya daha önceye düşen bir işlem geldi); anahtar yoksa hepsini. */
export function goruntuleriSil(db: Database, anahtar?: Anahtar) {
  const yuvalar = db.selectObjects('SELECT yuva, saat, kurulum, sira, surum FROM goruntuler').filter((r) =>
    !anahtar || Number(r.surum) !== IZDUSUM_SURUMU || karsilastir([Number(r.saat), String(r.kurulum), Number(r.sira)], anahtar) >= 0);
  for (const r of yuvalar) yuvayiSil(db, Number(r.yuva));
  // Eski sürümden kalmış ve kaydı olmayan tablolar da gider.
  if (!anahtar) {
    for (const r of db.selectObjects("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'goruntu%\\_%' ESCAPE '\\'")) db.exec(`DROP TABLE IF EXISTS ${String(r.name)}`);
    db.exec('DELETE FROM goruntuler');
  }
}

/** Sonuç tablolarını görüntüdeki hâline getirir (satır sırası dahil). Açık bir veritabanı işleminde çağrılır. */
export function goruntuYukle(db: Database, yuva: number) {
  for (const t of IZDUSUM_TABLOLARI) {
    const sutunlar = db.selectObjects(`PRAGMA table_info(${t})`).map((r) => `"${String(r.name)}"`).join(', ');
    db.exec(`DELETE FROM ${t}`);
    db.exec(`INSERT INTO ${t}(rowid, ${sutunlar}) SELECT goruntu_rowid, ${sutunlar} FROM ${tabloAdi(yuva, t)} ORDER BY goruntu_rowid`);
  }
}

// ---------- Taşınabilir görüntü (yedek paketi) ----------
// Yedek paketine isteğe bağlı olarak sonuç tablolarının o anki hâli ayrı bir veritabanı dosyası olarak konur
// (`goruntu.sqlite`). Geri yüklemede günlüğü baştan uygulamak yerine tablolar bu dosyadan kurulur. Dosya yalnızca bir
// hızlandırmadır: veri yine paketteki günlüktedir; dosya yoksa, sürümü uymuyorsa ya da bozuksa geri yükleme günlükten kurar.
export type Sqlite3 = Awaited<ReturnType<typeof import('@sqlite.org/sqlite-wasm').default>>;

/** Paket.json'daki `goruntu` alanı: dosyayı açmadan uygunluğu söyler. */
export interface GoruntuBilgisi { izdusumSurumu: number; anahtar: Anahtar; islemSayisi: number; ozet: string }

const TASINAN = 'tg_';
const TASINAN_BILGI = `${TASINAN}bilgi`;
/** Dosyanın adı paket içinde. */
export const GORUNTU_DOSYASI = 'goruntu.sqlite';

/**
 * Sonuç tablolarının şimdiki hâlini (son uygulanan işlem: anahtar; o ana kadar `islem` işlem) taşınabilir dosya
 * olarak verir. Satırların eklenme sırası (rowid) korunur. Çalışan veritabanına yalnızca geçici (bellekteki) tablolar
 * açılır ve hemen silinir.
 */
export function goruntuDisaAktar(sqlite3: Sqlite3, db: Database, anahtar: Anahtar, islem: number): Uint8Array {
  const eskiDepo = Number(db.selectValue('PRAGMA temp_store'));
  db.exec('PRAGMA temp_store=MEMORY');
  const sil = () => {
    for (const t of [...IZDUSUM_TABLOLARI, 'bilgi']) db.exec(`DROP TABLE IF EXISTS temp.${TASINAN}${t}`);
  };
  try {
    sil();
    for (const t of IZDUSUM_TABLOLARI) db.exec(`CREATE TEMP TABLE ${TASINAN}${t} AS SELECT rowid AS goruntu_rowid, * FROM main.${t}`);
    db.exec(`CREATE TEMP TABLE ${TASINAN_BILGI}(k TEXT PRIMARY KEY, v TEXT NOT NULL)`);
    db.exec({
      sql: `INSERT INTO ${TASINAN_BILGI} VALUES('surum', ?), ('saat', ?), ('kurulum', ?), ('sira', ?), ('islem', ?), ('gorulen', ?)`,
      bind: [String(IZDUSUM_SURUMU), String(anahtar[0]), anahtar[1], String(anahtar[2]), String(islem), JSON.stringify(anahtar)],
    });
    return sqlite3.capi.sqlite3_js_db_export(db, 'temp');
  } finally {
    try { sil(); } finally { db.exec(`PRAGMA temp_store=${eskiDepo}`); }
  }
}

/** Taşınabilir dosyayı bellekte açar. Dosya bozuksa (sqlite dosyası değilse) hata verir. */
function goruntuAc(sqlite3: Sqlite3, veri: Uint8Array): Database {
  const d = new sqlite3.oo1.DB(':memory:');
  try {
    const p = sqlite3.wasm.allocFromTypedArray(veri);
    const c = sqlite3.capi;
    d.checkRc(c.sqlite3_deserialize(d.pointer!, 'main', p, veri.byteLength, veri.byteLength, c.SQLITE_DESERIALIZE_FREEONCLOSE | c.SQLITE_DESERIALIZE_RESIZEABLE));
    return d;
  } catch (e) { d.close(); throw e; }
}

/** Taşınabilir dosyanın kendi içindeki bilgi (paket.json'dakiyle karşılaştırmak için). */
function dosyaBilgisi(d: Database): Pick<GoruntuBilgisi, 'izdusumSurumu' | 'anahtar' | 'islemSayisi'> & { gorulen: Anahtar | null } {
  const m = new Map(d.selectArrays(`SELECT k, v FROM ${TASINAN_BILGI}`).map((r) => [String(r[0]), String(r[1])]));
  return { izdusumSurumu: Number(m.get('surum')), anahtar: [Number(m.get('saat')), m.get('kurulum') ?? '', Number(m.get('sira'))], islemSayisi: Number(m.get('islem')),
    // Görüntünün kapsadığı son işlemin anahtarı. İsteğe bağlı: eski görüntülerde yoktur (kuyruk uygulanamaz).
    gorulen: m.has('gorulen') ? (JSON.parse(m.get('gorulen')!) as Anahtar) : null };
}

/**
 * Taşınabilir dosyadaki tabloları `db`ye yükler (önce boşaltır). Açık bir veritabanı işleminde çağrılır. Dosya bu
 * programın tablolarına uymuyorsa (sürüm, sütunlar, bilgi) ya da bozuksa hata verir; çağıran işlemi geri alır.
 * Bellekte açılan geçici veritabanı her durumda kapatılır.
 */
export function goruntuIceAl(sqlite3: Sqlite3, db: Database, veri: Uint8Array, bekle: Pick<GoruntuBilgisi, 'izdusumSurumu' | 'anahtar' | 'islemSayisi'>): { gorulen: Anahtar | null } {
  const d = goruntuAc(sqlite3, veri);
  try {
    const b = dosyaBilgisi(d);
    if (b.izdusumSurumu !== IZDUSUM_SURUMU || bekle.izdusumSurumu !== IZDUSUM_SURUMU || b.islemSayisi !== bekle.islemSayisi || karsilastir(b.anahtar, bekle.anahtar) !== 0) {
      throw new Error('Görüntü paketin bildirdiğiyle tutmuyor.');
    }
    if (b.gorulen && karsilastir(b.gorulen, b.anahtar) !== 0) throw new Error('Görüntünün kapsadığı son işlem tutarsız.');
    for (const t of IZDUSUM_TABLOLARI) {
      const sutunlar = db.selectObjects(`PRAGMA table_info(${t})`).map((r) => String(r.name));
      const kaynakSutunlar = d.selectObjects(`PRAGMA table_info(${TASINAN}${t})`).map((r) => String(r.name));
      if (kaynakSutunlar.join() !== ['goruntu_rowid', ...sutunlar].join()) throw new Error(`Görüntünün "${t}" tablosu bu sürüme uymuyor.`);
    }
    for (const t of IZDUSUM_TABLOLARI) {
      const sutunlar = db.selectObjects(`PRAGMA table_info(${t})`).map((r) => `"${String(r.name)}"`);
      db.exec(`DELETE FROM ${t}`);
      const ekle = db.prepare(`INSERT INTO ${t}(rowid, ${sutunlar.join(', ')}) VALUES(?, ${sutunlar.map(() => '?').join(', ')})`);
      try {
        // Satırlar eklenme sırasıyla gelir; ikili sütunlar (paketlenmiş belge) olduğu gibi geçer.
        d.exec({ sql: `SELECT goruntu_rowid, ${sutunlar.join(', ')} FROM ${TASINAN}${t} ORDER BY goruntu_rowid`, rowMode: 'array',
          callback: (satir: unknown) => { ekle.bind(satir as never).stepReset(); } });
      } finally { ekle.finalize(); }
    }
    return { gorulen: b.gorulen };
  } finally { d.close(); }
}

/** Dosya paket.json'daki özetle (SHA-256) tutuyor mu? Bozuk baytları sqlite açmadan yakalar. */
export async function goruntuOzeti(veri: Uint8Array): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', veri as BufferSource));
  return Array.from(h, (x) => x.toString(16).padStart(2, '0')).join('');
}
