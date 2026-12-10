// İsteklerin karşılandığı yer. Dosya açma dışarıdan verilir: tarayıcıda SAH havuzu, sınamada bellek.
// Automerge WASM'ı bu sınıf kurulmadan önce hazırlanmış olmalıdır.
import type { Database } from '@sqlite.org/sqlite-wasm';
import { kodGecerliMi, yeniKod } from '../alan/kod';
import { araKonum } from '../alan/sira';
import type { IslemGirdisi } from '../alan/islem';
import { A } from '../alan/automerge';
import { baglantilar, bloklariOnar, duzMetin, duzMetindenSpans, spanAyari, spanlardanBelge } from '../alan/metin-sema';
import { bulguAnahtari, metniDenetle } from '../alan/metin-denetimi';
import { olguDenetimi, olgulariDuzelt, type KenarOlgusu, type OlguluKayit } from '../alan/kenar-olgulari';
import { metniOlc } from '../alan/metin-olcumu';
import { kararlarDuzelt, type YazimKararlari } from '../alan/yazim-kararlari';
import { benzerAdlar } from '../alan/ad-benzerligi';
import { akisGecerli, eksenAraligi, farkCoz, farkGecerli, farkYazisi, goreliTarih, karsilastir, paralelGecerli, siraAnahtari, tarihAciklamasi, tarihCoz, takvimGecerli, VARSAYILAN_TAKVIM, yilGunu, type Akis, type EvrenTarihi, type Kisit, type ParalelTakvim, type Takvim, type ZamanSeti } from '../alan/tarih';
import { iliskiTuruBul, iliskiTuruGecerli, rolAdi } from '../alan/iliski-turleri';
import { icerikAdi, onizlemeAdi, type GorselIsleyici, type MedyaDeposu } from './medya';
import { iceAktarimPlani, type IceDosya } from './ice-aktarim';
import { docxDosyalari } from '../alan/docx';
import { zipAc, zipYaz, zipYazBlob, type ZipArsivi, type ZipDosyasi } from '../alan/zip';
import { VERI_BICIMI, type Islem } from '../alan/islem';
import { b64Coz, islemSatiri } from '../alan/paket';
import { katla, kelimeler, turkceKarsilastir } from '../alan/turkce';
import { adDegistir, ayrilmaYazisi, kokAdaylari } from '../alan/turkce-ek';
import { aramaKokleri, kokluSozcukYeri } from '../alan/arama-dizini';
import { bagGorunumuGecerli, bagGorunumuOku, bagVarsayilanMi, type BagGorunumu } from '../alan/bag-gorunumu';
import { kararGecerli, kurguTuruGecerli, turBul, turGecerli } from '../alan/turler';
import type { BaglamSecimi, BelgeSunumu, OkurYayiniAyari, OkurYayiniBaskisi, SahneYerlesimi, YerlesimOkumasi, GokyuzuKosulu, GokyuzuTanimi, SozlukTanimi, YogunlukIstegi, AnlatimTanimi, DelilTanimi, KullanimMasasiTanimi, YayimCelismesi, GezintiAdimi, TuvalOgesi, Dayaniklilik, KanalTanimi, SahneNiyeti, MontajHedefi, KalitimDegeri, KalitimOzelligi, VerasetKurali, DilTanimi, DilYeterliligi, HukukTanimGirdisi, KuralOrnegiTanimi, AdimDurumu, SurecAdimi, BoslukTuru, VarsayilanKarari, BilgiAlani, BilgiGirdisi, GorunurlukBilgisi, IsaretGirdisi, SinirGirdisi, RotaGirdisi, YolculukAsamaGirdisi, IzModeli, VarsayimGirdisi, DurumAlani, DurumGirdisi, KisaKayit, SahneAlani, SahneBaglami, SahneKatilimcisi, KaldigiYer, KaldigiYerBilgisi, Catisma, EsitlemeDurumu, IceAktarimRaporu, YedekBilgisi, AdDuzeltmesi, AramaSonucu, Basliklar, BaglananKayit, DegisebilirAlan, DegisimSatiri, DurumSatiri, IliskiSatiri, Istekler, Kayit, KayitOzeti, SahneOlayBilgisi, Spans } from '../veri/api';
import { EvrenVt } from './evren-vt';
import { Esitleme, IzinHatasi, type EsitlemeErisimi, type HazirGoruntu, type Tasiyici } from './esitleme';
import type { DriveSecenekleri, YuklemeIlerlemesi } from './drive';
import { KurulumVt } from './kurulum-vt';
import { GORUNTU_DOSYASI, goruntuOzeti, type Sqlite3 } from './anlik-goruntu';
import { DonemselYedek, donemselDurum, gunYaz, type DonemselYedekErisimi, type YedekTasiyici } from './donemsel-yedek';
import { KlasorTasiyici, type YerelKlasor } from './klasor-tasiyici';
import { IZDUSUM_SURUMU, metinBelgesi, takvimOku, yonlendir, zamanSetiOku } from './izdusum';
const yonlendirKod = (e: EvrenVt, k: string) => yonlendir(e.db, k);
import * as plan from './plan';
import * as anlati from './anlati';
import * as durum from './durum';
import { sonCalisma as sonCalismaOzeti } from './son-calisma';
import { ornekEvreniKur } from './ornek-evren';
import * as sablonlar from './sablon';
import * as harita from './harita';
import * as birlesme from './birlesme';
import * as saglik from './saglik';
import * as denetim from './denetim';
import * as yol from './yol';
import * as sureklilik from './sureklilik';
import * as masaMod from './masa';
import * as varsayilanMod from './varsayilan';
import * as kapsama from './kapsama';
import * as surec from './surec';
import * as hukuk from './hukuk';
import * as atolye from './kural-atolyesi';
import * as uretim from './uretim';
import * as haber from './haber';
import * as dilMod from './dil';
import * as tekMod from './teknoloji';
import * as soyMod from './soy';
import * as montaj from './montaj';
import * as seriPlan from './seri';
import * as gundelik from './gundelik';
import * as sozlesme from './anlati-sozlesmesi';
import type { AdDizini, AracTanitimDayanaklari, AracHazirligi, KayitDolulugu, IlerlemeBildirimi, SimdiOnerisi, YerelYedekDurumu } from '../veri/api';
import type { BirlesmeGeri, SozlesmeTanimi, HakGirdisi, HakTanimaDurumu, KesifSablonu, BakimTanimi, BakimKaydiTanimi } from '../veri/api';
import * as haklar from './haklar';
import * as bakim from './bakim';
import * as sozluk from './sozluk';
import * as anlatim from './anlatim';
import * as delil from './delil';
import * as sonraki from './sonraki-soru';
import * as kesif from './kesif';
import * as kullanim from './kullanim-masasi';
import * as niyetMod from './degisiklik-niyeti';
import * as degMasa from './degisiklik-masasi';
import * as kosulMod from './kosul-masasi';
import * as baglamMod from './baglam';
import * as yerlesim from './yerlesim';
import * as derlemeMod from './derleme';
import * as tuvalMod from './tuval';
import * as fark from './fark';
import * as dalMod from './dal';
import * as yayimMod from './yayim';
import * as cikti from './cikti';
import * as belgeMod from './belge';
import * as isaretMod from './metin-isaret';
import * as bilgiDayanagi from './bilgi-dayanagi';
import * as akilliListe from './akilli-liste';
import * as okurYayiniMod from './okur-yayini';
import * as yogunluk from './yogunluk';
import * as gokyuzu from './gokyuzu';
import * as dunyaTablosu from './dunya-tablosu';
import { yazmaIstatistigi } from './yazma-istatistigi';
import { yazarlikKaniti, yazarlikKanitiDogrula } from './yazarlik-kaniti';
import type { HesapSutunu } from '../alan/dunya-tablosu';
import type { Donusum, KontrolCifti } from '../alan/hizalama';
import * as gorunum from './gorunum';
import * as bilgi from './bilgi';
import { BILGI_KAYNAKLARI, INANCLAR } from '../alan/bilgi';
import { gorunurlukGecerli, gorunurlukOku, sadeGercekMi, type Gorunurluk } from '../alan/gorunurluk';
import { yasHesapla } from '../alan/yas';
import { MESELE_DURUMLARI, type Sablon, type SoruDurumu, SORU_SETLERI } from '../alan/sablon';
import { gecerlilik, DURUM_KIPLERI } from '../alan/durum';
import { kisiYasananSure } from './yasanan-sure';
import { sahneOkurBilgileri } from './sahne-okur';
import * as uyarlama from './uyarlama';
import type { UyarlamaTanimi } from '../veri/api';
import * as dairInanc from './dair-inanc';
import { SANILAN_DURUMLAR } from '../alan/bilgi';
import * as kimlik from './kimlik';
import * as parca from './baglam-parcasi';
import * as metinKul from './metin-kullanim';
import * as cerrahi from './sahne-cerrahisi';
import { EditorState } from 'prosemirror-state';
import type { Node as PmNode } from 'prosemirror-model';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { metinSemasi } from '../alan/metin-sema';
import { gorunumDuzelt, isbnGecerli, type Kitap, type KitapEki, type KitapGorseli, type KitapGorunumu } from '../alan/kitap';
import * as gecis from './gecis';
import type { BaglamParcasiTanimi, GecisSartiGirdisi, KullanimBicimi } from '../veri/api';
import type { DairInancTanimi } from '../veri/api';
import * as donusum from './donusum';
import type { DonusumGirdisi, DonusumYeniKaydi, DonusumDegeri } from '../veri/api';
import * as kalabalik from './kalabalik';
import type { KalabalikGozlemi, KalabalikOlayi } from '../veri/api';
import * as haritaKunye from './harita-kunye';
import type { HaritaKunyeTanimi } from '../veri/api';
import * as surecSorumlu from './surec-sorumlu';
import type { SurecEngelTuru } from '../veri/api';
import type { OlayKarti, OlayKatilani, TerimGirdisi, TakvimOlayiGirdisi, YasamSeridi } from '../veri/api';
import * as terimSozlugu from './terim-sozlugu';
import * as kaliciIz from './kalici-iz';
import type { KaliciIzTuru } from '../veri/api';
import * as olcekli from './olcekli';
import * as dunya from './dunya';
import type { Sekil as Sekil3B } from '../alan/dunya3b/sekil';
import type { AraziIslemi, UretimAyari } from '../alan/dunya3b/arazi';
import type { DunyaYazisiDegeri } from '../alan/dunya3b/denetim';
import type { OlcekliAraziGirdisi, OlcekliHizKurali, OlcekliOlcekTanimi } from '../veri/api';
import type { SahneOlgulari, CiktiDenetimMaddesi, BenzerAd, MetinDenetimiSonucu, MetinOlcumu, OlcumKarsilastirmasi, KitapSonuDurumu, MetinEslesmesi, OkumaParcasi, YapiSahnesi } from '../veri/api';
import { sayiDegeriMi, sayiGirdisi, sayiMetni } from '../alan/nicelik';
import { kullaniciIletisi } from './ileti';

export type DosyaAcici = (ad: string) => Database;

/**
 * Evren dosyasının kendi kodu (bu cihazda, meta'da). Evrenin içindeki kod (`evren.kod`) yedekten ayrı evren olarak
 * açılmış kopyada eski evrenin kodudur; dosya listeden düşerse kopya bununla tanınır.
 */
/** İşlem verisinde haritadaki kodları yenileriyle değiştirir (iç içe). */
function kodlariDegistir(v: unknown, harita: ReadonlyMap<string, string>): unknown {
  if (typeof v === 'string') return harita.get(v) ?? v;
  if (Array.isArray(v)) return v.map((x) => kodlariDegistir(x, harita));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, kodlariDegistir(x, harita)]));
  return v;
}
const evrenKodu = (db: Database) => db.selectValue("SELECT v FROM meta WHERE k='evren_kodu'") as string | undefined;
const evrenKoduYaz = (db: Database, kod: string) => db.exec({ sql: "INSERT OR IGNORE INTO meta VALUES('evren_kodu', ?)", bind: [kod] });
export type Bildirici = (evren: string, turler: string[], kayitlar: string[], uzaktan?: boolean) => void;

const temizle = (deger: unknown, { bos = false, uzunluk = 200 } = {}) => {
  const s = String(deger ?? '').replace(/\s+/g, ' ').trim();
  if (!s && !bos) throw new Error('Ad boş olamaz.');
  if (s.length > uzunluk) throw new Error('Metin çok uzun.');
  return s;
};
/** Automerge aktör kodu: kurulum kodunun baytları (onaltılık). */
const aktor = (kurulum: string) => [...new TextEncoder().encode(kurulum)].map((b) => b.toString(16).padStart(2, '0')).join('');
/** Öbür cihazda son 30 dakikada açılan kayıt "orada da açık" sayılır (F47); eşitleme en çok birkaç dakikada bir geldiği için kısa tutulmaz. */
const ACIK_SAYILMA = 30 * 60_000;
const METIN_ALANLARI = new Set(['govde']);
const BILGI_ALAN_ADLARI: Record<string, string> = {
  secenek: 'İnandığı cevap', inanc: 'İnanç', saklama: 'Kimden saklıyor', kaynak: 'Nereden biliyor', kaynakKayit: 'Kimden ya da hangi belgeden',
  sahne: 'Öğrendiği sahne', baslangic: 'Başlangıç', bitis: 'Bitiş', aciklama: 'Açıklama', karar: 'Karar durumu',
};

const katmanEtiketi = (alan: string) => ({ ad: 'Katmanın adı', silindi: 'Katmanın durumu', donusum: 'Katmanın hizalanması', gorsel: 'Katmanın görseli' } as Record<string, string>)[alan.split(':')[2]] ?? 'Katman';

/**
 * Katlanmış metindeki konumun düz metindeki karşılığı. Katlama bazı harflerin boyunu değiştirir ("æ" → "ae", "ß" → "ss",
 * ayrık yazılmış aksan düşer); konum bunlar sayılarak çevrilir, yoksa gösterilen parça bulunan sözden kayar.
 */
function duzKonumu(duz: string, katliKonum: number): number {
  let n = 0, j = 0;
  for (const c of duz) {
    if (n >= katliKonum) return j;
    n += katla(c).length;
    j += c.length;
  }
  return j;
}

/** Adı özel ad olmayan türler (K45): ad benzerliği ve ek denetiminde karşılaştırılmaz. */
const ANLATI_DISI_ADLAR = "'sahne','bolum','eser','seri','not','alinti','acik_mesele','gerekce','kaynak'";

/** Kitaptaki bölüm görselleri, bölüm koduna göre (K46). */
const bolumGorselHaritasi = (k: Kitap) => new Map(k.bolumler.filter((b) => b.kod && b.gorsel).map((b) => [b.kod!, b.gorsel!]));

export class Hizmet implements Omit<Istekler, 'jetonVer' | 'baglantiyiKes' | 'yerelKlasorBagla'> {
  private readonly kurulum: KurulumVt;
  private readonly acik = new Map<string, EvrenVt>();
  /** Bir evrene bağlı açılan sabit sürümler ve deneme kopyaları (§9.7): kod → ana evren. */
  private readonly bagli = new Map<string, { tur: 'surum' | 'dal'; evren: string }>();
  private readonly aktor: string;

  constructor(private readonly ac: DosyaAcici, varsayilanKurulumAdi: string, private readonly sqliteSurumu: string,
    private readonly bildir: Bildirici = () => {},
    private readonly medya: MedyaDeposu | null = null, private readonly gorselIsle: GorselIsleyici | null = null,
    /** Kalıcı olmayan veritabanı (sabit sürüm görünümleri); tarayıcıda bellekte açılır. */
    private readonly gecici: () => Database = () => ac(`/gecici-${yeniKod()}.db`),
    /** Uzun süren baştan kurmanın ilerlemesi (§10.7); arayüz şerit gösterir. */
    private readonly ilerle: (d: IlerlemeBildirimi) => void = () => {},
    /** Kapatılmış bir veritabanı dosyasını siler (evreni bu cihazdan kaldırırken). */
    private readonly dosyaSil: (ad: string) => void = () => {},
    /** Bu cihazdaki veritabanı dosyalarının adları (listede olmayan evren dosyalarını bulmak için). */
    dosyaAdlari: () => string[] = () => [],
    /** SQLite modülü: yedeğe taşınabilir görüntü yazmak ve yedekten okumak için. Verilmezse görüntü kullanılmaz (yalnız hızlandırmadır). */
    private readonly sqlite3: Sqlite3 | null = null) {
    this.kurulum = new KurulumVt(ac('/kurulum.db'), varsayilanKurulumAdi);
    this.aktor = aktor(this.kurulum.kod);
    this.sahipsizEvrenleriBul(dosyaAdlari);
  }

  /**
   * Dosyası bu cihazda olup evren listesinde olmayan evrenler listeye geri eklenir: evren oluşturulurken, indirilirken
   * ya da yedekten açılırken program tam o anda kapandıysa ya da evren listesi bozulduysa evren görünmez olmasın.
   * Deneme kopyalarının dosyaları ana evrenin kodunu taşıdığı için evren sayılmaz.
   */
  private sahipsizEvrenleriBul(dosyaAdlari: () => string[]) {
    let adlar: string[];
    try { adlar = dosyaAdlari(); } catch { return; }
    const bilinen = new Set(this.kurulum.evrenler().map((x) => x.kod));
    for (const ad of adlar) {
      const m = /^\/evren-([a-z0-9]+)\.db$/.exec(ad);
      if (!m || bilinen.has(m[1]) || !kodGecerliMi(m[1])) continue;
      try {
        const db = this.ac(ad);
        const kod = db.selectValue("SELECT 1 FROM sqlite_master WHERE type='table' AND name='evren'") === undefined ? undefined
          : db.selectValue("SELECT v FROM evren WHERE k='kod'");
        // Yedekten ayrı evren olarak açılmış evrende içerideki kod eski evrenindir; dosyanın kendi kodu meta'da durur.
        if (kod !== m[1] && evrenKodu(db) !== m[1]) continue; // deneme kopyası, boş ya da yarım dosya
        // Yarıda kalmış bir geri yüklemenin evreni listeye girmez (yedek dosyası yerinde; yeniden geri yüklenebilir).
        if (db.selectValue("SELECT v FROM meta WHERE k='yarim'") === '1') continue;
        const e = this.evrenVt(m[1], db);
        if (e.islemSayisi() === 0) continue;
        const evrenAdi = (e.db.selectValue("SELECT v FROM evren WHERE k='ad'") as string | undefined) ?? 'Adsız evren';
        this.kurulum.evrenEkle(m[1], evrenAdi, Number(e.db.selectValue("SELECT v FROM evren WHERE k='olusturma'")) || Date.now());
        this.acik.set(m[1], e);
      } catch { /* açılamayan dosyaya dokunulmaz */ }
    }
  }

  /** Evrenin veritabanını açar; uzun kurma sürerse ilerleme bildirilir. */
  private evrenVt(kod: string, db: Database = this.ac(`/evren-${kod}.db`)) {
    const ad = this.kurulum.evrenler().find((x) => x.kod === kod)?.ad ?? '';
    return new EvrenVt(db, this.kurulum.kod, (d) => this.ilerle({ evren: kod, ad, ...d }));
  }

  /** Önceki bir indirme/geri yükleme yarıda kalmışsa yarım dosyayı silip temiz veritabanı açar. */
  private temizEvrenAc(kod: string): EvrenVt {
    const db = this.ac(`/evren-${kod}.db`);
    const yarim = db.selectValue("SELECT 1 FROM sqlite_master WHERE type='table' AND name='meta'") !== undefined
      && db.selectValue("SELECT v FROM meta WHERE k='yarim'") === '1';
    if (yarim) {
      db.close();
      for (const ek of ['', '-journal']) this.dosyaSil(`/evren-${kod}.db${ek}`);
      return this.evrenVt(kod);
    }
    return this.evrenVt(kod, db);
  }

  /** İkinci hesap çalışanına kopyalanacak veritabanları (K38, D4); listede olmayan (sürüm, deneme kopyası) evrende null. */
  hesapVeritabanlari(kod: string): { evren: Database; kurulum: Database } | null {
    if (!kodGecerliMi(kod) || !this.kurulum.evrenler().some((x) => x.kod === kod)) return null;
    return { evren: this.evren(kod).db, kurulum: this.kurulum.db };
  }

  private evren(kod: string): EvrenVt {
    if (!kodGecerliMi(kod)) throw new Error('Evren bulunamadı.');
    let e = this.acik.get(kod);
    if (!e) {
      if (!this.kurulum.evrenler().some((x) => x.kod === kod)) return this.bagliAc(kod);
      e = this.evrenVt(kod);
      evrenKoduYaz(e.db, kod);
      this.acik.set(kod, e);
    }
    return e;
  }

  /**
   * Kod bir evrenin adlandırılmış sürümüyse o sürümü salt okunur olarak kurar (bellekte, günlükten). Deneme kopyasıysa
   * dalın kendi dosyasını açar; dosya bu cihazda yoksa dalın açıldığı andaki hâlden kurulur. Dalda her cihaz kendi
   * kurulum koduyla yazar; böylece iki cihazın dalda yaptıkları eşitlenince çakışmaz (eski dallarda yazar dalın kodudur).
   */
  private bagliAc(kod: string): EvrenVt {
    for (const x of this.kurulum.evrenler()) {
      const ana = this.evren(x.kod);
      const s = ana.db.selectObject('SELECT gordu FROM evren_surumleri WHERE kod=?', [kod]);
      const d = s ? undefined : ana.db.selectObject('SELECT gordu FROM dallar WHERE kod=?', [kod]);
      if (!s && !d) continue;
      const gordu = JSON.parse((s ?? d)!.gordu as string) as Record<string, number>;
      const e = this.evrenVt(kod, s ? this.gecici() : this.ac(`/evren-${kod}.db`));
      if (e.islemSayisi() === 0) e.disaridanAl(ana.islemler().filter((i) => i.sira <= (gordu[i.kurulum] ?? 0)));
      if (!s) this.kurulum.ayarYaz(`dal_yerel:${kod}`, '1');
      this.acik.set(kod, e);
      this.bagli.set(kod, { tur: s ? 'surum' : 'dal', evren: x.kod });
      return e;
    }
    throw new Error('Bu evren bu cihazda yok.');
  }

  /** İşlemleri yazar ve arayüze bildirir. */
  private yaz(evren: string, girdiler: IslemGirdisi[], kayitlar: string[] = []) {
    this.evren(evren);
    if (this.bagli.get(evren)?.tur === 'surum') throw new Error('Bu, evrenin sabit bir sürümü ve değiştirilemez. Değişiklikleri ana evrende yapın.');
    const yazilan = this.evren(evren).islemYap(girdiler);
    this.bildir(evren, [...new Set(yazilan.map((i) => i.tur))], kayitlar);
    return yazilan;
  }

  private kayitVarMi(e: EvrenVt, kod: string) {
    if (!kodGecerliMi(kod) || e.db.selectValue('SELECT 1 FROM kayitlar WHERE kod=?', [kod]) === undefined) throw new Error('Kayıt bulunamadı.');
  }

  // ---------- Evrenler ----------
  baslat() { return { kod: this.kurulum.kod, ad: this.kurulum.ad, sqlite: this.sqliteSurumu }; }
  evrenler() { return this.kurulum.evrenler(); }

  /** "İlk adımlar" (K26): yapılıp yapılmadığı evrene bakılarak anlaşılır; ayrıca bir şey kaydedilmez. */
  aracTanitimlari({ evren }: { evren: string }): AracTanitimDayanaklari {
    const db = this.evren(evren).db;
    const say = (tur: string) => Number(db.selectValue(`SELECT count(*) FROM kayitlar WHERE tur IN (${tur}) AND silindi IS NULL`));
    // Sahne eserin altında ya doğrudan ya da bir bölümün içinde durur.
    const en = db.selectObject(`SELECT eser, count(*) AS n FROM (
        SELECT CASE WHEN u.tur='bolum' THEN b.ust ELSE a.ust END AS eser FROM anlati a
        JOIN kayitlar s ON s.kod=a.kod AND s.tur='sahne' AND s.silindi IS NULL
        LEFT JOIN kayitlar u ON u.kod=a.ust LEFT JOIN anlati b ON b.kod=a.ust)
      WHERE eser IN (SELECT kod FROM kayitlar WHERE tur='eser' AND silindi IS NULL) GROUP BY eser ORDER BY n DESC LIMIT 1`);
    return {
      enCokSahne: en ? { eser: en.eser as string, sayi: Number(en.n) } : null,
      karakter: say("'karakter'"), mekan: say("'mekan','sehir'"), eser: say("'eser'"),
      tarihli: db.selectValue("SELECT 1 FROM kayitlar WHERE tur IN ('sahne','olay') AND tarih IS NOT NULL AND silindi IS NULL LIMIT 1") !== undefined,
    };
  }
  /**
   * İlk Kıvılcım (§5.11, K43): yeni evrenin ilk eseri, gerekirse bölümü ve sahnesi; yazıldıysa ilk karakter ve
   * mekân kayıtları. Hepsi tek değişiklik grubudur (tek işlemle geri alınır). Yazılandan anlam çıkarılmaz (K1):
   * doldurulan kutu yalnız kendi kaydını oluşturur. Dönen kod, açılacak sahnedir.
   */
  ilkKivilcim({ evren, eser, fikir = '', karakter = null, mekan = null, sahne, bolumlu }: {
    evren: string; eser: string; fikir?: string; karakter?: { ad: string; not: string } | null; mekan?: { ad: string; not: string } | null; sahne: string; bolumlu: boolean;
  }): { sahne: string } {
    const kisa = (v: unknown) => temizle(String(v ?? ''), { bos: true, uzunluk: 500 });
    const ad = (v: unknown, yedek: string) => temizle(String(v ?? '').trim() || yedek);
    const eserKod = yeniKod(), sahneKod = yeniKod(), bolumKod = bolumlu ? yeniKod() : null;
    const g: IslemGirdisi[] = [
      ...this.kayitGirdileri(eserKod, { ad: ad(eser, 'Adsız roman'), tur: 'eser', karar: 'kesin', ozet: kisa(fikir) }),
      ...(bolumKod ? [
        ...this.kayitGirdileri(bolumKod, { ad: 'Başlangıç', tur: 'bolum', karar: 'kesin', ozet: '' }),
        { tur: 'anlati_yerlestir', veri: { kod: bolumKod, ust: eserKod, konum: araKonum(null, null), onceki: null } } as IslemGirdisi,
      ] : []),
      ...this.kayitGirdileri(sahneKod, { ad: ad(sahne, '1. Sahne'), tur: 'sahne', karar: 'kesin', ozet: '' }),
      { tur: 'anlati_yerlestir', veri: { kod: sahneKod, ust: bolumKod ?? eserKod, konum: araKonum(null, null), onceki: null } },
    ];
    const kayitlar = [eserKod, sahneKod, ...(bolumKod ? [bolumKod] : [])];
    if (karakter && String(karakter.ad ?? '').trim()) {
      const k = yeniKod(); kayitlar.push(k);
      g.push(...this.kayitGirdileri(k, { ad: ad(karakter.ad, ''), tur: 'karakter', karar: 'kesin', ozet: kisa(karakter.not) }),
        { tur: 'iliski_ekle', veri: { kod: yeniKod(), tur: 'sahnede', a: k, b: sahneKod, rol: 'bulunuyor', karar: 'kesin' } });
    }
    if (mekan && String(mekan.ad ?? '').trim()) {
      const m = yeniKod(); kayitlar.push(m);
      g.push(...this.kayitGirdileri(m, { ad: ad(mekan.ad, ''), tur: 'mekan', karar: 'kesin', ozet: kisa(mekan.not) }),
        { tur: 'iliski_ekle', veri: { kod: yeniKod(), tur: 'sahne_yeri', a: sahneKod, b: m, karar: 'kesin' } });
    }
    this.yaz(evren, g, kayitlar);
    return { sahne: sahneKod };
  }

  /**
   * Araçlar sayfasının hazırlık satırı (§5.11, K43): her ölçü en çok 100'e kadar sayılır (LIMIT), böylece
   * evren büyüdükçe yavaşlamaz; arayüz 99'u aşanı "99+" yazar. Yalnız Araçlar sayfası açıkken istenir.
   */
  aracHazirligi({ evren }: { evren: string }): AracHazirligi {
    const db = this.evren(evren).db;
    const say = (sql: string) => Number(db.selectValue(`SELECT count(*) FROM (${sql} LIMIT 100)`));
    const tur = (t: string) => say(`SELECT 1 FROM kayitlar WHERE tur IN (${t}) AND silindi IS NULL`);
    const iliski = (t: string) => say(`SELECT 1 FROM iliskiler WHERE tur IN (${t}) AND silindi IS NULL`);
    const derleme = (t: string) => say(`SELECT 1 FROM derlemeler WHERE tur='${t}' AND silindi IS NULL`);
    return {
      eser: tur("'eser'"), sahne: tur("'sahne'"), karakter: tur("'karakter'"), mekan: tur("'mekan','sehir'"),
      kurguHatti: tur("'kurgu_hatti'"), terim: tur("'terim'"), mesele: tur("'acik_mesele'"),
      tarihli: say("SELECT 1 FROM kayitlar WHERE tur IN ('sahne','olay') AND tarih IS NOT NULL AND silindi IS NULL"),
      iliski: say('SELECT 1 FROM iliskiler WHERE silindi IS NULL'),
      aile: iliski("'ebeveyn','es','kardes','akraba'"),
      neden: iliski("'neden','kolaylastirdi','engelledi','tepki'"),
      degisim: say('SELECT 1 FROM degisimler WHERE silindi IS NULL'),
      harita: say('SELECT 1 FROM haritalar WHERE silindi IS NULL'),
      gezinti: derleme('gezinti'), pano: derleme('pano'),
      okurYayini: say('SELECT 1 FROM okur_yayinlari WHERE silindi IS NULL'),
      surum: say('SELECT 1 FROM evren_surumleri WHERE silindi IS NULL'),
      masa: say('SELECT 1 FROM masalar WHERE silindi IS NULL'),
      sozluk: say('SELECT 1 FROM sozlukler WHERE silindi IS NULL'),
      gokyuzu: say('SELECT 1 FROM gokyuzu_tanimi'),
      cop: say('SELECT 1 FROM kayitlar WHERE silindi IS NOT NULL AND kod NOT IN (SELECT kod FROM yonlendirmeler)'),
    };
  }

  /**
   * Kipin gizlediği kayıt bölümlerinden hangilerinin bu kayıtta dolu olduğu (§5.11, K43 "dolu veri gizlenmez").
   * Hepsi varlık sorgusudur (LIMIT 1); kayıt sayfası açılırken bir kez sorulur.
   */
  kayitDolulugu({ evren, kod }: { evren: string; kod: string }): KayitDolulugu {
    const db = this.evren(evren).db;
    const var_ = (sql: string, ...b: string[]) => db.selectValue(`SELECT 1 WHERE EXISTS (${sql} LIMIT 1)`, b) !== undefined;
    const ILERI: [string, string, number][] = [
      ['metindeki işaretler', 'SELECT 1 FROM metin_isaretleri WHERE kayit=? AND silindi IS NULL', 1],
      ['bilinenler ve sırlar', 'SELECT 1 FROM iddialar WHERE konu=? AND silindi IS NULL UNION ALL SELECT 1 FROM bilgiler WHERE bilen=? AND silindi IS NULL', 2],
      ['bakım', 'SELECT 1 FROM bakim_tanimlari WHERE kayit=? AND silindi IS NULL', 1],
      ['dil', 'SELECT 1 FROM dil_tanimlari WHERE kod=?', 1],
      ['ad biçimleri', 'SELECT 1 FROM ad_bicimleri WHERE kod=?', 1],
      ['teknoloji', 'SELECT 1 FROM teknoloji_tanimlari WHERE kod=?', 1],
      ['motif yorumları', 'SELECT 1 FROM motif_yorumlari WHERE kod=?', 1],
      ['kalıtım', 'SELECT 1 FROM kalitim_degerleri WHERE kod=? UNION ALL SELECT 1 FROM kalitim_ozellikleri WHERE kod=?', 2],
      ['veraset', 'SELECT 1 FROM veraset_kurallari WHERE kod=?', 1],
      ['süreç kuralları', 'SELECT 1 FROM surec_kurallari WHERE sahip=? AND silindi IS NULL', 1],
      ['hukuk kuralları', 'SELECT 1 FROM hukuk_kurallari WHERE sahip=? AND silindi IS NULL', 1],
      ['gündelik hayat', 'SELECT 1 FROM gundelik_kartlari WHERE kod=?', 1],
      ['sahne niyetleri', 'SELECT 1 FROM sahne_niyetleri WHERE kod=?', 1],
      ['sahne yerleşimi', 'SELECT 1 FROM sahne_yerlesimleri WHERE kod=?', 1],
      ['belge sunumu', 'SELECT 1 FROM belge_sunumlari WHERE kod=?', 1],
      ['izler', 'SELECT 1 FROM izler WHERE konu=? AND silindi IS NULL', 1],
      ['değişimler', 'SELECT 1 FROM degisimler WHERE konu=? AND silindi IS NULL', 1],
      ['yayımlar', 'SELECT 1 FROM yayimlar WHERE eser=? AND silindi IS NULL', 1],
    ];
    return {
      sorular: var_("SELECT 1 FROM soru_cevaplari WHERE kayit=? AND durum='cevaplandi'", kod),
      durum: var_('SELECT 1 FROM durumlar WHERE konu=? AND silindi IS NULL', kod),
      harita: var_('SELECT 1 FROM isaretler WHERE kayit=? AND silindi IS NULL UNION ALL SELECT 1 FROM cizimler WHERE kayit=? AND silindi IS NULL UNION ALL SELECT 1 FROM haritalar WHERE yer=? AND silindi IS NULL', kod, kod, kod),
      ileri: ILERI.filter(([, sql, n]) => var_(sql, ...Array<string>(n).fill(kod))).map(([ad]) => ad),
    };
  }

  /**
   * Evreni yalnızca bu cihazdan kaldırır (§10.1): veritabanı dosyası, deneme kopyaları ve bu evrene ait ayarlar silinir.
   * Drive'daki kopyaya ve öbür cihazlara dokunulmaz; eşitlenmişse Eşitleme sayfasından yeniden indirilebilir.
   * Ortak görsel deposundaki dosyalar başka evrenlerce de kullanılabildiği için silinmez.
   */
  evrenKaldir({ evren }: { evren: string }) {
    if (!kodGecerliMi(evren) || !this.kurulum.evrenler().some((x) => x.kod === evren)) throw new Error('Evren bulunamadı.');
    const e = this.evren(evren);
    // Yedekten ayrı evren olarak açılmış kopya asıl evrenin deneme kopyalarını (aynı kodlarla) taşır; başka bir evrenin
    // de deneme kopyası olan dosya silinmez.
    const baskasinin = new Set<string>();
    let bilinmeyen = false; // açılamayan bir evren varsa hiçbir deneme kopyası dosyası silinmez
    for (const x of this.kurulum.evrenler()) {
      if (x.kod === evren) continue;
      try { for (const r of this.evren(x.kod).db.selectObjects('SELECT kod FROM dallar')) baskasinin.add(r.kod as string); }
      catch { bilinmeyen = true; }
    }
    const dallar = bilinmeyen ? [] : (e.db.selectObjects('SELECT kod FROM dallar') as { kod: string }[]).map((r) => r.kod).filter((k) => !baskasinin.has(k));
    // Bu evrene bağlı açık sürüm ve deneme kopyaları kapatılır.
    for (const [kod, b] of [...this.bagli]) {
      if (b.evren !== evren) continue;
      this.acik.get(kod)?.db.close();
      this.acik.delete(kod);
      this.bagli.delete(kod);
    }
    e.db.close();
    this.acik.delete(evren);
    // Deneme kopyalarının ayarları da (ör. gönderilenlerin sırası) gider; yeniden indirilince Drive'dan kurulur.
    for (const kod of [evren, ...dallar]) this.kurulum.evrenSil(kod);
    for (const kod of [evren, ...dallar]) for (const ek of ['', '-journal']) this.dosyaSil(`/evren-${kod}.db${ek}`);
  }

  evrenOlustur({ ad, kurgu = null }: { ad: string; kurgu?: string | null }) {
    const temiz = temizle(ad);
    if (kurgu !== null && !kurguTuruGecerli(kurgu)) throw new Error('Geçersiz seçim.');
    const kod = yeniKod();
    const e = new EvrenVt(this.ac(`/evren-${kod}.db`), this.kurulum.kod);
    const [islem] = e.islemYap([{ tur: 'evren_olustur', veri: { kod, ad: temiz } }, ...(kurgu ? [{ tur: 'evren_kurgu_turu', veri: { kurgu } }] : [])]);
    this.kurulum.evrenEkle(kod, temiz, islem.zaman);
    this.acik.set(kod, e);
    return { kod };
  }

  kurguTuruYaz({ evren, kurgu }: { evren: string; kurgu: string | null }) {
    if (kurgu !== null && !kurguTuruGecerli(kurgu)) throw new Error('Geçersiz seçim.');
    this.yaz(evren, [{ tur: 'evren_kurgu_turu', veri: { kurgu } }]);
  }

  /** Bağlantısız ad önerisi (K29): yapı kayıtları (sahne, bölüm, not…) aranmaz; adın kendisi, lakapları ve önceki adları. */
  adDizini({ evren }: { evren: string }): AdDizini {
    const e = this.evren(evren);
    const adlar = e.db.selectObjects(
      `SELECT kod, ad, tur, ozet, lakaplar, onceki_adlar FROM kayitlar WHERE silindi IS NULL AND tur NOT IN ('sahne','bolum','not','acik_mesele','gerekce')`)
      .map((r) => ({
        kod: r.kod as string, ad: r.ad as string, tur: r.tur as string, ozet: (r.ozet as string) ?? '',
        ifadeler: [...new Set([r.ad as string, ...JSON.parse(r.lakaplar as string), ...JSON.parse(r.onceki_adlar as string)].filter((x) => typeof x === 'string' && x.trim()))],
      }));
    const hic: string[] = [], atla: string[] = [];
    for (const r of e.db.selectObjects("SELECT k FROM evren WHERE k LIKE 'bagsiz:%'")) {
      const k = (r.k as string).slice('bagsiz:'.length);
      if (k.startsWith('hic:')) hic.push(k.slice(4)); else if (k.startsWith('atla:')) atla.push(k.slice(5));
    }
    return { adlar, hic, atla };
  }

  bagsizAdAyari({ evren, anahtar, deger }: { evren: string; anahtar: string; deger: boolean }) {
    if (typeof anahtar !== 'string' || !/^(hic|atla):[a-z0-9]{1,40}$/.test(anahtar)) throw new Error('Geçersiz ayar.');
    this.yaz(evren, [{ tur: 'bagsiz_ad_ayari', veri: { anahtar, deger: !!deger } }]);
  }

  evrenAdlandir({ evren, ad }: { evren: string; ad: string }) {
    const temiz = temizle(ad);
    this.yaz(evren, [{ tur: 'evren_adlandir', veri: { ad: temiz } }]);
    this.kurulum.evrenAdi(evren, temiz);
  }

  /** Görselin küçük resimlerde görünen yeri (K39): yüzde olarak; null ortaya döndürür. */
  gorselOdakYaz({ evren, ad, odak }: { evren: string; ad: string; odak: { x: number; y: number } | null }) {
    if (!/^[0-9a-f]{64}$/.test(String(ad))) throw new Error('Geçersiz görsel.');
    if (odak !== null && !(odak.x >= 0 && odak.x <= 100 && odak.y >= 0 && odak.y <= 100)) throw new Error('Odak görselin içinde olmalı.');
    this.yaz(evren, [{ tur: 'gorsel_odak', veri: { ad, odak: odak && { x: Math.round(odak.x), y: Math.round(odak.y) } } }]);
  }
  gorselOdaklari({ evren }: { evren: string }): Record<string, { x: number; y: number }> {
    const l = this.evren(evren).db.selectObjects("SELECT k, v FROM evren WHERE k LIKE 'gorsel_odak:%'") as { k: string; v: string }[];
    return Object.fromEntries(l.map((r) => [r.k.slice('gorsel_odak:'.length), JSON.parse(r.v)]));
  }

  // ---------- Kesilen parçalar ve adlı sürümler (K39, öneri 3) ----------
  kesilenParcaEkle({ evren, sahne, metin, kod = null }: { evren: string; sahne: string; metin: string; kod?: string | null }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, sahne);
    const m = String(metin ?? '').trim();
    if (!m) throw new Error('Parça boş.');
    if (m.length > 20000) throw new Error('Parça çok uzun.');
    const k = kod && kodGecerliMi(kod) ? kod : yeniKod();
    this.yaz(evren, [{ tur: 'kesilen_parca', veri: { sahne, kod: k, metin: m } }]);
    return { kod: k };
  }
  kesilenParcaSil({ evren, sahne, kod }: { evren: string; sahne: string; kod: string }) {
    if (!kodGecerliMi(sahne) || !kodGecerliMi(kod)) throw new Error('Parça bulunamadı.');
    this.yaz(evren, [{ tur: 'kesilen_parca', veri: { sahne, kod, sil: true } }]);
  }
  kesilenParcalar({ evren, sahne }: { evren: string; sahne: string }): { kod: string; metin: string; zaman: number }[] {
    const l = this.evren(evren).db.selectObjects('SELECT k, v FROM evren WHERE k LIKE ?', [`kesilen:${sahne}:%`]) as { k: string; v: string }[];
    return l.map((r) => ({ kod: r.k.split(':')[2], ...(JSON.parse(r.v) as { metin: string; zaman: number }) })).sort((a, b) => b.zaman - a.zaman);
  }
  surumAdiYaz({ evren, islem, ad }: { evren: string; islem: string; ad: string | null }) {
    const e = this.evren(evren);
    if (e.db.selectValue("SELECT 1 FROM islemler WHERE kod=? AND tur='metin'", [islem]) === undefined) throw new Error('Bu sürüm bulunamadı.');
    const a = String(ad ?? '').replace(/\s+/g, ' ').trim();
    if (a.length > 120) throw new Error('Ad çok uzun.');
    this.yaz(evren, [{ tur: 'surum_adi', veri: { islem, ad: a || null } }]);
  }
  /** Kaydın metin sürümlerine verilmiş adlar: işlem kodu → ad. */
  surumAdlari({ evren, kayit }: { evren: string; kayit: string }): Record<string, string> {
    const l = this.evren(evren).db.selectObjects(`SELECT e.k, e.v FROM evren e JOIN islemler i ON i.kod=substr(e.k, 11)
      WHERE e.k LIKE 'surum_adi:%' AND json_extract(i.veri,'$.kayit')=?`, [kayit]) as { k: string; v: string }[];
    return Object.fromEntries(l.map((r) => [r.k.slice('surum_adi:'.length), r.v]));
  }

  /** Bağlantı görünümü (K37); null varsayılana döndürür. */
  bagGorunumuYaz({ evren, gorunum }: { evren: string; gorunum: BagGorunumu | null }) {
    if (gorunum !== null && !bagGorunumuGecerli(gorunum)) throw new Error('Geçersiz seçim.');
    this.yaz(evren, [{ tur: 'bag_gorunumu', veri: { gorunum: gorunum && !bagVarsayilanMi(gorunum) ? gorunum : null } }]);
  }

  evrenBilgisi({ evren }: { evren: string }) {
    const e = this.evren(evren);
    const b = this.bagli.get(evren);
    const anaOz = this.kurulum.evrenler().find((x) => x.kod === (b ? b.evren : evren))!;
    const anaAd = (b ? this.evren(b.evren) : e).db.selectValue("SELECT v FROM evren WHERE k='ad'") as string | undefined ?? anaOz.ad;
    const bag = b ? { tur: b.tur, evren: b.evren, evrenAdi: anaAd, ad: this.evren(b.evren).db.selectValue(`SELECT ad FROM ${b.tur === 'surum' ? 'evren_surumleri' : 'dallar'} WHERE kod=?`, [evren]) as string } : null;
    const oz = b ? { ...anaOz, kod: evren } : anaOz;
    if (!b) this.kurulum.acildi(evren);
    const ad = bag ? `${anaAd} · ${bag.ad}` : anaAd;
    return {
      ...oz, ad, bag, islemSayisi: e.islemSayisi(),
      kurguTuru: (e.db.selectValue("SELECT v FROM evren WHERE k='kurgu_turu'") as string | undefined) ?? null,
      bagGorunumu: bagGorunumuOku(e.db.selectValue("SELECT v FROM evren WHERE k='bag_gorunumu'") as string | undefined),
      kayitSayisi: Number(e.db.selectValue('SELECT count(*) FROM kayitlar WHERE silindi IS NULL')),
      copSayisi: Number(e.db.selectValue('SELECT count(*) FROM kayitlar WHERE silindi IS NOT NULL AND kod NOT IN (SELECT kod FROM yonlendirmeler)')),
      catismaSayisi: this.catismaSayisi({ evren }),
      sorunSayisi: saglik.acikSorunSayisi(e) + gorunum.etkiIncelemeleri(e).acik.length + isaretMod.isaretIncelemeleri(e).acik.length + denetim.acikDenetimSayisi(e) + (b ? 0 : this.acikYayimCelismeleri(e)),
    };
  }

  islemGunlugu({ evren, sinir }: { evren: string; sinir: number }) {
    return this.evren(evren).islemler(Math.min(Math.max(1, Math.floor(Number(sinir)) || 1), 1000), true)
      .map(({ ikili, ...i }) => ({ ...i, ikiliBoyut: ikili?.length ?? 0 }));
  }

  // ---------- Cihazlar arası değişiklik alışverişi (§10) ----------
  /** Bu cihazdaki işlemlerin özeti: kurulum → son sıra. */
  gorulenler({ evren }: { evren: string }) { return this.evren(evren).gorulenler(); }

  /** Verilen özetin görmediği işlemler; kurulum verilirse yalnızca onunkiler. */
  islemleriVer({ evren, gorulen, kurulum }: { evren: string; gorulen: Record<string, number>; kurulum?: string }): Islem[] {
    return this.evren(evren).gorulmeyenler(gorulen, kurulum);
  }

  /** Başka cihazdan gelen işlemleri alır; arayüze "uzaktan" diye bildirir. */
  islemleriAl({ evren, islemler }: { evren: string; islemler: Islem[] }) {
    const e = this.evren(evren);
    const r = e.disaridanAl(islemler);
    if (r.alinan) {
      const kayitlar = new Set<string>();
      for (const i of r.islemler) for (const k of [i.veri.kod, i.veri.kayit, i.veri.a, i.veri.b]) if (typeof k === 'string') kayitlar.add(k);
      const ad = e.db.selectValue("SELECT v FROM evren WHERE k='ad'") as string | undefined;
      if (ad) this.kurulum.evrenAdi(evren, ad);
      this.bildir(evren, [...new Set(r.islemler.map((i) => i.tur))], [...kayitlar], true);
    }
    return { alinan: r.alinan, bekleyen: r.bekleyen };
  }

  /** Başka cihazda oluşturulmuş bir evreni bu cihaza ilk kez kurar (işlemleriyle). */
  evreniDisaridanKur({ kod, islemler }: { kod: string; islemler: Islem[] }) {
    if (!kodGecerliMi(kod)) throw new Error('Evren bulunamadı.');
    if (this.kurulum.evrenler().some((x) => x.kod === kod)) return { kod, yeni: false };
    const e = this.evrenVt(kod);
    if (e.islemSayisi() === 0) e.disaridanAl(islemler);
    const ad = (e.db.selectValue("SELECT v FROM evren WHERE k='ad'") as string | undefined) ?? 'Adsız evren';
    // Yedekten ayrı evren olarak açılmış bir evrenin içindeki kod eski evrenindir; evrenin oluşturulmuş olması yeter.
    if (!kodGecerliMi(e.db.selectValue("SELECT v FROM evren WHERE k='kod'"))) throw new Error('Gelen evren eksik.');
    evrenKoduYaz(e.db, kod);
    this.kurulum.evrenEkle(kod, ad, Number(e.db.selectValue("SELECT v FROM evren WHERE k='olusturma'")) || Date.now());
    this.acik.set(kod, e);
    return { kod, yeni: true };
  }

  /**
   * Drive'dan indirilen bir evreni `uygulamasiz` günlük alımı + taşınabilir görüntüyle kurar.
   * Kurulum bitene dek `meta='yarim'` işaretlenir; yarıda kalırsa açılışta `yenidenKur` ile tam kurulur (veri kaybı yok).
   */
  private async evreniGoruntuyleKur(
    kod: string,
    goruntu: HazirGoruntu,
    al: (ekle: (islemler: Islem[]) => void) => Promise<void>,
  ): Promise<boolean> {
    if (!kodGecerliMi(kod)) throw new Error('Evren bulunamadı.');
    if (this.kurulum.evrenler().some((x) => x.kod === kod)) return true;
    const e = this.temizEvrenAc(kod);
    const yarimiSil = () => { e.db.close(); for (const ek of ['', '-journal']) this.dosyaSil(`/evren-${kod}.db${ek}`); };
    e.db.exec("INSERT INTO meta VALUES('yarim', '1') ON CONFLICT(k) DO UPDATE SET v=excluded.v");
    evrenKoduYaz(e.db, kod);
    let alinan = 0;
    try {
      await al((islemler) => {
        if (!islemler.length) return;
        alinan += e.disaridanAl(islemler, true).alinan;
      });
    } catch (x) { yarimiSil(); throw x; }
    if (alinan === 0 || e.islemSayisi() === 0) {
      yarimiSil();
      return false;
    }
    try {
      const kuyruk = e.sonrakiIslemler(goruntu.bilgi.anahtar);
      e.goruntudenKur(this.sqlite3!, goruntu.veri, goruntu.bilgi, kuyruk);
    } catch (x) { yarimiSil(); throw x; }
    const ad = (e.db.selectValue("SELECT v FROM evren WHERE k='ad'") as string | undefined) ?? 'Adsız evren';
    if (!kodGecerliMi(e.db.selectValue("SELECT v FROM evren WHERE k='kod'"))) {
      yarimiSil();
      throw new Error('Gelen evren eksik.');
    }
    evrenKoduYaz(e.db, kod);
    e.db.exec("DELETE FROM meta WHERE k='yarim'");
    this.kurulum.evrenEkle(kod, ad, Number(e.db.selectValue("SELECT v FROM evren WHERE k='olusturma'")) || Date.now());
    this.acik.set(kod, e);
    return true;
  }

  // ---------- Drive eşitlemesi (§10) ----------
  private esitleme: Esitleme | null = null;
  private esitlemeSuruyor: Promise<void> | null = null;
  private esitlemeHatasi: { mesaj: string; izin: boolean; zaman: number } | null = null;

  private esitlemeErisimi(): EsitlemeErisimi {
    return {
      kurulum: this.kurulum, medya: this.medya, evrenVt: (k) => this.evren(k), evrenler: () => this.kurulum.evrenler(),
      islemleriAl: (evren, islemler) => this.islemleriAl({ evren, islemler }),
      evreniDisaridanKur: (kod, islemler) => { this.evreniDisaridanKur({ kod, islemler }); },
      evreniGoruntuyleKur: this.sqlite3 ? (kod, goruntu, al) => this.evreniGoruntuyleKur(kod, goruntu, al) : undefined,
      dallar: (evren) => this.evren(evren).db.selectObjects('SELECT kod, ad, gordu FROM dallar WHERE silindi IS NULL ORDER BY kod')
        .map((r) => ({ kod: r.kod as string, ad: r.ad as string, gordu: JSON.parse(r.gordu as string) as Record<string, number>, yerel: this.kurulum.ayar(`dal_yerel:${r.kod}`) === '1' })),
      goruntuTasi: (evren) => (this.sqlite3 ? this.evren(evren).goruntuTasi(this.sqlite3) : null),
    };
  }

  private yukleme: YuklemeIlerlemesi | null = null;

  /** Drive taşıyıcısının büyük dosya yüklemesi için: yarım yükleme adresleri bu kurulumda, ilerleme eşitleme durumunda. */
  yuklemeSecenekleri(): DriveSecenekleri {
    return {
      oturumlar: { oku: (k) => this.kurulum.ayar(k) ?? null, yaz: (k, v) => this.kurulum.ayarYaz(k, v), sil: (k) => this.kurulum.ayarSil(k) },
      ilerleme: (i) => { this.yukleme = i; },
    };
  }

  /** Uzak depoyu bağlar (Google izni gelince) ya da kaldırır. */
  tasiyiciAyarla(t: Tasiyici | null, yedek: YedekTasiyici | null = null) {
    this.esitleme = t ? new Esitleme(this.esitlemeErisimi(), t) : null;
    this.donemsel = t && yedek ? new DonemselYedek(this.donemselErisimi('drive'), yedek) : null;
    if (t && this.esitlemeHatasi?.izin) this.esitlemeHatasi = null;
  }

  private donemselErisimi(yer: 'drive' | 'yerel'): DonemselYedekErisimi {
    return {
      kurulum: this.kurulum, medya: this.medya,
      paketYaz: (evren) => this.paketYaz(evren, false, yer),
      yedekIncele: (veri) => this.yedekDenetle(veri),
      yedektenYukle: (veri) => this.yedektenYukle({ veri }),
    };
  }

  // ---------- Bu bilgisayardaki günlük yedekler (§10.10, K31) ----------
  /** Windows uygulamasında Belgeler klasöründeki yedek klasörü; tarayıcıda yoktur. */
  private yerel: { yedek: DonemselYedek; yer: string } | null = null;
  private yerelSira: Promise<unknown> = Promise.resolve();

  /** Kabuğun yedek klasörünü bağlar (Windows uygulaması açılınca). */
  yerelKlasorAyarla(k: YerelKlasor | null, yer = '') {
    this.yerel = k ? { yedek: new DonemselYedek(this.donemselErisimi('yerel'), new KlasorTasiyici(k), 'yerel'), yer } : null;
  }

  /** Klasördeki işler sırayla: günlük yedek, elle yedek ve geri yükleme aynı anda klasöre yazmaz. */
  private yerelSirayla<T>(is: () => Promise<T>): Promise<T> {
    const p = this.yerelSira.then(is, is);
    this.yerelSira = p.catch(() => {});
    return p;
  }

  private yerelAcikMi(evren: string) { return this.kurulum.ayar(`yerel_kapali:${evren}`) !== '1'; }

  private yerelGerekli(): DonemselYedek {
    if (!this.yerel) throw new Error('Bu bilgisayardaki yedekler yalnız Windows uygulamasında alınır.');
    return this.yerel.yedek;
  }

  yerelYedekDurumu({ evren }: { evren: string }): YerelYedekDurumu {
    this.evren(evren);
    return { ...donemselDurum(this.kurulum, evren, 'yerel'), var: !!this.yerel, acik: this.yerelAcikMi(evren), yer: this.yerel?.yer || null };
  }

  yerelYedekAyari({ evren, acik }: { evren: string; acik: boolean }) {
    this.evren(evren);
    if (typeof acik !== 'boolean') throw new Error('Geçersiz ayar.');
    if (acik) this.kurulum.ayarSil(`yerel_kapali:${evren}`);
    else this.kurulum.ayarYaz(`yerel_kapali:${evren}`, '1');
    return this.yerelYedekDurumu({ evren });
  }

  async yerelYedekAl({ evren }: { evren: string }) {
    const y = this.yerelGerekli();
    this.evren(evren);
    await this.yerelSirayla(() => y.al(evren, true));
    return this.yerelYedekDurumu({ evren });
  }

  /** Evren bu cihazda olmasa da listelenir (başka bilgisayardan kopyalanan yedek klasörü). */
  async yerelYedekleri({ evren }: { evren: string }) {
    const y = this.yerelGerekli();
    if (typeof evren !== 'string' || !evren) throw new Error('Evren bulunamadı.');
    return this.yerelSirayla(() => y.liste(evren));
  }

  /** K38: bütün yedekleri ve yedek klasöründeki görselleri doğrular; hiçbir şey yazmaz. */
  async yedekleriDogrula({ evren, yer }: { evren: string; yer: 'yerel' | 'drive' }) {
    if (typeof evren !== 'string' || !evren) throw new Error('Evren bulunamadı.');
    if (yer === 'yerel') { const y = this.yerelGerekli(); return this.yerelSirayla(() => y.dogrula(evren)); }
    if (yer !== 'drive') throw new Error('Geçersiz yedek yeri.');
    if (!this.donemsel) throw new Error('Önce Google Drive\'a bağlanın.');
    return this.donemsel.dogrula(evren);
  }

  async yereldenGeriYukle({ id }: { id: string }) {
    const y = this.yerelGerekli();
    if (typeof id !== 'string' || !id) throw new Error('Yedek bulunamadı.');
    return this.yerelSirayla(() => y.geriYukle(id));
  }

  /**
   * Günü gelen evrenlerin bu bilgisayardaki yedeğini alır; program açılınca ve açıkken yarım saatte bir çağrılır.
   * Bugünün yedeği varsa hiçbir şey yapılmaz. Bir evrenin hatası öbürlerini durdurmaz; hata o evrenin yedek bölümünde görünür.
   */
  async gunlukYerelYedekler() {
    const y = this.yerel;
    if (!y) return;
    await this.yerelSirayla(async () => {
      for (const e of this.kurulum.evrenler()) {
        if (!this.yerelAcikMi(e.kod) || this.acik.get(e.kod)?.topluSuruyor) continue;
        try { await y.yedek.al(e.kod); } catch { /* yukarıdaki not */ }
      }
    });
  }

  /** Görselleri ayrı saklanan (günlük) yedeklerin görsellerinin bulunabileceği klasörler: önce bu bilgisayardaki, sonra Drive'daki. */
  private ayriGorselKaynaklari(): DonemselYedek[] {
    return [this.yerel?.yedek ?? null, this.donemsel].filter((x): x is DonemselYedek => !!x);
  }

  /** Bu cihazda olmayan görselleri bilinen yedek klasörlerinden alır. Ulaşılamayan klasör atlanır; bozuk bulunanlar döner. */
  private async ayriGorselleriGetir(adlar: string[]): Promise<Set<string>> {
    const bozuk = new Set<string>();
    let kalan = adlar;
    for (const k of this.ayriGorselKaynaklari()) {
      if (!kalan.length) break;
      try {
        const r = await k.gorselleriGetir(kalan);
        for (const b of r.bozuk) bozuk.add(b);
        kalan = [...r.eksik, ...r.bozuk];
      } catch { /* bu klasöre ulaşılamadı; sıradaki denenir */ }
    }
    for (const b of [...bozuk]) if (this.medya && (await this.medya.var(b))) bozuk.delete(b);
    return bozuk;
  }

  // ---------- Dönemsel yedek (§10.10) ----------
  private donemsel: DonemselYedek | null = null;
  private donemselYedekle = true;

  private esitlenirMi(evren: string) { return this.kurulum.ayar(`esitle:${evren}`) !== '0'; }

  /** Drive'a eşitlenen evrenlerin bugünkü yedeği yoksa alınır. Yedek hatası eşitlemeyi bozmaz; ayrıca gösterilir. */
  private async donemselYedekleriAl() {
    const d = this.donemsel;
    if (!d || !this.donemselYedekle) return;
    for (const e of this.kurulum.evrenler()) {
      if (!this.esitlenirMi(e.kod)) continue;
      try { await d.al(e.kod); } catch (err) { if (err instanceof IzinHatasi) throw err; }
    }
  }

  donemselYedekDurumu({ evren }: { evren: string }) {
    this.evren(evren);
    return { ...donemselDurum(this.kurulum, evren), bagli: !!this.donemsel, esitlenir: this.esitlenirMi(evren) };
  }

  async driveYedekleri({ evren }: { evren: string }) {
    if (!this.donemsel) throw new Error('Önce Google Drive\'a bağlanın.');
    return this.donemsel.liste(evren);
  }

  async drivedaYedekAl({ evren }: { evren: string }) {
    if (!this.donemsel) throw new Error('Önce Google Drive\'a bağlanın.');
    this.evren(evren);
    await this.donemsel.al(evren, true);
    return this.donemselYedekDurumu({ evren });
  }

  async drivedanGeriYukle({ id }: { id: string }) {
    if (!this.donemsel) throw new Error('Önce Google Drive\'a bağlanın.');
    if (typeof id !== 'string' || !id) throw new Error('Yedek bulunamadı.');
    return this.donemsel.geriYukle(id);
  }

  yedekAyarlari({ gunSayisi, aySayisi }: { gunSayisi: number; aySayisi: number }) {
    if (!Number.isInteger(gunSayisi) || gunSayisi < 1 || gunSayisi > 3650) throw new Error('Gün sayısı 1 ile 3650 arasında olmalı.');
    if (!Number.isInteger(aySayisi) || aySayisi < 0 || aySayisi > 120) throw new Error('Ay sayısı 0 ile 120 arasında olmalı.');
    this.kurulum.ayarYaz('yedek_gun', String(gunSayisi));
    this.kurulum.ayarYaz('yedek_ay', String(aySayisi));
  }

  /** Bütün eşitlenen evrenleri eşitler. Aynı anda tek eşitleme çalışır; ikinci çağrı ilkini bekler. */
  async esitle(): Promise<EsitlemeDurumu> {
    if (!this.esitleme) return this.esitlemeDurumu();
    if (!this.esitlemeSuruyor) {
      const es = this.esitleme;
      this.esitlemeSuruyor = (async () => {
        await Promise.resolve(); // gövde, işaret konmadan önce bitmesin
        try {
          // Bir evrenin eşitleme hatası öbür evrenleri ve günlük yedekleri durdurmaz; hata yine gösterilir.
          const hatalar: string[] = [];
          const evrenler = this.kurulum.evrenler();
          for (const e of evrenler) {
            if (this.acik.get(e.kod)?.topluSuruyor) continue; // toplu yazma bitince sonraki eşitlemede
            try { await es.evreniEsitle(e.kod); }
            catch (err) {
              if (err instanceof IzinHatasi) throw err;
              hatalar.push(evrenler.length > 1 ? `“${e.ad}”: ${kullaniciIletisi(err)}` : kullaniciIletisi(err));
            }
          }
          await this.donemselYedekleriAl();
          if (hatalar.length) throw new Error(hatalar.join(' '));
          this.esitlemeHatasi = null;
        } catch (err) {
          const izin = err instanceof IzinHatasi;
          this.esitlemeHatasi = { mesaj: izin ? 'Google izni yenilenmeli.' : kullaniciIletisi(err), izin, zaman: Date.now() };
          if (izin) { this.esitleme = null; this.donemsel = null; }
        } finally { this.esitlemeSuruyor = null; }
      })();
    }
    await this.esitlemeSuruyor;
    return this.esitlemeDurumu();
  }

  esitlemeDurumu(): EsitlemeDurumu {
    const es = this.esitleme ?? new Esitleme(this.esitlemeErisimi(), null);
    return {
      bagli: !!this.esitleme, calisiyor: !!this.esitlemeSuruyor, hata: this.esitlemeHatasi,
      yukleme: this.yukleme && { gonderilen: this.yukleme.gonderilen, toplam: this.yukleme.toplam },
      kurulum: { kod: this.kurulum.kod, ad: this.kurulum.ad },
      evrenler: this.kurulum.evrenler().map((e) => es.durum(e.kod, e.ad)),
    };
  }

  async uzakEvrenler() {
    if (!this.esitleme) throw new Error('Önce Google Drive\'a bağlanın.');
    return this.esitleme.uzakEvrenler();
  }

  async evreniIndir({ kod }: { kod: string }) {
    if (!this.esitleme) throw new Error('Önce Google Drive\'a bağlanın.');
    await this.esitleme.evreniIndir(kod);
    return { kod };
  }

  async uzakEvreniSil({ kod }: { kod: string }) {
    if (!this.esitleme) throw new Error('Önce Google Drive\'a bağlanın.');
    const yedek = this.donemsel;
    await this.esitleme.uzakEvreniSil(kod, async (kodlar) => { if (yedek) for (const k of kodlar) await yedek.evreninYedekleriniSil(k); });
  }

  evrenEsitlemeAyari({ evren, esitlenir }: { evren: string; esitlenir: boolean }) {
    this.evren(evren);
    this.kurulum.ayarYaz(`esitle:${evren}`, esitlenir ? '1' : '0');
  }

  kurulumAdiDegistir({ ad }: { ad: string }) { this.kurulum.adDegistir(temizle(ad, { uzunluk: 80 })); }

  /** Bir kurulumu "artık kullanılmıyor" diye işaretler; geçmişi silinmez (§10.5). */
  kurulumKullanimDisi({ kod, disi }: { kod: string; disi: boolean }) {
    if (!kodGecerliMi(kod) || kod === this.kurulum.kod) throw new Error('Bu cihaz kendini kullanım dışı bırakamaz.');
    new Esitleme(this.esitlemeErisimi(), null).kullanimDisiIsaretle(kod, disi);
  }

  // ---------- Kaldığın yer (§5.9) ----------
  /** En son bırakılan yer: bu cihazda ya da eşitlemeyle gelen başka bir cihazda (hangisi yeniyse). */
  kaldigiYer({ evren }: { evren: string }): KaldigiYerBilgisi | null {
    const e = this.evren(evren);
    const oku = (k: string): (KaldigiYer & { cihaz?: string; dayanak?: number }) | null => {
      try { const x = JSON.parse(this.kurulum.ayar(k) ?? 'null'); return x && typeof x === 'object' ? x : null; } catch { return null; }
    };
    const yerel = oku(`kaldigi:${evren}`);
    const uzak = oku(`kaldigi_uzak:${evren}`);
    const y = uzak && (!yerel || uzak.zaman > yerel.zaman) ? uzak : yerel;
    if (!y) return null;
    // Çalışma devri (F47): öbür cihaz bu yeri bırakırken kendi değişikliklerinden kaçıncısına kadar yazmıştı.
    const eksik = !!(y === uzak && uzak.cihaz && Number(uzak.dayanak) > (e.gorulenler()[uzak.cihaz] ?? 0));
    const baskaCihazda = uzak?.cihaz && uzak.kayit && Date.now() - Number(uzak.zaman) < ACIK_SAYILMA
      ? { cihaz: this.kurulumAdi(uzak.cihaz), kayit: uzak.kayit, zaman: Number(uzak.zaman) } : null;
    const bilgi = (kod: string | null) => kod ? e.db.selectObject('SELECT kod, ad, tur FROM kayitlar WHERE kod=? AND silindi IS NULL', [kod]) : undefined;
    const k = bilgi(y.kayit);
    return {
      kayit: k ? y.kayit : null, konum: k ? y.konum : null, not: String(y.not ?? ''), zaman: Number(y.zaman) || 0,
      yanPanel: (y.yanPanel ?? []).filter((x) => bilgi(x)),
      cihaz: y === uzak && y.cihaz ? this.kurulumAdi(y.cihaz) : null,
      kayitAdi: k ? k.ad as string : null, kayitTuru: k ? k.tur as string : null,
      yanPanelKayitlari: (y.yanPanel ?? []).map(bilgi).filter(Boolean).map((r) => ({ kod: r!.kod as string, ad: r!.ad as string, tur: r!.tur as string })),
      eksik, baskaCihazda,
    };
  }

  // ---------- Şu an çalışılan ve "Şimdi" (K27, Model §5) ----------
  /** Yalnız kullanıcı seçince değişir; son düzenlenen kayıt etkin çalışma sayılmaz. */
  etkinCalisma({ evren }: { evren: string }): KisaKayit | null {
    const e = this.evren(evren);
    const kod = e.db.selectValue("SELECT v FROM evren WHERE k='etkin_calisma'") as string | undefined;
    if (!kod) return null;
    return (e.db.selectObject("SELECT kod, ad, tur FROM kayitlar WHERE kod=? AND silindi IS NULL AND tur IN ('eser','seri')", [kod]) as unknown as KisaKayit | undefined) ?? null;
  }
  etkinCalismaYaz({ evren, kod }: { evren: string; kod: string | null }) {
    const e = this.evren(evren);
    if (kod !== null) {
      this.kayitVarMi(e, kod);
      if (!['eser', 'seri'].includes(e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=?', [kod]) as string)) throw new Error('Yalnız bir eser ya da seri seçilebilir.');
    }
    this.yaz(evren, [{ tur: 'evren_etkin_calisma', veri: { kod } }]);
  }

  /**
   * Genel bakıştaki "Şimdi" önerileri (Model §5.3): yalnız kayıtlı veriye dayanır, her biri gerekçesini söyler.
   * Sıra: önemli açık mesele (etkin çalışmaya bağlı olan önce) · sonraya bırakılmış anlatı sorusu (başlangıç ve evren
   * soruları hariç) · son düzenlenen sahne. Devam notu "Kaldığınız yer" kartında durur, burada tekrarlanmaz.
   */
  simdi({ evren }: { evren: string }): SimdiOnerisi[] {
    const e = this.evren(evren);
    const etkin = this.etkinCalisma({ evren });
    // Etkin çalışmanın kapsamı: seri, eserleri, bölümleri ve sahneleri.
    const kapsam = new Set<string>();
    if (etkin) {
      const ekle = (k: string) => { kapsam.add(k); for (const r of e.db.selectObjects('SELECT kod FROM anlati WHERE ust=?', [k])) ekle(r.kod as string); };
      ekle(etkin.kod);
      const seri = e.db.selectValue("SELECT a.ust FROM anlati a JOIN kayitlar s ON s.kod=a.ust WHERE a.kod=? AND s.tur='seri'", [etkin.kod]) as string | undefined;
      if (seri) kapsam.add(seri);
    }
    const kapsamda = (kodlar: string[]) => !etkin || kodlar.some((k) => kapsam.has(k));
    const l: SimdiOnerisi[] = [];
    const meseleler = sablonlar.meseleler(e).meseleler.filter((m) => m.onemli && m.durum === 'dusunulecek');
    const mesele = meseleler.find((m) => etkin && kapsamda(m.bagli.map((b) => b.kod))) ?? meseleler[0];
    if (mesele) l.push({ tur: 'mesele', kayit: { kod: mesele.kod, ad: mesele.ad, tur: 'acik_mesele' }, baslik: mesele.ad, gerekce: 'Bu meseleyi önemli olarak işaretlemiştiniz.' });
    const sonra = e.db.selectObjects(`SELECT c.kayit, c.soru, k.ad, k.tur FROM soru_cevaplari c JOIN kayitlar k ON k.kod=c.kayit
      WHERE c.durum='sonra' AND k.silindi IS NULL AND k.tur IN ('eser','seri','sahne','kurgu_hatti') ORDER BY c.duzenleme DESC LIMIT 200`) as { kayit: string; soru: string; ad: string; tur: string }[];
    const s = sonra.find((r) => kapsamda([r.kayit]));
    if (s) {
      const q = SORU_SETLERI.flatMap((x) => x.sorular).find((x) => x.kod === s.soru);
      l.push({ tur: 'soru', kayit: { kod: s.kayit, ad: s.ad, tur: s.tur }, baslik: `${s.ad}: ${q?.metin ?? 'bir soru'}`, gerekce: 'Bu soruyu sonraya bırakmıştınız.' });
    }
    const sahneler = e.db.selectObjects("SELECT kod, ad FROM kayitlar WHERE tur='sahne' AND silindi IS NULL ORDER BY duzenleme DESC LIMIT 50") as { kod: string; ad: string }[];
    const sahne = sahneler.find((r) => kapsamda([r.kod]));
    if (sahne) l.push({ tur: 'sahne', kayit: { kod: sahne.kod, ad: sahne.ad, tur: 'sahne' }, baslik: sahne.ad, gerekce: 'En son bu sahne üzerinde çalıştınız.' });
    return l;
  }

  // ---------- Metin kurtarma taslağı (§10.7) ----------
  private taslakAnahtari(anahtar: unknown): string {
    if (typeof anahtar !== 'string' || !anahtar || anahtar.length > 200) throw new Error('Geçersiz taslak.');
    return anahtar;
  }
  taslakOku({ anahtar }: { anahtar: string }) { return this.kurulum.taslak(this.taslakAnahtari(anahtar)); }
  taslakYaz({ anahtar, deger }: { anahtar: string; deger: string }) {
    if (typeof deger !== 'string' || deger.length > 20_000_000) throw new Error('Taslak çok büyük.');
    this.kurulum.taslakYaz(this.taslakAnahtari(anahtar), deger);
  }
  taslakSil({ anahtar }: { anahtar: string }) { this.kurulum.taslakSil(this.taslakAnahtari(anahtar)); }

  kaldigiYerYaz({ evren, yer }: { evren: string; yer: Omit<KaldigiYer, 'zaman'> }) {
    const e = this.evren(evren);
    const kayit = yer?.kayit && kodGecerliMi(yer.kayit) ? yer.kayit : null;
    const konum = Number.isInteger(yer?.konum) && (yer.konum as number) >= 0 ? yer.konum : null;
    const yanPanel = Array.isArray(yer?.yanPanel) ? yer.yanPanel.filter((x) => kodGecerliMi(x)).slice(0, 12) : [];
    const not = typeof yer?.not === 'string' ? yer.not.slice(0, 2000) : '';
    // dayanak: bu cihazın o ana kadarki son değişikliği; öbür cihaz onu almadan "metin henüz gelmedi" der (F47).
    const dayanak = e.gorulenler()[this.kurulum.kod] ?? 0;
    this.kurulum.ayarYaz(`kaldigi:${evren}`, JSON.stringify({ kayit, konum, yanPanel, not, zaman: Date.now(), dayanak }));
  }

  // ---------- Çatışmalar (§10.3, §10.6) ----------
  private kurulumAdi(kod: string) {
    if (kod === this.kurulum.kod) return 'bu cihaz';
    return this.kurulum.kurulumAdi(kod) ?? 'başka bir cihaz';
  }

  /** İnceleme bekleyen bütün çatışmalar, tek yerde. */
  catismalar({ evren, kod }: { evren: string; kod?: string }): Catisma[] {
    const e = this.evren(evren);
    const kayitAdi = (k: string) => (e.db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [k]) as string | undefined) ?? 'Kayıt';
    const sonuc: Catisma[] = [];
    const gruplar = e.db.selectObjects(
      `SELECT nesne, alan FROM alan_yazanlari ${kod ? `WHERE nesne=?1 OR nesne IN (SELECT kod FROM iliskiler WHERE a=?1 OR b=?1) OR nesne IN (SELECT kod FROM durumlar WHERE konu=?1)
         OR nesne IN (SELECT kod FROM isaretler WHERE kayit=?1) OR nesne IN (SELECT kod FROM cizimler WHERE kayit=?1) OR nesne IN (SELECT kod FROM haritalar WHERE yer=?1)
         OR nesne IN (SELECT kod FROM iddialar WHERE konu=?1) OR nesne IN (SELECT kod FROM bilgiler WHERE bilen=?1) OR nesne IN (SELECT kod FROM izler WHERE konu=?1)
         OR nesne IN (SELECT kod FROM surec_kurallari WHERE sahip=?1) OR nesne IN (SELECT kod FROM hukuk_kurallari WHERE sahip=?1)
         OR nesne IN (SELECT kod FROM metin_isaretleri WHERE kayit=?1)` : ''}
       GROUP BY nesne, alan HAVING count(DISTINCT deger) > 1`, kod ? [kod] : []);
    for (const g of gruplar) {
      const nesne = g.nesne as string;
      const alan = g.alan as string;
      const iliski = e.db.selectObject('SELECT a, b, tur FROM iliskiler WHERE kod=?', [nesne]);
      const dr = iliski ? undefined : e.db.selectObject('SELECT konu, ozellik FROM durumlar WHERE kod=?', [nesne]);
      const degerler = e.db.selectObjects('SELECT islem, kurulum, deger, zaman FROM alan_yazanlari WHERE nesne=? AND alan=? ORDER BY zaman', [nesne, alan])
        .map((r) => {
          const deger = JSON.parse(r.deger as string);
          return { islem: r.islem as string, deger, yazi: this.degerYazisi(e, alan, deger, !!dr, nesne), kurulum: this.kurulumAdi(r.kurulum as string), zaman: Number(r.zaman) };
        });
      if (dr) {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'durum', kayit: dr.konu as string, baslik: `${kayitAdi(dr.konu as string)} · ${dr.ozellik}`, degerler });
        continue;
      }
      const idr = iliski ? undefined : e.db.selectObject('SELECT konu, soru FROM iddialar WHERE kod=?', [nesne]);
      if (idr) {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: idr.konu as string, baslik: `${kayitAdi(idr.konu as string)} · “${idr.soru}”`,
          alanEtiketi: ({ soru: 'Soru', secenekler: 'Olası cevaplar', gercek: 'Gerçek', karar: 'Karar durumu' } as Record<string, string>)[alan] ?? alan, degerler });
        continue;
      }
      const bir = iliski ? undefined : e.db.selectObject('SELECT x.bilen, i.soru FROM bilgiler x JOIN iddialar i ON i.kod=x.iddia WHERE x.kod=?', [nesne]);
      if (bir) {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: bir.bilen as string, baslik: `${kayitAdi(bir.bilen as string)} · “${bir.soru}” bilgisi`,
          alanEtiketi: BILGI_ALAN_ADLARI[alan] ?? alan, degerler });
        continue;
      }
      if (iliski && alan === 'dayaniklilik') {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'iliski', kayit: iliski.a as string, baslik: `${kayitAdi(iliski.a as string)} – ${kayitAdi(iliski.b as string)} ilişkisi`,
          alanEtiketi: 'Dayanma süresi ve ikame', degerler: degerler.map((d) => ({ ...d, yazi: d.deger ? (uretim.dayanmaYazisi(d.deger as Dayaniklilik) ?? 'Süre yok') + ((d.deger as Dayaniklilik).ikame ? `, ikamesi: ${kayitAdi((d.deger as Dayaniklilik).ikame!)}` : '') : '(boş)' })) });
        continue;
      }
      const hr = iliski || dr ? undefined : e.db.selectObject('SELECT ad, yer FROM haritalar WHERE kod=?', [nesne]);
      if (hr) {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: hr.yer ? 'kayit' : 'evren', kayit: (hr.yer as string) ?? null, baslik: `“${hr.ad}” haritası`,
          alanEtiketi: alan.startsWith('katman:') ? katmanEtiketi(alan) : alan === 'ad' ? 'Haritanın adı' : 'Haritanın gösterdiği yer', degerler });
        continue;
      }
      const isr = iliski || dr ? undefined : e.db.selectObject('SELECT i.kayit, h.ad FROM isaretler i JOIN haritalar h ON h.kod=i.harita WHERE i.kod=?', [nesne]);
      if (isr) {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: isr.kayit as string, baslik: kayitAdi(isr.kayit as string),
          alanEtiketi: alan === 'konum' ? `“${isr.ad}” haritasındaki yeri` : `“${isr.ad}” haritasındaki işaretin bağlı olduğu kayıt`, degerler });
        continue;
      }
      const cz = iliski || dr ? undefined : e.db.selectObject('SELECT c.kayit, c.bicim, h.ad FROM cizimler c JOIN haritalar h ON h.kod=c.harita WHERE c.kod=?', [nesne]);
      if (cz) {
        const ne = cz.bicim === 'yol' ? 'yolun' : 'bölgenin';
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: cz.kayit as string, baslik: kayitAdi(cz.kayit as string),
          alanEtiketi: `“${cz.ad}” haritasındaki ${ne} ${({ noktalar: 'sınırı', kayit: 'bağlı olduğu kayıt', kip: 'türü', baslangic: 'başlangıcı', bitis: 'bitişi' } as Record<string, string>)[alan] ?? alan}`, degerler });
        continue;
      }
      const yyr = !iliski && alan.startsWith('karar:') ? e.db.selectObject('SELECT eser, baski FROM yayimlar WHERE kod=?', [nesne]) : undefined;
      if (yyr) {
        const ad = (k: unknown) => yayimMod.YAYIM_KARARLARI.find((x) => x.kod === k)?.ad ?? '(karar yok)';
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: yyr.eser as string, baslik: `${kayitAdi(yyr.eser as string)} · ${yyr.baski}`, alanEtiketi: 'Yayımlanan eserle çelişen değişiklik kararı',
          degerler: degerler.map((d) => ({ ...d, yazi: ad(d.deger) })) });
        continue;
      }
      const svr = iliski || dr ? undefined : e.db.selectObject("SELECT ad, 'surum' t FROM evren_surumleri WHERE kod=? UNION ALL SELECT ad, 'dal' t FROM dallar WHERE kod=?", [nesne, nesne]);
      if (svr) {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'evren', kayit: null, baslik: svr.t === 'dal' ? `“${svr.ad}” deneme kopyası` : `“${svr.ad}” sürümü`, alanEtiketi: alan === 'ad' ? 'Adı' : 'Açıklaması',
          degerler: degerler.map((d) => ({ ...d, yazi: d.deger === null ? '(boş)' : String(d.deger) })) });
        continue;
      }
      const dlr = iliski || dr ? undefined : e.db.selectObject('SELECT ad, tur FROM derlemeler WHERE kod=?', [nesne]);
      if (dlr) {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'evren', kayit: null, baslik: `“${dlr.ad}” ${dlr.tur === 'pano' ? 'görsel panosu' : dlr.tur === 'tuval' ? 'panosu' : 'gezintisi'}`,
          alanEtiketi: alan === 'ad' ? 'Adı' : dlr.tur === 'pano' ? 'Görselleri' : 'Adımları',
          degerler: degerler.map((d) => ({ ...d, yazi: Array.isArray(d.deger) ? `${d.deger.length} öge` : d.deger === null ? '(boş)' : String(d.deger) })) });
        continue;
      }
      const msr = iliski || dr ? undefined : e.db.selectObject('SELECT ad FROM masalar WHERE kod=?', [nesne]);
      const pkr = iliski || dr || msr ? undefined : e.db.selectObject('SELECT ad FROM paketler WHERE kod=?', [nesne]);
      if (msr || pkr) {
        const etiket = msr ? ({ ad: 'Adı', amac: 'Çözmeye çalışılan soru', notlar: 'Notlar', bas: 'Aralığın başı', bit: 'Aralığın sonu', paket: 'Seçili varsayım paketi', uyeler: 'Bağlı kayıtlar' } as Record<string, string>)[alan]
          : ({ ad: 'Adı', aciklama: 'Açıklaması', varsayimlar: 'Varsayımları' } as Record<string, string>)[alan];
        const yazi = (d: unknown) => (Array.isArray(d) ? `${d.length} öge` : d && typeof d === 'object' ? (d as { ifade?: string }).ifade ?? '' : d === null ? '(boş)' : alan === 'paket' ? ((e.db.selectValue('SELECT ad FROM paketler WHERE kod=?', [String(d)]) as string | undefined) ?? 'silinmiş paket') : String(d));
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'evren', kayit: null, baslik: msr ? `“${msr.ad}” konu dosyası` : `“${pkr!.ad}” varsayım paketi`,
          alanEtiketi: etiket ?? alan, degerler: degerler.map((d) => ({ ...d, yazi: yazi(d.deger) })) });
        continue;
      }
      const kor = iliski || dr || alan !== 'kural_ornegi' ? undefined : e.db.selectObject('SELECT h.sahip, h.tanim FROM kural_ornekleri o JOIN hukuk_kurallari h ON h.kod=o.kural WHERE o.kod=?', [nesne]);
      if (kor) {
        const bek = (b: unknown) => atolye.BEKLENTILER.find((x) => x.kod === b)?.ad ?? '';
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: kor.sahip as string, baslik: `${kayitAdi(kor.sahip as string)} · ${(JSON.parse(kor.tanim as string) as { ad: string }).ad}`, alanEtiketi: 'Kuralın örnek durumu',
          degerler: degerler.map((d) => { const t = d.deger as { kisi?: string; yer?: string; tarih?: string; beklenen?: string } | null; return { ...d, yazi: t ? `${kayitAdi(t.kisi ?? '')} · ${kayitAdi(t.yer ?? '')}${t.tarih ? ` · ${t.tarih}` : ''}: ${bek(t.beklenen)}` : '(boş)' }; }) });
        continue;
      }
      const mku = iliski || dr || alan !== 'metin_kullanim' ? undefined : e.db.selectObject('SELECT kaynak, hedef FROM metin_kullanimlari WHERE kod=?', [nesne]);
      if (mku) {
        const ad: Record<string, string> = { bagli: 'ortak kaynağa bağlı', kopya: 'kopya', turev: 'bağımsız türev' };
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: mku.hedef as string, baslik: `${kayitAdi(mku.hedef as string)} · “${kayitAdi(mku.kaynak as string)}” metninin kullanımı`, alanEtiketi: 'Kullanım',
          degerler: degerler.map((d) => { const v = d.deger as { hedef?: string; tanim?: { bicim: string } } | null; return { ...d, yazi: v?.tanim ? `${kayitAdi(v.hedef ?? '')} · ${ad[v.tanim.bicim] ?? ''}` : '(boş)' }; }) });
        continue;
      }
      const bpr = iliski || dr || alan !== 'baglam_parcasi' ? undefined : e.db.selectObject('SELECT kayit FROM baglam_parcalari WHERE kod=?', [nesne]);
      if (bpr) {
        const kip = (a: { kip: string } | undefined, deger: string) => a?.kip === 'sahne' ? 'sahneyle aynı' : a?.kip === 'bos' ? 'belirtilmemiş' : deger;
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: bpr.kayit as string, baslik: `${kayitAdi(bpr.kayit as string)} · sahne içindeki bir parça`, alanEtiketi: 'Parçanın bağlamı',
          degerler: degerler.map((d) => { const t = d.deger as parca.SakliParca | null; return { ...d, yazi: t ? `tarih: ${kip(t.tarih, t.tarih.deger?.ifade ?? '')} · yer: ${kip(t.yer, kayitAdi(t.yer.kod ?? ''))} · bakış: ${kip(t.bakis, kayitAdi(t.bakis.kod ?? ''))}${t.not ? ` · ${t.not}` : ''}` : '(boş)' }; }) });
        continue;
      }
      const dir = iliski || dr || alan !== 'dair_inanc' ? undefined : e.db.selectObject('SELECT i.konu, i.soru FROM dair_inanclar d JOIN iddialar i ON i.kod=d.iddia WHERE d.kod=?', [nesne]);
      if (dir) {
        const san = (k: unknown) => SANILAN_DURUMLAR.find((x) => x.kod === k)?.ad ?? '';
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: dir.konu as string, baslik: `${kayitAdi(dir.konu as string)} · ${dir.soru}`, alanEtiketi: 'Başkasının bilgisine dair inanç',
          degerler: degerler.map((d) => { const t = d.deger as DairInancTanimi | null; return { ...d, yazi: t ? `${kayitAdi(t.sanan)}, ${kayitAdi(t.hakkinda)} için “${san(t.sanilan)}” sanıyor${t.tarih ? ` (${t.tarih})` : ''}${t.aciklama ? `: ${t.aciklama}` : ''}` : 'Kaldırıldı' }; }) });
        continue;
      }
      const hkr = iliski || dr ? undefined : e.db.selectObject('SELECT sahip, tanim FROM hukuk_kurallari WHERE kod=?', [nesne]);
      if (hkr) {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: hkr.sahip as string, baslik: `${kayitAdi(hkr.sahip as string)} · ${(JSON.parse(hkr.tanim as string) as { ad: string }).ad}`, alanEtiketi: 'Hukuk kuralının tanımı',
          degerler: degerler.map((d) => { const t = d.deger as { ad?: string; tur?: string; konu?: string } | null; return { ...d, yazi: t ? `${({ yasak: 'Yasak', hak: 'Hak', yukumluluk: 'Yükümlülük' } as Record<string, string>)[t.tur ?? ''] ?? ''}: ${t.konu || t.ad || ''}` : '(boş)' }; }) });
        continue;
      }
      const skr = iliski || dr ? undefined : e.db.selectObject('SELECT sahip, ad FROM surec_kurallari WHERE kod=?', [nesne]);
      if (skr) {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: skr.sahip as string, baslik: `${kayitAdi(skr.sahip as string)} · ${skr.ad}`, alanEtiketi: 'Süreç kuralının tanımı',
          degerler: degerler.map((d) => ({ ...d, yazi: d.deger ? `${(d.deger as { ad?: string }).ad ?? ''}: ${((d.deger as { adimlar?: unknown[] }).adimlar ?? []).length} adım` : '(boş)' })) });
        continue;
      }
      const izr = iliski || dr ? undefined : e.db.selectObject('SELECT konu, ad FROM izler WHERE kod=?', [nesne]);
      if (izr) {
        const g = alan.startsWith('gozlem:') ? alan.split(':') : null;
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: izr.konu as string, baslik: `${kayitAdi(izr.konu as string)} · ${izr.ad}`,
          alanEtiketi: g ? `“${kayitAdi(g[1])}” sahnesinin ${g[2] === 'bas' ? 'başındaki' : 'sonundaki'} durum` : 'İzlenen ayrıntının tanımı',
          degerler: degerler.map((d) => ({ ...d, yazi: g ? (d.deger as string | null) ?? '(gözlem yok)' : (d.deger as { ad?: string } | null)?.ad ?? '(boş)' })) });
        continue;
      }
      if (iliski && alan === 'dil_yeterliligi') {
        const yazi = (d: DilYeterliligi | null) => d ? (['konusma', 'anlama', 'okuma', 'yazma'] as const).map((k) => `${({ konusma: 'konuşma', anlama: 'anlama', okuma: 'okuma', yazma: 'yazma' })[k]}: ${d[k] ?? '?'}`).join(', ') : '(boş)';
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'iliski', kayit: iliski.a as string, baslik: `${kayitAdi(iliski.a as string)} – ${kayitAdi(iliski.b as string)} ilişkisi`,
          alanEtiketi: 'Dil yeterliliği', degerler: degerler.map((d) => ({ ...d, yazi: yazi(d.deger as DilYeterliligi | null) })) });
        continue;
      }
      if (!iliski && (alan === 'dil' || alan.startsWith('ad_bicimi:'))) {
        const yazi = (d: unknown) => !d ? '(boş)' : alan === 'dil' ? `${(d as DilTanimi).kurallar.length} kural, ${(d as DilTanimi).sozluk.length} sözcük, ${(d as DilTanimi).heceler.length} hece` : (d as { bicim: string }).bicim;
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: nesne, baslik: kayitAdi(nesne), alanEtiketi: alan === 'dil' ? 'Dil tanımı' : `${kayitAdi(alan.slice(10))} dilindeki biçimi`,
          degerler: degerler.map((d) => ({ ...d, yazi: yazi(d.deger) })) });
        continue;
      }
      const mir = iliski || dr ? undefined : e.db.selectObject('SELECT kayit FROM metin_isaretleri WHERE kod=?', [nesne]);
      if (mir) {
        const ETIKET: Record<string, string> = { hedef: 'Bağlı olduğu kayıt', hedefAlan: 'Bağlı olduğu bilgi', iddia: 'İddiası', kritik: 'Kritik mi', imza: 'Dayandığı sürüm', metin: 'Onaylanan cümle' };
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: mir.kayit as string, baslik: `${kayitAdi(mir.kayit as string)} · işaretli cümle`, alanEtiketi: ETIKET[alan] ?? alan,
          degerler: degerler.map((d) => ({ ...d, yazi: d.deger === null ? '(boş)' : typeof d.deger === 'boolean' ? (d.deger ? 'Evet' : 'Hayır') : alan === 'hedef' ? kayitAdi(String(d.deger)) : String(d.deger) })) });
        continue;
      }
      if (!iliski && alan === 'belge_sunumu') {
        const bic = (d: unknown) => belgeMod.BELGE_BICIMLERI.find((x) => x.kod === (d as BelgeSunumu | null)?.bicim)?.ad ?? '(boş)';
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: nesne, baslik: kayitAdi(nesne), alanEtiketi: 'Belgenin sunumu',
          degerler: degerler.map((d) => ({ ...d, yazi: bic(d.deger) })) });
        continue;
      }
      if (!iliski && alan === 'gokyuzu') {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'evren', kayit: null, baslik: 'Gökyüzü', alanEtiketi: 'Gökyüzü tanımı',
          degerler: degerler.map((d) => ({ ...d, yazi: gokyuzu.tanimYazisi(d.deger) })) });
        continue;
      }
      if (!iliski && (alan === 'hak_tanim' || alan === 'hak_silindi' || alan.startsWith('hak_tanima:'))) {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'evren', kayit: null, baslik: 'Haklar ve yükümlülükler',
          alanEtiketi: alan === 'hak_tanim' ? 'Hak kaydı' : alan === 'hak_silindi' ? 'Hakkın kaldırılması' : 'Otoritenin tanıması',
          degerler: degerler.map((d) => ({ ...d, yazi: haklar.catismaYazisi(e, alan, d.deger) })) });
        continue;
      }
      if (!iliski && alan === 'gundelik') {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: nesne, baslik: kayitAdi(nesne), alanEtiketi: 'Gündelik hayat kartları',
          degerler: degerler.map((d) => ({ ...d, yazi: `${(d.deger as unknown[] | null)?.length ?? 0} kart` })) });
        continue;
      }
      if (!iliski && (alan === 'sozlesme_tanim' || alan === 'sozlesme_silindi' || alan.startsWith('sozlesme_disarida:'))) {
        const t = e.db.selectValue('SELECT tanim FROM sozlesme_maddeleri WHERE kod=?', [nesne]) as string | undefined;
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'evren', kayit: null, baslik: t ? (JSON.parse(t) as SozlesmeTanimi).metin : 'Anlatı sözleşmesi', alanEtiketi: 'Sözleşme maddesi',
          degerler: degerler.map((d) => {
            const v = d.deger as SozlesmeTanimi | null;
            const yazi = alan === 'sozlesme_tanim' ? v ? `${v.metin} · ${sozlesme.SOZLESME_TURLERI[v.tur]} · ${v.karar === 'kesin' ? 'Kesinleşmiş' : v.karar === 'fikir' ? 'Fikir' : 'Vazgeçilmiş'} · ${v.kapsam.tur === 'evren' ? 'Bütün evren' : v.kapsam.eserler.map(kayitAdi).join(', ')} · ${v.bagliKayitlar.map(kayitAdi).join(', ')}` : '(boş)'
              : alan === 'sozlesme_silindi' ? d.deger ? 'Kaldırıldı' : 'Geri getirildi' : `${kayitAdi(alan.slice('sozlesme_disarida:'.length))}: ${d.deger ? 'Bu eserde geçerli değil' : 'Bu eserde geçerli'}`;
            return { ...d, yazi };
          }) });
        continue;
      }
      if (!iliski && (alan === 'sozluk_tanim' || alan === 'sozluk_silindi' || alan.startsWith('sozluk_isareti:'))) {
        const s = e.db.selectValue('SELECT tanim FROM sozlukler WHERE kod=?', [nesne]) as string | undefined;
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'evren', kayit: null, baslik: s ? JSON.parse(s).ad : 'Sözlük',
          alanEtiketi: alan === 'sozluk_tanim' ? 'Sözlük tanımı' : alan === 'sozluk_silindi' ? 'Sözlüğün kaldırılması' : 'Bilerek bırakıldı',
          degerler: degerler.map((d) => {
            const t = d.deger as SozlukTanimi | null;
            const kapsam = t?.kapsam;
            const yer = !kapsam ? '' : kapsam.tur === 'evren' ? 'Bütün evren' : kapsam.tur === 'turler' ? kapsam.turler.map((k) => turBul(k).ad).join(', ') : kayitAdi(kapsam.kayit);
            return { ...d, yazi: alan === 'sozluk_tanim' ? t ? `${t.ad} · ${t.tur === 'yasak' ? 'Yasak ifadeler' : t.tur === 'hitap' ? 'İzinli hitaplar' : 'Teknoloji adları'} · ${yer} · ${t.girdiler.map((g) => [g.ifade, g.aciklama, g.teknoloji ? kayitAdi(g.teknoloji) : ''].filter(Boolean).join(': ')).join('; ')}` : '(boş)' : d.deger ? 'Evet' : 'Hayır' };
          }) });
        continue;
      }
      if (!iliski && alan === 'kullanim_masasi') {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: nesne, baslik: kayitAdi(nesne), alanEtiketi: 'Kullanım masası',
          degerler: degerler.map((d) => {
            const t = d.deger as KullanimMasasiTanimi | null;
            return { ...d, yazi: t ? t.alanlar.map((a) => a.ad || (a.kayit ? kayitAdi(a.kayit) : '?')).join(', ') || '(alan yok)' : '(boş)' };
          }) });
        continue;
      }
      if (!iliski && (alan === 'bakim_tanim' || alan === 'bakim_tanim_silindi' || alan === 'bakim_kaydi' || alan === 'bakim_kaydi_silindi')) {
        sonuc.push(bakim.catismaSatiri(e, nesne, alan, degerler, kayitAdi));
        continue;
      }
      if (!iliski && (alan === 'uyarlama_esleme' || alan === 'uyarlama_silindi')) {
        sonuc.push(uyarlama.catismaSatiri(nesne, alan, degerler));
        continue;
      }
      if (!iliski && alan === 'harita_kunye') {
        sonuc.push(haritaKunye.catismaSatiri(e, nesne, alan, degerler, kayitAdi));
        continue;
      }
      if (!iliski && alan.startsWith('surec_sorumlu_')) {
        sonuc.push(surecSorumlu.catismaSatiri(e, nesne, alan, degerler, kayitAdi));
        continue;
      }
      if (!iliski && (alan === 'iz_kaydi' || alan === 'iz_kaydi_silindi')) {
        sonuc.push(kaliciIz.catismaSatiri(e, nesne, alan, degerler, kayitAdi));
        continue;
      }
      if (!iliski && (alan === 'olcekli_olcek' || alan === 'olcekli_varsayilan_hiz' || alan === 'olcekli_arazi' || alan === 'olcekli_arazi_silindi')) {
        sonuc.push(olcekli.catismaSatiri(e, nesne, alan, degerler));
        continue;
      }
      if (!iliski && alan === 'delil') {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: nesne, baslik: kayitAdi(nesne), alanEtiketi: 'Delil geçmişi',
          degerler: degerler.map((d) => {
            const t = d.deger as DelilTanimi | null;
            return { ...d, yazi: t ? [t.gercekYazar ? `gerçek yazar: ${kayitAdi(t.gercekYazar)}` : '', t.aile ? `ana belge: ${kayitAdi(t.aile.ana)}` : '', `${t.elde.length} el değiştirme`].filter(Boolean).join(' · ') : '(boş)' };
          }) });
        continue;
      }
      if (!iliski && (alan === 'anlatim' || alan === 'anlatim_silindi')) {
        const r = e.db.selectObject('SELECT a.tanim, i.soru, i.konu, i.secenekler FROM anlatimlar a LEFT JOIN iddialar i ON i.kod=a.iddia WHERE a.kod=?', [nesne]);
        const secenek = (k: string) => (JSON.parse((r?.secenekler as string) ?? '[]') as { kod: string; metin: string }[]).find((s) => s.kod === k)?.metin ?? '?';
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: (r?.konu as string) ?? null, baslik: r ? `Anlatım · ${r.soru}` : 'Anlatım',
          alanEtiketi: alan === 'anlatim' ? 'Anlatım' : 'Anlatımın kaldırılması',
          degerler: degerler.map((d) => {
            const t = d.deger as AnlatimTanimi | null;
            return { ...d, yazi: alan === 'anlatim' ? t ? [t.kaynak ? kayitAdi(t.kaynak) : 'Kaynağı yazılmamış', t.destek ? `destekler: ${secenek(t.destek)}` : '', t.itiraz.length ? `itiraz: ${t.itiraz.map(secenek).join(', ')}` : '', t.ozet].filter(Boolean).join(' · ') : '(boş)' : d.deger ? 'Evet' : 'Hayır' };
          }) });
        continue;
      }
      if (!iliski && alan === 'yerlesim') {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: nesne, baslik: kayitAdi(nesne), alanEtiketi: 'Sahne yerleşimi',
          degerler: degerler.map((d) => ({ ...d, yazi: `${(d.deger as SahneYerlesimi | null)?.ogeler.length ?? 0} öğe` })) });
        continue;
      }
      if (!iliski && (alan === 'niyetler' || alan.startsWith('hedef:'))) {
        const yazi = (d: unknown) => alan === 'niyetler' ? `${(d as unknown[] | null)?.length ?? 0} niyet işareti` : d === 'surpriz' ? 'Sürpriz' : d === 'gerilim' ? 'Gerilim' : '(boş)';
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: nesne, baslik: kayitAdi(nesne), alanEtiketi: alan === 'niyetler' ? 'Sahnenin niyet işaretleri' : 'Sorunun hedefi',
          degerler: degerler.map((d) => ({ ...d, yazi: yazi(d.deger) })) });
        continue;
      }
      if (!iliski && alan === 'kalitim_ozelligi') {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'evren', kayit: null, baslik: 'Kalıtım özelliği', alanEtiketi: 'Tanımı',
          degerler: degerler.map((d) => ({ ...d, yazi: d.deger ? (d.deger as KalitimOzelligi).ad : '(kaldırıldı)' })) });
        continue;
      }
      if (!iliski && (alan === 'veraset' || alan.startsWith('kalitim:'))) {
        const ozAdi = alan === 'veraset' ? '' : (() => { const r = e.db.selectValue('SELECT tanim FROM kalitim_ozellikleri WHERE kod=?', [alan.slice(8)]) as string | undefined; return r ? (JSON.parse(r) as { ad: string }).ad : 'özellik'; })();
        const yazi = (d: unknown) => !d ? '(boş)' : alan === 'veraset' ? ({ ilk_dogan: 'İlk doğan', kardes_once: 'Önce kardeşler', secim: 'Seçimle' } as Record<string, string>)[(d as VerasetKurali).tur] ?? ''
          : `${(d as KalitimDegeri).gorunur === null ? 'görünürlüğü bilinmiyor' : (d as KalitimDegeri).gorunur ? 'görünür' : 'görünmez'}${(d as KalitimDegeri).kopya !== null ? `, ${(d as KalitimDegeri).kopya} kopya` : ''}`;
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: nesne, baslik: kayitAdi(nesne), alanEtiketi: alan === 'veraset' ? 'Veraset kuralı' : `“${ozAdi}” kalıtım değeri`,
          degerler: degerler.map((d) => ({ ...d, yazi: yazi(d.deger) })) });
        continue;
      }
      if (!iliski && (alan === 'teknoloji' || alan === 'motif_yorumlari')) {
        const yazi = (d: unknown) => !d ? '(boş)' : alan === 'teknoloji' ? `${(d as { asamalar: unknown[] }).asamalar.length} yayılma kaydı, ${(d as { duzeyler: unknown[] }).duzeyler.length} düzey` : `${(d as unknown[]).length} yorum`;
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: nesne, baslik: kayitAdi(nesne), alanEtiketi: alan === 'teknoloji' ? 'Teknolojinin düzeyleri ve yayılması' : 'Motifin yorumları',
          degerler: degerler.map((d) => ({ ...d, yazi: yazi(d.deger) })) });
        continue;
      }
      if (!iliski && (alan === 'kanal' || alan === 'haber_cikis')) {
        const yazi = (d: unknown) => {
          if (!d) return '(boş)';
          if (alan === 'kanal') { const t = d as KanalTanimi; return `${t.rotalar ? `rotalar ×${t.carpan}` : 'rotaları kullanmaz'}, ${t.baglantilar.length} bağlantı`; }
          const c = d as { yer: string | null; kanallar: string[] };
          return `${c.yer ? kayitAdi(c.yer) : 'yer yok'}, ${c.kanallar.length} kanal`;
        };
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'kayit', kayit: nesne, baslik: kayitAdi(nesne), alanEtiketi: alan === 'kanal' ? 'Haberleşme bağlantıları' : 'Haberin çıkışı',
          degerler: degerler.map((d) => ({ ...d, yazi: yazi(d.deger) })) });
        continue;
      }
      if (nesne.startsWith('sablon:')) {
        const tur = nesne.slice(7);
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'evren', kayit: null, baslik: `“${turBul(tur).ad}” şablonu`, alanEtiketi: 'Şablon',
          degerler: degerler.map((d) => ({ ...d, yazi: d.deger ? `${(d.deger as Sablon).alanlar.length} alan, ${(d.deger as Sablon).sorular.length} soru` : 'Varsayılan şablon' })) });
        continue;
      }
      if (alan === 'donusum_degeri') {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: 'evren', kayit: null, baslik: 'Evren içi dönüşüm', alanEtiketi: 'Dönüşüm ve devirler',
          degerler: degerler.map((d) => ({ ...d, yazi: donusum.catismaYazisi(d.deger as DonusumDegeri, kayitAdi) })) });
        continue;
      }
      if (!iliski && alan.startsWith('kalabalik_')) {
        sonuc.push(kalabalik.catismaSatiri(this.durumBaglami(evren), nesne, alan, degerler));
        continue;
      }
      const etiket = this.alanEtiketi(e, nesne, alan);
      if (etiket) {
        sonuc.push({ tur: 'alan', nesne, alan, nesneTuru: nesne === 'evren' ? 'evren' : 'kayit', kayit: nesne === 'evren' ? null : nesne,
          baslik: nesne === 'evren' ? 'Evren' : kayitAdi(nesne), alanEtiketi: etiket, degerler });
        continue;
      }
      sonuc.push({
        tur: 'alan', nesne, alan,
        nesneTuru: nesne === 'evren' ? 'evren' : iliski ? 'iliski' : 'kayit',
        kayit: iliski ? iliski.a as string : nesne === 'evren' ? null : nesne,
        baslik: nesne === 'evren' ? 'Evren' : iliski ? `${kayitAdi(iliski.a as string)} – ${kayitAdi(iliski.b as string)} ilişkisi` : kayitAdi(nesne),
        degerler,
      });
    }
    for (const r of e.db.selectObjects(`SELECT kayit, count(*) n, max(zaman) zaman, group_concat(DISTINCT kurulum) kurulumlar FROM silme_catismalari
        ${kod ? 'WHERE kayit=?' : ''} GROUP BY kayit`, kod ? [kod] : [])) {
      const b = birlesme.birlesmeBilgisi(e, r.kayit as string).birlesti;
      sonuc.push({ tur: 'silme', kayit: r.kayit as string, baslik: kayitAdi(r.kayit as string), duzenlemeSayisi: Number(r.n), zaman: Number(r.zaman),
        kurulumlar: String(r.kurulumlar).split(',').map((k) => this.kurulumAdi(k)), ...(b ? { birlesti: b } : {}) });
    }
    for (const r of e.db.selectObjects(`SELECT * FROM ters_birlesmeler ${kod ? 'WHERE kaynak=?1 OR hedef=?1' : ''} ORDER BY zaman`, kod ? [kod] : [])) {
      sonuc.push({ tur: 'ters_birlesme', islem: r.islem as string, kayit: yonlendirKod(e, r.hedef as string), baslik: kayitAdi(yonlendirKod(e, r.hedef as string)),
        diger: { kod: r.kaynak as string, ad: kayitAdi(r.kaynak as string) }, zaman: Number(r.zaman) });
    }
    for (const r of e.db.selectObjects(`SELECT * FROM metin_catismalari ${kod ? 'WHERE kayit=?' : ''} ORDER BY b_zaman, kayit, alan, a, b`, kod ? [kod] : [])) {
      sonuc.push({ tur: 'metin', kayit: r.kayit as string, alan: r.alan as string, baslik: kayitAdi(r.kayit as string),
        temel: JSON.parse(r.temel as string), a: { basliklar: JSON.parse(r.a_basliklar as string), kurulum: this.kurulumAdi(r.a_kurulum as string), zaman: Number(r.a_zaman) },
        b: { basliklar: JSON.parse(r.b_basliklar as string), kurulum: this.kurulumAdi(r.b_kurulum as string), zaman: Number(r.b_zaman) } });
    }
    return sonuc;
  }

  catismaSayisi({ evren }: { evren: string }) { return this.catismalar({ evren }).length; }

  /** Şablon alanı ya da soru çatışmasında alanın adı. */
  private alanEtiketi(e: EvrenVt, nesne: string, alan: string): string | null {
    if (alan === 'rota') return 'Rotanın uçları, mesafesi ve süreleri';
    if (alan === 'rota_sartlari') return 'Rotanın geçiş şartları';
    if (alan === 'asamalar') return 'Yolculuğun aşamaları';
    if (nesne === 'evren' && alan.startsWith('takvim:')) return 'Paralel takvim';
    if (nesne === 'evren' && alan.startsWith('akis:')) return 'Zaman akışı';
    if (alan.startsWith('s:')) {
      const m = e.db.selectValue('SELECT metin FROM soru_cevaplari WHERE kayit=? AND soru=?', [nesne, alan.slice(2)]) as string | undefined;
      return m ? `Soru: ${m}` : 'Soru';
    }
    if (alan === 'surec_fiili') return 'Fiilen uygulanan süreç kuralı';
    if (alan.startsWith('surec:')) {
      const [, kural, adim] = alan.split(':');
      const r = e.db.selectObject('SELECT ad, adimlar FROM surec_kurallari WHERE kod=?', [kural]);
      const a = r ? (JSON.parse(r.adimlar as string) as { kod: string; ad: string }[]).find((x) => x.kod === adim) : undefined;
      return `“${(r?.ad as string) ?? 'süreç'}” kuralında “${a?.ad ?? 'adım'}” adımının durumu`;
    }
    if (alan.startsWith('fetih:')) {
      const [, gecis, kod] = alan.split(':');
      const tur = e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=?', [nesne]) as string | undefined;
      const ad = (tur ? sablonlar.sablonOku(e, tur).alanlar.find((a) => a.kod === kod)?.ad : undefined) ?? 'Alan';
      const eski = e.db.selectValue('SELECT k.ad FROM iliskiler i JOIN kayitlar k ON k.kod=i.b WHERE i.kod=?', [gecis]) as string | undefined;
      return `${ad} (${eski ? `“${eski}” yönetiminden` : 'eski yönetimden'} sonra)`;
    }
    if (alan.startsWith('bosluk:') || alan.startsWith('varsayilan:')) {
      const kod = alan.slice(alan.indexOf(':') + 1);
      const tur = e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=?', [nesne]) as string | undefined;
      const ad = (tur ? sablonlar.sablonOku(e, tur).alanlar.find((a) => a.kod === kod)?.ad : undefined) ?? 'Alan';
      return alan.startsWith('bosluk:') ? `${ad} (neden boş olduğu)` : `${ad} (varsayılan kaynakları)`;
    }
    if (alan.startsWith('f:') || alan.startsWith('karar:f:')) {
      const kod = alan.startsWith('f:') ? alan.slice(2) : alan.slice(8);
      const tur = e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=?', [nesne]) as string | undefined;
      const ad = tur ? sablonlar.sablonOku(e, tur).alanlar.find((a) => a.kod === kod)?.ad : undefined;
      return alan.startsWith('karar:') ? `${ad ?? 'Alan'} (karar durumu)` : ad ?? 'Şablonda olmayan alan';
    }
    return null;
  }

  /** Çatışan değerin okunur hâli; düz değerlerde boş kalır, arayüz değeri olduğu gibi gösterir. */
  private degerYazisi(e: EvrenVt, alan: string, deger: unknown, durumAlani: boolean, nesne = ''): string | undefined {
    const ad = (k: unknown) => (typeof k === 'string' ? (e.db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [k]) as string | undefined) : undefined) ?? 'silinmiş kayıt';
    if (alan.startsWith('bosluk:')) return ({ acik: 'Bilerek açık', bilinmiyor: 'Evrende bilinmiyor', gecersiz: 'Bu kayıt için geçersiz' } as Record<string, string>)[String(deger)] ?? 'Henüz düşünülmedi';
    if (alan === 'surec_fiili') return deger ? ((e.db.selectValue('SELECT ad FROM surec_kurallari WHERE kod=?', [String(deger)]) as string | undefined) ?? 'silinmiş kural') : 'Seçilmedi';
    if (alan.startsWith('surec:')) return deger ? surec.ADIM_DURUMLARI.find((x) => x.kod === deger)?.ad ?? String(deger) : 'Kaydedilmedi';
    if (alan.startsWith('fetih:')) {
      const v = deger as { durum?: string; tarih?: { ifade?: string } | null } | null;
      return !v ? 'Henüz karar verilmedi' : v.durum === 'suruyor' ? 'Eski uygulama sürüyor' : v.durum === 'birlikte' ? 'İkisi birlikte geçerli' : `Yeni uygulama başladı${v.tarih?.ifade ? `: ${v.tarih.ifade}` : ''}`;
    }
    if (alan.startsWith('varsayilan:')) {
      const v = deger as { durum?: string; oncelikli?: string | null; aciklama?: string } | null;
      if (!v) return 'Çözülmemiş';
      return v.durum === 'birlikte' ? 'Birlikte geçerli' : v.durum === 'kapsam' ? `Kapsamları farklı: ${v.aciklama ?? ''}` : `Öncelikli kaynak: ${ad(v.oncelikli)}`;
    }
    if (alan.startsWith('s:')) {
      if (!deger) return 'Cevapsız';
      const v = deger as { durum: string; cevap: string; kayitla: string | null };
      return v.durum === 'sonra' ? 'Sonraya bırakıldı' : v.durum === 'ilgisiz' ? 'İlgisiz' : v.kayitla ? `Kayıtla: ${ad(v.kayitla)}` : v.cevap;
    }
    if (alan === 'rota') {
      const r = deger as { a: string | null; b: string | null; sureler: { kosul: string; gun: number }[] } | null;
      return r ? `${r.a ? ad(r.a) : '?'} – ${r.b ? ad(r.b) : '?'}; ${r.sureler.map((x) => `${x.kosul ? x.kosul + ': ' : ''}${sayiGirdisi(x.gun)} gün`).join(', ') || 'süre yok'}` : '(boş)';
    }
    if (alan === 'rota_sartlari') {
      const l = (deger as { tur: string; kayit: string | null; aciklama: string }[] | null) ?? [];
      return l.length ? l.map((s) => s.tur === 'izin' ? `izin: ${s.kayit ? ad(s.kayit) : '?'}` : `ücret: ${s.aciklama}`).join('; ') : 'Şart yok';
    }
    if (alan === 'asamalar') {
      const l = (deger as { nereden: string | null; nereye: string | null }[] | null) ?? [];
      return l.length ? l.map((a) => `${a.nereden ? ad(a.nereden) : '?'} → ${a.nereye ? ad(a.nereye) : '?'}`).join('; ') : 'Aşama yok';
    }
    if (nesne && e.db.selectValue('SELECT 1 FROM cizimler WHERE kod=?', [nesne]) !== undefined) {
      if (alan === 'noktalar') return `${(deger as unknown[] | null)?.length ?? 0} noktalı çizim`;
      if (alan === 'kip') return deger === 'iddia' ? 'İddia edilen bölge' : 'Fiilî denetim';
      if (alan === 'kayit') return ad(deger);
      if (alan === 'baslangic' || alan === 'bitis') return this.degerYazisi(e, alan, deger, true);
    }
    if (alan.startsWith('katman:')) {
      const ka = alan.split(':')[2];
      if (ka === 'silindi') return deger ? 'Kaldırıldı' : 'Duruyor';
      if (ka === 'donusum') { const n = (deger as { noktalar?: unknown[] } | null)?.noktalar?.length; return n ? `${n} nokta çiftiyle hizalama` : 'Önceki hizalama'; }
      if (ka === 'gorsel') return 'Başka bir görsel';
      return String(deger ?? '');
    }
    if (alan.startsWith('f:')) {
      if (deger === null || deger === undefined) return '(boş)';
      if (deger === true) return 'Evet';
      if (typeof deger === 'object' && 'ifade' in (deger as object)) return (deger as { ifade: string }).ifade;
      if (sayiDegeriMi(deger)) return sayiMetni(deger);
      const secenek = MESELE_DURUMLARI.find((x) => x.kod === deger);
      if (alan === 'f:durum' && secenek) return secenek.ad;
      const tur = e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=?', [nesne]) as string | undefined;
      const a = tur ? sablonlar.sablonOku(e, tur).alanlar.find((x) => x.kod === alan.slice(2)) : undefined;
      return a?.secenekler?.find((x) => x.kod === deger)?.ad ?? String(deger);
    }
    if (nesne === 'evren' && (alan === 'takvim' || alan.startsWith('takvim:'))) {
      const t = deger as Takvim | null;
      const cag = t?.caglar?.length ? `, ${t.caglar.length} çağ` : '';
      return t ? `${alan === 'takvim' ? '' : `“${t.ad}”: `}${t.aylar?.length ?? 0} ay, ${yilGunu(t)} gün, ${t.gunBolumleri?.length ?? 0} gün bölümü${cag}`
        : alan === 'takvim' ? 'Varsayılan takvim' : 'Takvim kaldırıldı';
    }
    if (nesne === 'evren' && alan.startsWith('akis:')) {
      const a = deger as Akis | null;
      return a ? `“${a.ad}”: ${a.cap} başlangıçlı, ${a.oranlar.length} dönem` : 'Akış kaldırıldı';
    }
    if (alan === 'konum' && deger && typeof deger === 'object' && 'kesinlik' in deger) {
      const k = deger as IsaretGirdisi;
      const u = e.db.selectObject('SELECT h.en, h.boy FROM isaretler i JOIN haritalar h ON h.kod=i.harita WHERE i.kod=?', [nesne]);
      const yer = u && k.x !== null && k.y !== null ? `, soldan %${Math.round((k.x / Number(u.en)) * 100)}, üstten %${Math.round((k.y / Number(u.boy)) * 100)}` : '';
      return k.kesinlik === 'bilinmiyor' ? 'Yeri bilinmiyor' : `${k.kesinlik === 'kesin' ? 'Kesin yer' : 'Yaklaşık bölge'}${yer}`;
    }
    if ((alan === 'yer' || alan === 'kayit') && e.db.selectValue('SELECT 1 FROM haritalar WHERE kod=? UNION SELECT 1 FROM isaretler WHERE kod=?', [nesne, nesne]) !== undefined) {
      return deger ? ad(deger) : '(yok)';
    }
    if (alan === 'anlati') {
      if (!deger) return 'Hiçbir esere yerleşmemiş';
      return `${ad((deger as { ust: string }).ust)} içinde`;
    }
    if (alan === 'gorunurluk') {
      const g = deger as Gorunurluk | null;
      if (!g) return 'Evrenin gerçeği';
      return g.katman ? `Yalnızca ${ad(g.katman)} böyle sanıyor` : `Gizli gerçek; bilenler: ${g.bilenler.map(ad).join(', ')}`;
    }
    const idr = e.db.selectObject('SELECT secenekler FROM iddialar WHERE kod=?', [nesne]);
    const bir = idr ? undefined : e.db.selectObject('SELECT i.secenekler FROM bilgiler x JOIN iddialar i ON i.kod=x.iddia WHERE x.kod=?', [nesne]);
    const secenekAdi = (r: Record<string, unknown>, k: unknown) => (JSON.parse(r.secenekler as string) as { kod: string; metin: string }[]).find((x) => x.kod === k)?.metin ?? 'çıkarılmış cevap';
    if (idr) {
      if (alan === 'secenekler') return (deger as { metin: string }[]).map((x) => x.metin).join(' · ');
      if (alan === 'gercek') return deger ? secenekAdi(idr, deger) : 'Belirlenmedi';
      return undefined;
    }
    if (bir) {
      switch (alan) {
        case 'secenek': return deger ? secenekAdi(bir, deger) : '(yok)';
        case 'inanc': return INANCLAR.find((x) => x.kod === deger)?.ad;
        case 'saklama': return deger === null ? 'Saklamıyor' : (deger as string[]).length ? (deger as string[]).map(ad).join(', ') : 'Herkesten saklıyor';
        case 'kaynak': return BILGI_KAYNAKLARI.find((x) => x.kod === deger)?.ad ?? '(belirtilmemiş)';
        case 'kaynakKayit': case 'sahne': return deger ? ad(deger) : '(yok)';
      }
    }
    if (!durumAlani && !bir) return undefined;
    if (alan === 'hedef') return deger ? ad(deger) : '(boş)';
    if (alan === 'kip') return DURUM_KIPLERI.find((k) => k.kod === deger)?.ad;
    if (alan === 'baslangic' || alan === 'bitis') {
      const v = deger as { tarih?: { ifade: string } | null; olay?: string | null; fark?: unknown } | null;
      if (!v) return '(sınırsız)';
      return v.olay ? `“${ad(v.olay)}” olayı${v.fark && farkGecerli(v.fark) ? `, ${farkYazisi(v.fark)}` : ''}` : v.tarih?.ifade ?? '(boş)';
    }
    return undefined;
  }

  /** Alan çatışması: yazar değerlerden birini seçer; seçim ikisini de görmüş yeni bir yazma olarak kaydedilir. */
  alanCatismasiCoz({ evren, nesne, alan, islem }: { evren: string; nesne: string; alan: string; islem: string }) {
    const e = this.evren(evren);
    const r = e.db.selectObject('SELECT deger FROM alan_yazanlari WHERE nesne=? AND alan=? AND islem=?', [nesne, alan, islem]);
    if (!r) throw new Error('Bu çatışma artık yok.');
    const deger = JSON.parse(r.deger as string);
    if (alan === 'kullanim_masasi') { this.yaz(evren, [{ tur: 'kullanim_masasi_yaz', veri: { kod: nesne, tanim: deger, cozum: true } }], [nesne]); return; }
    if (alan === 'bakim_tanim' || alan === 'bakim_tanim_silindi' || alan === 'bakim_kaydi' || alan === 'bakim_kaydi_silindi') {
      this.yaz(evren, [bakim.catismaCozumGirdisi(nesne, alan, deger)]);
      return;
    }
    if (alan === 'uyarlama_esleme' || alan === 'uyarlama_silindi') {
      this.yaz(evren, [uyarlama.cozumGirdisi(nesne, alan, deger)]);
      return;
    }
    if (alan === 'harita_kunye') {
      this.yaz(evren, [haritaKunye.cozumGirdisi(e, nesne, deger)]);
      return;
    }
    if (alan.startsWith('surec_sorumlu_')) {
      this.yaz(evren, [surecSorumlu.catismaCozumGirdisi(e, nesne, alan, deger)], [nesne]);
      return;
    }
    if (alan === 'iz_kaydi' || alan === 'iz_kaydi_silindi') {
      this.yaz(evren, [kaliciIz.catismaCozumGirdisi(nesne, alan, deger)]);
      return;
    }
    if (alan === 'olcekli_olcek' || alan === 'olcekli_varsayilan_hiz' || alan === 'olcekli_arazi' || alan === 'olcekli_arazi_silindi') {
      this.yaz(evren, [olcekli.cozumGirdisi(e, nesne, alan, deger)]);
      return;
    }
    if (alan === 'delil') { this.yaz(evren, [{ tur: 'delil_yaz', veri: { kod: nesne, tanim: deger, cozum: true } }], [nesne]); return; }
    if (alan === 'sozlesme_tanim') { this.yaz(evren, [{ tur: 'sozlesme_madde_yaz', veri: { kod: nesne, tanim: deger, cozum: true } }]); return; }
    if (alan === 'sozlesme_silindi') { this.yaz(evren, [{ tur: deger ? 'sozlesme_madde_sil' : 'sozlesme_madde_geri_yukle', veri: { kod: nesne, cozum: true } }]); return; }
    if (alan.startsWith('sozlesme_disarida:')) { this.yaz(evren, [{ tur: 'sozlesme_disarida_yaz', veri: { madde: nesne, eser: alan.slice('sozlesme_disarida:'.length), disarida: !!deger, cozum: true } }]); return; }
    if (alan === 'anlatim') { this.yaz(evren, [{ tur: 'anlatim_yaz', veri: { kod: nesne, tanim: deger, cozum: true } }]); return; }
    if (alan === 'anlatim_silindi') { this.yaz(evren, [{ tur: deger ? 'anlatim_sil' : 'anlatim_geri_yukle', veri: { kod: nesne, cozum: true } }]); return; }
    if (alan === 'sozluk_tanim') { this.yaz(evren, [{ tur: 'sozluk_yaz', veri: { kod: nesne, tanim: deger, cozum: true } }]); return; }
    if (alan === 'hak_tanim') { this.yaz(evren, [{ tur: 'hak_degistir', veri: { kod: nesne, tanim: deger, cozum: true } }], [...haklar.ilgiliKayitlar(e, nesne), ...haklar.ilgiliKayitlar(e, nesne, deger)]); return; }
    if (alan === 'hak_silindi') { this.yaz(evren, [{ tur: deger ? 'hak_sil' : 'hak_geri_yukle', veri: { kod: nesne, cozum: true } }], haklar.ilgiliKayitlar(e, nesne)); return; }
    if (alan.startsWith('hak_tanima:')) { this.yaz(evren, [{ tur: 'hak_tanima_yaz', veri: { kod: alan.slice(11), hak: nesne, ...deger, cozum: true } }], [...haklar.ilgiliKayitlar(e, nesne), deger.otorite]); return; }
    if (alan === 'sozluk_silindi') { this.yaz(evren, [{ tur: deger ? 'sozluk_sil' : 'sozluk_geri_yukle', veri: { kod: nesne, cozum: true } }]); return; }
    if (alan.startsWith('sozluk_isareti:')) { this.yaz(evren, [{ tur: 'sozluk_isareti', veri: { kod: nesne, anahtar: alan.slice(15), bilerek: !!deger, cozum: true } }]); return; }
    if (alan === 'rota_sartlari') { this.yaz(evren, [{ tur: 'rota_sart_yaz', veri: { rota: nesne, sartlar: deger ?? [], cozum: true } }], [nesne]); return; }
    if (alan === 'rota') { this.yaz(evren, [{ tur: 'rota_yaz', veri: { kod: nesne, rota: deger, cozum: true } }], [nesne]); return; }
    if (alan === 'asamalar') { this.yaz(evren, [{ tur: 'yolculuk_yaz', veri: { kod: nesne, asamalar: deger, cozum: true } }], [nesne]); return; }
    const yyr = alan.startsWith('karar:') ? e.db.selectObject('SELECT eser FROM yayimlar WHERE kod=?', [nesne]) : undefined;
    if (yyr) {
      const r = e.db.selectValue('SELECT imza FROM yayim_kararlari WHERE yayim=? AND anahtar=?', [nesne, alan.slice(6)]) as string | undefined;
      this.yaz(evren, [{ tur: 'yayim_karari', veri: { yayim: nesne, anahtar: alan.slice(6), karar: deger, imza: r ?? '', eser: yyr.eser, cozum: true } }]);
      return;
    }
    const svr = e.db.selectObject('SELECT ad FROM evren_surumleri WHERE kod=?', [nesne]);
    if (svr) { this.yaz(evren, [{ tur: 'surum_yaz', veri: { kod: nesne, alan, deger, surumAd: svr.ad, cozum: true } }]); return; }
    const dlr0 = e.db.selectObject('SELECT ad FROM dallar WHERE kod=?', [nesne]);
    if (dlr0) { this.yaz(evren, [{ tur: 'dal_yaz', veri: { kod: nesne, alan, deger, dalAd: dlr0.ad, cozum: true } }]); return; }
    const dlr = e.db.selectObject('SELECT ad, tur FROM derlemeler WHERE kod=?', [nesne]);
    if (dlr) { this.yaz(evren, [{ tur: 'derleme_yaz', veri: { kod: nesne, derlemeTuru: dlr.tur, alan, deger, derlemeAd: dlr.ad, cozum: true } }]); return; }
    const msr = e.db.selectObject('SELECT ad FROM masalar WHERE kod=?', [nesne]);
    if (msr) { this.yaz(evren, [{ tur: 'masa_yaz', veri: { kod: nesne, alan, deger, masaAd: msr.ad, cozum: true } }]); return; }
    const pkr = e.db.selectObject('SELECT ad FROM paketler WHERE kod=?', [nesne]);
    if (pkr) { this.yaz(evren, [{ tur: 'paket_yaz', veri: { kod: nesne, alan, deger, paketAd: pkr.ad, cozum: true } }]); return; }
    const izr = e.db.selectObject('SELECT konu FROM izler WHERE kod=?', [nesne]);
    if (izr && alan === 'iz') { this.yaz(evren, [{ tur: 'iz_degistir', veri: { kod: nesne, konu: izr.konu, tanim: deger, cozum: true } }], [izr.konu as string]); return; }
    if (izr && alan.startsWith('gozlem:')) {
      const [, sahne, an] = alan.split(':');
      this.yaz(evren, [{ tur: 'iz_gozlem', veri: { iz: nesne, sahne, an, deger: deger ?? '', cozum: true } }], [izr.konu as string, sahne]);
      return;
    }
    const kor = alan === 'kural_ornegi' ? e.db.selectObject('SELECT o.kural, h.sahip, h.tanim FROM kural_ornekleri o JOIN hukuk_kurallari h ON h.kod=o.kural WHERE o.kod=?', [nesne]) : undefined;
    if (kor) { this.yaz(evren, [{ tur: 'kural_ornegi_yaz', veri: { kod: nesne, kural: kor.kural, tanim: deger, kuralAd: (JSON.parse(kor.tanim as string) as { ad: string }).ad, sahip: kor.sahip, cozum: true } }], [kor.sahip as string]); return; }
    if (alan === 'metin_kullanim') {
      const g = metinKul.cozumGirdisi(e, nesne, deger);
      if (g) { this.yaz(evren, [g], [g.veri.hedef as string]); return; }
    }
    const bpr = alan === 'baglam_parcasi' ? e.db.selectObject('SELECT kayit, alan FROM baglam_parcalari WHERE kod=?', [nesne]) : undefined;
    if (bpr) { this.yaz(evren, [{ tur: 'baglam_parcasi_yaz', veri: { kod: nesne, kayit: bpr.kayit, alan: bpr.alan, tanim: deger, cozum: true } }], [bpr.kayit as string]); return; }
    const dir = alan === 'dair_inanc' ? e.db.selectObject('SELECT d.iddia, d.tanim, i.konu FROM dair_inanclar d JOIN iddialar i ON i.kod=d.iddia WHERE d.kod=?', [nesne]) : undefined;
    if (dir && deger === null) {
      const t = JSON.parse(dir.tanim as string) as DairInancTanimi;
      this.yaz(evren, [{ tur: 'dair_inanc_sil', veri: { kod: nesne, iddia: dir.iddia, konu: dir.konu, sanan: t.sanan, hakkinda: t.hakkinda, cozum: true } }], [dir.konu as string, t.sanan, t.hakkinda]);
      return;
    }
    if (dir) { this.yaz(evren, [{ tur: 'dair_inanc_yaz', veri: { kod: nesne, iddia: dir.iddia, tanim: deger, konu: dir.konu, cozum: true } }], [dir.konu as string]); return; }
    const hkr = e.db.selectObject('SELECT sahip FROM hukuk_kurallari WHERE kod=?', [nesne]);
    if (hkr && alan === 'hukuk') { this.yaz(evren, [{ tur: 'hukuk_kurali_yaz', veri: { kod: nesne, tanim: deger, sahip: hkr.sahip, cozum: true } }], [hkr.sahip as string]); return; }
    const skr = e.db.selectObject('SELECT sahip FROM surec_kurallari WHERE kod=?', [nesne]);
    if (skr && alan === 'kural') { this.yaz(evren, [{ tur: 'surec_kurali_yaz', veri: { kod: nesne, tanim: deger, sahip: skr.sahip, cozum: true } }], [skr.sahip as string]); return; }
    if (alan.startsWith('surec:')) {
      const [, kural, adim] = alan.split(':');
      this.yaz(evren, [{ tur: 'surec_adimi', veri: { olay: nesne, kural, adim, durum: deger, cozum: true } }], [nesne]);
      return;
    }
    if (alan === 'surec_fiili') { this.yaz(evren, [{ tur: 'surec_fiili', veri: { olay: nesne, kural: deger, cozum: true } }], [nesne]); return; }
    if (alan.startsWith('fetih:')) {
      this.kayitVarMi(e, nesne);
      const [, gecis, ak] = alan.split(':');
      this.yaz(evren, [{ tur: 'fetih_cevabi', veri: { kod: nesne, gecis, alan: ak, cevap: deger, ad: this.alanEtiketi(e, nesne, 'f:' + ak), cozum: true } }], [nesne]);
      return;
    }
    if (alan.startsWith('bosluk:')) { this.kayitVarMi(e, nesne); this.yaz(evren, [{ tur: 'alan_boslugu', veri: { kod: nesne, alan: alan.slice(7), tur: deger, ad: this.alanEtiketi(e, nesne, 'f:' + alan.slice(7)), cozum: true } }], [nesne]); return; }
    if (alan.startsWith('varsayilan:')) { this.kayitVarMi(e, nesne); this.yaz(evren, [{ tur: 'varsayilan_karari', veri: { kod: nesne, alan: alan.slice(11), karar: deger, ad: this.alanEtiketi(e, nesne, 'f:' + alan.slice(11)), cozum: true } }], [nesne]); return; }
    if (nesne.startsWith('sablon:')) { this.yaz(evren, [{ tur: 'sablon_yaz', veri: { tur: nesne.slice(7), sablon: deger, cozum: true } }]); return; }
    if (alan.startsWith('s:')) {
      const v = deger as { durum: string; cevap: string; kayitla: string | null } | null;
      const metin = (e.db.selectValue('SELECT metin FROM soru_cevaplari WHERE kayit=? AND soru=?', [nesne, alan.slice(2)]) as string | undefined) ?? '';
      this.yaz(evren, [{ tur: 'soru_cevapla', veri: { kod: nesne, soru: alan.slice(2), durum: v?.durum ?? null, cevap: v?.cevap ?? '', metin, ...(v?.kayitla ? { kayitla: v.kayitla } : {}), cozum: true } }], nesne === 'evren' ? [] : [nesne]);
      return;
    }
    if (alan.startsWith('f:')) {
      this.kayitVarMi(e, nesne);
      this.yaz(evren, [{ tur: 'kayit_alan', veri: { kod: nesne, alan: alan.slice(2), ad: this.alanEtiketi(e, nesne, alan), deger, cozum: true } }], [nesne]);
      return;
    }
    if (nesne === 'evren' && alan === 'takvim') { this.yaz(evren, [{ tur: 'takvim_yaz', veri: { takvim: deger, cozum: true } }]); return; }
    if (nesne === 'evren' && alan.startsWith('takvim:')) { this.yaz(evren, [{ tur: 'takvim_yaz', veri: { kod: alan.slice(7), takvim: deger, cozum: true } }]); return; }
    if (nesne === 'evren' && alan.startsWith('akis:')) { this.yaz(evren, [{ tur: 'akis_yaz', veri: { kod: alan.slice(5), akis: deger, cozum: true } }]); return; }
    if (nesne === 'evren' && alan === 'ad') { this.yaz(evren, [{ tur: 'evren_adlandir', veri: { ad: String(deger) } }]); this.kurulum.evrenAdi(evren, String(deger)); return; }
    const hr = e.db.selectObject('SELECT ad FROM haritalar WHERE kod=?', [nesne]);
    if (hr && alan.startsWith('katman:')) {
      const [, katman, ka] = alan.split(':');
      this.yaz(evren, [{ tur: 'harita_katman', veri: { harita: nesne, haritaAd: hr.ad, katman, alan: ka, deger, cozum: true } }]);
      return;
    }
    if (hr) { this.yaz(evren, [{ tur: 'harita_degistir', veri: { kod: nesne, alan, deger, haritaAd: hr.ad, cozum: true } }]); return; }
    const czr = e.db.selectObject('SELECT c.kayit, c.bicim, h.ad FROM cizimler c JOIN haritalar h ON h.kod=c.harita WHERE c.kod=?', [nesne]);
    if (czr) { this.yaz(evren, [{ tur: 'cizim_degistir', veri: { kod: nesne, alan, deger, kayit: czr.kayit, bicim: czr.bicim, haritaAd: czr.ad, cozum: true } }], [czr.kayit as string]); return; }
    const isr = e.db.selectObject('SELECT i.kayit, h.ad FROM isaretler i JOIN haritalar h ON h.kod=i.harita WHERE i.kod=?', [nesne]);
    if (isr) { this.yaz(evren, [{ tur: 'isaret_degistir', veri: { kod: nesne, alan, deger, kayit: isr.kayit, haritaAd: isr.ad, cozum: true } }], [isr.kayit as string]); return; }
    if (alan === 'gorunurluk') {
      const il = e.db.selectObject('SELECT a, b FROM iliskiler WHERE kod=?', [nesne]);
      this.yaz(evren, [{ tur: 'gorunurluk_yaz', veri: { kod: nesne, nesne: il ? 'iliski' : 'kayit', deger, cozum: true } }], il ? [il.a as string, il.b as string] : [nesne]);
      return;
    }
    const idr = e.db.selectObject('SELECT konu, soru FROM iddialar WHERE kod=?', [nesne]);
    if (idr) { this.yaz(evren, [{ tur: 'iddia_degistir', veri: { kod: nesne, alan, deger, konu: idr.konu, soru: idr.soru, cozum: true } }], [idr.konu as string]); return; }
    const bir = e.db.selectObject('SELECT x.bilen, i.soru FROM bilgiler x JOIN iddialar i ON i.kod=x.iddia WHERE x.kod=?', [nesne]);
    if (bir) { this.yaz(evren, [{ tur: 'bilgi_degistir', veri: { kod: nesne, alan, deger, bilen: bir.bilen, soru: bir.soru, cozum: true } }], [bir.bilen as string]); return; }
    const iliski = e.db.selectObject('SELECT a, b FROM iliskiler WHERE kod=?', [nesne]);
    const dr = iliski ? undefined : e.db.selectObject('SELECT konu, ozellik FROM durumlar WHERE kod=?', [nesne]);
    if (dr) {
      this.yaz(evren, [{ tur: 'durum_degistir', veri: { kod: nesne, alan, deger, konu: dr.konu, ozellik: dr.ozellik, cozum: true } }], [dr.konu as string]);
      return;
    }
    if (alan === 'anlati') {
      this.kayitVarMi(e, nesne);
      const v = deger as { ust: string; konum: string } | null;
      this.yaz(evren, [{ tur: 'anlati_yerlestir', veri: { kod: nesne, ust: v?.ust ?? null, konum: v?.konum ?? null, cozum: true } }], [nesne, ...(v ? [v.ust] : [])]);
      return;
    }
    if (iliski && alan === 'dil_yeterliligi') { this.yaz(evren, [{ tur: 'dil_yeterliligi_yaz', veri: { iliski: nesne, deger, cozum: true } }], [iliski.a as string, iliski.b as string]); return; }
    if (!iliski && alan === 'dil') { this.kayitVarMi(e, nesne); this.yaz(evren, [{ tur: 'dil_yaz', veri: { kod: nesne, tanim: deger, cozum: true } }], [nesne]); return; }
    if (!iliski && alan.startsWith('ad_bicimi:')) { this.kayitVarMi(e, nesne); this.yaz(evren, [{ tur: 'ad_bicimi_yaz', veri: { kayit: nesne, dil: alan.slice(10), deger, cozum: true } }], [nesne]); return; }
    const mir = e.db.selectObject('SELECT kayit FROM metin_isaretleri WHERE kod=?', [nesne]);
    if (mir) { this.yaz(evren, [{ tur: 'metin_isareti_yaz', veri: { kod: nesne, kayit: mir.kayit, alan, deger, cozum: true } }], [mir.kayit as string]); return; }
    if (!iliski && alan === 'belge_sunumu') { this.kayitVarMi(e, nesne); this.yaz(evren, [{ tur: 'belge_sunumu_yaz', veri: { kod: nesne, sunum: deger ?? belgeMod.BOS_SUNUM, cozum: true } }], [nesne]); return; }
    if (!iliski && nesne === 'evren' && alan === 'gokyuzu') { this.yaz(evren, [{ tur: 'gokyuzu_yaz', veri: { tanim: deger, cozum: true } }], gokyuzu.ilgiliKayitlar(deger)); return; }
    if (!iliski && alan === 'gundelik') { this.kayitVarMi(e, nesne); this.yaz(evren, [{ tur: 'gundelik_yaz', veri: { yer: nesne, kartlar: deger ?? [], cozum: true } }], [nesne]); return; }
    if (!iliski && alan === 'yerlesim') {
      this.kayitVarMi(e, nesne);
      const v = deger as SahneYerlesimi;
      const ek = yerlesim.ekiAyir(v);
      this.yaz(evren, [{ tur: 'yerlesim_yaz', veri: { sahne: nesne, plan: v.plan, ogeler: v.ogeler, ...(ek ? { ek } : {}), cozum: true } }], [nesne]); return;
    }
    if (!iliski && alan === 'niyetler') { this.kayitVarMi(e, nesne); this.yaz(evren, [{ tur: 'sahne_niyeti_yaz', veri: { sahne: nesne, niyetler: deger ?? [], cozum: true } }], [nesne]); return; }
    if (!iliski && alan.startsWith('hedef:')) { this.kayitVarMi(e, nesne); this.yaz(evren, [{ tur: 'montaj_hedefi_yaz', veri: { eser: nesne, iddia: alan.slice(6), hedef: deger, cozum: true } }], [nesne]); return; }
    if (!iliski && alan === 'kalitim_ozelligi') { this.yaz(evren, [{ tur: 'kalitim_ozelligi_yaz', veri: { kod: nesne, tanim: deger, cozum: true } }], []); return; }
    if (!iliski && alan === 'veraset') { this.kayitVarMi(e, nesne); this.yaz(evren, [{ tur: 'veraset_yaz', veri: { kod: nesne, tanim: deger, cozum: true } }], [nesne]); return; }
    if (!iliski && alan.startsWith('kalitim:')) { this.kayitVarMi(e, nesne); this.yaz(evren, [{ tur: 'kalitim_degeri_yaz', veri: { kisi: nesne, ozellik: alan.slice(8), deger, cozum: true } }], [nesne]); return; }
    if (!iliski && alan === 'teknoloji') { this.kayitVarMi(e, nesne); this.yaz(evren, [{ tur: 'teknoloji_yaz', veri: { kod: nesne, tanim: deger, cozum: true } }], [nesne]); return; }
    if (!iliski && alan === 'motif_yorumlari') { this.kayitVarMi(e, nesne); this.yaz(evren, [{ tur: 'motif_yorum_yaz', veri: { kod: nesne, yorumlar: deger ?? [], cozum: true } }], [nesne]); return; }
    if (!iliski && alan === 'kanal') { this.kayitVarMi(e, nesne); this.yaz(evren, [{ tur: 'kanal_yaz', veri: { kod: nesne, tanim: deger, cozum: true } }], [nesne]); return; }
    if (!iliski && alan === 'haber_cikis') { this.kayitVarMi(e, nesne); this.yaz(evren, [{ tur: 'haber_cikis_yaz', veri: { kod: nesne, cikis: deger, cozum: true } }], [nesne]); return; }
    if (iliski && alan === 'dayaniklilik') { this.yaz(evren, [{ tur: 'dayaniklilik_yaz', veri: { iliski: nesne, deger, cozum: true } }], [iliski.a as string, iliski.b as string]); return; }
    if (alan === 'donusum_degeri') {
      const d = deger as DonusumDegeri;
      this.yaz(evren, [{ tur: 'donusum_yaz', veri: { kod: nesne, deger: d, cozum: true } }], donusum.ilgili(d));
      return;
    }
    if (!iliski && alan.startsWith('kalabalik_')) {
      this.yaz(evren, [kalabalik.cozumGirdisi(nesne, alan, deger)]);
      return;
    }
    if (iliski) { this.yaz(evren, [{ tur: 'iliski_degistir', veri: { kod: nesne, alan, deger, cozum: true } }], [iliski.a as string, iliski.b as string]); return; }
    this.kayitVarMi(e, nesne);
    if (alan === 'tarih') this.yaz(evren, [{ tur: 'kayit_tarih', veri: { kod: nesne, tarih: deger, cozum: true } }], [nesne]);
    else if (alan.startsWith('karar:')) this.yaz(evren, [{ tur: 'kayit_alan_karar', veri: { kod: nesne, alan: alan.slice(6), karar: deger } }], [nesne]);
    else this.yaz(evren, [{ tur: 'kayit_degistir', veri: { kod: nesne, alan, deger, cozum: true } }], [nesne]);
  }

  /** Silinmiş kayda gelen düzenleme: kayıt geri yüklenir ya da silinmiş kalır (düzenleme çöp kutusunda durur). */
  silmeCatismasiCoz({ evren, kayit, geriYukle }: { evren: string; kayit: string; geriYukle: boolean }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kayit);
    this.yaz(evren, [geriYukle ? { tur: 'kayit_geri_yukle', veri: { kod: kayit } } : { tur: 'catisma_coz', veri: { tur: 'silme', kayit } }], [kayit]);
  }

  /** Aynı paragrafa iki cihazdan yazılmış metin incelendi; metin şimdiki hâliyle kalır. */
  metinCatismasiCoz({ evren, kayit, alan }: { evren: string; kayit: string; alan: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kayit);
    if (!METIN_ALANLARI.has(alan)) throw new Error('Bilinmeyen metin alanı.');
    this.yaz(evren, [{ tur: 'catisma_coz', veri: { tur: 'metin', kayit, alan } }], [kayit]);
  }

  // ---------- Kayıtlar ----------
  kayitlar({ evren, cop = false }: { evren: string; cop?: boolean }): KayitOzeti[] {
    const e = this.evren(evren);
    return e.db.selectObjects(
      `SELECT k.kod, k.tur, k.ad, k.ozet, k.karar, k.lakaplar, k.duzenleme, k.silindi, k.gorseller,
              coalesce(k.tarih, s.tarih) tarih
       FROM kayitlar k LEFT JOIN kayitlar s ON s.kod=k.sahne_olayi
       WHERE k.silindi IS ${cop ? 'NOT ' : ''}NULL ${cop ? 'AND k.kod NOT IN (SELECT kod FROM yonlendirmeler)' : ''} ORDER BY k.duzenleme DESC`)
      .map((r) => ({
        kod: r.kod as string, tur: r.tur as string, ad: r.ad as string, ozet: r.ozet as string, karar: r.karar as string,
        lakaplar: JSON.parse(r.lakaplar as string), duzenleme: Number(r.duzenleme), silindi: r.silindi == null ? null : Number(r.silindi),
        tarih: this.tarihGoster(e, r.tarih), gorsel: (JSON.parse(r.gorseller as string) as string[])[0] ?? null,
      }));
  }

  kayit({ evren, kod }: { evren: string; kod: string }): Kayit {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    const r = e.db.selectObject('SELECT * FROM kayitlar WHERE kod=?', [kod])!;
    return {
      kod, tur: r.tur as string, ad: r.ad as string, ozet: r.ozet as string, karar: r.karar as string, okunus: r.okunus as string,
      lakaplar: JSON.parse(r.lakaplar as string), etiketler: JSON.parse(r.etiketler as string), oncekiAdlar: JSON.parse(r.onceki_adlar as string),
      olusturma: Number(r.olusturma), duzenleme: Number(r.duzenleme), silindi: r.silindi == null ? null : Number(r.silindi),
      tarih: this.tarihGoster(e, r.tarih), alanKararlari: JSON.parse(r.alan_kararlari as string),
      gorseller: JSON.parse(r.gorseller as string), gorsel: (JSON.parse(r.gorseller as string) as string[])[0] ?? null,
      sahneOlayi: (r.sahne_olayi as string) ?? null,
      sahneTarihi: r.sahne_olayi ? this.tarihOku(e, r.sahne_olayi as string) : null,
      ...birlesme.birlesmeBilgisi(e, kod),
      gorunurluk: this.gorunurlukBilgisi(e, r.gorunurluk),
    };
  }

  /** Bilgi katmanının okunur hâli (§3.6); sade gerçekse null. */
  private gorunurlukBilgisi(e: EvrenVt, ham: unknown): GorunurlukBilgisi | null {
    const g = gorunurlukOku(ham);
    if (sadeGercekMi(g)) return null;
    const kisa = (k: string) => {
      const y = yonlendirKod(e, k);
      const r = e.db.selectObject('SELECT ad, tur FROM kayitlar WHERE kod=?', [y]);
      return { kod: y, ad: (r?.ad as string) ?? 'Silinmiş kayıt', tur: (r?.tur as string) ?? 'diger' };
    };
    return { katman: g.katman ? kisa(g.katman) : null, gizli: g.gizli, bilenler: g.bilenler.map(kisa) };
  }

  /** Kayıt ya da ilişki: evrenin gerçeği, gizli bir gerçek ya da yalnızca bir bilenin inancı (§3.6). */
  gorunurlukYaz({ evren, kod, nesne, deger }: { evren: string; kod: string; nesne: 'kayit' | 'iliski'; deger: Gorunurluk | null }) {
    const e = this.evren(evren);
    let ilgili: string[];
    let onceki: unknown;
    if (nesne === 'kayit') { this.kayitVarMi(e, kod); ilgili = [kod]; onceki = e.db.selectValue('SELECT gorunurluk FROM kayitlar WHERE kod=?', [kod]); }
    else if (nesne === 'iliski') { const r = this.iliskiBul(e, kod); ilgili = [r.a as string, r.b as string]; onceki = r.gorunurluk; }
    else throw new Error('Değiştirilecek şey bulunamadı.');
    let yeni: Gorunurluk | null = null;
    if (deger) {
      const g: Gorunurluk = { katman: deger.katman || null, gizli: !!deger.gizli && !deger.katman, bilenler: deger.katman ? [] : [...new Set(deger.bilenler ?? [])] };
      if (!g.gizli) g.bilenler = [];
      if (!gorunurlukGecerli(g)) throw new Error('Bilgi katmanı okunamadı.');
      for (const k of [...(g.katman ? [g.katman] : []), ...g.bilenler]) this.kayitVarMi(e, k);
      if (g.katman && ilgili.includes(g.katman) && nesne === 'kayit') throw new Error('Bir kayıt kendi inancı olamaz.');
      if (g.gizli && !g.bilenler.length) throw new Error('Gizli gerçeği kimlerin bildiğini seçin.');
      yeni = sadeGercekMi(g) ? null : g;
    }
    if (JSON.stringify(sadeGercekMi(gorunurlukOku(onceki)) ? null : gorunurlukOku(onceki)) === JSON.stringify(yeni)) return;
    this.yaz(evren, [{ tur: 'gorunurluk_yaz', veri: { kod, nesne, deger: yeni } }], ilgili);
  }

  // ---------- İddialar ve bilgi durumları (§3.6) ----------
  kayitIddialari({ evren, kod }: { evren: string; kod: string }) { this.kayitVarMi(this.evren(evren), kod); return bilgi.kayitIddialari(this.durumBaglami(evren), kod); }
  iddialar({ evren }: { evren: string }) { return bilgi.iddialar(this.evren(evren)); }
  iddiaEkle({ evren, konu, soru, secenekler, gercek = null, karar = 'kesin' }: { evren: string; konu: string; soru: string; secenekler: string[]; gercek?: number | null; karar?: string }) {
    return bilgi.iddiaEkle(this.durumBaglami(evren), konu, soru, secenekler, gercek, karar);
  }
  iddiaDegistir({ evren, kod, alan, deger }: { evren: string; kod: string; alan: 'soru' | 'secenekler' | 'gercek' | 'karar'; deger: unknown }) { bilgi.iddiaDegistir(this.durumBaglami(evren), kod, alan, deger); }
  iddiaSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) { bilgi.iddiaSil(this.durumBaglami(evren), kod, geriYukle); }
  bilenBilgileri({ evren, kod }: { evren: string; kod: string }) { this.kayitVarMi(this.evren(evren), kod); return bilgi.bilenBilgileri(this.durumBaglami(evren), kod); }
  bilgiEkle({ evren, bilgi: g }: { evren: string; bilgi: BilgiGirdisi }) { return bilgi.bilgiEkle(this.durumBaglami(evren), g); }
  bilgiDegistir({ evren, kod, alan, deger }: { evren: string; kod: string; alan: BilgiAlani; deger: unknown }) { bilgi.bilgiDegistir(this.durumBaglami(evren), kod, alan, deger); }
  bilgiSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) { bilgi.bilgiSil(this.durumBaglami(evren), kod, geriYukle); }

  private tarihOku(e: EvrenVt, kod: string): EvrenTarihi | null {
    return this.tarihGoster(e, e.db.selectValue('SELECT tarih FROM kayitlar WHERE kod=?', [kod]));
  }
  /** Göreli tarihin okunuşu dayanakların bugünkü adlarıyla yazılır ("Tufan'dan 80–120 yıl sonra"). */
  private goreliIfade(e: EvrenVt, kisitlar: Kisit[]): string {
    return kisitlar.map((k) => {
      const r = e.db.selectObject('SELECT ad, tur, okunus FROM kayitlar WHERE kod=?', [yonlendir(e.db, k.olay)]);
      const ayrilma = r ? ayrilmaYazisi(r.ad as string, r.tur as string, (r.okunus as string) ?? '') : 'silinmiş bir kayıttan';
      return `${ayrilma} ${farkYazisi(k)}`;
    }).join('; ');
  }
  private tarihGoster(e: EvrenVt, ham: unknown): EvrenTarihi | null {
    if (!ham) return null;
    const t = JSON.parse(ham as string) as EvrenTarihi;
    if (t.bicim === 'goreli') {
      t.ifade = this.goreliIfade(e, t.kisitlar ?? []);
      if (t.celiski) t.celiskiAdlari = t.celiski.map((k) => (e.db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [k]) as string | undefined) ?? 'Silinmiş kayıt');
    }
    return t;
  }
  /** Bir olayın geçerli tarihi: kendi tarihi, yoksa sahne olayıysa sahnenin tarihi (§3.3). */
  private olayTarihi(e: EvrenVt, kod: string): EvrenTarihi | null {
    const r = e.db.selectObject('SELECT tarih, sahne_olayi FROM kayitlar WHERE kod=?', [kod]);
    if (!r) return null;
    if (r.tarih) return JSON.parse(r.tarih as string);
    return r.sahne_olayi ? this.tarihOku(e, r.sahne_olayi as string) : null;
  }

  /** Yeni kaydın işlemleri. Kaydın gövde metni ilk değişiklikle birlikte doğar; bütün cihazlar aynı kökten başlar. */
  private kayitGirdileri(kod: string, v: { ad: string; tur: string; karar: string; ozet: string; spans?: Spans; sahneOlayi?: string }): IslemGirdisi[] {
    // Geçici belgeler iş bitince bırakılır: Automerge belleği çöp toplayıcıya görünmez, kendiliğinden boşalmaz.
    const kok = A.from({ t: '' }, { actor: this.aktor });
    try {
      const girdiler: IslemGirdisi[] = [
        { tur: 'kayit_olustur', veri: { kod, tur: turGecerli(v.tur) ? v.tur : 'diger', ad: v.ad, karar: v.karar, ozet: v.ozet, ...(v.sahneOlayi ? { sahneOlayi: v.sahneOlayi } : {}) } },
        { tur: 'metin', veri: { kayit: kod, alan: 'govde', basliklar: A.getHeads(kok), ilk: true }, ikili: A.save(kok) },
      ];
      if (v.spans && v.spans.length) {
        const dolu = A.change(A.clone(kok, { actor: this.aktor }), (x) => A.updateSpans(x, ['t'], bloklariOnar(v.spans as never) as never, spanAyari()));
        try { girdiler.push({ tur: 'metin', veri: { kayit: kod, alan: 'govde', basliklar: A.getHeads(dolu) }, ikili: A.saveSince(dolu, A.getHeads(kok)) }); }
        finally { A.free(dolu); }
      }
      return girdiler;
    } finally { A.free(kok); }
  }

  kayitOlustur({ evren, ad, tur, karar = 'kesin', ozet = '' }: { evren: string; ad: string; tur: string; karar?: string; ozet?: string }) {
    const temizAd = temizle(ad);
    if (!kararGecerli(karar)) throw new Error('Geçersiz karar durumu.');
    const kod = yeniKod();
    this.yaz(evren, this.kayitGirdileri(kod, { ad: temizAd, tur, karar, ozet: temizle(ozet, { bos: true, uzunluk: 500 }) }), [kod]);
    return { kod };
  }

  /** Hızlı not (§5.8): form yok; ilk satır adı olur, metin notun gövdesidir. */
  hizliNot({ evren, metin }: { evren: string; metin: string }) {
    const duz = String(metin ?? '').replace(/\r\n?/g, '\n').trim();
    if (!duz) throw new Error('Not boş olamaz.');
    if (duz.length > 100_000) throw new Error('Not çok uzun.');
    const ilk = duz.split('\n')[0].replace(/\s+/g, ' ').trim();
    const ad = ilk.length > 60 ? ilk.slice(0, 60).replace(/\s+\S*$/, '') + '…' : ilk;
    const kod = yeniKod();
    this.yaz(evren, this.kayitGirdileri(kod, { ad: ad || 'Not', tur: 'not', karar: 'fikir', ozet: '', spans: duzMetindenSpans(duz) }), [kod]);
    return { kod, ad: ad || 'Not' };
  }

  /** Notu kayda dönüştürür (§4.6, T2): metin yeni kayda kopyalanır, not yerinde kalır ve ikisi bağlı kalır. */
  nottanKayit({ evren, not, ad, tur }: { evren: string; not: string; ad: string; tur: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, not);
    if (!turGecerli(tur)) throw new Error('Bilinmeyen tür.');
    const d = metinBelgesi(e.db, not, 'govde');
    const kod = yeniKod();
    this.yaz(evren, [
      ...this.kayitGirdileri(kod, { ad: temizle(ad), tur, karar: 'fikir', ozet: '', spans: d ? A.spans(d, ['t']) as Spans : undefined }),
      { tur: 'iliski_ekle', veri: { kod: yeniKod(), tur: 'nottan', a: not, b: kod, karar: 'kesin' } },
    ], [kod, not]);
    return { kod };
  }

  /** Bölme (§9.5): bir metin parçası yeni kayda dönüşür; eski yerinde ona bağlantı kalır (bağlantıyı editör yazar). */
  parcadanKayit({ evren, kaynak, ad, tur, spans }: { evren: string; kaynak: string; ad: string; tur: string; spans: Spans }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kaynak);
    if (!turGecerli(tur)) throw new Error('Bilinmeyen tür.');
    if (!Array.isArray(spans) || !spans.length || spans.length > 20000) throw new Error('Ayrılacak metin boş.');
    const kod = yeniKod();
    this.yaz(evren, this.kayitGirdileri(kod, { ad: temizle(ad), tur, karar: 'fikir', ozet: '', spans }), [kod, kaynak]);
    return { kod };
  }

  kayitDegistir({ evren, kod, alan, deger }: { evren: string; kod: string; alan: DegisebilirAlan; deger: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    let temiz: string;
    if (alan === 'ad') temiz = temizle(deger);
    else if (alan === 'tur') { temiz = String(deger); if (!turGecerli(temiz)) throw new Error('Bilinmeyen tür.'); }
    else if (alan === 'karar') { temiz = String(deger); if (!kararGecerli(temiz)) throw new Error('Geçersiz karar durumu.'); }
    else if (alan === 'ozet') temiz = temizle(deger, { bos: true, uzunluk: 500 });
    else if (alan === 'okunus') temiz = temizle(deger, { bos: true });
    else throw new Error('Bu alan değiştirilemez.');
    const onceki = e.db.selectValue(`SELECT ${alan} FROM kayitlar WHERE kod=?`, [kod]) as string;
    if (onceki === temiz) return;
    this.yaz(evren, [{ tur: 'kayit_degistir', veri: { kod, alan, deger: temiz, onceki } }], [kod]);
  }

  /**
   * Evren tarihi (§3.4): ifade ve kanonik eksen birlikte saklanır. Boş ifade tarihi kaldırır. `kisitlar` verilirse
   * tarih göreli ya da çapalıdır ("Tufan'dan 80–120 yıl sonra"); ekseni çözücü hesaplar, dayanak kayınca kayar.
   */
  kayitTarih({ evren, kod, ifade = '', kisitlar = null }: { evren: string; kod: string; ifade?: string; kisitlar?: { olay: string; fark: string }[] | null }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    let tarih: EvrenTarihi | null;
    if (Array.isArray(kisitlar) && kisitlar.length) {
      if (kisitlar.length > 20) throw new Error('En çok 20 kısıt girilebilir.');
      const k: Kisit[] = kisitlar.map((x) => {
        const olay = yonlendir(e.db, String(x?.olay ?? ''));
        if (!kodGecerliMi(olay) || e.db.selectValue('SELECT 1 FROM kayitlar WHERE kod=? AND silindi IS NULL', [olay]) === undefined) throw new Error('Dayanak kayıt bulunamadı.');
        if (olay === kod) throw new Error('Bir kaydın tarihi kendisine göre verilemez.');
        const f = farkCoz(String(x?.fark ?? ''));
        if (!f) throw new Error('Farkı “sonra”, “14 gün sonra” ya da “80–120 yıl önce” gibi yazın.');
        return { olay, ...f };
      });
      tarih = goreliTarih(k, this.goreliIfade(e, k), takvimOku(e.db));
    } else tarih = tarihCoz(temizle(ifade, { bos: true }), zamanSetiOku(e.db));
    const onceki = this.tarihOku(e, kod);
    const anahtar = (t: EvrenTarihi | null) => JSON.stringify(t ? (t.bicim === 'goreli' ? t.kisitlar : t.ifade) : null);
    if (anahtar(onceki) === anahtar(tarih)) return { tarih };
    this.yaz(evren, [{ tur: 'kayit_tarih', veri: { kod, tarih, onceki } }], [kod]);
    return { tarih };
  }

  /** Alan düzeyinde karar durumu (§3.6): düz girilen değer kesindir; tek dokunuşla fikre çevrilir. */
  alanKarari({ evren, kod, alan, karar }: { evren: string; kod: string; alan: string; karar: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    let ad: string | undefined;
    if (sablonlar.alanKarariGecerli(alan)) {
      ad = sablonlar.sablonOku(e, e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=?', [kod]) as string).alanlar.find((a) => a.kod === alan.slice(2))?.ad;
      if (!ad) throw new Error('Bu alan şablonda yok.');
    } else if (!['ad', 'ozet', 'okunus', 'tarih'].includes(alan)) throw new Error('Bu alanın karar durumu tutulmuyor.');
    if (!kararGecerli(karar)) throw new Error('Geçersiz karar durumu.');
    this.yaz(evren, [{ tur: 'kayit_alan_karar', veri: { kod, alan, karar, ...(ad ? { ad } : {}) } }], [kod]);
  }

  kayitListe({ evren, kod, liste, ekle, cikar }: { evren: string; kod: string; liste: 'lakap' | 'etiket'; ekle?: string; cikar?: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    if (liste !== 'lakap' && liste !== 'etiket') throw new Error('Bilinmeyen liste.');
    const veri: Record<string, unknown> = { kod };
    if (ekle !== undefined) veri.ekle = temizle(ekle, { uzunluk: 100 });
    if (cikar !== undefined) veri.cikar = String(cikar);
    this.yaz(evren, [{ tur: liste === 'lakap' ? 'kayit_lakap' : 'kayit_etiket', veri }], [kod]);
  }

  kayitSil({ evren, kod }: { evren: string; kod: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    this.yaz(evren, [{ tur: 'kayit_sil', veri: { kod } }], [kod]);
  }

  kayitGeriYukle({ evren, kod }: { evren: string; kod: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    if (e.db.selectValue('SELECT 1 FROM yonlendirmeler WHERE kod=?', [kod]) !== undefined) throw new Error('Bu kayıt başka bir kayıtla birleştirilmiş; geri getirmek için önce birleştirmeyi geri alın.');
    this.yaz(evren, [{ tur: 'kayit_geri_yukle', veri: { kod } }], [kod]);
  }

  /** Bir kaydın sürüm geçmişi (§10.8): o kayda dokunan bütün işlemler, en yenisi önce. */
  kayitGecmisi({ evren, kod }: { evren: string; kod: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    return e.db.selectObjects(
      `SELECT * FROM islemler WHERE json_extract(veri,'$.kod')=? OR json_extract(veri,'$.kayit')=? ORDER BY no DESC LIMIT 500`, [kod, kod])
      .map((r) => ({
        kod: r.kod as string, kurulum: r.kurulum as string, sira: Number(r.sira), zaman: Number(r.zaman), grup: (r.grup as string) ?? null,
        tur: r.tur as string, veri: JSON.parse(r.veri as string), gordu: JSON.parse(r.gordu as string), ikiliBoyut: (r.ikili as Uint8Array | null)?.length ?? 0,
      }));
  }

  // ---------- Uzun metin ----------
  private belge(e: EvrenVt, kayit: string, alan: string) {
    if (!METIN_ALANLARI.has(alan)) throw new Error('Bilinmeyen metin alanı.');
    this.kayitVarMi(e, kayit);
    const d = metinBelgesi(e.db, kayit, alan);
    if (!d) throw new Error('Metin bulunamadı.');
    return d;
  }

  metinAc({ evren, kayit, alan }: { evren: string; kayit: string; alan: string }) {
    const d = this.belge(this.evren(evren), kayit, alan);
    return { spans: A.spans(d, ['t']) as Spans, basliklar: A.getHeads(d) };
  }

  /** Otomatik kaydetme: editördeki metin tek değişiklik olarak yazılır (TK2). */
  metinKaydet(a: { evren: string; kayit: string; alan: string; spans: Spans; temel: Basliklar; taslak?: { anahtar: string; zaman: number } }) {
    const r = this.metniKaydet(a);
    // Kayıt ile taslağın silinmesi aynı istekte: sayfa arada kapanırsa kayıtlı yazı için eski taslak kalıp
    // "kurtar" ile ikinci kez eklenmesin. Kayıt isteğinden sonra yazılmış (daha yeni) taslak kalır.
    if (a.taslak) {
      const k = this.taslakAnahtari(a.taslak.anahtar);
      let zaman: number;
      try { zaman = Number(JSON.parse(this.kurulum.taslak(k) ?? 'null')?.zaman ?? 0); } catch { zaman = 0; }
      if (zaman <= a.taslak.zaman) this.kurulum.taslakSil(k);
    }
    return r;
  }

  private metniKaydet({ evren, kayit, alan, spans, temel }: { evren: string; kayit: string; alan: string; spans: Spans; temel: Basliklar }) {
    const d = this.belge(this.evren(evren), kayit, alan);
    const simdiki = A.getHeads(d);
    const ayni = JSON.stringify([...simdiki].sort()) === JSON.stringify([...temel].sort());
    if (!Array.isArray(temel) || !temel.every((h) => typeof h === 'string' && A.hasHeads(d, [h]))) throw new Error('Metnin sürümü bulunamadı; sayfayı yenileyin.');
    // Değişiklik geçici bir kopyada hesaplanır; kopya iş bitince bırakılır (Automerge belleği kendiliğinden boşalmaz,
    // bırakılmazsa her kayıtta belge kadar bellek birikir).
    let yeni: A.Doc<{ t: string }>;
    /** Birleşmede yazarın kendi kaydının sürümü (editör birleşmiş metni henüz göstermiyorsa bir sonraki kaydın temeli). */
    let kendi: Basliklar | undefined;
    if (ayni) yeni = A.change(A.clone(d, { actor: this.aktor }), (x) => A.updateSpans(x, ['t'], bloklariOnar(spans as never) as never, spanAyari()));
    else {
      // Editör eski bir sürümün üzerinde çalışıyorsa (bu arada başka cihazdan değişiklik geldi) yazılan, o sürümün
      // üzerine yapılmış değişiklik olarak kaydedilir; Automerge ikisini kaybetmeden birleştirir (§10.3).
      // Dal ayrı bir yazar koduyla açılır: aynı yazarın sonraki değişiklikleriyle sıra numarası çakışmasın.
      const ek = [...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, '0')).join('');
      const dal = A.change(A.clone(A.view(d, temel), { actor: this.aktor + ek }), (x) => A.updateSpans(x, ['t'], bloklariOnar(spans as never) as never, spanAyari()));
      try { kendi = A.getHeads(dal); yeni = A.merge(A.clone(d, { actor: this.aktor }), dal); } finally { A.free(dal); }
    }
    try {
      const basliklar = A.getHeads(yeni);
      if (JSON.stringify([...basliklar].sort()) === JSON.stringify([...simdiki].sort())) return { basliklar: simdiki, degisti: false, birlesti: false };
      const ikili = A.saveSince(yeni, simdiki);
      const birlesik = !ayni ? { spans: A.spans(yeni, ['t']) as Spans, kendi } : {};
      this.yaz(evren, [{ tur: 'metin', veri: { kayit, alan, basliklar, temel }, ikili }], [kayit]);
      return { basliklar, degisti: true, birlesti: !ayni, ...birlesik };
    } finally { A.free(yeni); }
  }

  /** Metnin geçmişteki bir hâli (sürüm geçmişinde göstermek için). */
  metinSurumu({ evren, kayit, alan, basliklar }: { evren: string; kayit: string; alan: string; basliklar: Basliklar }) {
    const d = this.belge(this.evren(evren), kayit, alan);
    return { spans: A.spans(A.view(d, basliklar), ['t']) as Spans };
  }

  /** Eski bir sürümü geri getirir: o hâl yeni bir değişiklik olarak yazılır; aradaki sürümler geçmişte kalır (§10.8). */
  metinGeriYukle({ evren, kayit, alan, basliklar }: { evren: string; kayit: string; alan: string; basliklar: Basliklar }) {
    const d = this.belge(this.evren(evren), kayit, alan);
    const simdiki = A.getHeads(d);
    const eski = A.spans(A.view(d, basliklar), ['t']);
    const yeni = A.change(A.clone(d, { actor: this.aktor }), (x) => A.updateSpans(x, ['t'], bloklariOnar(eski as never) as never, spanAyari()));
    try {
      const sonra = A.getHeads(yeni);
      if (JSON.stringify(sonra) === JSON.stringify(simdiki)) return { basliklar: simdiki, degisti: false };
      const ikili = A.saveSince(yeni, simdiki);
      this.yaz(evren, [{ tur: 'metin', veri: { kayit, alan, basliklar: sonra, temel: simdiki, geriYukleme: true }, ikili }], [kayit]);
      return { basliklar: sonra, degisti: true };
    } finally { A.free(yeni); }
  }

  /**
   * Tek paragrafı eski sürümdeki hâline döndürür (K38): `eski` ve `yeni` ikisi verilirse şimdiki `yeni`. paragraf
   * eski `eski`. paragrafla değişir; yalnız `yeni` verilirse o paragraf kaldırılır; yalnız `eski` verilirse eski
   * paragraf şimdiki metnin `yer`. sırasına geri konur. Metnin geri kalanına dokunulmaz.
   */
  metinParagrafGeriAl({ evren, kayit, alan, basliklar, temel, eski = null, yeni = null, yer = null }: {
    evren: string; kayit: string; alan: string; basliklar: Basliklar; temel: Basliklar; eski?: number | null; yeni?: number | null; yer?: number | null;
  }) {
    const d = this.belge(this.evren(evren), kayit, alan);
    if (!Array.isArray(temel) || JSON.stringify([...A.getHeads(d)].sort()) !== JSON.stringify([...temel].sort())) throw new Error('Metin bu arada değişti; karşılaştırmayı yeniden açın.');
    if (!Array.isArray(basliklar) || !basliklar.every((h) => typeof h === 'string' && A.hasHeads(d, [h]))) throw new Error('Metnin sürümü bulunamadı.');
    const belgeYap = (x: Spans) => spanlardanBelge(x);
    const simdi = belgeYap(A.spans(d, ['t']) as Spans), once = belgeYap(A.spans(A.view(d, basliklar), ['t']) as Spans);
    const sira = (n: number | null, b: PmNode, ust = 0) => (n !== null && Number.isInteger(n) && n >= 0 && n < b.childCount + ust ? n : null);
    const e = sira(eski, once), y = sira(yeni, simdi), r = sira(yer, simdi, 1);
    const konum = (b: PmNode, n: number) => { let k = 0; for (let i = 0; i < n; i++) k += b.child(i).nodeSize; return k; };
    let tr = EditorState.create({ doc: simdi }).tr;
    if (e !== null && y !== null) tr = tr.replaceWith(konum(simdi, y), konum(simdi, y + 1), once.child(e));
    else if (y !== null) tr = simdi.childCount > 1 ? tr.delete(konum(simdi, y), konum(simdi, y + 1)) : tr.replaceWith(0, simdi.content.size, metinSemasi.schema.node('paragraph'));
    else if (e !== null && r !== null) tr = tr.insert(konum(simdi, r), once.child(e));
    else throw new Error('Geri alınacak paragraf bulunamadı.');
    const g = this.kullanimBaglami(evren).metinGirdisi(kayit, alan, pmNodeToSpans(metinSemasi, tr.doc) as Spans);
    if (g) this.yaz(evren, [g], [kayit]);
  }

  // ---------- Arama (§18 arama ve sıralama) ----------
  /**
   * Türkçe kurallarla arama: adlar, lakaplar, eski adlar ve okunuş; sonra kısa özet ve (istenirse) metin.
   * Çekimli biçim köke indirilir ("kılıcıyla" → "Kılıç"). Sonuçta hangi addan bulunduğu söylenir.
   */
  ara({ evren, metin, sinir = 50, metinde = true }: { evren: string; metin: string; sinir?: number; metinde?: boolean }): AramaSonucu[] {
    const e = this.evren(evren);
    const q = katla(metin).replace(/\s+/g, ' ').trim();
    if (!q) return [];
    const parcalar = kelimeler(metin);
    const kokler = new Set(kokAdaylari(metin).slice(1));
    const kelimeSinirinda = (s: string) => s.startsWith(q) || s.includes(' ' + q) || s.includes('-' + q);
    const sonuc: (AramaSonucu & { puan: number })[] = [];
    const satirlar = e.db.selectObjects(
      'SELECT k.kod, k.tur, k.ad, k.ozet, k.karar, k.lakaplar, k.onceki_adlar, k.okunus FROM kayitlar k WHERE k.silindi IS NULL');
    // Metinler belleğe alınmaz: düz eşleşme veritabanında, kökle eşleşme arama dizininde aranır (K38, D1).
    const metindeGecen = new Set<string>();
    const kokluGecen = new Set<string>();
    let aranacakKokler: string[] = [];
    if (metinde) {
      for (const k of e.db.selectValues("SELECT kayit FROM metinler WHERE alan='govde' AND instr(katli, ?) > 0", [q])) metindeGecen.add(k as string);
      if (parcalar.length === 1) {
        aranacakKokler = aramaKokleri(metin);
        if (aranacakKokler.length) {
          for (const k of e.db.selectValues(`SELECT DISTINCT kayit FROM arama_dizini WHERE kok IN (${aranacakKokler.map(() => '?').join(',')})`, aranacakKokler)) kokluGecen.add(k as string);
        }
      }
    }
    const metinParcasi = (kod: string, koklu: boolean): string | undefined => {
      const r = e.db.selectObject("SELECT duz, katli FROM metinler WHERE kayit=? AND alan='govde'", [kod]);
      if (!r) return undefined;
      const duz = r.duz as string, katli = r.katli as string;
      const yer = koklu ? kokluSozcukYeri(katli, aranacakKokler) : { i: katli.indexOf(q), uzunluk: q.length };
      if (!yer || yer.i < 0) return undefined;
      const i = duzKonumu(duz, yer.i);
      const bas = Math.max(0, i - 40);
      return (bas > 0 ? '…' : '') + duz.slice(bas, i + yer.uzunluk + 60).replace(/\s+/g, ' ') + (i + yer.uzunluk + 60 < duz.length ? '…' : '');
    };
    for (const r of satirlar) {
      const adlar: [AramaSonucu['nereden']['tur'], string][] = [['ad', r.ad as string]];
      for (const l of JSON.parse(r.lakaplar as string) as string[]) adlar.push(['lakap', l]);
      for (const l of JSON.parse(r.onceki_adlar as string) as string[]) adlar.push(['onceki', l]);
      if (r.okunus) adlar.push(['okunus', r.okunus as string]);
      let en: { puan: number; nereden: AramaSonucu['nereden']; tam: boolean; parca?: string } | null = null;
      const dene = (puan: number, nereden: AramaSonucu['nereden'], tam = false, parca?: string) => { if (!en || puan > en.puan) en = { puan, nereden, tam, parca }; };
      for (const [tur, ad] of adlar) {
        const k = katla(ad);
        const ek = tur === 'ad' ? 10 : 0;
        if (k === q) dene(90 + ek, { tur, metin: ad }, true);
        else if (kokler.has(k)) dene(75 + ek, { tur: tur === 'ad' ? 'kok' : tur, metin: ad }, true);
        else if (k.startsWith(q)) dene(70 + ek, { tur, metin: ad });
        else if (kelimeSinirinda(k)) dene(60 + ek, { tur, metin: ad });
        else if (parcalar.length > 1 && parcalar.every((p) => k.includes(p))) dene(50 + ek, { tur, metin: ad });
        else if (k.includes(q)) dene(40 + ek, { tur, metin: ad });
      }
      if (!en && katla(r.ozet as string).includes(q)) dene(30, { tur: 'ozet', metin: r.ozet as string });
      if (!en && metindeGecen.has(r.kod as string)) dene(20, { tur: 'metin', metin: '' }, false, metinParcasi(r.kod as string, false));
      else if (!en && kokluGecen.has(r.kod as string)) {
        const parca = metinParcasi(r.kod as string, true);
        if (parca) dene(15, { tur: 'metin', metin: '' }, false, parca);
      }
      if (en) {
        const b = en as { puan: number; nereden: AramaSonucu['nereden']; tam: boolean; parca?: string };
        sonuc.push({ kod: r.kod as string, tur: r.tur as string, ad: r.ad as string, ozet: r.ozet as string, karar: r.karar as string,
          nereden: b.nereden, tam: b.tam, parca: b.parca, puan: b.puan });
      }
    }
    sonuc.sort((a, b) => b.puan - a.puan || turkceKarsilastir(a.ad, b.ad));
    return sonuc.slice(0, Math.min(Math.max(1, sinir), 500)).map(({ puan, ...x }) => x);
  }

  // ---------- Bağlantılar (§5.1) ----------
  /** Bu kayda bağlanan kayıtlar ve bağlantının görünen ifadeleri. */
  baglananlar({ evren, kod }: { evren: string; kod: string }): BaglananKayit[] {
    const e = this.evren(evren);
    const harita = new Map<string, BaglananKayit>();
    for (const r of e.db.selectObjects(
      `SELECT b.kaynak, b.metin, k.ad, k.tur FROM baglantilar b JOIN kayitlar k ON k.kod=b.kaynak
       WHERE (b.hedef=?1 OR b.hedef IN (SELECT kod FROM yonlendirmeler WHERE hedef=?1)) AND k.silindi IS NULL ORDER BY k.duzenleme DESC, b.sira`, [kod])) {
      let x = harita.get(r.kaynak as string);
      if (!x) { x = { kod: r.kaynak as string, ad: r.ad as string, tur: r.tur as string, ifadeler: [] }; harita.set(x.kod, x); }
      if (!x.ifadeler.includes(r.metin as string)) x.ifadeler.push(r.metin as string);
    }
    return [...harita.values()];
  }

  /** Bir kaydın metninin son paragrafı (K28 boş sahnede başlama yardımı); en çok 300 harf. */
  sonParagraf({ evren, kod }: { evren: string; kod: string }): string {
    const e = this.evren(evren);
    const duz = (e.db.selectValue("SELECT duz FROM metinler WHERE kayit=? AND alan='govde'", [yonlendirKod(e, kod)]) as string | undefined) ?? '';
    const p = duz.split('\n').map((x) => x.trim()).filter(Boolean).pop() ?? '';
    return p.length > 300 ? '…' + p.slice(-299) : p;
  }

  /** Bu kaydın kendi metinlerinde bağlantı verdiği kayıtlar ("andıkları", §3.2, K28); birleşmiş hedef son kayda çevrilir. */
  andiklari({ evren, kod }: { evren: string; kod: string }): BaglananKayit[] {
    const e = this.evren(evren);
    const k = yonlendirKod(e, kod);
    const harita = new Map<string, BaglananKayit>();
    for (const r of e.db.selectObjects('SELECT hedef, metin FROM baglantilar WHERE kaynak=? ORDER BY alan, sira', [k])) {
      const hedef = yonlendirKod(e, r.hedef as string);
      if (hedef === k) continue;
      let x = harita.get(hedef);
      if (!x) {
        const kayit = e.db.selectObject('SELECT ad, tur FROM kayitlar WHERE kod=? AND silindi IS NULL', [hedef]);
        if (!kayit) continue;
        x = { kod: hedef, ad: kayit.ad as string, tur: kayit.tur as string, ifadeler: [] }; harita.set(hedef, x);
      }
      if (!x.ifadeler.includes(r.metin as string)) x.ifadeler.push(r.metin as string);
    }
    return [...harita.values()];
  }

  /** "Bahsedilen ama yazılmamış": bağlantı verilmiş ama metni boş kayıtlar (§5.1). */
  bahsedilenler({ evren }: { evren: string }): (KayitOzeti & { anilma: number })[] {
    const e = this.evren(evren);
    const acik = sozlesme.acikBirakilanKayitlar(e);
    return e.db.selectObjects(
      `SELECT k.kod, k.tur, k.ad, k.ozet, k.karar, k.lakaplar, k.duzenleme, count(*) anilma
       FROM kayitlar k JOIN baglantilar b ON b.hedef=k.kod JOIN kayitlar kk ON kk.kod=b.kaynak AND kk.silindi IS NULL
       LEFT JOIN metinler m ON m.kayit=k.kod AND m.alan='govde'
       WHERE k.silindi IS NULL AND trim(coalesce(m.duz,''))='' GROUP BY k.kod ORDER BY anilma DESC, k.duzenleme DESC`)
      .map((r) => ({ kod: r.kod as string, tur: r.tur as string, ad: r.ad as string, ozet: r.ozet as string, karar: r.karar as string,
        lakaplar: JSON.parse(r.lakaplar as string), duzenleme: Number(r.duzenleme), silindi: null, anilma: Number(r.anilma) }))
      // Anlatı sözleşmesinde bilinçli olarak açık bırakılan kayıtlar "yazılmamış" diye hatırlatılmaz (F15).
      .filter((k) => !acik.has(k.kod));
  }

  /** Bir bağlantının hedefi ve görünen ifadesi değişmeden önce kaynakların metinleri (ad düzeltmesi için). */
  private adDuzeltmeleri(e: EvrenVt, kod: string, eskiAd: string, yeniAd: string, eskiOkunus: string, yeniOkunus: string) {
    const sonuc: (AdDuzeltmesi & { parcalar: number[] })[] = [];
    const kaynaklar = e.db.selectObjects(
      `SELECT DISTINCT b.kaynak, k.ad FROM baglantilar b JOIN kayitlar k ON k.kod=b.kaynak WHERE b.hedef=? AND b.alan='govde'`, [kod]);
    for (const r of kaynaklar) {
      const d = metinBelgesi(e.db, r.kaynak as string, 'govde');
      if (!d) continue;
      baglantilar(A.spans(d, ['t']) as never).forEach((b, sira) => {
        if (b.hedef !== kod) return;
        const yeni = adDegistir(b.metin, eskiAd, yeniAd, eskiOkunus, yeniOkunus);
        if (yeni === null || yeni === b.metin) return;
        sonuc.push({ kaynak: r.kaynak as string, kaynakAd: r.ad as string, sira, eski: b.metin, yeni, parcalar: b.parcalar });
      });
    }
    return sonuc;
  }

  /** Yazar düzeltmesi önizlemesi: bağlantılı ifadeler yeni adla nasıl görünecek (§5.1). */
  adDuzeltmeOnizle({ evren, kod, eskiAd, yeniAd, eskiOkunus = '' }: { evren: string; kod: string; eskiAd: string; yeniAd: string; eskiOkunus?: string }): AdDuzeltmesi[] {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    return this.adDuzeltmeleri(e, kod, eskiAd, yeniAd, eskiOkunus, '').map(({ parcalar, ...x }) => x);
  }

  /** Seçilen bağlantılı ifadeleri yeni adla değiştirir; hepsi tek işlem grubudur. */
  adDuzeltmeUygula({ evren, kod, eskiAd, yeniAd, eskiOkunus = '', secilenler }: {
    evren: string; kod: string; eskiAd: string; yeniAd: string; eskiOkunus?: string; secilenler: string[];
  }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    const secili = new Set(secilenler);
    const kaynaga = new Map<string, (AdDuzeltmesi & { parcalar: number[] })[]>();
    for (const x of this.adDuzeltmeleri(e, kod, eskiAd, yeniAd, eskiOkunus, '')) {
      if (!secili.has(`${x.kaynak}:${x.sira}`)) continue;
      kaynaga.set(x.kaynak, [...(kaynaga.get(x.kaynak) ?? []), x]);
    }
    const girdiler = [];
    for (const [kaynak, liste] of kaynaga) {
      const d = metinBelgesi(e.db, kaynak, 'govde')!;
      const spans = (A.spans(d, ['t']) as { type: string; value: unknown; marks?: unknown }[]).map((x) => ({ ...x }));
      const sil = new Set<number>();
      for (const x of liste) {
        spans[x.parcalar[0]].value = x.yeni;
        for (const i of x.parcalar.slice(1)) sil.add(i);
      }
      const yeniSpans = spans.filter((_, i) => !sil.has(i));
      const onceki = A.getHeads(d);
      const yeni = A.change(A.clone(d, { actor: this.aktor }), (x) => A.updateSpans(x, ['t'], bloklariOnar(yeniSpans as never) as never, spanAyari()));
      try { girdiler.push({ tur: 'metin', veri: { kayit: kaynak, alan: 'govde', basliklar: A.getHeads(yeni), temel: onceki, adDuzeltme: kod }, ikili: A.saveSince(yeni, onceki) }); }
      finally { A.free(yeni); }
    }
    if (girdiler.length) this.yaz(evren, girdiler, [kod, ...kaynaga.keys()]);
    return { degisen: [...kaynaga.values()].reduce((n, l) => n + l.length, 0) };
  }

  // ---------- Eser metninde bul ve değiştir (K39) ----------
  /** Eserin ya da bölümün sahneleri, okuma sırasıyla. */
  private kapsamSahneleri(e: EvrenVt, kapsam: string): YapiSahnesi[] {
    const tur = e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=? AND silindi IS NULL', [kapsam]);
    if (tur === 'eser') { const y = anlati.eserYapisi(e, kapsam); return [...y.dogrudan, ...y.bolumler.flatMap((b) => b.sahneler)]; }
    if (tur === 'bolum') {
      const eser = anlati.anlatiYeri(e, kapsam).eser;
      return eser ? anlati.eserYapisi(e, eser.kod).bolumler.find((b) => b.kod === kapsam)?.sahneler ?? [] : [];
    }
    throw new Error('Bir eser ya da bölüm seçin.');
  }
  /** Kesintisiz okuma (K39, öneri 1): eserin ya da bölümün sahneleri okuma sırasıyla, metinleriyle. */
  okumaMetni({ evren, kapsam }: { evren: string; kapsam: string }): OkumaParcasi[] {
    const e = this.evren(evren);
    this.kayitVarMi(e, kapsam);
    const tur = e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=?', [kapsam]);
    const eser = tur === 'eser' ? kapsam : tur === 'bolum' ? anlati.anlatiYeri(e, kapsam).eser?.kod : null;
    if (!eser) throw new Error('Bir eser ya da bölüm seçin.');
    const y = anlati.eserYapisi(e, eser);
    const l: { s: YapiSahnesi; bolum: { kod: string; ad: string; sira: number; bolumTuru?: 'onsoz' | 'sonsoz' | null } | null }[] = [
      ...(tur === 'eser' ? y.dogrudan.map((s) => ({ s, bolum: null })) : []),
      ...y.bolumler.filter((b) => tur === 'eser' || b.kod === kapsam).flatMap((b) => b.sahneler.map((s) => ({ s, bolum: { kod: b.kod, ad: b.ad, sira: b.sira, bolumTuru: b.bolumTuru } }))),
    ];
    return l.map(({ s, bolum }) => ({ sahne: { kod: s.kod, ad: s.ad, tur: 'sahne' }, bolum, spans: A.spans(this.belge(e, s.kod, 'govde'), ['t']) as Spans }));
  }
  /** Metin denetimi (K45): sahneler okuma sırasıyla; adlar evrendeki kayıtların adları ve okunuşları. */
  metinDenetimi({ evren, kapsam, pencere = 100 }: { evren: string; kapsam: string; pencere?: number }): MetinDenetimiSonucu {
    const e = this.evren(evren);
    this.kayitVarMi(e, kapsam);
    const p = Math.max(20, Math.min(500, Math.round(Number(pencere) || 100)));
    const sahneler = this.kapsamMetinleri(e, kapsam);
    const adlar = e.db.selectObjects(`SELECT kod, ad, okunus FROM kayitlar WHERE silindi IS NULL AND tur NOT IN (${ANLATI_DISI_ADLAR})`)
      .map((r) => ({ kod: r.kod as string, ad: r.ad as string, okunus: (r.okunus as string) ?? '' }));
    const sonuc = metniDenetle(sahneler, adlar, p, this.yazimKararlariOku(e), this.olguluKayitlar(e));
    const kararlar = new Map(e.db.selectObjects("SELECT anahtar, durum, gerekce FROM inceleme_kararlari WHERE anahtar LIKE 'metin:%'")
      .map((r) => [r.anahtar as string, { durum: r.durum as 'kabul' | 'ertelendi', not: (r.gerekce as string) ?? '' }]));
    for (const b of sonuc.bulgular) b.karar = (b.anahtar && kararlar.get(b.anahtar)) || null;
    return sonuc;
  }
  /** Kenar olgusu yazılmış kayıtlar, adları ve lakaplarıyla (K46). */
  private olguluKayitlar(e: EvrenVt, kodlar?: ReadonlySet<string>): OlguluKayit[] {
    return e.db.selectObjects("SELECT k.kod, k.ad, k.tur, k.lakaplar, e.v FROM evren e JOIN kayitlar k ON k.kod = substr(e.k, 16) WHERE e.k LIKE 'kenar_olgulari:%' AND k.silindi IS NULL ORDER BY k.ad")
      .filter((r) => !kodlar || kodlar.has(r.kod as string))
      .map((r) => {
        let lakap: unknown = []; try { lakap = JSON.parse(r.lakaplar as string); } catch { /* yok */ }
        let olgular: unknown = []; try { olgular = JSON.parse(r.v as string); } catch { /* yok */ }
        return { kod: r.kod as string, ad: r.ad as string, tur: r.tur as string, adlar: (Array.isArray(lakap) ? lakap : []).filter((x): x is string => typeof x === 'string'), olgular: olgulariDuzelt(olgular) };
      });
  }
  /** Kaydın kenar olguları (K46). */
  kenarOlgulari({ evren, kod }: { evren: string; kod: string }): KenarOlgusu[] {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    const v = e.db.selectValue('SELECT v FROM evren WHERE k=?', [`kenar_olgulari:${kod}`]) as string | undefined;
    try { return olgulariDuzelt(v ? JSON.parse(v) : []); } catch { return []; }
  }
  kenarOlgulariYaz({ evren, kod, olgular }: { evren: string; kod: string; olgular: KenarOlgusu[] }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    const yeni = olgulariDuzelt(olgular);
    if (JSON.stringify(yeni) === JSON.stringify(this.kenarOlgulari({ evren, kod }))) return;
    const ad = e.db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [kod]) as string;
    this.yaz(evren, [{ tur: 'kenar_olgulari_yaz', veri: { kod, olgular: yeni, ad } }], [kod]);
  }
  /** Yazma ekranının kenarı (K46): sahnede anılan ya da sahneye bağlı kayıtların olguları ve sahnedeki çelişkiler. */
  sahneOlgulari({ evren, sahne }: { evren: string; sahne: string }): SahneOlgulari {
    const e = this.evren(evren);
    this.kayitVarMi(e, sahne);
    const d = metinBelgesi(e.db, sahne, 'govde');
    const s = { kod: sahne, ad: (e.db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [sahne]) as string) ?? '', paragraflar: d ? duzMetin(A.spans(d, ['t']) as never).split('\n') : [] };
    const hepsi = this.olguluKayitlar(e);
    if (!hepsi.length) return { kayitlar: [], bulgular: [] };
    const bagli = new Set([
      ...e.db.selectObjects("SELECT hedef FROM baglantilar WHERE kaynak=? AND alan='govde'", [sahne]).map((r) => r.hedef as string),
      ...e.db.selectObjects('SELECT a FROM iliskiler WHERE b=? AND silindi IS NULL', [sahne]).map((r) => r.a as string),
    ]);
    const metin = katla(s.paragraflar.join('\n'));
    const anilan = hepsi.filter((k) => bagli.has(k.kod) || [k.ad, ...k.adlar].some((a) => a.trim().length >= 2 && metin.includes(katla(a))));
    const kararlar = new Map(e.db.selectObjects("SELECT anahtar, durum, gerekce FROM inceleme_kararlari WHERE anahtar LIKE 'metin:olgu:%'")
      .map((r) => [r.anahtar as string, { durum: r.durum as 'kabul' | 'ertelendi', not: (r.gerekce as string) ?? '' }]));
    const bulgular = olguDenetimi([s], anilan).map((b) => { const anahtar = bulguAnahtari(b); return { ...b, anahtar, karar: kararlar.get(anahtar) ?? null }; });
    return { kayitlar: anilan.map(({ kod, ad, tur, olgular }) => ({ kod, ad, tur, olgular })), bulgular };
  }
  private kapsamMetinleri(e: EvrenVt, kapsam: string) {
    return this.kapsamSahneleri(e, kapsam).map((s) => {
      const d = metinBelgesi(e.db, s.kod, 'govde');
      return { kod: s.kod, ad: s.ad, paragraflar: d ? duzMetin(A.spans(d, ['t']) as never).split('\n') : [] };
    });
  }
  /** Taslakları ölçümle karşılaştırma (K46): eserin ya da bölümün adlandırılmış sürümdeki ve bugünkü ölçümleri.
   *  Kapsam o sürümde yoksa `once` boştur. */
  metinOlcumuKarsilastir({ evren, kapsam, surum }: { evren: string; kapsam: string; surum: string }): OlcumKarsilastirmasi {
    const e = this.anaEvren(evren);
    this.kayitVarMi(e, kapsam);
    const r = this.surumBul(e, surum);
    const s = this.evren(surum);
    let once: MetinOlcumu | null = null;
    if (s.db.selectValue("SELECT 1 FROM kayitlar WHERE kod=? AND silindi IS NULL AND tur IN ('eser','bolum')", [kapsam]) !== undefined) {
      try { once = metniOlc(this.kapsamMetinleri(s, kapsam)); } catch { once = null; }
    }
    return { surum: { kod: surum, ad: r.ad as string, olusturma: Number(r.olusturma) }, once, simdi: metniOlc(this.kapsamMetinleri(e, kapsam)) };
  }
  private yazimKararlariOku(e: EvrenVt): YazimKararlari {
    const v = e.db.selectValue("SELECT v FROM evren WHERE k='yazim_kararlari'") as string | undefined;
    try { return kararlarDuzelt(v ? JSON.parse(v) : null); } catch { return kararlarDuzelt(null); }
  }
  /** Yazım kararları ve "tekrarı sorun değil" listesi (K46). */
  yazimKararlari({ evren }: { evren: string }): YazimKararlari { return this.yazimKararlariOku(this.evren(evren)); }
  yazimKararlariYaz({ evren, liste }: { evren: string; liste: YazimKararlari }) {
    const e = this.evren(evren);
    const yeni = kararlarDuzelt(liste);
    if (JSON.stringify(yeni) === JSON.stringify(this.yazimKararlariOku(e))) return;
    this.yaz(evren, [{ tur: 'yazim_kararlari_yaz', veri: { liste: yeni } }], []);
  }
  /** Metin denetimi bulgusuna yazarın kararı (K46): böyle kalsın (kabul), sonra bak (ertelendi) ya da kaldır; not isteğe bağlı. */
  metinBulguKarari({ evren, anahtar, durum, not = '', baslik = '' }: { evren: string; anahtar: string; durum: 'kabul' | 'ertelendi' | null; not?: string; baslik?: string }) {
    if (!/^metin:[a-z]+:[0-9a-z]+:[0-9a-z]+$/.test(String(anahtar))) throw new Error('Geçersiz bulgu.');
    if (durum !== null && durum !== 'kabul' && durum !== 'ertelendi') throw new Error('Geçersiz karar.');
    const g = String(not ?? '').replace(/\s+/g, ' ').trim();
    if (g.length > 500) throw new Error('Not en çok 500 karakter olabilir (boşluklar dahil).');
    this.yaz(evren, [{ tur: 'inceleme_karari', veri: { anahtar, durum, gerekce: g, dayanak: '', baslik: String(baslik).slice(0, 120) || 'Metin denetimi bulgusu' } }], []);
  }
  /** Ada çok yakın ya da aynı adlı kayıtlar (K45). Anlatı parçaları ve not gibi açıklayıcı adlı türler karşılaştırılmaz. */
  benzerAdlar({ evren, ad, haric = null }: { evren: string; ad: string; haric?: string | null }): BenzerAd[] {
    const e = this.evren(evren);
    const l = e.db.selectObjects(`SELECT kod, ad, tur FROM kayitlar WHERE silindi IS NULL AND tur NOT IN (${ANLATI_DISI_ADLAR}) AND kod IS NOT ?`, [haric])
      .map((r) => ({ kod: r.kod as string, ad: r.ad as string, tur: r.tur as string }));
    return benzerAdlar(String(ad ?? ''), l);
  }
  /** Düz metin eşleşmeleri; anlam çıkarılmaz (K1). Biçim ya da bağlantı sınırını aşan eşleşme alınmaz. */
  private metinEslesmeleri(e: EvrenVt, kapsam: string, aranan: string, harfDuyarli: boolean) {
    const a = String(aranan ?? '');
    if (!a.trim()) throw new Error('Aranacak metni yazın.');
    if (a.length > 200) throw new Error('Aranacak metin çok uzun.');
    const kucuk = (s: string) => (harfDuyarli ? s : s.toLocaleLowerCase('tr'));
    const ak = kucuk(a);
    const sonuc: { sahne: KisaKayit; anahtar: string; once: string; eslesen: string; sonra: string; bagli: boolean; parca: number; yer: number }[] = [];
    for (const s of this.kapsamSahneleri(e, kapsam)) {
      const d = metinBelgesi(e.db, s.kod, 'govde');
      if (!d) continue;
      (A.spans(d, ['t']) as { type: string; value: unknown; marks?: Record<string, unknown> }[]).forEach((p, i) => {
        if (p.type !== 'text' || typeof p.value !== 'string') return;
        const v = p.value, vk = kucuk(v);
        if (vk.length !== v.length) return;
        for (let j = vk.indexOf(ak); j >= 0 && sonuc.length < 2000; j = vk.indexOf(ak, j + ak.length)) {
          sonuc.push({ sahne: { kod: s.kod, ad: s.ad, tur: 'sahne' }, anahtar: `${s.kod}:${i}:${j}`, parca: i, yer: j,
            bagli: !!p.marks?.bag, once: v.slice(Math.max(0, j - 50), j), eslesen: v.slice(j, j + a.length), sonra: v.slice(j + a.length, j + a.length + 50) });
        }
      });
    }
    return sonuc;
  }
  metinBul({ evren, kapsam, aranan, harfDuyarli = false }: { evren: string; kapsam: string; aranan: string; harfDuyarli?: boolean }): MetinEslesmesi[] {
    return this.metinEslesmeleri(this.evren(evren), kapsam, aranan, harfDuyarli).map(({ parca, yer, ...x }) => x);
  }
  /** Seçilen eşleşmeleri değiştirir; bütün sahneler tek işlem grubudur. Geri almak için önceki hâller döner. */
  metinDegistir({ evren, kapsam, aranan, yeni, harfDuyarli = false, secilenler }: {
    evren: string; kapsam: string; aranan: string; yeni: string; harfDuyarli?: boolean; secilenler: string[];
  }) {
    const e = this.evren(evren);
    if (String(yeni ?? '').length > 200 || /\n/.test(String(yeni ?? ''))) throw new Error('Yeni metin tek satır ve kısa olmalı.');
    const secili = new Set(secilenler);
    const sahneye = new Map<string, { parca: number; yer: number; uzunluk: number }[]>();
    for (const x of this.metinEslesmeleri(e, kapsam, aranan, harfDuyarli)) {
      if (!secili.has(x.anahtar)) continue;
      sahneye.set(x.sahne.kod, [...(sahneye.get(x.sahne.kod) ?? []), { parca: x.parca, yer: x.yer, uzunluk: x.eslesen.length }]);
    }
    const girdiler = [];
    const onceki: { kayit: string; basliklar: Basliklar }[] = [];
    let sayi = 0;
    for (const [kayit, liste] of sahneye) {
      const d = metinBelgesi(e.db, kayit, 'govde')!;
      const spans = (A.spans(d, ['t']) as { type: string; value: unknown; marks?: unknown }[]).map((x) => ({ ...x }));
      // Sondan başa: aynı parçadaki önceki konumlar kaymasın.
      for (const x of [...liste].sort((a, b) => b.parca - a.parca || b.yer - a.yer)) {
        const v = spans[x.parca].value as string;
        spans[x.parca].value = v.slice(0, x.yer) + yeni + v.slice(x.yer + x.uzunluk);
        sayi++;
      }
      const temel = A.getHeads(d);
      const yeniBelge = A.change(A.clone(d, { actor: this.aktor }), (y) => A.updateSpans(y, ['t'], bloklariOnar(spans.filter((p) => p.type !== 'text' || p.value !== '') as never) as never, spanAyari()));
      try {
        onceki.push({ kayit, basliklar: temel });
        girdiler.push({ tur: 'metin', veri: { kayit, alan: 'govde', basliklar: A.getHeads(yeniBelge), temel, topluDegistirme: true }, ikili: A.saveSince(yeniBelge, temel) });
      } finally { A.free(yeniBelge); }
    }
    if (girdiler.length) this.yaz(evren, girdiler, [...sahneye.keys()]);
    return { degisen: sayi, sahne: sahneye.size, onceki };
  }
  /** Toplu değiştirmenin geri alınması: her sahne önceki hâline döner (yeni sürüm olarak); tek işlem grubu. */
  metinleriGeriYukle({ evren, onceki }: { evren: string; onceki: { kayit: string; basliklar: Basliklar }[] }) {
    const e = this.evren(evren);
    const girdiler = [];
    for (const o of onceki) {
      const d = this.belge(e, o.kayit, 'govde');
      const simdiki = A.getHeads(d);
      const eski = A.spans(A.view(d, o.basliklar), ['t']);
      const yeni = A.change(A.clone(d, { actor: this.aktor }), (x) => A.updateSpans(x, ['t'], bloklariOnar(eski as never) as never, spanAyari()));
      try {
        const sonra = A.getHeads(yeni);
        if (JSON.stringify(sonra) !== JSON.stringify(simdiki)) girdiler.push({ tur: 'metin', veri: { kayit: o.kayit, alan: 'govde', basliklar: sonra, temel: simdiki, geriYukleme: true }, ikili: A.saveSince(yeni, simdiki) });
      } finally { A.free(yeni); }
    }
    if (girdiler.length) this.yaz(evren, girdiler, onceki.map((o) => o.kayit));
  }

  // ---------- İlişkiler (§3.2) ----------
  /** Bir kaydın ilişkileri, o kaydın gözünden okunmuş. Karşı kaydı çöp kutusunda olanlar gösterilmez. */
  iliskiler({ evren, kod }: { evren: string; kod: string }): IliskiSatiri[] {
    const e = this.evren(evren);
    return e.db.selectObjects(
      `SELECT i.*, k.ad karsi_ad, k.tur karsi_tur, k.kod karsi_kod FROM iliskiler i
       JOIN kayitlar k ON k.kod = CASE WHEN i.a=? THEN i.b ELSE i.a END
       WHERE (i.a=? OR i.b=?) AND i.silindi IS NULL AND k.silindi IS NULL ORDER BY i.tur, i.olusturma`, [kod, kod, kod])
      .map((r) => {
        const tur = iliskiTuruBul(r.tur as string);
        const ben = r.a === kod ? 'a' : 'b';
        const baslangic = r.baslangic ? JSON.parse(r.baslangic as string) : null;
        const bitis = r.bitis ? JSON.parse(r.bitis as string) : null;
        return {
          kod: r.kod as string, tur: r.tur as string, ben, etiket: ben === 'a' ? tur.aIcin : tur.bIcin, grup: tur.grup,
          karsi: { kod: r.karsi_kod as string, ad: r.karsi_ad as string, tur: r.karsi_tur as string },
          rol: (r.rol as string) ?? null, rolAdi: rolAdi(r.tur as string, (r.rol as string) ?? null),
          baslangic, bitis, aciklama: r.aciklama as string, karar: r.karar as string,
          uyari: karsilastir(baslangic, bitis) === 'sonra' ? 'Bitiş, başlangıçtan önce görünüyor.' : null,
          gorunurluk: this.gorunurlukBilgisi(e, r.gorunurluk),
        };
      });
  }

  iliskiEkle({ evren, tur, a, b, rol = null, baslangic = '', bitis = '', aciklama = '', karar = 'kesin' }: {
    evren: string; tur: string; a: string; b: string; rol?: string | null; baslangic?: string; bitis?: string; aciklama?: string; karar?: string;
  }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, a);
    this.kayitVarMi(e, b);
    if (a === b) throw new Error('Bir kayıt kendisiyle ilişkilendirilemez.');
    if (!iliskiTuruGecerli(tur)) throw new Error('Bilinmeyen ilişki türü.');
    if (!kararGecerli(karar)) throw new Error('Geçersiz karar durumu.');
    const t = iliskiTuruBul(tur);
    if (tur === 'eser_odagi' && (e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=?', [a]) !== 'karakter' || e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=?', [b]) !== 'eser'))
      throw new Error('Odak karakter bağı bir karakterden bir esere kurulur.');
    const turOf = (k: string) => e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=?', [k]);
    if (tur === 'olasi_final' && (turOf(a) !== 'olay' || turOf(b) !== 'seri')) throw new Error('Olası final bir olaydan bir seriye bağlanır.');
    if (tur === 'seri_eseri') {
      if (turOf(a) !== 'seri' || turOf(b) !== 'eser') throw new Error('Ek kitap bağı bir seriden bir esere kurulur.');
      if (e.db.selectValue('SELECT ust FROM anlati WHERE kod=?', [b]) === a) throw new Error('Bu kitap zaten bu serinin içinde.');
    }
    if (tur === 'alternatif' && e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=?', [a]) !== e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=?', [b]))
      throw new Error('Alternatifler aynı türden olmalı: iki olay, iki sahne ya da iki kurgu hattı gibi.');
    if (!rol && t.rolIstegeBagli) rol = null;
    if (rol !== null && !t.roller?.some((r) => r.kod === rol)) throw new Error('Bu ilişki için geçersiz rol.');
    const kod = yeniKod();
    this.yaz(evren, [{ tur: 'iliski_ekle', veri: {
      kod, tur, a, b, ...(rol ? { rol } : {}), karar, aciklama: temizle(aciklama, { bos: true, uzunluk: 500 }),
      baslangic: tarihCoz(temizle(baslangic, { bos: true }), zamanSetiOku(e.db)), bitis: tarihCoz(temizle(bitis, { bos: true }), zamanSetiOku(e.db)),
    } }], [a, b]);
    return { kod };
  }

  private iliskiBul(e: EvrenVt, kod: string) {
    const r = kodGecerliMi(kod) ? e.db.selectObject('SELECT * FROM iliskiler WHERE kod=?', [kod]) : undefined;
    if (!r) throw new Error('İlişki bulunamadı.');
    return r;
  }

  iliskiDegistir({ evren, kod, alan, deger }: { evren: string; kod: string; alan: 'baslangic' | 'bitis' | 'aciklama' | 'karar' | 'rol'; deger: string }) {
    const e = this.evren(evren);
    const r = this.iliskiBul(e, kod);
    let yeni: unknown;
    if (alan === 'baslangic' || alan === 'bitis') yeni = tarihCoz(temizle(deger, { bos: true }), zamanSetiOku(e.db));
    else if (alan === 'aciklama') yeni = temizle(deger, { bos: true, uzunluk: 500 });
    else if (alan === 'karar') { if (!kararGecerli(deger)) throw new Error('Geçersiz karar durumu.'); yeni = deger; }
    else if (alan === 'rol') {
      const t = iliskiTuruBul(r.tur as string);
      if (!deger && t.rolIstegeBagli) yeni = null;
      else if (!t.roller?.some((x) => x.kod === deger)) throw new Error('Geçersiz rol.');
      else yeni = deger;
    }
    else throw new Error('Bu alan değiştirilemez.');
    const onceki = alan === 'baslangic' || alan === 'bitis' ? (r[alan] ? JSON.parse(r[alan] as string) : null) : r[alan];
    this.yaz(evren, [{ tur: 'iliski_degistir', veri: { kod, alan, deger: yeni, onceki } }], [r.a as string, r.b as string]);
  }

  iliskiSil({ evren, kod }: { evren: string; kod: string }) {
    const e = this.evren(evren);
    const r = this.iliskiBul(e, kod);
    this.yaz(evren, [{ tur: 'iliski_sil', veri: { kod, a: r.a, b: r.b, iliski: r.tur } }], [r.a as string, r.b as string]);
  }

  iliskiGeriYukle({ evren, kod }: { evren: string; kod: string }) {
    const e = this.evren(evren);
    const r = this.iliskiBul(e, kod);
    this.yaz(evren, [{ tur: 'iliski_geri_yukle', veri: { kod, a: r.a, b: r.b, iliski: r.tur } }], [r.a as string, r.b as string]);
  }

  // ---------- Sahne olayı (§3.3, K14) ve değişimler (§5.6) ----------
  private sahneOlayiBul(e: EvrenVt, sahne: string): string | null {
    return (e.db.selectValue('SELECT kod FROM kayitlar WHERE sahne_olayi=? AND silindi IS NULL ORDER BY olusturma LIMIT 1', [sahne]) as string) ?? null;
  }

  private degisimler(e: EvrenVt, kosul: string, arg: string): DegisimSatiri[] {
    return e.db.selectObjects(
      `SELECT d.*, o.ad olay_ad, s.ad sahne_ad, k.ad konu_ad, k.tur konu_tur FROM degisimler d
       JOIN kayitlar o ON o.kod=d.olay LEFT JOIN kayitlar s ON s.kod=d.sahne LEFT JOIN kayitlar k ON k.kod=d.konu
       WHERE ${kosul} AND d.silindi IS NULL AND o.silindi IS NULL ORDER BY d.olusturma`, [arg])
      .map((r) => ({
        kod: r.kod as string, metin: r.metin as string, karar: r.karar as string, olusturma: Number(r.olusturma),
        olay: { kod: r.olay as string, ad: r.olay_ad as string }, sahne: r.sahne ? { kod: r.sahne as string, ad: r.sahne_ad as string } : null,
        konu: r.konu && r.konu_ad != null ? { kod: r.konu as string, ad: r.konu_ad as string, tur: r.konu_tur as string } : null,
        tarih: this.olayTarihi(e, r.olay as string),
      }));
  }

  /** Bir sahnenin anlattığı olaylar ve değişimleri; sahne olayı ilk ihtiyaçta oluşur, öncesinde yoktur. */
  sahneOlaylari({ evren, sahne }: { evren: string; sahne: string }): SahneOlayBilgisi[] {
    const e = this.evren(evren);
    this.kayitVarMi(e, sahne);
    return e.db.selectObjects(
      `SELECT k.kod, k.ad, k.sahne_olayi FROM iliskiler i JOIN kayitlar k ON k.kod=i.b
       WHERE i.tur='anlatir' AND i.a=? AND i.silindi IS NULL AND k.silindi IS NULL ORDER BY (k.sahne_olayi=?) DESC, i.olusturma`, [sahne, sahne])
      .map((r) => ({
        kod: r.kod as string, ad: r.ad as string, sahneOlayi: r.sahne_olayi === sahne,
        tarih: this.olayTarihi(e, r.kod as string), degisimler: this.degisimler(e, 'd.olay=?', r.kod as string),
      }));
  }

  /**
   * Sahnede bir değişim kaydeder ("Elin'in eli yaralandı", T12). Olay verilmezse sahnenin kendi sahne olayına
   * bağlanır; sahne olayı yoksa aynı işlem grubunda oluşur (görünür adla, tarihi sahneden gelir).
   */
  degisimEkle({ evren, sahne, olay = null, konu = null, metin, karar = 'kesin', iz = null, miktar = null }: {
    evren: string; sahne: string; olay?: string | null; konu?: string | null; metin: string; karar?: string; iz?: string | null; miktar?: number | null;
  }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, sahne);
    const izi = sureklilik.degisimIzi(e, iz, miktar);
    if (izi) konu = izi.konu;
    if (konu) this.kayitVarMi(e, konu);
    if (!kararGecerli(karar)) throw new Error('Geçersiz karar durumu.');
    const temiz = temizle(metin, { uzunluk: 500 });
    const girdiler: IslemGirdisi[] = [];
    let hedef = olay;
    if (hedef) this.kayitVarMi(e, hedef);
    else {
      hedef = this.sahneOlayiBul(e, sahne);
      if (!hedef) {
        hedef = yeniKod();
        const sahneAdi = e.db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [sahne]) as string;
        girdiler.push(...this.kayitGirdileri(hedef, { ad: `Sahne: ${sahneAdi}`.slice(0, 200), tur: 'olay', karar: 'kesin', ozet: '', sahneOlayi: sahne }));
        girdiler.push({ tur: 'iliski_ekle', veri: { kod: yeniKod(), tur: 'anlatir', a: sahne, b: hedef, karar: 'kesin' } });
      }
    }
    const kod = yeniKod();
    girdiler.push({ tur: 'degisim_ekle', veri: { kod, olay: hedef, sahne, ...(konu ? { konu } : {}), metin: temiz, karar, ...(izi ? { iz: izi.iz, miktar: izi.miktar } : {}) } });
    this.yaz(evren, girdiler, [sahne, hedef, ...(konu ? [konu] : [])]);
    return { kod, olay: hedef };
  }

  degisimSil({ evren, kod }: { evren: string; kod: string }) {
    const e = this.evren(evren);
    const r = kodGecerliMi(kod) ? e.db.selectObject('SELECT * FROM degisimler WHERE kod=?', [kod]) : undefined;
    if (!r) throw new Error('Değişim bulunamadı.');
    this.yaz(evren, [{ tur: 'degisim_sil', veri: { kod, olay: r.olay, metin: r.metin } }], [r.olay as string, ...(r.konu ? [r.konu as string] : [])]);
  }

  /** Bir kaydın geçirdiği değişimler, evren tarihine göre (eşlenemeyenler sonda). */
  kayitDegisimleri({ evren, kod }: { evren: string; kod: string }): DegisimSatiri[] {
    const e = this.evren(evren);
    return this.degisimler(e, 'd.konu=?', kod).sort((x, y) => siraAnahtari(x.tarih) - siraAnahtari(y.tarih) || x.olusturma - y.olusturma);
  }

  // ---------- Anlatı yapısı: eser, bölüm, sahne (§3.3) ----------
  private anlatiBaglami(evren: string): anlati.AnlatiBaglami {
    return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); }, kayitGirdileri: (kod, v) => this.kayitGirdileri(kod, v) };
  }
  private durumBaglami(evren: string): durum.DurumBaglami {
    const e = this.evren(evren);
    return { e, yaz: (g, k) => { this.yaz(evren, g, k); }, olayTarihi: (kod) => this.olayTarihi(e, kod) };
  }

  eserYapisi({ evren, eser }: { evren: string; eser: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, eser);
    return anlati.eserYapisi(e, eser);
  }
  anlatiYeri({ evren, kod }: { evren: string; kod: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    return anlati.anlatiYeri(e, kod);
  }
  yerlesmemisler({ evren }: { evren: string }) { return anlati.yerlesmemisler(this.evren(evren)); }
  seriler({ evren }: { evren: string }) { return anlati.seriler(this.evren(evren)); }
  /** Bir kaydın alternatifleri (K27), karar durumlarıyla. */
  alternatifler({ evren, kod }: { evren: string; kod: string }): (KisaKayit & { karar: string })[] {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    return e.db.selectObjects(`SELECT k.kod, k.ad, k.tur, k.karar FROM iliskiler i JOIN kayitlar k ON k.kod = CASE WHEN i.a=? THEN i.b ELSE i.a END
      WHERE i.tur='alternatif' AND i.silindi IS NULL AND (i.a=? OR i.b=?) AND k.silindi IS NULL ORDER BY k.ad`, [kod, kod, kod]) as unknown as (KisaKayit & { karar: string })[];
  }
  eserler({ evren }: { evren: string }): KisaKayit[] {
    return this.evren(evren).db.selectObjects("SELECT kod, ad, tur FROM kayitlar WHERE tur='eser' AND silindi IS NULL ORDER BY olusturma") as unknown as KisaKayit[];
  }
  anlatiYerlestir({ evren, kod, ust, sira = null }: { evren: string; kod: string; ust: string | null; sira?: number | null }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    if (ust !== null) this.kayitVarMi(e, ust);
    if (sira !== null && (!Number.isInteger(sira) || sira < 0)) throw new Error('Geçersiz sıra.');
    return anlati.yerlestir(this.anlatiBaglami(evren), kod, ust, sira);
  }
  anlatiOlustur({ evren, ust, ad, tur }: { evren: string; ust: string; ad: string; tur: 'bolum' | 'sahne' }) {
    if (tur !== 'bolum' && tur !== 'sahne') throw new Error('Geçersiz tür.');
    return anlati.olusturVeYerlestir(this.anlatiBaglami(evren), ust, temizle(ad), tur);
  }
  bolumBol({ evren, sahne, ad }: { evren: string; sahne: string; ad: string }) {
    this.kayitVarMi(this.evren(evren), sahne);
    return anlati.bolumBol(this.anlatiBaglami(evren), sahne, temizle(ad));
  }
  bolumBolGeriAl({ evren, yeni, eski }: { evren: string; yeni: string; eski: string }) {
    anlati.bolumBolGeriAl(this.anlatiBaglami(evren), yeni, eski);
  }
  planAlaniYaz({ evren, kod, alan, deger }: { evren: string; kod: string; alan: plan.PlanAlani; deger: string | number | null }) {
    plan.planAlaniYaz(this.planBaglami(evren), kod, alan, deger);
  }
  eserPanosu({ evren, eser }: { evren: string; eser: string }) { return plan.eserPanosu(this.evren(evren), eser); }
  planBelgesiOlustur({ evren, sablon, ad }: { evren: string; sablon: string; ad?: string }) { return plan.planBelgesiOlustur(this.planBaglami(evren), sablon, ad); }
  private planBaglami(evren: string): plan.PlanBaglami {
    return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); }, kayitGirdileri: (kod, v) => this.kayitGirdileri(kod, v) };
  }
  bolumTuruYap({ evren, bolum, tur }: { evren: string; bolum: string; tur: 'onsoz' | 'sonsoz' | null }) {
    if (tur !== null && tur !== 'onsoz' && tur !== 'sonsoz') throw new Error('Geçersiz tür.');
    this.kayitVarMi(this.evren(evren), bolum);
    anlati.bolumTuruYap(this.anlatiBaglami(evren), bolum, tur);
  }

  // ---------- Durum geçmişi (§3.5) ----------
  /** `an` bir sahne ya da olay kodudur; durumların o kaydın evren tarihindeki geçerliliği hesaplanır. */
  durumlar({ evren, kod, an = null }: { evren: string; kod: string; an?: string | null }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    if (!an) return { durumlar: durum.durumlar(this.durumBaglami(evren), kod), an: null };
    this.kayitVarMi(e, an);
    const t = this.olayTarihi(e, an);
    return { durumlar: durum.durumlar(this.durumBaglami(evren), kod, t), an: t };
  }
  durumEkle({ evren, kod, durum: g }: { evren: string; kod: string; durum: DurumGirdisi }) {
    this.kayitVarMi(this.evren(evren), kod);
    return durum.durumEkle(this.durumBaglami(evren), kod, g);
  }
  durumDegistir({ evren, kod, alan, deger }: { evren: string; kod: string; alan: DurumAlani; deger: unknown }) {
    durum.durumDegistir(this.durumBaglami(evren), kod, alan, deger);
  }
  /**
   * F24: tarihli ve kesinleşmiş bir değer değişirken yazarın seçtiği niyet. "Taslakta dene" yeni bir taslak dal
   * açar ve değişikliği orada yapar; dönen `evren` o dalın kodudur.
   */
  durumNiyeti({ evren, kod, alan, deger, niyet, tarih = null, bilen = null }: {
    evren: string; kod: string; alan: 'deger' | 'hedef'; deger: unknown; niyet: 'eski_duzelt' | 'bu_tarihten' | 'taslakta' | 'inanc'; tarih?: SinirGirdisi | null; bilen?: string | null;
  }): { evren: string } {
    if (alan !== 'deger' && alan !== 'hedef') throw new Error('Yalnızca değer değiştirilebilir.');
    const b = this.durumBaglami(evren);
    if (niyet === 'eski_duzelt') { durum.durumDegistir(b, kod, alan, deger); return { evren }; }
    if (niyet === 'bu_tarihten') { niyetMod.buTarihten(b, kod, alan, deger, tarih); return { evren }; }
    if (niyet === 'inanc') { niyetMod.inanc(b, kod, alan, deger, bilen ?? '', tarih); return { evren }; }
    if (niyet !== 'taslakta') throw new Error('Değişikliğin nasıl yazılacağını seçin.');
    if (this.bagli.has(evren)) throw new Error('Zaten bir deneme kopyasındasınız; eski kaydı burada düzeltebilirsiniz.');
    const r = this.evren(evren).db.selectObject('SELECT ozellik, konu FROM durumlar WHERE kod=? AND silindi IS NULL', [kod]);
    if (!r) throw new Error('Durum bulunamadı.');
    const konuAd = this.evren(evren).db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [r.konu as string]) as string;
    const dal = this.dalOlustur({ evren, ad: `Deneme: ${konuAd} · ${r.ozellik}`.slice(0, 120), aciklama: 'Değeri değiştirmeden önce taslakta denemek için açıldı.' }).kod;
    durum.durumDegistir(this.durumBaglami(dal), kod, alan, deger);
    return { evren: dal };
  }
  durumSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) {
    durum.durumSil(this.durumBaglami(evren), kod, geriYukle);
  }
  ozellikAdlari({ evren }: { evren: string }) { return durum.ozellikAdlari(this.evren(evren)); }

  // ---------- Sahne alanları ve bağlam paneli (§3.3, §5.5) ----------
  /** Sahnenin mekânı, bakış açısı, anlatıcısı ve odak karakteri ilişki olarak tutulur; her birinden bir tane olur. */
  private sahneIliskileri(e: EvrenVt, sahne: string, alan: SahneAlani) {
    const sahneSutunu = alan === 'sahne_yeri' ? 'a' : 'b';
    const karsi = sahneSutunu === 'a' ? 'b' : 'a';
    return e.db.selectObjects(
      `SELECT i.kod, i.${karsi} kayit, k.ad, k.tur FROM iliskiler i JOIN kayitlar k ON k.kod=i.${karsi}
       WHERE i.tur=? AND i.${sahneSutunu}=? AND i.silindi IS NULL AND k.silindi IS NULL ORDER BY i.olusturma`, [alan, sahne])
      .map((r) => ({ iliski: r.kod as string, kod: r.kayit as string, ad: r.ad as string, tur: r.tur as string }));
  }

  sahneAlaniAyarla({ evren, sahne, alan, kayit }: { evren: string; sahne: string; alan: SahneAlani; kayit: string | null }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, sahne);
    if (!['sahne_yeri', 'bakis', 'anlatici', 'odak'].includes(alan)) throw new Error('Bilinmeyen sahne alanı.');
    if (kayit) { this.kayitVarMi(e, kayit); if (kayit === sahne) throw new Error('Sahne kendisine bağlanamaz.'); }
    const mevcut = this.sahneIliskileri(e, sahne, alan);
    if (mevcut.length === 1 && mevcut[0].kod === kayit) return;
    const girdiler: IslemGirdisi[] = mevcut.map((m) => {
      const [a, b] = alan === 'sahne_yeri' ? [sahne, m.kod] : [m.kod, sahne];
      return { tur: 'iliski_sil', veri: { kod: m.iliski, a, b, iliski: alan } };
    });
    if (kayit) {
      const [a, b] = alan === 'sahne_yeri' ? [sahne, kayit] : [kayit, sahne];
      girdiler.push({ tur: 'iliski_ekle', veri: { kod: yeniKod(), tur: alan, a, b, karar: 'kesin' } });
    }
    this.yaz(evren, girdiler, [sahne, ...mevcut.map((m) => m.kod), ...(kayit ? [kayit] : [])]);
  }

  /** Sahnenin evren tarihindeki hâli (§5.5): katılımcıların durumu, o tarihte süren ilişkileri, önceki değişimleri; mekânın durumu. */
  sahneBaglami({ evren, sahne, parca: parcaKod = null }: { evren: string; sahne: string; parca?: string | null }): SahneBaglami {
    const e = this.evren(evren);
    this.kayitVarMi(e, sahne);
    // İmlecin bulunduğu bağlam parçası (F29) sahnenin tarihini, yerini ve bakış açısını değiştirebilir.
    const p = parcaKod ? parca.parcaOku(e, parcaKod) : null;
    if (p && p.kayit !== sahne) throw new Error('Bağlam parçası bu sahnede değil.');
    const an = !p || p.tarih.kip === 'sahne' ? this.olayTarihi(e, sahne) : p.tarih.deger;
    const db = this.durumBaglami(evren);
    const tek = (alan: SahneAlani): KisaKayit | null => {
      const m = this.sahneIliskileri(e, sahne, alan)[0];
      return m ? { kod: m.kod, ad: m.ad, tur: m.tur } : null;
    };
    const gorunur = <T extends { gecerli?: string }>(x: T) => x.gecerli !== 'hayir';
    const parcadan = (a: { kip: string; kod: string | null } | undefined, varsayilan: KisaKayit | null): KisaKayit | null => {
      if (!a || a.kip === 'sahne') return varsayilan;
      if (a.kip === 'bos' || !a.kod) return null;
      const r = e.db.selectObject('SELECT kod, ad, tur FROM kayitlar WHERE kod=? AND silindi IS NULL', [yonlendir(e.db, a.kod)]);
      return r ? { kod: r.kod as string, ad: r.ad as string, tur: r.tur as string } : null;
    };
    const yer = parcadan(p?.yer, tek('sahne_yeri'));
    const bakis = parcadan(p?.bakis, tek('bakis')), anlatici = tek('anlatici'), odak = tek('odak');

    const katilim = new Map<string, KisaKayit & { roller: string[] }>();
    const ekle = (k: KisaKayit, rol: string) => {
      const v = katilim.get(k.kod) ?? { ...k, roller: [] };
      if (!v.roller.includes(rol)) v.roller.push(rol);
      katilim.set(k.kod, v);
    };
    if (bakis) ekle(bakis, 'Bakış açısı');
    if (odak) ekle(odak, 'Odak karakter');
    if (anlatici) ekle(anlatici, 'Anlatıcı');
    for (const r of e.db.selectObjects(
      `SELECT k.kod, k.ad, k.tur, i.rol FROM iliskiler i JOIN kayitlar k ON k.kod=i.a
       WHERE i.tur='sahnede' AND i.b=? AND i.silindi IS NULL AND k.silindi IS NULL ORDER BY i.olusturma`, [sahne])) {
      ekle({ kod: r.kod as string, ad: r.ad as string, tur: r.tur as string }, rolAdi('sahnede', (r.rol as string) ?? null) ?? 'Sahnede');
    }

    // Sahne yapısı ve yazarlık bağları (açık mesele, gerekçe, not) evrenin o anki hâli değildir.
    const SAHNE_TURLERI = new Set(['anlatir', 'sahnede', 'olayda', 'sahne_yeri', 'bakis', 'anlatici', 'odak', 'mesele_konusu', 'gerekce_konusu', 'nottan']);
    const seriden = montaj.seriGorunusu(e, sahne);
    const katilimcilar: SahneKatilimcisi[] = [...katilim.values()].map((k) => ({
      ...k,
      kitabaDonus: seriden?.donus.get(k.kod) ?? null,
      durumlar: durum.durumlar(db, k.kod, an).filter(gorunur),
      iliskiler: this.iliskiler({ evren, kod: k.kod })
        .filter((i) => !SAHNE_TURLERI.has(i.tur))
        .map((i) => ({ ...i, gecerli: gecerlilik('aralik', i.baslangic ?? 'acik', i.bitis ?? 'acik', an) }))
        .filter(gorunur),
      degisimler: an ? this.kayitDegisimleri({ evren, kod: k.kod })
        .filter((d) => d.sahne?.kod !== sahne)
        .map((d) => ({ ...d, sira: karsilastir(d.tarih, an), oncekiKitap: !!d.sahne && !!seriden?.oncekiSahneler.has(d.sahne.kod) }))
        .filter((d) => d.sira !== 'sonra') : [],
      yas: yasHesapla(sablonlar.tarihDegeri(e, k.kod, 'dogum'), an, sablonlar.tarihDegeri(e, k.kod, 'olum'), zamanSetiOku(e.db))?.metin ?? null,
      yasananSure: kisiYasananSure(db, k.kod, an, sahne),
    }));
    return {
      tarih: an,
      yer: yer ? { ...yer, durumlar: durum.durumlar(db, yer.kod, an).filter(gorunur) } : null,
      bakis, anlatici, odak, katilimcilar,
      bakisBilgileri: bakis ? bilgi.anBilgisi(db, bakis.kod, an) : [],
      okurBilgileri: sahneOkurBilgileri(db, sahne),
    };
  }

  // ---------- Şablonlar, soru kütüphanesi, açık meseleler ve gerekçe defteri (§3.1, §6, §4.6) ----------
  private sablonBaglami(evren: string): sablonlar.SablonBaglami {
    return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); }, kayitGirdileri: (kod, v) => this.kayitGirdileri(kod, v) };
  }
  sablon({ evren, tur }: { evren: string; tur: string }) { return sablonlar.sablonBilgisi(this.evren(evren), tur); }
  // ---------- Dünya tablosu (K46) ----------
  dunyaTablosu({ evren, tur }: { evren: string; tur: string }) { return dunyaTablosu.tablo(this.evren(evren), tur); }
  yazmaIstatistigi({ evren }: { evren: string }) { return yazmaIstatistigi(this.evren(evren)); }
  yazarlikKaniti({ evren, eser }: { evren: string; eser: string }) { const e = this.evren(evren); this.eserKontrol(e, eser); return yazarlikKaniti(e, eser); }
  yazarlikKanitiDogrula({ evren, dosya }: { evren: string; dosya: unknown }) { return yazarlikKanitiDogrula(this.evren(evren), dosya); }
  tabloHesaplariYaz({ evren, tur, sutunlar }: { evren: string; tur: string; sutunlar: HesapSutunu[] }) { dunyaTablosu.hesaplarYaz(this.sablonBaglami(evren), tur, sutunlar); }
  tabloAktar({ evren, tur, satirlar, guncelle, dene }: { evren: string; tur: string; satirlar: string[][]; guncelle: boolean; dene: boolean }) {
    return dunyaTablosu.aktar(this.sablonBaglami(evren), tur, satirlar, !!guncelle, !!dene);
  }
  sablonYaz({ evren, tur, sablon }: { evren: string; tur: string; sablon: Sablon | null }) { sablonlar.sablonYaz(this.sablonBaglami(evren), tur, sablon); }
  kayitSablonu({ evren, kod }: { evren: string; kod: string }) { return sablonlar.kayitSablonu(this.evren(evren), kod); }
  kayitAlanYaz({ evren, kod, alan, deger }: { evren: string; kod: string; alan: string; deger: unknown }) {
    sablonlar.kayitAlanYaz(this.sablonBaglami(evren), kod, alan, deger);
  }
  soruCevapla({ evren, kod, soru, durum: d, cevap = '' }: { evren: string; kod: string; soru: string; durum: SoruDurumu | null; cevap?: string }) {
    sablonlar.soruCevapla(this.sablonBaglami(evren), kod, soru, d, cevap);
  }
  soruKayitla({ evren, kod, soru, ad, tur }: { evren: string; kod: string; soru: string; ad: string; tur: string }) {
    return sablonlar.soruKayitla(this.sablonBaglami(evren), kod, soru, ad, tur);
  }
  soruBagla({ evren, kod, soru, hedef }: { evren: string; kod: string; soru: string; hedef: string | null }) {
    sablonlar.soruBagla(this.sablonBaglami(evren), kod, soru, hedef);
  }
  kayitSoruSeti({ evren, kod, set, ekle }: { evren: string; kod: string; set: string; ekle: boolean }) {
    sablonlar.kayitSoruSeti(this.sablonBaglami(evren), kod, set, ekle);
  }
  evrenSorulari({ evren }: { evren: string }) { return sablonlar.evrenSorulari(this.evren(evren)); }
  karakterYollari({ evren, kapsam }: { evren: string; kapsam: string }) { return sablonlar.karakterYollari(this.evren(evren), kapsam); }
  notPanosu({ evren }: { evren: string }) { return sablonlar.notPanosu(this.evren(evren)); }
  sonCalisma({ evren }: { evren: string }) { return sonCalismaOzeti(this.evren(evren)); }
  meseleler({ evren, kod }: { evren: string; kod?: string }) {
    const e = this.evren(evren);
    if (kod) this.kayitVarMi(e, kod);
    return sablonlar.meseleler(e, kod);
  }
  yazarKaydiEkle({ evren, tur, ad, bagla = null, onemli = false }: { evren: string; tur: 'acik_mesele' | 'gerekce'; ad: string; bagla?: string | null; onemli?: boolean }) {
    return sablonlar.yazarKaydiEkle(this.sablonBaglami(evren), tur, ad, bagla, onemli);
  }

  // ---------- Takvim (§3.4) ve zaman çizelgesi (§7) ----------
  takvim({ evren }: { evren: string }): Takvim { return takvimOku(this.evren(evren).db); }

  /** Ana takvim, paralel takvimler ve zaman akışları (§3.4). */
  zamanSeti({ evren }: { evren: string }): ZamanSeti { return zamanSetiOku(this.evren(evren).db); }

  /** Yazarın girdiği takvim tanımını temizler. */
  private takvimTemizle(t: Takvim, kod: string, surum: number): Takvim {
    const ad = (x: unknown) => String(x ?? '').replace(/\s+/g, ' ').trim();
    const yeni: Takvim = {
      kod, surum, ad: ad(t.ad) || 'Yıl', yilGun: Number(t.yilGun) || 365,
      aylar: (t.aylar ?? []).map((a) => ({ ad: ad(a.ad), gun: Number(a.gun) })),
      gunBolumleri: (t.gunBolumleri ?? []).map(ad),
      mevsimler: (t.mevsimler ?? []).map((m) => ({ ad: ad(m.ad), ilkAy: Number(m.ilkAy), sonAy: Number(m.sonAy) })),
    };
    const caglar = (t.caglar ?? []).map((c) => ({ ad: ad(c.ad), baslangic: Number(c.baslangic), ...(c.ters ? { ters: true } : {}) }));
    if (caglar.length) yeni.caglar = caglar;
    if (t.artik && yeni.aylar!.length) yeni.artik = { ay: Number(t.artik.ay), her: (t.artik.her ?? []).map(Number) };
    if (yeni.aylar!.length) yeni.yilGun = yilGunu(yeni);
    const h = yeni.artik?.her;
    if (h && (!h.length || h.length > 4 || h.some((x, i) => !Number.isInteger(x) || x < 2 || x > 100000 || (i > 0 && (x <= h[i - 1] || x % h[i - 1] !== 0)))))
      throw new Error('Artık yıl için en çok dört sayı yazın; her sayı 2 ya da daha büyük olmalı ve bir öncekinin katı olmalı (ör. 4, 100, 400).');
    if (!takvimGecerli(yeni)) {
      if (caglar.some((c) => !Number.isInteger(c.baslangic))) throw new Error('Çağın başladığı yıl bir tam sayı olmalı.');
      if (caglar.filter((c) => c.ters).length > 1) throw new Error('Geriye sayan en çok bir çağ olabilir.');
      throw new Error('Takvimdeki adlardan biri boş, rakam içeriyor ya da tekrar ediyor; ya da gün sayılarından biri geçersiz. Geriye sayan çağ, ileri sayan bütün çağlardan önce başlamalı.');
    }
    return yeni;
  }

  /** Tarih okunurken takvimi, çağı ve akışı adından tanıyoruz: adlar birbirinden ayırt edilebilmeli. */
  private zamanAdlariniDenetle(z: ZamanSeti, haric: string, adlar: string[]) {
    const mevcut: string[] = [];
    if (haric !== 'ana') mevcut.push(z.ana.ad, ...(z.ana.caglar ?? []).map((c) => c.ad));
    for (const p of z.diger) if (p.kod !== haric) mevcut.push(p.ad, ...(p.caglar ?? []).map((c) => c.ad));
    for (const a of z.akislar) if (a.kod !== haric) mevcut.push(a.ad);
    const k = new Set(mevcut.map(katla));
    const cakisan = adlar.find((x) => k.has(katla(x)));
    if (cakisan) throw new Error(`“${cakisan}” adı başka bir takvimde, çağda ya da zaman akışında da var; tarih yazılırken hangisi olduğu ayırt edilemez.`);
  }

  /** Ana takvim: bir sonraki sürüm numarasıyla. */
  private takvimHazirla(e: EvrenVt, t: Takvim): Takvim {
    const z = zamanSetiOku(e.db);
    const yeni = this.takvimTemizle(t, 'ana', z.ana.surum + 1);
    this.zamanAdlariniDenetle(z, 'ana', [yeni.ad, ...(yeni.caglar ?? []).map((c) => c.ad)]);
    return yeni;
  }

  /** Paralel takvim: takvim kuralları, ana takvime başlangıç eşlemesi (bilinmiyorsa boş) ve bağlı kayıt. */
  private paralelHazirla(e: EvrenVt, kod: string | null, t: ParalelTakvim): ParalelTakvim {
    const z = zamanSetiOku(e.db);
    const eski = kod ? z.diger.find((x) => x.kod === kod) : undefined;
    if (kod && !eski) throw new Error('Takvim bulunamadı.');
    const temel = this.takvimTemizle(t, kod ?? yeniKod(), (eski?.surum ?? 0) + 1);
    if (!String(t.ad ?? '').trim()) throw new Error('Takvimde yılın adını yazın (ör. “Döngü”).');
    if (katla(temel.ad) === katla('Yıl')) throw new Error('Paralel takvimde yılın adı ana takvimdekinden farklı olmalı; “Yıl” dışında bir ad seçin.');
    const capAna = String(t.cap?.ana ?? '').replace(/\s+/g, ' ').trim();
    const cap = t.cap && capAna ? { yil: Number(t.cap.yil), ana: capAna } : null;
    if (cap) {
      if (!Number.isInteger(cap.yil)) throw new Error('Başlangıç yılı bir tam sayı olmalı.');
      const c = tarihCoz(cap.ana, z.ana);
      if (!c?.eksen || c.eksen.enErken === null || c.eksen.enGec === null) throw new Error('Başlangıç tarihi ana takvimde okunamadı; “1 Kar 101” ya da “101” gibi yazın.');
    }
    const bagli = t.bagli ? String(t.bagli) : null;
    if (bagli) this.kayitVarMi(e, bagli);
    const p: ParalelTakvim = { ...temel, cap, bagli };
    if (!paralelGecerli(p)) throw new Error('Takvim tanımı geçersiz.');
    this.zamanAdlariniDenetle(z, p.kod, [p.ad, ...(p.caglar ?? []).map((c) => c.ad)]);
    return p;
  }

  /** Zaman akışı: ad, akışın başladığı ana takvim tarihi ve oran dönemleri. */
  private akisHazirla(e: EvrenVt, kod: string | null, a: Akis): Akis {
    const z = zamanSetiOku(e.db);
    if (kod && !z.akislar.some((x) => x.kod === kod)) throw new Error('Zaman akışı bulunamadı.');
    const metin = (x: unknown) => String(x ?? '').replace(/\s+/g, ' ').trim();
    const ad = metin(a.ad);
    if (!ad) throw new Error('Zaman akışına bir ad verin (ör. “Fey”).');
    if (/\d/.test(ad)) throw new Error('Akışın adında rakam olmamalı; yoksa tarih yazarken ad ile gün sayısı karışır.');
    const okunur = (s: string) => { const t = tarihCoz(s, z.ana); return !!t?.eksen && t.eksen.enErken !== null; };
    const cap = metin(a.cap);
    if (!okunur(cap)) throw new Error('Akışın başladığı tarih ana takvimde okunamadı.');
    const oranlar = (Array.isArray(a.oranlar) ? a.oranlar : []).map((o, i) => {
      const bas = i === 0 ? null : metin(o?.bas);
      if (bas !== null && !okunur(bas)) throw new Error(`${i + 1}. dönemin başladığı tarih ana takvimde okunamadı.`);
      const akis = Number(o?.akis);
      const ana = o?.ana ? [Number(o.ana[0]), Number(o.ana[1] ?? o.ana[0])] as [number, number] : null;
      if (!(akis > 0) || (ana && !(ana[0] >= 0 && ana[1] >= ana[0]))) throw new Error('Oranda bu akışta geçen gün sayısı sıfırdan büyük, ana akışta geçen gün sayısı ise sıfır ya da daha büyük olmalı. Aralık yazdıysanız küçük sayıyı önce yazın.');
      return { bas, akis, ana };
    });
    if (!oranlar.length) throw new Error('En az bir oran dönemi girin.');
    const bagli = a.bagli ? String(a.bagli) : null;
    if (bagli) this.kayitVarMi(e, bagli);
    const yeni: Akis = { kod: kod ?? yeniKod(), ad, bagli, cap, oranlar };
    if (!akisGecerli(yeni)) throw new Error('Zaman akışı tanımı geçersiz.');
    this.zamanAdlariniDenetle(z, yeni.kod, [ad]);
    return yeni;
  }

  /** Takvim ya da akış değişirse hangi tarihlerin evrendeki yeri değişir (§3.4): ifadeler korunur, yer yeniden hesaplanır. */
  takvimEtkisi({ evren, takvim, kod = null }: { evren: string; takvim: Takvim | ParalelTakvim | null; kod?: string | null }) {
    const e = this.evren(evren);
    const eski = zamanSetiOku(e.db);
    let yeni: ZamanSeti;
    if (kod) {
      const p = takvim ? this.paralelHazirla(e, kod, takvim as ParalelTakvim) : null;
      yeni = { ...eski, diger: [...eski.diger.filter((x) => x.kod !== kod), ...(p ? [p] : [])] };
    } else yeni = { ...eski, ana: takvim ? this.takvimHazirla(e, takvim) : { ...VARSAYILAN_TAKVIM, surum: eski.ana.surum } };
    return this.zamanEtkisi(e, eski, yeni);
  }
  akisEtkisi({ evren, kod, akis }: { evren: string; kod: string; akis: Akis | null }) {
    const e = this.evren(evren);
    const eski = zamanSetiOku(e.db);
    const a = akis ? this.akisHazirla(e, kod, akis) : null;
    return this.zamanEtkisi(e, eski, { ...eski, akislar: [...eski.akislar.filter((x) => x.kod !== kod), ...(a ? [a] : [])] });
  }

  private zamanEtkisi(e: EvrenVt, eski: ZamanSeti, yeni: ZamanSeti) {
    const ad = (k: string) => (e.db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [k]) as string | undefined) ?? 'Kayıt';
    const tarihler: { yer: string; kayit: string; t: EvrenTarihi }[] = [];
    for (const r of e.db.selectObjects('SELECT kod, ad, tarih FROM kayitlar WHERE tarih IS NOT NULL AND silindi IS NULL')) tarihler.push({ yer: `${r.ad} · evren tarihi`, kayit: r.kod as string, t: JSON.parse(r.tarih as string) });
    for (const r of e.db.selectObjects('SELECT a, b, baslangic, bitis FROM iliskiler WHERE silindi IS NULL AND (baslangic IS NOT NULL OR bitis IS NOT NULL)')) {
      for (const [k, n] of [['baslangic', 'başlangıcı'], ['bitis', 'bitişi']] as const) if (r[k]) tarihler.push({ yer: `${ad(r.a as string)} – ${ad(r.b as string)} ilişkisinin ${n}`, kayit: r.a as string, t: JSON.parse(r[k] as string) });
    }
    for (const r of e.db.selectObjects('SELECT konu, ozellik, baslangic, bitis FROM durumlar WHERE silindi IS NULL')) {
      for (const [k, n] of [['baslangic', 'başlangıcı'], ['bitis', 'bitişi']] as const) {
        const v = r[k] ? JSON.parse(r[k] as string) as { tarih?: EvrenTarihi } : null;
        if (v?.tarih) tarihler.push({ yer: `${ad(r.konu as string)} · ${r.ozellik} ${n}`, kayit: r.konu as string, t: v.tarih });
      }
    }
    for (const r of e.db.selectObjects('SELECT b.bilen, i.soru, b.baslangic, b.bitis FROM bilgiler b JOIN iddialar i ON i.kod=b.iddia WHERE b.silindi IS NULL')) {
      for (const [k, n] of [['baslangic', 'başlangıcı'], ['bitis', 'bitişi']] as const) {
        const v = r[k] ? JSON.parse(r[k] as string) as { tarih?: EvrenTarihi } : null;
        if (v?.tarih) tarihler.push({ yer: `${ad(r.bilen as string)} · “${r.soru}” bilgisinin ${n}`, kayit: r.bilen as string, t: v.tarih });
      }
    }
    for (const r of e.db.selectObjects('SELECT d.kayit, d.alan, d.deger, k.tur FROM alan_degerleri d JOIN kayitlar k ON k.kod=d.kayit WHERE k.silindi IS NULL')) {
      const v = JSON.parse(r.deger as string);
      if (v && typeof v === 'object' && 'ifade' in v) {
        const alanAd = sablonlar.sablonOku(e, r.tur as string).alanlar.find((a) => a.kod === r.alan)?.ad ?? 'alan';
        tarihler.push({ yer: `${ad(r.kayit as string)} · ${alanAd}`, kayit: r.kayit as string, t: v });
      }
    }
    const goreliSayisi = tarihler.filter((x) => x.t.bicim === 'goreli').length;
    const degisen = tarihler.filter((x) => x.t.bicim !== 'goreli').map((x) => {
      const y = tarihCoz(x.t.ifade, yeni)!;
      // Paralel takvimde yazılmış tarihin okunuşu aynı kalsa da ana takvimdeki yeri kayabilir: o da yazılır.
      const oku = (t: EvrenTarihi, z: ZamanSeti) => (!t.akis && z.diger.some((p) => p.kod === t.takvim) ? `${tarihAciklamasi(t, z)} · ana takvimde ${eksenAraligi(t.eksen, z.ana)}` : tarihAciklamasi(t, z));
      const once = oku(x.t, eski), sonra = oku(y, yeni);
      // Yalnızca yıl düzeyindeki tarihlerin sırası değişmez; okunuşu aynı kalanlar listelenmez.
      return { yer: x.yer, kayit: x.kayit, ifade: x.t.ifade, once, sonra, cozulemez: !!x.t.eksen && !y.eksen, degisti: once !== sonra || !!x.t.eksen !== !!y.eksen };
    }).filter((x) => x.degisti);
    return { toplam: tarihler.length, degisen: degisen.slice(0, 300), degisenSayisi: degisen.length, cozulemezSayisi: degisen.filter((x) => x.cozulemez).length, goreliSayisi };
  }

  takvimYaz({ evren, takvim }: { evren: string; takvim: Takvim | null }) {
    const e = this.evren(evren);
    const yeni = takvim ? this.takvimHazirla(e, takvim) : null;
    this.yaz(evren, [{ tur: 'takvim_yaz', veri: { takvim: yeni } }]);
  }
  /** Paralel takvim ekle (kod boş), değiştir ya da kaldır (takvim boş). Kaldırılan takvimle yazılmış tarihler silinmez; ana takvimle okunur. */
  paralelTakvimYaz({ evren, kod = null, takvim }: { evren: string; kod?: string | null; takvim: ParalelTakvim | null }) {
    const e = this.evren(evren);
    if (!takvim) {
      if (!kod || !zamanSetiOku(e.db).diger.some((x) => x.kod === kod)) throw new Error('Takvim bulunamadı.');
      this.yaz(evren, [{ tur: 'takvim_yaz', veri: { kod, takvim: null, ad: zamanSetiOku(e.db).diger.find((x) => x.kod === kod)!.ad } }]);
      return { kod };
    }
    const p = this.paralelHazirla(e, kod, takvim);
    this.yaz(evren, [{ tur: 'takvim_yaz', veri: { kod: p.kod, takvim: p } }]);
    return { kod: p.kod };
  }
  /** Zaman akışı ekle (kod boş), değiştir ya da kaldır (akış boş). */
  akisYaz({ evren, kod = null, akis }: { evren: string; kod?: string | null; akis: Akis | null }) {
    const e = this.evren(evren);
    if (!akis) {
      const a = zamanSetiOku(e.db).akislar.find((x) => x.kod === kod);
      if (!kod || !a) throw new Error('Zaman akışı bulunamadı.');
      this.yaz(evren, [{ tur: 'akis_yaz', veri: { kod, akis: null, ad: a.ad } }]);
      return { kod };
    }
    const a = this.akisHazirla(e, kod, akis);
    this.yaz(evren, [{ tur: 'akis_yaz', veri: { kod: a.kod, akis: a } }]);
    return { kod: a.kod };
  }

  /** Zaman çizelgesi: tarihi olan kayıtlar. Sahne olayı, tarihi sahneden geliyorsa sahnenin yerinde gösterilmez (aynı şey). */
  zamanCizelgesi({ evren, bakis = null }: { evren: string; bakis?: string | null }) {
    const e = this.evren(evren);
    const bk = gorunum.bakisHazirla(e, bakis);
    const eserOf = new Map<string, string>();
    for (const r of e.db.selectObjects(`SELECT a.kod, CASE WHEN u.tur='bolum' THEN (SELECT ust FROM anlati WHERE kod=u.kod) ELSE a.ust END eser
        FROM anlati a JOIN kayitlar u ON u.kod=a.ust WHERE u.tur IN ('eser','bolum')`)) if (r.eser) eserOf.set(r.kod as string, r.eser as string);
    return e.db.selectObjects(`SELECT kod, ad, tur, karar, tarih, gorunurluk FROM kayitlar WHERE tarih IS NOT NULL AND silindi IS NULL`)
      .filter((r) => bk.gorur(r.gorunurluk))
      .map((r) => ({ kod: r.kod as string, ad: r.ad as string, tur: r.tur as string, karar: r.karar as string, tarih: this.tarihGoster(e, r.tarih)!, eser: eserOf.get(r.kod as string) ?? null,
        ...(bk.kisa && bk.inanc(r.gorunurluk) ? { inanc: true } : {}) }))
      .sort((a, b) => siraAnahtari(a.tarih) - siraAnahtari(b.tarih) || turkceKarsilastir(a.ad, b.ad));
  }

  /** Evrenin sözlüğü (K37): terimler, "sözlük" etiketli kayıtlar ve dillerin sözcükleri; metinde geçiş sayılarıyla. */
  terimSozlugu({ evren }: { evren: string }): TerimGirdisi[] { return terimSozlugu.sozlukListesi(this.evren(evren)); }
  /** Yazarken metinde işaretlenecek sözlük kelimeleri (geçiş sayısı hesaplanmaz). */
  sozlukIpuclari({ evren }: { evren: string }): TerimGirdisi[] { return terimSozlugu.sozlukKayitlari(this.evren(evren)); }

  /** Takvimde bir olayın ya da sahnenin kartı (K37): tarihi, yeri ve katılanların o andaki yaşı. */
  olayKarti({ evren, kod }: { evren: string; kod: string }): OlayKarti {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    kod = yonlendir(e.db, kod);
    const r = e.db.selectObject('SELECT kod, ad, tur, karar, ozet FROM kayitlar WHERE kod=?', [kod])!;
    const an = this.olayTarihi(e, kod);
    const z = zamanSetiOku(e.db);
    const sahneOlayi = e.db.selectValue('SELECT sahne_olayi FROM kayitlar WHERE kod=?', [kod]) as string | null;
    const yerSatiri = e.db.selectObject(`SELECT y.kod, y.ad, y.tur FROM iliskiler i JOIN kayitlar y ON y.kod=i.b
      WHERE i.tur='sahne_yeri' AND i.a IN (?, ?) AND i.silindi IS NULL AND y.silindi IS NULL ORDER BY i.olusturma LIMIT 1`, [kod, sahneOlayi ?? kod]);
    const gorulen = new Set<string>();
    const katilanlar: OlayKatilani[] = [];
    for (const x of e.db.selectObjects(`SELECT k.kod, k.ad, k.tur, i.tur itur, i.rol FROM iliskiler i JOIN kayitlar k ON k.kod=i.a
        WHERE i.tur IN ('olayda','sahnede') AND i.b IN (?, ?) AND i.silindi IS NULL AND k.silindi IS NULL ORDER BY i.olusturma`, [kod, sahneOlayi ?? kod])) {
      if (gorulen.has(x.kod as string)) continue;
      gorulen.add(x.kod as string);
      const yas = x.tur === 'karakter'
        ? yasHesapla(sablonlar.tarihDegeri(e, x.kod as string, 'dogum'), an, sablonlar.tarihDegeri(e, x.kod as string, 'olum'), z)?.metin ?? null : null;
      katilanlar.push({ kod: x.kod as string, ad: x.ad as string, tur: x.tur as string, rol: rolAdi(x.itur as string, (x.rol as string) ?? null) ?? null, yas });
    }
    return { kod, ad: r.ad as string, tur: r.tur as string, karar: r.karar as string, ozet: (r.ozet as string) ?? '', tarih: an,
      mekan: yerSatiri ? { kod: yerSatiri.kod as string, ad: yerSatiri.ad as string, tur: yerSatiri.tur as string } : null, katilanlar };
  }

  /** Takvimde bir güne olay ekler (K37): olay kaydı, tarihi, katılanları ve yeri tek işlem grubudur. */
  takvimOlayiEkle({ evren, olay }: { evren: string; olay: TakvimOlayiGirdisi }) {
    const e = this.evren(evren);
    const ad = temizle(olay?.ad);
    const bas = temizle(olay?.tarih), bit = temizle(olay?.bitis, { bos: true });
    const z = zamanSetiOku(e.db);
    const tarih = tarihCoz(bit ? `${bas} ile ${bit} arası` : bas, z);
    if (!tarih?.eksen) throw new Error(bit ? 'Bitiş tarihi okunamadı. “24 Ekim 412” gibi yazın.' : 'Tarih okunamadı.');
    const katilanlar = [...new Set((Array.isArray(olay.katilanlar) ? olay.katilanlar : []).map((k) => yonlendir(e.db, String(k))))];
    if (katilanlar.length > 50) throw new Error('En çok 50 katılan seçilebilir.');
    for (const k of katilanlar) this.kayitVarMi(e, k);
    const mekan = olay.mekan ? yonlendir(e.db, String(olay.mekan)) : null;
    if (mekan) this.kayitVarMi(e, mekan);
    const kod = yeniKod();
    const girdiler: IslemGirdisi[] = [
      ...this.kayitGirdileri(kod, { ad, tur: 'olay', karar: 'kesin', ozet: temizle(olay.ozet, { bos: true, uzunluk: 500 }) }),
      { tur: 'kayit_tarih', veri: { kod, tarih, onceki: null } },
      ...katilanlar.map((k): IslemGirdisi => ({ tur: 'iliski_ekle', veri: { kod: yeniKod(), tur: 'olayda', a: k, b: kod, rol: 'katilan', karar: 'kesin', aciklama: '', baslangic: null, bitis: null } })),
      ...(mekan ? [{ tur: 'iliski_ekle', veri: { kod: yeniKod(), tur: 'sahne_yeri', a: kod, b: mekan, karar: 'kesin', aciklama: '', baslangic: null, bitis: null } } as IslemGirdisi] : []),
    ];
    this.yaz(evren, girdiler, [kod, ...katilanlar, ...(mekan ? [mekan] : [])]);
    return { kod };
  }

  /** Zaman çizelgesinin karakter şeritleri (K37): doğum, ölüm ve tarihi bilinen olay ve sahneler, o andaki yaşla. */
  yasamSeritleri({ evren, bakis = null }: { evren: string; bakis?: string | null }): YasamSeridi[] {
    const e = this.evren(evren);
    const bk = gorunum.bakisHazirla(e, bakis);
    const z = zamanSetiOku(e.db);
    const sonuc: YasamSeridi[] = [];
    for (const k of e.db.selectObjects(`SELECT kod, ad, tur, gorunurluk FROM kayitlar WHERE tur='karakter' AND silindi IS NULL`)) {
      if (!bk.gorur(k.gorunurluk)) continue;
      const kod = k.kod as string;
      const dogum = sablonlar.tarihDegeri(e, kod, 'dogum'), olum = sablonlar.tarihDegeri(e, kod, 'olum');
      const olaylar: YasamSeridi['olaylar'] = [];
      const gorulen = new Set<string>();
      for (const o of e.db.selectObjects(`SELECT o.kod, o.ad, o.tur, o.karar, o.gorunurluk FROM iliskiler i JOIN kayitlar o ON o.kod=i.b
          WHERE i.a=? AND i.tur IN ('olayda','sahnede') AND i.silindi IS NULL AND o.silindi IS NULL`, [kod])) {
        if (gorulen.has(o.kod as string) || !bk.gorur(o.gorunurluk)) continue;
        gorulen.add(o.kod as string);
        const t = this.olayTarihi(e, o.kod as string);
        if (!t?.eksen || (t.eksen.enErken === null && t.eksen.enGec === null)) continue;
        olaylar.push({ kod: o.kod as string, ad: o.ad as string, tur: o.tur as string, karar: o.karar as string, tarih: t, yas: yasHesapla(dogum, t, olum, z)?.metin ?? null });
      }
      if (!dogum?.eksen && !olaylar.length) continue;
      olaylar.sort((a, b) => siraAnahtari(a.tarih) - siraAnahtari(b.tarih));
      sonuc.push({ kod, ad: k.ad as string, tur: 'karakter', dogum, olum, olaylar });
    }
    return sonuc.sort((a, b) => b.olaylar.length - a.olaylar.length || turkceKarsilastir(a.ad, b.ad));
  }

  // ---------- İnceleme görünümleri (§7) ----------
  soyAgaci({ evren, odak, an = null, bakis = null }: { evren: string; odak: string; an?: string | null; bakis?: string | null }) { return gorunum.soyAgaci(this.evren(evren), odak, an, bakis); }
  ag({ evren, ...s }: { evren: string } & gorunum.AgSecenekleri) { return gorunum.ag(this.evren(evren), s); }
  bagZinciri({ evren, a, b, ...s }: { evren: string; a: string; b: string } & gorunum.AgSecenekleri) { return gorunum.bagZinciri(this.evren(evren), a, b, s); }
  durumGecmisi({ evren, ozellik, an = null }: { evren: string; ozellik: string; an?: string | null }) { return gorunum.durumGecmisi(this.durumBaglami(evren), ozellik, an); }
  /** Bir kaydın her özelliği ayrı şerit olarak (§3.5). */
  kayitDurumGecmisi({ evren, kod }: { evren: string; kod: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    const r = e.db.selectObject('SELECT ad, tur FROM kayitlar WHERE kod=?', [kod])!;
    const gruplar = new Map<string, DurumSatiri[]>();
    for (const d of durum.durumlar(this.durumBaglami(evren), kod)) {
      if (d.karar === 'vazgecildi') continue;
      const k = d.ozellik.toLocaleLowerCase('tr-TR');
      gruplar.set(k, [...(gruplar.get(k) ?? []), d]);
    }
    return [...gruplar.values()].sort((x, y) => turkceKarsilastir(x[0].ozellik, y[0].ozellik)).map((ds) => ({ ozellik: ds[0].ozellik, an: null, kayitlar: [{ kod, ad: r.ad as string, tur: r.tur as string, durumlar: ds }] }));
  }

  nedenSonucAgi({ evren, merkez = null, derinlik }: { evren: string; merkez?: string | null; derinlik?: number }) { return gorunum.nedenSonucAgi(this.evren(evren), merkez, derinlik); }
  etkiRaporu({ evren, kod }: { evren: string; kod: string }) { return gorunum.etkiRaporu(this.evren(evren), kod); }
  degisiklikMasasi({ evren, kod, ifade, koru }: { evren: string; kod: string; ifade: string; koru: string[] }) { return degMasa.hesapla(this.evren(evren), kod, ifade, koru).masa; }
  /** F04: olayın yeni tarihi ve seçilen korumalar tek işlem grubu olarak yazılır. */
  degisiklikUygula({ evren, kod, ifade, koru }: { evren: string; kod: string; ifade: string; koru: string[] }) {
    const h = degMasa.hesapla(this.evren(evren), kod, ifade, koru);
    this.yaz(evren, h.girdiler, h.ilgili);
  }
  etkiIncelemeleri({ evren }: { evren: string }) { return gorunum.etkiIncelemeleri(this.evren(evren)); }
  /** Etki incelemesini kapatma (§9.3): düzeltildi, gerekçeyle kabul ya da ertele; null yeniden açar. */
  etkiKarari({ evren, anahtar, durum, gerekce = '' }: { evren: string; anahtar: string; durum: 'kabul' | 'ertelendi' | 'duzeltildi' | null; gerekce?: string }) {
    const e = this.evren(evren);
    const x = gorunum.etkiKarari(e, String(anahtar));
    if (durum !== null && !['kabul', 'ertelendi', 'duzeltildi'].includes(durum)) throw new Error('Geçersiz karar.');
    const g = String(gerekce ?? '').replace(/\s+/g, ' ').trim();
    if (durum === 'kabul' && !g) throw new Error('Kabul ederken kısa bir gerekçe yazın.');
    if (g.length > 500) throw new Error('Gerekçe çok uzun.');
    this.yaz(evren, [{ tur: 'inceleme_karari', veri: { anahtar, durum, gerekce: g, dayanak: x.dayanak, baslik: x.baslik } }], [x.kayit]);
  }
  kurguHatlari({ evren }: { evren: string }) { return gorunum.kurguHatlari(this.evren(evren)); }
  bolumMatrisi({ evren, eser, turler = null }: { evren: string; eser: string; turler?: string[] | null }) { return gorunum.bolumMatrisi(this.evren(evren), eser, turler); }

  // ---------- Harita: yükle, işaretle, bağla (§8.1) ----------
  private haritaBaglami(evren: string): harita.HaritaBaglami {
    const e = this.evren(evren);
    return { e, yaz: (g, k) => { this.yaz(evren, g, k); }, olayTarihi: (kod) => this.olayTarihi(e, kod) };
  }
  haritalar({ evren, silinmis = false }: { evren: string; silinmis?: boolean }) { return harita.haritalar(this.evren(evren), !!silinmis); }
  harita({ evren, kod, bakis = null, an = null }: { evren: string; kod: string; bakis?: string | null; an?: string | null }) { return harita.harita(this.haritaBaglami(evren), kod, bakis, an); }
  cizimEkle(a: { evren: string; harita: string; kayit: string; bicim: 'bolge' | 'yol'; kip?: 'denetim' | 'iddia' | null; noktalar: [number, number][]; baslangic?: SinirGirdisi | null; bitis?: SinirGirdisi | null }) {
    const { evren, ...g } = a;
    return harita.cizimEkle(this.haritaBaglami(evren), g);
  }
  cizimDegistir({ evren, kod, alan, deger }: { evren: string; kod: string; alan: 'noktalar' | 'kayit' | 'kip' | 'baslangic' | 'bitis'; deger: unknown }) { harita.cizimDegistir(this.haritaBaglami(evren), kod, alan, deger); }
  rota({ evren, kod }: { evren: string; kod: string }) { return yol.rota(this.evren(evren), kod); }
  rotaYaz({ evren, kod, rota }: { evren: string; kod: string; rota: RotaGirdisi }) { yol.rotaYaz(this.haritaBaglami(evren), kod, rota); }
  yolculuk({ evren, kod }: { evren: string; kod: string }) { return yol.yolculuk(this.evren(evren), kod); }
  yolculukYaz({ evren, kod, asamalar }: { evren: string; kod: string; asamalar: YolculukAsamaGirdisi[] }) { yol.yolculukYaz(this.haritaBaglami(evren), kod, asamalar); }

  // ---------- Süreklilik defteri (§5.6) ----------
  private sureklilikBaglami(evren: string): sureklilik.SureklilikBaglami {
    const e = this.evren(evren);
    return { e, yaz: (g, k) => { this.yaz(evren, g, k); }, tarih: (kod) => this.olayTarihi(e, kod) };
  }
  izOlustur({ evren, ...g }: { evren: string; konu: string; ad: string; model: IzModeli; birim?: string; sure?: number | null }) { return sureklilik.izOlustur(this.sureklilikBaglami(evren), g); }
  izDegistir({ evren, kod, ...g }: { evren: string; kod: string; ad: string; birim?: string; sure?: number | null }) { sureklilik.izDegistir(this.sureklilikBaglami(evren), kod, g); }
  izSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) { sureklilik.izSil(this.sureklilikBaglami(evren), kod, !!geriYukle); }
  izGozlem({ evren, ...g }: { evren: string; iz: string; sahne: string; an: 'bas' | 'son'; deger: string }) { sureklilik.izGozlem(this.sureklilikBaglami(evren), g); }
  sahneSurekliligi({ evren, sahne, ek = [] }: { evren: string; sahne: string; ek?: string[] }) { return sureklilik.sahneSurekliligi(this.sureklilikBaglami(evren), sahne, Array.isArray(ek) ? ek.slice(0, 50) : []); }
  kayitIzleri({ evren, kod }: { evren: string; kod: string }) { return sureklilik.kayitIzleri(this.sureklilikBaglami(evren), kod); }
  cizimSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) { harita.cizimSil(this.haritaBaglami(evren), kod, geriYukle); }
  async haritaYukle({ evren, ad, yer = null, dosyaAdi, tur, veri }: { evren: string; ad: string; yer?: string | null; dosyaAdi: string; tur: string; veri: Uint8Array }) {
    const e = this.evren(evren);
    if (yer) this.kayitVarMi(e, yer);
    const g = await this.gorselSakla(e, dosyaAdi, tur, veri);
    return harita.haritaOlustur(this.haritaBaglami(evren), { ad, yer, gorsel: g.ad }, g.girdiler);
  }
  /** Bir kaydın görseli üzerinde işaretleme (kat planı, eşya, karakter görseli): aynı bileşen, aynı harita uzayı. */
  gorseldenHarita({ evren, kayit, gorsel }: { evren: string; kayit: string; gorsel: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kayit);
    const liste = JSON.parse(e.db.selectValue('SELECT gorseller FROM kayitlar WHERE kod=?', [kayit]) as string) as string[];
    if (!liste.includes(gorsel)) throw new Error('Bu görsel bu kayıtta yok.');
    const var_ = harita.gorselHaritasi(e, kayit, gorsel);
    if (var_) return { kod: var_ };
    const ad = e.db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [kayit]) as string;
    return harita.haritaOlustur(this.haritaBaglami(evren), { ad: `${ad} görseli`, yer: kayit, gorsel });
  }
  haritaDegistir({ evren, kod, alan, deger }: { evren: string; kod: string; alan: 'ad' | 'yer'; deger: unknown }) { harita.haritaDegistir(this.haritaBaglami(evren), kod, alan, deger); }
  haritaSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) { harita.haritaSil(this.haritaBaglami(evren), kod, geriYukle); }
  private dunyaBaglami(evren: string): dunya.DunyaBaglami { return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }; }
  dunyaOlustur({ evren, ad, yer = null, sekil, uretim }: { evren: string; ad: string; yer?: string | null; sekil: Sekil3B; uretim: UretimAyari | null }) {
    return dunya.dunyaOlustur(this.dunyaBaglami(evren), { ad, yer, sekil, uretim });
  }
  dunyaYaz({ evren, kod, ...a }: { evren: string; kod: string; sekil?: Sekil3B; uretim?: UretimAyari | null; bicim?: string; altlik?: import('../alan/dunya3b/denetim').AltlikAyari | null }) { dunya.dunyaYaz(this.dunyaBaglami(evren), kod, a); }
  dunyaIslemi({ evren, harita, islem }: { evren: string; harita: string; islem: AraziIslemi }) { return dunya.dunyaIslemi(this.dunyaBaglami(evren), harita, islem); }
  dunyaIslemiSil({ evren, harita, kod = null, geriYukle = false }: { evren: string; harita: string; kod?: string | null; geriYukle?: boolean }) {
    return dunya.dunyaIslemiSil(this.dunyaBaglami(evren), harita, kod, geriYukle);
  }
  dunyaBolgesiAc({ evren, harita, bolge, ad }: { evren: string; harita: string; bolge: import('../alan/dunya3b/bolge').Bolge; ad?: string }) { return dunya.dunyaBolgesiAc(this.dunyaBaglami(evren), harita, bolge, ad); }
  dunyaBolgesiAdla({ evren, harita, kod, ad }: { evren: string; harita: string; kod: string; ad: string }) { dunya.dunyaBolgesiAdla(this.dunyaBaglami(evren), harita, kod, ad); }
  dunyaBolgesiSil({ evren, harita, kod, geriYukle = false }: { evren: string; harita: string; kod: string; geriYukle?: boolean }) { dunya.dunyaBolgesiSil(this.dunyaBaglami(evren), harita, kod, geriYukle); }
  dunyaYazisiYaz({ evren, harita, kod = null, deger }: { evren: string; harita: string; kod?: string | null; deger: DunyaYazisiDegeri | null }) {
    return dunya.dunyaYazisiYaz(this.dunyaBaglami(evren), harita, kod, deger);
  }
  isaretKoy({ evren, harita: h, kayit, konum }: { evren: string; harita: string; kayit: string; konum: IsaretGirdisi }) { return harita.isaretKoy(this.haritaBaglami(evren), h, kayit, konum); }
  isaretDegistir({ evren, kod, alan, deger }: { evren: string; kod: string; alan: 'konum' | 'kayit'; deger: unknown }) { harita.isaretDegistir(this.haritaBaglami(evren), kod, alan, deger); }
  isaretSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) { harita.isaretSil(this.haritaBaglami(evren), kod, geriYukle); }
  async katmanEkle({ evren, harita: h, ad, dosyaAdi, tur, veri }: { evren: string; harita: string; ad: string; dosyaAdi: string; tur: string; veri: Uint8Array }) {
    const g = await this.gorselSakla(this.evren(evren), dosyaAdi, tur, veri);
    return harita.katmanEkle(this.haritaBaglami(evren), h, { ad: ad || dosyaAdi.replace(/\.[^.]+$/, ''), gorsel: g.ad }, g.girdiler);
  }
  async katmanGorseli({ evren, harita: h, katman, dosyaAdi, tur, veri }: { evren: string; harita: string; katman: string; dosyaAdi: string; tur: string; veri: Uint8Array }) {
    const g = await this.gorselSakla(this.evren(evren), dosyaAdi, tur, veri);
    harita.katmanGorseli(this.haritaBaglami(evren), h, katman, g.ad, g.girdiler);
  }
  katmanDegistir({ evren, harita: h, katman, alan, deger }: { evren: string; harita: string; katman: string; alan: 'ad' | 'silindi'; deger: unknown }) {
    harita.katmanDegistir(this.haritaBaglami(evren), h, katman, alan, deger);
  }
  katmanHizala({ evren, harita: h, katman, noktalar, donusum = null }: { evren: string; harita: string; katman: string; noktalar: KontrolCifti[] | null; donusum?: Donusum | null }) {
    harita.katmanHizala(this.haritaBaglami(evren), h, katman, noktalar, donusum);
  }
  kayitHaritalari({ evren, kod }: { evren: string; kod: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    return harita.kayitHaritalari(e, kod);
  }

  // ---------- Editoryal birleştirme (§9.5) ----------
  private birlesmeBaglami(evren: string): birlesme.BirlesmeBaglami {
    return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } };
  }
  birlesmeOnizle({ evren, kaynak, hedef }: { evren: string; kaynak: string; hedef: string }) { return birlesme.onizle(this.evren(evren), kaynak, hedef); }
  birlestir({ evren, kaynak, hedef, secimler = {} }: { evren: string; kaynak: string; hedef: string; secimler?: Record<string, 'kaynak' | 'hedef'> }) {
    birlesme.birlestir(this.birlesmeBaglami(evren), kaynak, hedef, secimler && typeof secimler === 'object' ? secimler : {});
  }
  birlesmeyiGeriAl({ evren, kod }: { evren: string; kod: string }) { birlesme.geriAl(this.birlesmeBaglami(evren), kod); }
  /** Ters yönde birleştirme incelendi: önce uygulanan birleştirme kalır. */
  tersBirlesmeCoz({ evren, islem }: { evren: string; islem: string }) {
    const e = this.evren(evren);
    if (e.db.selectValue('SELECT 1 FROM ters_birlesmeler WHERE islem=?', [islem]) === undefined) throw new Error('Bu çatışma artık yok.');
    this.yaz(evren, [{ tur: 'catisma_coz', veri: { tur: 'ters_birlesme', islem } }]);
  }

  // ---------- Sağlık taraması (§9.4) ve inceleme kuyruğu (§9.3) ----------
  saglikTaramasi({ evren, bilgi = false }: { evren: string; bilgi?: boolean }) { return saglik.tarama(this.evren(evren), !!bilgi); }
  incelemeKarari({ evren, anahtar, durum, gerekce = '', istisna = null }: { evren: string; anahtar: string; durum: 'kabul' | 'ertelendi' | null; gerekce?: string; istisna?: 'tercih' | 'kapsam' | null }) {
    if (durum !== null && durum !== 'kabul' && durum !== 'ertelendi') throw new Error('Geçersiz karar.');
    if (String(anahtar).startsWith('denetim:')) {
      denetim.kararVer({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, String(anahtar), durum, gerekce, istisna);
      return;
    }
    saglik.kararVer({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, String(anahtar), durum, gerekce);
  }

  /** Kural tabanlı tutarlılık denetimleri (§9.1). */
  denetimler({ evren, paket = null }: { evren: string; paket?: string | null }) {
    const e = this.evren(evren);
    return denetim.denetimler(e, masaMod.paketEtkisi(e, paket));
  }

  // ---------- Çalışma masaları (§5.9) ve varsayım paketleri (§3.11) ----------
  private masaBaglami(evren: string): masaMod.MasaBaglami {
    const e = this.evren(evren);
    return { e, yaz: (g, k) => { this.yaz(evren, g, k); }, tarih: (kod) => this.olayTarihi(e, kod) };
  }
  masalar({ evren }: { evren: string }) { return masaMod.masalar(this.evren(evren)); }
  masa({ evren, kod }: { evren: string; kod: string }) { return masaMod.masa(this.masaBaglami(evren), kod); }
  masaOlustur({ evren, ad }: { evren: string; ad: string }) { return masaMod.masaOlustur(this.masaBaglami(evren), ad); }
  masaYaz({ evren, kod, alan, deger }: { evren: string; kod: string; alan: masaMod.MasaAlani; deger: string | null }) { masaMod.masaYaz(this.masaBaglami(evren), kod, alan, deger); }
  masaUyeleri({ evren, kod, ...islem }: { evren: string; kod: string; ekle?: { tur: 'kayit' | 'harita'; kod: string }; cikar?: { tur: 'kayit' | 'harita'; kod: string }; tasi?: { uye: { tur: 'kayit' | 'harita'; kod: string }; sira: number } }) {
    masaMod.masaUyeleri(this.masaBaglami(evren), kod, islem);
  }
  masaSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) { masaMod.masaSil(this.masaBaglami(evren), kod, !!geriYukle); }
  kayitMasalari({ evren, kod }: { evren: string; kod: string }) { return masaMod.kayitMasalari(this.evren(evren), kod); }
  paketler({ evren }: { evren: string }) { return masaMod.paketler(this.evren(evren)); }
  paket({ evren, kod }: { evren: string; kod: string }) { return masaMod.paket(this.evren(evren), kod); }
  paketOlustur({ evren, ad }: { evren: string; ad: string }) { return masaMod.paketOlustur(this.masaBaglami(evren), ad); }
  paketAlanYaz({ evren, kod, alan, deger }: { evren: string; kod: string; alan: 'ad' | 'aciklama'; deger: string }) { masaMod.paketYaz(this.masaBaglami(evren), kod, alan, deger); }
  varsayimEkle({ evren, paket, varsayim }: { evren: string; paket: string; varsayim: VarsayimGirdisi }) { return masaMod.varsayimEkle(this.masaBaglami(evren), paket, varsayim); }
  varsayimCikar({ evren, paket, kod }: { evren: string; paket: string; kod: string }) { masaMod.varsayimCikar(this.masaBaglami(evren), paket, kod); }
  /** Varsayımı evrene yazmak ayrı bir işlemdir; paket değişmez. */
  varsayimiEvreneYaz({ evren, paket, kod }: { evren: string; paket: string; kod: string }) {
    const x = masaMod.varsayimiEvreneYaz(this.masaBaglami(evren), paket, kod);
    if (x) this.kayitDegistir({ evren, kod: x.olay, alan: 'karar', deger: x.karar });
  }
  paketSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) { masaMod.paketSil(this.masaBaglami(evren), kod, !!geriYukle); }

  // ---------- Varsayılan değerler (§3.7) ----------
  private varsayilanBaglami(evren: string): varsayilanMod.VarsayilanBaglami {
    return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } };
  }
  kayitVarsayilanlari({ evren, kod }: { evren: string; kod: string }) { return varsayilanMod.kayitVarsayilanlari(this.evren(evren), kod); }
  alanBoslugu({ evren, kod, alan, tur }: { evren: string; kod: string; alan: string; tur: BoslukTuru | null }) { varsayilanMod.alanBoslugu(this.varsayilanBaglami(evren), kod, alan, tur); }
  varsayilanKarari({ evren, kod, alan, karar }: { evren: string; kod: string; alan: string; karar: VarsayilanKarari | null }) { varsayilanMod.varsayilanKarari(this.varsayilanBaglami(evren), kod, alan, karar); }
  // ---------- Süreçler ve makam (§3.10, §3.8) ----------
  private surecBaglami(evren: string): surec.SurecBaglami { return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }; }
  surecKurallari({ evren, sahip }: { evren: string; sahip?: string }) { return surec.surecKurallari(this.evren(evren), sahip); }
  surecKuraliOlustur({ evren, sahip, ad }: { evren: string; sahip: string; ad: string }) { return surec.surecKuraliOlustur(this.surecBaglami(evren), sahip, ad); }
  surecKuraliYaz({ evren, kod, tanim }: { evren: string; kod: string; tanim: { ad: string; kosullar: string; adimlar: SurecAdimi[] } }) { surec.surecKuraliYaz(this.surecBaglami(evren), kod, tanim); }
  surecKuraliSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) { surec.surecKuraliSil(this.surecBaglami(evren), kod, !!geriYukle); }
  olaySurecleri({ evren, olay }: { evren: string; olay: string }) { return surec.olaySurecleri(this.evren(evren), olay); }
  surecBagla({ evren, olay, kural, bagli }: { evren: string; olay: string; kural: string; bagli: boolean }) { surec.surecBagla(this.surecBaglami(evren), olay, kural, !!bagli); }
  surecAdimi({ evren, olay, kural, adim, durum }: { evren: string; olay: string; kural: string; adim: string; durum: AdimDurumu | null }) { surec.surecAdimi(this.surecBaglami(evren), olay, kural, adim, durum); }
  surecFiili({ evren, olay, kural }: { evren: string; olay: string; kural: string | null }) { surec.surecFiili(this.surecBaglami(evren), olay, kural); }
  makamYurutenleri({ evren, makam }: { evren: string; makam: string }) { const e = this.evren(evren); this.kayitVarMi(e, makam); return surec.makamYurutenleri(e, makam); }
  // ---------- Hukuk ve statü (§15-11) ----------
  private hukukBaglami(evren: string): hukuk.HukukBaglami { return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }; }
  hukukKurallari({ evren, sahip }: { evren: string; sahip?: string }) { return hukuk.hukukKurallari(this.evren(evren), sahip); }
  hukukKuraliOlustur({ evren, sahip, ad }: { evren: string; sahip: string; ad: string }) { return hukuk.hukukKuraliOlustur(this.hukukBaglami(evren), sahip, ad); }
  hukukKuraliYaz({ evren, kod, tanim }: { evren: string; kod: string; tanim: HukukTanimGirdisi }) { hukuk.hukukKuraliYaz(this.hukukBaglami(evren), kod, tanim); }
  formulDenetle({ evren, yazi }: { evren: string; yazi: string }) { return hukuk.formulDenetle(this.evren(evren), yazi); }
  hukukKuraliSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) { hukuk.hukukKuraliSil(this.hukukBaglami(evren), kod, !!geriYukle); }
  uygulananKurallar({ evren, kisi, yer, tarih = null }: { evren: string; kisi: string; yer: string; tarih?: string | null }) { return hukuk.uygulananKurallar(this.evren(evren), kisi, yer, tarih); }
  // Kural atölyesi (F16)
  kuralOrnekleri({ evren, kural }: { evren: string; kural: string }) { return atolye.kuralOrnekleri(this.evren(evren), kural); }
  kuralOrnegiYaz({ evren, kural, kod = null, tanim }: { evren: string; kural: string; kod?: string | null; tanim: KuralOrnegiTanimi }) { return atolye.kuralOrnegiYaz(this.hukukBaglami(evren), kural, kod, tanim); }
  kuralOrnegiSil({ evren, kod }: { evren: string; kod: string }) { atolye.kuralOrnegiSil(this.hukukBaglami(evren), kod); }
  hukukKuraliKopyala({ evren, kod, sahip = null }: { evren: string; kod: string; sahip?: string | null }) { return atolye.hukukKuraliKopyala(this.hukukBaglami(evren), kod, sahip); }
  // ---------- Başkasının bilgisine dair inanç (F05) ----------
  dairInanclar({ evren, iddia }: { evren: string; iddia: string }) { return dairInanc.dairInanclar(this.durumBaglami(evren), iddia); }
  dairInancYaz({ evren, iddia, kod = null, tanim }: { evren: string; iddia: string; kod?: string | null; tanim: DairInancTanimi }) { return dairInanc.dairInancYaz(this.durumBaglami(evren), iddia, kod, tanim); }
  dairInancSil({ evren, kod }: { evren: string; kod: string }) { dairInanc.dairInancSil(this.durumBaglami(evren), kod); }
  // ---------- Sahne içinde bağlam parçaları (F29) ----------
  private parcaBaglami(evren: string): parca.ParcaBaglami { return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }; }
  baglamParcalari({ evren, kayit }: { evren: string; kayit: string }) { return parca.parcalar(this.evren(evren), kayit); }
  baglamParcasiOlustur({ evren, kayit, alan, tanim }: { evren: string; kayit: string; alan: string; tanim: BaglamParcasiTanimi }) { return parca.parcaOlustur(this.parcaBaglami(evren), kayit, alan, tanim); }
  baglamParcasiYaz({ evren, kod, tanim }: { evren: string; kod: string; tanim: BaglamParcasiTanimi }) { parca.parcaYaz(this.parcaBaglami(evren), kod, tanim); }
  baglamParcasiSil({ evren, kod }: { evren: string; kod: string }) { parca.parcaSil(this.parcaBaglami(evren), kod); }

  private kullanimBaglami(evren: string): metinKul.KullanimBaglami {
    const e = this.evren(evren);
    return {
      e, yaz: (g, k) => { this.yaz(evren, g, k); },
      spans: (kayit, alan) => A.spans(this.belge(e, kayit, alan), ['t']) as Spans,
      metinGirdisi: (kayit, alan, spans) => {
        const d = this.belge(e, kayit, alan), simdiki = A.getHeads(d);
        const yeni = A.change(A.clone(d, { actor: this.aktor }), (x) => A.updateSpans(x, ['t'], bloklariOnar(spans as never) as never, spanAyari()));
        try {
          const basliklar = A.getHeads(yeni);
          if (JSON.stringify([...basliklar].sort()) === JSON.stringify([...simdiki].sort())) return null;
          return { tur: 'metin', veri: { kayit, alan, basliklar, temel: simdiki }, ikili: A.saveSince(yeni, simdiki) };
        } finally { A.free(yeni); }
      },
    };
  }
  // ---------- Sahneyi bölme ve birleştirme (K38) ----------
  private cerrahiBaglami(evren: string): cerrahi.CerrahiBaglami {
    const k = this.kullanimBaglami(evren);
    return {
      e: k.e, yaz: k.yaz, kayitGirdileri: (kod, v) => this.kayitGirdileri(kod, v),
      metin: (kayit) => { const d = this.belge(k.e, kayit, 'govde'); return { spans: A.spans(d, ['t']) as Spans, basliklar: A.getHeads(d) }; },
      metinGirdisi: (kayit, spans) => k.metinGirdisi(kayit, 'govde', spans),
    };
  }
  sahneBolOnizle({ evren, sahne, konum, temel }: { evren: string; sahne: string; konum: number; temel: Basliklar }) { return cerrahi.bolmeOnizle(this.cerrahiBaglami(evren), sahne, konum, temel); }
  sahneBol({ evren, sahne, konum, temel, ad, sonGozlemler }: { evren: string; sahne: string; konum: number; temel: Basliklar; ad?: string; sonGozlemler: 'kalsin' | 'gecsin' }) {
    if (sonGozlemler !== 'kalsin' && sonGozlemler !== 'gecsin') throw new Error('Sahne sonu gözlemlerinin nereye gideceğini seçin.');
    return cerrahi.bol(this.cerrahiBaglami(evren), sahne, konum, temel, { ad, sonGozlemler });
  }
  sonrakiSahne({ evren, sahne }: { evren: string; sahne: string }) { return cerrahi.sonrakiSahne(this.evren(evren), sahne); }
  sahneBirlestirOnizle({ evren, sahne }: { evren: string; sahne: string }) { return cerrahi.birlesmeOnizle(this.cerrahiBaglami(evren), sahne); }
  sahneBirlestir({ evren, sahne, ikinci, bitisik = false }: { evren: string; sahne: string; ikinci?: string; bitisik?: boolean }) {
    return cerrahi.birlestir(this.cerrahiBaglami(evren), sahne, { ikinci, bitisik: !!bitisik });
  }
  sahneBirlesmesiniGeriAl({ evren, geri }: { evren: string; geri: BirlesmeGeri }) { cerrahi.birlesmeyiGeriAl(this.cerrahiBaglami(evren), geri); }

  metinKullanimlari({ evren, hedef }: { evren: string; hedef: string }) { return metinKul.kullanimlar(this.kullanimBaglami(evren), hedef); }
  metinKullanildigiYerler({ evren, kaynak }: { evren: string; kaynak: string }) { return metinKul.kullanildigiYerler(this.kullanimBaglami(evren), kaynak); }
  metinKullanimOlustur({ evren, kaynak, hedef, alan, bicim }: { evren: string; kaynak: string; hedef: string; alan: string; bicim: KullanimBicimi }) {
    if (!METIN_ALANLARI.has(alan)) throw new Error('Bilinmeyen metin alanı.');
    return metinKul.olustur(this.kullanimBaglami(evren), kaynak, hedef, alan, bicim);
  }
  metinKullanimGuncelle({ evren, kod }: { evren: string; kod: string }) { metinKul.guncelle(this.kullanimBaglami(evren), kod); }
  metinKullanimTurev({ evren, kod }: { evren: string; kod: string }) { metinKul.turevYap(this.kullanimBaglami(evren), kod); }
  metinKullanimTasi({ evren, kod, hedef }: { evren: string; kod: string; hedef: string }) { metinKul.tasi(this.kullanimBaglami(evren), kod, hedef); }
  metinKullanimSil({ evren, kod }: { evren: string; kod: string }) { metinKul.sil(this.kullanimBaglami(evren), kod); }
  // ---------- Kişi, kimlik ve beden (F06) ----------
  private kimlikBaglami(evren: string): kimlik.KimlikBaglami {
    const e = this.evren(evren);
    return {
      e, yaz: (g, k) => { this.yaz(evren, g, k); },
      kayitGirdileri: (kod, ad, tur) => this.kayitGirdileri(kod, { ad: temizle(ad), tur, karar: 'kesin', ozet: '' }),
      tarih: (ifade) => tarihCoz(temizle(ifade, { bos: true }), zamanSetiOku(e.db)),
    };
  }
  kimlikBilgisi({ evren, kod }: { evren: string; kod: string }) { return kimlik.kimlikBilgisi(this.evren(evren), kod); }
  kimlikAyirmaAdaylari({ evren, kisi }: { evren: string; kisi: string }) { return kimlik.kimlikAyirmaAdaylari(this.evren(evren), kisi); }
  kimlikAyir({ evren, kisi, ad, iliskiler, baslangic = '', bitis = '' }: { evren: string; kisi: string; ad: string; iliskiler: string[]; baslangic?: string; bitis?: string }) {
    return kimlik.kimlikAyir(this.kimlikBaglami(evren), kisi, ad, iliskiler, baslangic, bitis);
  }
  kimlikBirlestirOnizle({ evren, kisi, diger }: { evren: string; kisi: string; diger: string }) { return kimlik.kimlikBirlestirOnizle(this.evren(evren), kisi, diger); }
  kimlikBirlestir({ evren, kisi, diger, baslangic = '', bitis = '' }: { evren: string; kisi: string; diger: string; baslangic?: string; bitis?: string }) {
    kimlik.kimlikBirlestir(this.kimlikBaglami(evren), kisi, diger, baslangic, bitis);
  }
  // ---------- Üretim, kesinti, besin ağı (§15-5, F10) ----------
  kosulMasasi({ evren, paket, ...g }: kosulMod.KosulGirdisi & { evren: string; paket?: string | null }) {
    const e = this.evren(evren);
    return kosulMod.kosulMasasi(e, g, masaMod.paketEtkisi(e, paket));
  }
  enKisaRota({ evren, nereden, nereye, kosul, kisi, paket, cikis }: { evren: string; nereden: string; nereye: string; kosul?: string | null; kisi?: string | null; paket?: string | null; cikis?: string | null }) {
    const e = this.evren(evren);
    const ifade = String(cikis ?? '').trim();
    const t = ifade ? tarihCoz(ifade, zamanSetiOku(e.db)) : null;
    if (ifade && !t?.eksen) throw new Error('Çıkış tarihi okunamadı.');
    return haber.enKisaRota(e, nereden, nereye, kosul || null, kisi || null, masaMod.paketEtkisi(e, paket), t);
  }
  rotaSartlari({ evren, rota }: { evren: string; rota: string }) { return gecis.sartlar(this.evren(evren), rota); }
  rotaSartlariYaz({ evren, rota, sartlar }: { evren: string; rota: string; sartlar: GecisSartiGirdisi[] }) {
    gecis.sartlarYaz({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, rota, sartlar);
  }
  kanal({ evren, kod }: { evren: string; kod: string }) { return haber.kanalOku(this.evren(evren), kod); }
  kanalYaz({ evren, kod, tanim }: { evren: string; kod: string; tanim: KanalTanimi }) { haber.kanalYaz(this.haberBaglami(evren), kod, tanim); }
  haberCikisi({ evren, kod }: { evren: string; kod: string }) { return haber.haberCikisiOku(this.evren(evren), kod); }
  haberCikisiYaz({ evren, kod, yer, tarih, kanallar }: { evren: string; kod: string; yer: string | null; tarih: string; kanallar: string[] }) {
    haber.haberCikisiYaz(this.haberBaglami(evren), kod, { yer, tarih, kanallar });
  }
  haberYayilimi({ evren, kod, paket }: { evren: string; kod: string; paket?: string | null }) {
    const e = this.evren(evren);
    return haber.haberYayilimi(e, kod, masaMod.paketEtkisi(e, paket));
  }
  private haberBaglami(evren: string): haber.HaberBaglami { return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }; }
  dil({ evren, kod }: { evren: string; kod: string }) { return dilMod.dilBilgisi(this.evren(evren), kod); }
  dilYaz({ evren, kod, tanim }: { evren: string; kod: string; tanim: DilTanimi }) { dilMod.dilYaz(this.dilBaglami(evren), kod, tanim); }
  alfabeYaz({ evren, dil, ...g }: { evren: string; dil: string; harf?: string; cizgiler?: [number, number][][]; kalinlik?: number }) { dilMod.alfabeYaz(this.dilBaglami(evren), dil, g); }
  sesDene({ evren, dil, bicim }: { evren: string; dil: string; bicim: string }) { return dilMod.sesDene(this.evren(evren), dil, bicim); }
  adTuret({ evren, dil, bicim, kayit }: { evren: string; dil: string; bicim: string; kayit?: string | null }) { return dilMod.adTuret(this.evren(evren), dil, bicim, kayit ?? null); }
  adUret({ evren, dil, kip, enAz, enCok, adet }: { evren: string; dil: string; kip: 'hece' | 'bicim'; enAz: number; enCok: number; adet: number }) {
    return dilMod.adUret(this.evren(evren), dil, kip, enAz, enCok, adet);
  }
  adBicimleri({ evren, kod }: { evren: string; kod: string }) { return dilMod.adBicimleriOku(this.evren(evren), kod); }
  dilAdlari({ evren, dil }: { evren: string; dil: string }) { return dilMod.dilAdlari(this.evren(evren), dil); }
  kokenAgaci({ evren, dil, bicim, kayit }: { evren: string; dil: string; bicim?: string | null; kayit?: string | null }) { return dilMod.kokenAgaci(this.evren(evren), dil, { bicim, kayit }); }
  adBicimiYaz({ evren, kod, dil, bicim, kaynakDil, kaynakBicim }: { evren: string; kod: string; dil: string; bicim: string | null; kaynakDil?: string | null; kaynakBicim?: string | null }) {
    dilMod.adBicimiYaz(this.dilBaglami(evren), kod, dil, bicim, kaynakDil ?? null, kaynakBicim ?? null);
  }
  kisiDilleri({ evren, kod }: { evren: string; kod: string }) { return dilMod.kisiDilleri(this.evren(evren), kod); }
  dilYeterliligiYaz({ evren, iliski, deger }: { evren: string; iliski: string; deger: DilYeterliligi | null }) { dilMod.dilYeterliligiYaz(this.dilBaglami(evren), iliski, deger); }
  private dilBaglami(evren: string): dilMod.DilBaglami { return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }; }
  teknoloji({ evren, kod }: { evren: string; kod: string }) { return tekMod.teknolojiOku(this.evren(evren), kod); }
  teknolojiYaz({ evren, kod, tanim }: { evren: string; kod: string; tanim: Parameters<typeof tekMod.teknolojiYaz>[2] }) { tekMod.teknolojiYaz(this.tekBaglami(evren), kod, tanim); }
  teknolojiDurumu({ evren, yer, tarih }: { evren: string; yer: string; tarih: string }) { return tekMod.teknolojiDurumu(this.evren(evren), yer, tarih); }
  motif({ evren, kod }: { evren: string; kod: string }) { return tekMod.motifBilgisi(this.evren(evren), kod); }
  motifYorumlariYaz({ evren, kod, yorumlar }: { evren: string; kod: string; yorumlar: Parameters<typeof tekMod.motifYorumlariYaz>[2] }) { tekMod.motifYorumlariYaz(this.tekBaglami(evren), kod, yorumlar); }
  private tekBaglami(evren: string): tekMod.TeknolojiBaglami { return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }; }
  kalitimOzellikleri({ evren }: { evren: string }) { return soyMod.kalitimOzellikleri(this.evren(evren)); }
  kalitimOzelligiYaz({ evren, kod, tanim }: { evren: string; kod: string | null; tanim: Omit<KalitimOzelligi, 'kod'> | null }) { return soyMod.kalitimOzelligiYaz(this.soyBaglami(evren), kod, tanim); }
  kalitim({ evren, kod }: { evren: string; kod: string }) { return soyMod.kalitim(this.evren(evren), kod); }
  kalitimDegeriYaz({ evren, kod, ozellik, deger }: { evren: string; kod: string; ozellik: string; deger: KalitimDegeri | null }) { soyMod.kalitimDegeriYaz(this.soyBaglami(evren), kod, ozellik, deger); }
  veraset({ evren, kod }: { evren: string; kod: string }) { this.kayitVarMi(this.evren(evren), kod); return soyMod.verasetOku(this.evren(evren), kod); }
  verasetYaz({ evren, kod, kural }: { evren: string; kod: string; kural: VerasetKurali | null }) { soyMod.verasetYaz(this.soyBaglami(evren), kod, kural); }
  tahtSirasi({ evren, kod, tarih }: { evren: string; kod: string; tarih: string }) { return soyMod.tahtSirasi(this.evren(evren), kod, tarih); }
  private soyBaglami(evren: string): soyMod.SoyBaglami { return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }; }
  kurguMontaji({ evren, eser }: { evren: string; eser: string }) { return montaj.kurguMontaji(this.evren(evren), eser); }
  kitapSonuAciklar({ evren, eser, yol = null }: { evren: string; eser: string; yol?: string | null }) { return montaj.kitapSonuAciklar(this.evren(evren), eser, yol); }
  /** Kitap sonunda durum (K39, öneri 6): eserin okuma sırasındaki son sahnesinin evren tarihinde kayıtlı olanlar.
   *  Yalnız girilmiş veriye bakılır (durumlar, sahiplik bağları, süreklilik defteri); metinden çıkarım yapılmaz. */
  kitapSonuDurumu({ evren, eser }: { evren: string; eser: string }): KitapSonuDurumu {
    const e = this.evren(evren);
    this.kayitVarMi(e, eser);
    if (e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=?', [eser]) !== 'eser') throw new Error('Bu bir eser kaydı değil.');
    const sahneler = montaj.sira(e, eser);
    const son = sahneler.at(-1);
    const bos: KitapSonuDurumu = { sonSahne: null, tarih: null, karakterler: [], esyalar: [], izler: [] };
    if (!son) return bos;
    const an = this.olayTarihi(e, son.kod);
    const kisa = (kod: string): KisaKayit | null => {
      const r = e.db.selectObject('SELECT kod, ad, tur FROM kayitlar WHERE kod=? AND silindi IS NULL', [kod]);
      return r ? { kod: r.kod as string, ad: r.ad as string, tur: r.tur as string } : null;
    };
    const sahneNo = new Map(sahneler.map((s, i) => [s.kod, i]));
    const yer = sahneler.map(() => '?').join(',');
    const kodlar = sahneler.map((s) => s.kod);
    // Kimin hangi sahnelerde göründüğü; bakış açısı ve odak önce, sonra görünme sayısına göre.
    const gorunme = new Map<string, { sahneler: Set<number>; odak: boolean }>();
    for (const r of e.db.selectObjects(`SELECT i.a, i.b, i.tur FROM iliskiler i JOIN kayitlar k ON k.kod=i.a
        WHERE i.tur IN ('sahnede','bakis','odak','anlatici') AND i.b IN (${yer}) AND i.silindi IS NULL AND k.silindi IS NULL`, kodlar)) {
      const v = gorunme.get(r.a as string) ?? { sahneler: new Set<number>(), odak: false };
      v.sahneler.add(sahneNo.get(r.b as string)!);
      if (r.tur === 'bakis' || r.tur === 'odak') v.odak = true;
      gorunme.set(r.a as string, v);
    }
    for (const r of e.db.selectObjects(`SELECT DISTINCT kaynak, hedef FROM baglantilar WHERE kaynak IN (${yer})`, kodlar)) {
      const v = gorunme.get(r.hedef as string) ?? { sahneler: new Set<number>(), odak: false };
      v.sahneler.add(sahneNo.get(r.kaynak as string)!);
      gorunme.set(r.hedef as string, v);
    }
    const db = this.durumBaglami(evren);
    const gecerliDurumlar = (kod: string) => (an ? durum.durumlar(db, kod, an).filter((d) => d.gecerli && d.gecerli !== 'hayir') : []);
    const sonGorulen = (n: Set<number>) => { const i = Math.max(...n); return { sahne: { kod: sahneler[i].kod, ad: sahneler[i].ad, tur: 'sahne' }, sira: i + 1 }; };
    const karakterler: KitapSonuDurumu['karakterler'] = [];
    const esyalar: KitapSonuDurumu['esyalar'] = [];
    const sirali = [...gorunme.entries()].sort((x, y) => Number(y[1].odak) - Number(x[1].odak) || y[1].sahneler.size - x[1].sahneler.size);
    for (const [kod, v] of sirali) {
      const k = kisa(kod);
      if (!k) continue;
      if (k.tur === 'karakter' && karakterler.length < 8) {
        const g = sonGorulen(v.sahneler);
        const yerKod = this.sahneIliskileri(e, g.sahne.kod, 'sahne_yeri')[0];
        karakterler.push({ ...k, ...g, yer: yerKod ? { kod: yerKod.kod, ad: yerKod.ad, tur: yerKod.tur } : null, durumlar: gecerliDurumlar(kod) });
      } else if (k.tur === 'esya' && esyalar.length < 12) {
        const sahipler = e.db.selectObjects(`SELECT i.a, i.baslangic, i.bitis FROM iliskiler i JOIN kayitlar k ON k.kod=i.a WHERE i.tur='sahip' AND i.b=? AND i.silindi IS NULL AND k.silindi IS NULL`, [kod])
          .filter((r) => !an || gecerlilik('aralik', r.baslangic ? JSON.parse(r.baslangic as string) : 'acik', r.bitis ? JSON.parse(r.bitis as string) : 'acik', an) !== 'hayir')
          .map((r) => kisa(r.a as string)).filter((x): x is KisaKayit => !!x);
        esyalar.push({ ...k, ...sonGorulen(v.sahneler), sahipler, durumlar: gecerliDurumlar(kod) });
      }
    }
    // Süreklilik defteri: bu kitapta verisi olan her ayrıntının, verisi olan son sahnesindeki son hâli.
    const b = this.sureklilikBaglami(evren);
    const izler: KitapSonuDurumu['izler'] = [];
    const izSahneleri = new Map<string, number>();
    const anlatilan = e.db.selectObjects(`SELECT a, b FROM iliskiler WHERE tur='anlatir' AND a IN (${yer}) AND silindi IS NULL`, kodlar);
    const olaySahnesi = new Map(anlatilan.map((r) => [r.b as string, sahneNo.get(r.a as string)!]));
    const isle = (iz: string, n: number) => { if ((izSahneleri.get(iz) ?? -1) < n) izSahneleri.set(iz, n); };
    for (const r of e.db.selectObjects(`SELECT DISTINCT iz, sahne FROM iz_gozlemleri WHERE sahne IN (${yer})`, kodlar)) isle(r.iz as string, sahneNo.get(r.sahne as string)!);
    if (olaySahnesi.size) for (const r of e.db.selectObjects(`SELECT DISTINCT iz, olay FROM degisimler WHERE iz IS NOT NULL AND silindi IS NULL AND olay IN (${[...olaySahnesi.keys()].map(() => '?').join(',')})`, [...olaySahnesi.keys()])) isle(r.iz as string, olaySahnesi.get(r.olay as string)!);
    for (const [iz, n] of izSahneleri) {
      const s = sahneler[n];
      const x = sureklilik.sahneSurekliligi(b, s.kod, [iz]).izler.find((y) => y.iz.kod === iz);
      if (!x) continue;
      const deger = x.son.gozlenen ?? x.son.hesaplanan ?? x.bas.gozlenen ?? x.bas.beklenen;
      if (deger === null) continue;
      izler.push({ iz: x.iz, deger, sahne: { kod: s.kod, ad: s.ad, tur: 'sahne' }, sira: n + 1, sondaMi: n === sahneler.length - 1 });
    }
    izler.sort((x, y) => turkceKarsilastir(x.iz.konu.ad, y.iz.konu.ad) || turkceKarsilastir(x.iz.ad, y.iz.ad));
    return { sonSahne: { kod: son.kod, ad: son.ad, tur: 'sahne' }, tarih: an, karakterler, esyalar, izler };
  }
  sahneNiyetleri({ evren, sahne }: { evren: string; sahne: string }) { this.kayitVarMi(this.evren(evren), sahne); return montaj.niyetlerOku(this.evren(evren), sahne); }
  sahneNiyetleriYaz({ evren, sahne, niyetler }: { evren: string; sahne: string; niyetler: SahneNiyeti[] }) { montaj.sahneNiyetleriYaz({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, sahne, niyetler); }
  montajHedefiYaz({ evren, eser, iddia, hedef }: { evren: string; eser: string; iddia: string; hedef: MontajHedefi | null }) { montaj.montajHedefiYaz({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, eser, iddia, hedef); }
  olayOrgusu({ evren, kapsam }: { evren: string; kapsam: string }) { return montaj.olayOrgusu(this.evren(evren), kapsam); }
  seriPlani({ evren, seri }: { evren: string; seri: string }) { return seriPlan.seriPlani(this.evren(evren), seri); }
  olasiFinalEkle({ evren, seri, ad }: { evren: string; seri: string; ad: string }) { return seriPlan.olasiFinalEkle(this.anlatiBaglami(evren), seri, temizle(ad)); }
  olasiFinalBagla({ evren, seri, olay }: { evren: string; seri: string; olay: string }) { seriPlan.olasiFinalBagla(this.anlatiBaglami(evren), seri, olay); }
  okumaYollariYaz({ evren, seri, yollar }: { evren: string; seri: string; yollar: { kod?: string | null; ad: string; eserler: string[] }[] }) {
    if (!Array.isArray(yollar) || yollar.length > 20) throw new Error('Geçersiz okuma yolları.');
    seriPlan.okumaYollariYaz(this.anlatiBaglami(evren), seri, yollar);
  }
  montajTasi({ evren, sahne, yon }: { evren: string; sahne: string; yon: -1 | 1 }) {
    this.kayitVarMi(this.evren(evren), sahne);
    if (yon !== -1 && yon !== 1) throw new Error('Geçersiz yön.');
    return montaj.montajTasi(this.anlatiBaglami(evren), sahne, yon);
  }
  gundelikKartlari({ evren, yer }: { evren: string; yer: string }) { return gundelik.gundelikKartlari(this.evren(evren), yer); }
  gundelikYaz({ evren, yer, kartlar }: { evren: string; yer: string; kartlar: Parameters<typeof gundelik.gundelikYaz>[2] }) {
    gundelik.gundelikYaz({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, yer, kartlar);
  }
  siradanGun({ evren, yer, donem, statu }: { evren: string; yer: string; donem?: string | null; statu?: string | null }) { return gundelik.siradanGun(this.evren(evren), yer, donem ?? null, statu ?? null); }
  /** F23: aynı kayıt farklı kaynak, evren tarihi ve bilen bağlamlarında yan yana. Kaynak: null (güncel), "surum:<kod>" ya da "dal:<kod>". */
  baglamKarsilastir({ evren, kayit, baglamlar }: { evren: string; kayit: string; baglamlar: BaglamSecimi[] }) {
    const ana = this.anaEvren(evren);
    const k = kodGecerliMi(kayit) ? yonlendir(ana.db, kayit) : '';
    this.kayitVarMi(ana, k);
    if (!Array.isArray(baglamlar)) throw new Error('Bağlamlar okunamadı.');
    const sutunlar = baglamlar.map((g) => {
      let kod = evren, kaynakAdi = 'Güncel', kaynakAnahtari = '';
      const kaynak = g?.kaynak ?? null;
      if (kaynak) {
        const [tur, x] = String(kaynak).split(':');
        if (tur === 'surum') { const r = this.surumBul(ana, x); if (r.silindi) throw new Error('Sürüm bulunamadı.'); kod = x; kaynakAdi = `Sürüm: ${r.ad}`; }
        else if (tur === 'dal') { const r = this.dalBul(ana, x); if (r.silindi) throw new Error('Deneme kopyası bulunamadı.'); kod = x; kaynakAdi = `Deneme: ${r.ad}`; }
        else throw new Error('Kaynak okunamadı.');
        kaynakAnahtari = kaynak;
      }
      const e = this.evren(kod);
      const tarih = String(g?.tarih ?? '').trim().slice(0, 120) || null;
      if (tarih && !tarihCoz(tarih, zamanSetiOku(e.db))?.eksen) throw new Error(`Tarih okunamadı: “${tarih}”.`);
      let bilen: KisaKayit | null = null;
      if (g?.bilen) {
        const bk = kodGecerliMi(g.bilen) ? yonlendir(ana.db, g.bilen) : '';
        const r = bk ? ana.db.selectObject('SELECT kod, ad, tur FROM kayitlar WHERE kod=? AND silindi IS NULL', [bk]) : undefined;
        if (!r) throw new Error('Bilen kayıt bulunamadı.');
        bilen = { kod: r.kod as string, ad: r.ad as string, tur: r.tur as string };
      }
      const b = this.durumBaglami(kod);
      return { kaynakAnahtari, kaynakAdi, tarih, bilen, e, b, durumOku: (x: string, an: EvrenTarihi | null) => durum.durumlar(b, x, an ?? undefined) };
    });
    return baglamMod.karsilastir(k, sutunlar);
  }
  karsilastirmaliOkuma({ evren, sutunlar }: { evren: string; sutunlar: { kayit: string; tarih: string | null }[] }) {
    return gundelik.karsilastirmaliOkuma(this.evren(evren), sutunlar, (kod, an) => durum.durumlar(this.durumBaglami(evren), kod, an ?? undefined));
  }
  gokyuzuTanimi({ evren }: { evren: string }) { return gokyuzu.tanimOku(this.evren(evren)); }
  gokyuzuYaz({ evren, tanim }: { evren: string; tanim: GokyuzuTanimi }) {
    const e = this.evren(evren);
    const deger = gokyuzu.tanimDogrula(tanim, zamanSetiOku(e.db));
    for (const k of gokyuzu.ilgiliKayitlar(deger)) {
      this.kayitVarMi(e, k);
      const tur = e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=? AND silindi IS NULL', [k]);
      if (!['mekan', 'sehir'].includes(String(tur))) throw new Error('Gelgit için bir kıyı yeri seçin.');
    }
    this.yaz(evren, [{ tur: 'gokyuzu_yaz', veri: { tanim: deger } }], gokyuzu.ilgiliKayitlar(deger));
  }
  gokyuzuHesapla({ evren, tarih }: { evren: string; tarih: string }) {
    const e = this.evren(evren);
    return gokyuzu.hesapla(gokyuzu.hesapTanimi(e), zamanSetiOku(e.db), tarih);
  }
  /** Ay görünümündeki uydu evreleri; çelişen seçim varken hesaplanmaz, sessizce boş da dönmez. */
  gokyuzuAyi({ evren, yil, ay }: { evren: string; yil: number; ay: number }) {
    const e = this.evren(evren), t = gokyuzu.tanimOku(e);
    return gokyuzu.ayTakvimi(t ? gokyuzu.hesapTanimi(e) : null, zamanSetiOku(e.db), yil, ay);
  }
  gokyuzuCakismaAra({ evren, baslangic, bitis, kosullar, mevsim }: { evren: string; baslangic: string; bitis: string; kosullar: GokyuzuKosulu[]; mevsim?: string | null }) {
    const e = this.evren(evren);
    return gokyuzu.cakismaAra(gokyuzu.hesapTanimi(e), zamanSetiOku(e.db), baslangic, bitis, kosullar, mevsim);
  }
  sozlukler({ evren, cop }: { evren: string; cop?: boolean }) { return sozluk.sozlukler(this.evren(evren), cop); }
  sozlukYaz({ evren, kod, tanim }: { evren: string; kod?: string | null; tanim: SozlukTanimi }) {
    return sozluk.sozlukYaz({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod ?? null, tanim);
  }
  sozlukSil({ evren, kod }: { evren: string; kod: string }) { sozluk.sozlukKaldir({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod, false); }
  sozlukGeriYukle({ evren, kod }: { evren: string; kod: string }) { sozluk.sozlukKaldir({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod, true); }
  sozlukDenetle({ evren }: { evren: string }) { return sozluk.sozlukDenetle(this.evren(evren)); }
  sozlukIsareti({ evren, sozluk: kod, anahtar, bilerek }: { evren: string; sozluk: string; anahtar: string; bilerek: boolean }) {
    sozluk.sozlukIsareti({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod, anahtar, bilerek);
  }
  iddiaDosyasi({ evren, iddia }: { evren: string; iddia: string }) { return anlatim.iddiaDosyasi(this.evren(evren), iddia); }
  anlatimYaz({ evren, kod, tanim }: { evren: string; kod?: string | null; tanim: AnlatimTanimi }) {
    return anlatim.anlatimYaz({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod ?? null, tanim);
  }
  anlatimSil({ evren, kod }: { evren: string; kod: string }) { anlatim.anlatimKaldir({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod, false); }
  anlatimGeriYukle({ evren, kod }: { evren: string; kod: string }) { anlatim.anlatimKaldir({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod, true); }
  delilGecmisi({ evren, kod }: { evren: string; kod: string }) { return delil.delilGecmisi(this.evren(evren), kod); }
  delilYaz({ evren, kod, tanim }: { evren: string; kod: string; tanim: DelilTanimi }) {
    delil.delilYaz({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod, tanim);
  }
  kullanimMasasi({ evren, kod }: { evren: string; kod: string }) { return kullanim.kullanimMasasi(this.evren(evren), kod); }
  kullanimMasasiYaz({ evren, kod, tanim }: { evren: string; kod: string; tanim: KullanimMasasiTanimi }) {
    kullanim.kullanimMasasiYaz({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod, tanim);
  }
  kesifSorusu({ evren, sablon, iddia }: { evren: string; sablon: KesifSablonu; iddia?: string | null }) {
    if (sablon === 'celisen_haklar') return kesif.celisenHaklar(this.durumBaglami(evren));
    if (sablon !== 'farkli_inananlar') throw new Error('Bilinmeyen soru şablonu.');
    if (typeof iddia !== 'string' || !iddia) throw new Error('Bir soru seçin.');
    return kesif.farkliInananlar(this.evren(evren), iddia);
  }
  /** Keşif adayını yazarın isteğiyle bir sahne fikrine ya da açık meseleye dönüştürür (tek işlem grubu). */
  kesifAdayiKaydet({ evren, bicim, ad, aciklama, kisiler, yer, konu = null }: { evren: string; bicim: 'sahne' | 'mesele'; ad: string; aciklama: string; kisiler: string[]; yer: string | null; konu?: string | null }) {
    const e = this.evren(evren);
    if (bicim !== 'sahne' && bicim !== 'mesele') throw new Error('Geçersiz biçim.');
    const temizAd = temizle(ad);
    if (!Array.isArray(kisiler) || !kisiler.length || kisiler.length > 10) throw new Error('Adaydaki kişiler okunamadı.');
    for (const k of [...kisiler, ...(yer ? [yer] : []), ...(konu ? [konu] : [])]) this.kayitVarMi(e, k);
    const kod = yeniKod();
    const girdiler: IslemGirdisi[] = [...this.kayitGirdileri(kod, { ad: temizAd, tur: bicim === 'sahne' ? 'sahne' : 'acik_mesele', karar: bicim === 'sahne' ? 'fikir' : 'kesin', ozet: temizle(aciklama, { bos: true, uzunluk: 500 }) })];
    const kisiKodlari = [...new Set(kisiler.map((k) => yonlendir(e.db, k)))];
    if (bicim === 'sahne') {
      for (const k of kisiKodlari) girdiler.push({ tur: 'iliski_ekle', veri: { kod: yeniKod(), tur: 'sahnede', a: k, b: kod, rol: 'bulunuyor', karar: 'fikir' } });
      if (yer) girdiler.push({ tur: 'iliski_ekle', veri: { kod: yeniKod(), tur: 'sahne_yeri', a: kod, b: yonlendir(e.db, yer), karar: 'fikir' } });
    } else {
      girdiler.push({ tur: 'kayit_alan', veri: { kod, alan: 'durum', ad: 'Durum', deger: 'dusunulecek', onceki: null } });
      const konular = [...new Set([...kisiKodlari, ...(yer ? [yonlendir(e.db, yer)] : []), ...(konu ? [yonlendir(e.db, konu)] : [])])];
      for (const k of konular) girdiler.push({ tur: 'iliski_ekle', veri: { kod: yeniKod(), tur: 'mesele_konusu', a: kod, b: k, karar: 'kesin' } });
    }
    this.yaz(evren, girdiler, [kod, ...kisiKodlari, ...(yer ? [yer] : []), ...(konu ? [konu] : [])]);
    return { kod };
  }
  sorulabilirHesaplar({ evren, kod }: { evren: string; kod: string }) {
    const e = this.evren(evren); this.kayitVarMi(e, kod);
    const tur = e.db.selectValue('SELECT tur FROM kayitlar WHERE kod=?', [yonlendir(e.db, kod)]) as string;
    return sonraki.hesaplar(tur).map((hesap) => ({ hesap, ad: sonraki.HESAP_ADLARI[hesap] }));
  }
  sonrakiSoru({ evren, kod, hesap, nereden = null, tarih = null }: { evren: string; kod: string; hesap: sonraki.Hesap; nereden?: string | null; tarih?: string | null }) {
    const e = this.evren(evren); this.kayitVarMi(e, kod);
    return sonraki.sonrakiSoru(e, {
      olayTarihi: (k) => this.olayTarihi(e, k),
      sahneYeri: (k) => { const m = this.sahneIliskileri(e, k, 'sahne_yeri')[0]; return m ? { kod: m.kod, ad: m.ad, tur: m.tur } : null; },
      katilimcilar: (k) => this.sahneBaglami({ evren, sahne: k }).katilimcilar,
    }, hesap, kod, { nereden, tarih });
  }
  yerlesim({ evren, sahne }: { evren: string; sahne: string }): YerlesimOkumasi {
    const e = this.evren(evren), s = yonlendir(e.db, sahne);
    return { yerlesim: yerlesim.oku(e, s), katilimcilar: this.sahneBaglami({ evren, sahne: s }).katilimcilar.filter((k) => k.tur === 'karakter'),
      catismali: this.catismalar({ evren, kod: s }).some((c) => c.tur === 'alan' && c.alan === 'yerlesim') };
  }
  yerlesimPlanlari({ evren }: { evren: string }) { return yerlesim.planlar(this.evren(evren)); }
  yerlesimYaz({ evren, sahne, ...y }: { evren: string; sahne: string } & SahneYerlesimi) {
    const e = this.evren(evren), s = yonlendir(e.db, sahne);
    const v = yerlesim.dogrula(e, s, y, this.sahneBaglami({ evren, sahne: s }).katilimcilar.map((k) => k.kod));
    const ek = yerlesim.ekiAyir(v);
    this.yaz(evren, [{ tur: 'yerlesim_yaz', veri: { sahne: s, plan: v.plan, ogeler: v.ogeler, ...(ek ? { ek } : {}) } }], [s]);
  }
  yogunluk({ evren, ...s }: { evren: string } & YogunlukIstegi) {
    return yogunluk.oku(this.evren(evren), s, () => this.zamanCizelgesi({ evren }), (kod) => this.harita({ evren, kod }));
  }
  private sozlesmeBaglami(evren: string) { return { e: this.evren(evren), yaz: (g: IslemGirdisi[], k: string[]) => { this.yaz(evren, g, k); } }; }
  sozlesmeMaddeleri({ evren, cop }: { evren: string; cop?: boolean }) { return sozlesme.sozlesmeMaddeleri(this.evren(evren), cop); }
  sozlesmeMaddeYaz({ evren, kod, tanim }: { evren: string; kod?: string | null; tanim: SozlesmeTanimi }) { return sozlesme.sozlesmeMaddeYaz(this.sozlesmeBaglami(evren), kod ?? null, tanim); }
  sozlesmeMaddeSil({ evren, kod }: { evren: string; kod: string }) { sozlesme.sozlesmeMaddeKaldir(this.sozlesmeBaglami(evren), kod, false); }
  sozlesmeMaddeGeriYukle({ evren, kod }: { evren: string; kod: string }) { sozlesme.sozlesmeMaddeKaldir(this.sozlesmeBaglami(evren), kod, true); }
  sozlesmeDisaridaYaz({ evren, madde, eser, disarida }: { evren: string; madde: string; eser: string; disarida: boolean }) { sozlesme.sozlesmeDisaridaYaz(this.sozlesmeBaglami(evren), madde, eser, disarida); }
  eserSozlesmesi({ evren, eser }: { evren: string; eser: string }) { return sozlesme.eserSozlesmesi(this.evren(evren), eser); }
  sozlesmeHatirlatmalari({ evren, kayit }: { evren: string; kayit: string }) { return sozlesme.sozlesmeHatirlatmalari(this.evren(evren), kayit); }
  haklar({ evren, kayit, tarih, cop }: { evren: string; kayit: string; tarih?: string | null; cop?: boolean }) { return haklar.haklar(this.durumBaglami(evren), kayit, tarih ?? null, cop); }
  hakEkle({ evren, hak }: { evren: string; hak: HakGirdisi }) { return haklar.hakEkle(this.durumBaglami(evren), hak); }
  hakDegistir({ evren, kod, hak }: { evren: string; kod: string; hak: HakGirdisi }) { haklar.hakDegistir(this.durumBaglami(evren), kod, hak); }
  hakSil({ evren, kod }: { evren: string; kod: string }) { haklar.hakSil(this.durumBaglami(evren), kod); }
  hakGeriYukle({ evren, kod }: { evren: string; kod: string }) { haklar.hakSil(this.durumBaglami(evren), kod, true); }
  hakTanimaYaz({ evren, hak, kod, otorite, durum }: { evren: string; hak: string; kod?: string | null; otorite: string; durum: HakTanimaDurumu }) { return haklar.hakTanimaYaz(this.durumBaglami(evren), hak, kod ?? null, otorite, durum); }
  bakimTanimYaz({ evren, kod, tanim }: { evren: string; kod?: string | null; tanim: BakimTanimi }) {
    return bakim.bakimTanimYaz({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod ?? null, tanim);
  }
  bakimTanimSil({ evren, kod }: { evren: string; kod: string }) {
    bakim.bakimTanimKaldir({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod, false);
  }
  bakimTanimGeriYukle({ evren, kod }: { evren: string; kod: string }) {
    bakim.bakimTanimKaldir({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod, true);
  }
  bakimKaydiYaz({ evren, kod, kayit, tanim }: { evren: string; kod?: string | null; kayit?: BakimKaydiTanimi; tanim?: BakimKaydiTanimi }) {
    return bakim.bakimKaydiYaz({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod ?? null, (kayit ?? tanim)!);
  }
  bakimKaydiSil({ evren, kod }: { evren: string; kod: string }) {
    bakim.bakimKaydiKaldir({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod, false);
  }
  bakimKaydiGeriYukle({ evren, kod }: { evren: string; kod: string }) {
    bakim.bakimKaydiKaldir({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod, true);
  }
  bakimOku({ evren, kayit, kod, cop }: { evren: string; kayit?: string; kod?: string; cop?: boolean }) {
    return bakim.bakimOku(this.evren(evren), (kayit ?? kod)!, cop);
  }
  bakimDurumu({ evren, kayit, kod, tarih }: { evren: string; kayit?: string; kod?: string; tarih?: string | null }) {
    return bakim.bakimDurumu(this.evren(evren), (kayit ?? kod)!, tarih ?? null);
  }
  bakimUzmanligi({ evren, kayit, kod }: { evren: string; kayit?: string; kod?: string }) {
    return bakim.bakimUzmanligi(this.evren(evren), (kayit ?? kod)!);
  }
  // ---------- Adlandırılmış evren sürümleri (§9.7) ----------
  private anaEvren(evren: string) {
    const e = this.evren(evren);
    if (this.bagli.has(evren)) throw new Error('Sürümler ana evrende adlandırılır.');
    return e;
  }
  private surumBul(e: EvrenVt, kod: string) {
    const r = kodGecerliMi(kod) ? e.db.selectObject('SELECT * FROM evren_surumleri WHERE kod=?', [kod]) : undefined;
    if (!r) throw new Error('Sürüm bulunamadı.');
    return r;
  }
  surumler({ evren }: { evren: string }) {
    return this.anaEvren(evren).db.selectObjects('SELECT * FROM evren_surumleri WHERE silindi IS NULL ORDER BY olusturma DESC')
      .map((r) => ({ kod: r.kod as string, ad: r.ad as string, aciklama: r.aciklama as string, olusturma: Number(r.olusturma), islemSayisi: Number(r.islem_sayisi) }));
  }
  surumOlustur({ evren, ad, aciklama = '' }: { evren: string; ad: string; aciklama?: string }) {
    this.anaEvren(evren);
    const kod = yeniKod();
    this.yaz(evren, [{ tur: 'surum_olustur', veri: { kod, ad: temizle(ad, { uzunluk: 120 }), aciklama: temizle(aciklama, { bos: true, uzunluk: 1000 }) } }]);
    return { kod };
  }
  surumYaz({ evren, kod, alan, deger }: { evren: string; kod: string; alan: 'ad' | 'aciklama'; deger: string }) {
    const r = this.surumBul(this.anaEvren(evren), kod);
    if (alan !== 'ad' && alan !== 'aciklama') throw new Error('Geçersiz alan.');
    const d = temizle(deger, { bos: alan === 'aciklama', uzunluk: alan === 'ad' ? 120 : 1000 });
    if (d === r[alan]) return;
    this.yaz(evren, [{ tur: 'surum_yaz', veri: { kod, alan, deger: d, surumAd: r.ad } }]);
  }
  surumSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) {
    const r = this.surumBul(this.anaEvren(evren), kod);
    if (!!r.silindi !== !!geriYukle) return;
    this.yaz(evren, [{ tur: geriYukle ? 'surum_geri_yukle' : 'surum_sil', veri: { kod, surumAd: r.ad } }]);
  }
  /** Sürümden bugüne ne değişti. */
  surumFarki({ evren, surum }: { evren: string; surum: string }) {
    const e = this.anaEvren(evren);
    this.surumBul(e, surum);
    return fark.evrenFarki(this.evren(surum), e);
  }

  // ---------- Okunabilir dışa aktarma (§10.11) ----------
  private dosyaKoku(ad: string) { return katla(ad).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'evren'; }
  /** Bütün evren, bağlantıları korunmuş Markdown klasörü olarak (zip). */
  async markdownDisaAktar({ evren }: { evren: string }) {
    const e = this.evren(evren);
    const ad = this.evrenBilgisi({ evren }).ad;
    const r = await cikti.markdownDosyalari(e, ad, (g) => (this.medya ? this.medya.oku(g) : Promise.resolve(null)));
    const veri = await zipYaz(r.dosyalar);
    return { dosyaAdi: `${this.dosyaKoku(ad)}-markdown-${gunYaz(Date.now())}.zip`, veri, kayitSayisi: r.kayitSayisi, eksikGorsel: r.eksikGorsel };
  }
  private eserKontrol(e: EvrenVt, eser: string) {
    if (e.db.selectValue("SELECT 1 FROM kayitlar WHERE kod=? AND tur='eser' AND silindi IS NULL", [eser]) === undefined) throw new Error('Eser bulunamadı.');
  }
  /** `sahneler` verilirse çıktıya yalnız onlar girer; boş liste "hiçbiri" demektir (§10.11). */
  private ciktiSecimi(sahneler?: string[]): ReadonlySet<string> | undefined {
    if (!sahneler) return undefined;
    if (!sahneler.length) throw new Error('Çıktıya girecek sahne seçilmedi.');
    return new Set(sahneler);
  }
  /** Kitabın görseli: PNG ve JPEG olduğu gibi, öbürleri JPEG'e çevrilir; bu cihazda yoksa ya da çevrilemezse null. */
  private async kitapGorseli(e: EvrenVt, ad: string | null): Promise<KitapGorseli | null> {
    if (!ad || !this.medya) return null;
    const r = e.db.selectObject('SELECT tur, en, boy FROM medya WHERE ad=?', [ad]);
    const veri = r ? await this.medya.oku(ad) : null;
    if (!r || !veri) return null;
    const en = Number(r.en) || 0, boy = Number(r.boy) || 0;
    if (r.tur === 'image/png' || r.tur === 'image/jpeg') return { veri, tur: r.tur, en, boy };
    if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') return null;
    try {
      const resim = await createImageBitmap(new Blob([veri as BlobPart], { type: r.tur as string }));
      const t = new OffscreenCanvas(resim.width, resim.height);
      const c = t.getContext('2d')!;
      c.fillStyle = '#fff'; c.fillRect(0, 0, t.width, t.height);
      c.drawImage(resim, 0, 0);
      resim.close();
      return { veri: new Uint8Array(await (await t.convertToBlob({ type: 'image/jpeg', quality: 0.92 })).arrayBuffer()), tur: 'image/jpeg', en: t.width, boy: t.height };
    } catch { return null; }
  }
  /** Kitabın kapağı ve sonundaki ekler (K38). */
  private async kitapEkleri(e: EvrenVt, g: KitapGorunumu, sahneKodlari: string[]): Promise<cikti.KitapEkVerisi> {
    const ekler: KitapEki[] = [];
    if (g.kisiler || g.terimler) {
      const r = cikti.gecenKayitlar(e, sahneKodlari);
      if (g.kisiler && r.kisiler.length) ekler.push({ baslik: 'Kişiler', girdiler: r.kisiler });
      if (g.terimler && r.terimler.length) ekler.push({ baslik: 'Terimler', girdiler: r.terimler });
    }
    if (g.takvim) ekler.push(cikti.takvimEki(e));
    const h = g.harita ? cikti.haritaGorseli(e, g.harita) : null;
    if (h) { const gorsel = await this.kitapGorseli(e, h.gorsel); if (gorsel) ekler.push({ baslik: h.ad, girdiler: [], gorsel: { ...gorsel, alt: g.altMetinler[h.gorsel] || h.ad } }); }
    if (g.yazarHakkinda) ekler.push({ baslik: 'Yazar Hakkında', girdiler: [], paragraflar: g.yazarHakkinda.split(/\n+/).map((x) => x.trim()).filter(Boolean) });
    const kapak = await this.kitapGorseli(e, g.kapak);
    if (kapak && g.kapak) kapak.alt = g.altMetinler[g.kapak] ?? '';
    return { kapak, ekler };
  }
  private async kitapHazirla(evren: string, eser: string, sahneBasliklari: boolean, sahneler?: string[]): Promise<Kitap> {
    const e = this.evren(evren);
    this.eserKontrol(e, eser);
    const { sahneKodlari, ...kitap } = cikti.eserKitabi(e, eser, sahneBasliklari, this.ciktiSecimi(sahneler));
    // Bölümden önceki tam sayfa görseller (K46).
    const bg = kitap.gorunum!.bolumGorselleri;
    for (const b of kitap.bolumler) if (b.kod && bg[b.kod]) {
      b.gorsel = await this.kitapGorseli(e, bg[b.kod]);
      if (b.gorsel) b.gorsel.alt = kitap.gorunum!.altMetinler[bg[b.kod]] ?? '';
    }
    return { ...kitap, ...(await this.kitapEkleri(e, kitap.gorunum!, sahneKodlari)) };
  }
  async epubYaz({ evren, eser, sahneBasliklari = false, sahneler }: { evren: string; eser: string; sahneBasliklari?: boolean; sahneler?: string[] }) {
    const k = await this.kitapHazirla(evren, eser, !!sahneBasliklari, sahneler);
    const r = cikti.epubDosyalari(this.evren(evren), eser, !!sahneBasliklari, new Date(), this.ciktiSecimi(sahneler), { kapak: k.kapak ?? null, ekler: k.ekler ?? [], bolumGorselleri: bolumGorselHaritasi(k) });
    return { dosyaAdi: `${this.dosyaKoku(r.ad)}.epub`, veri: await zipYaz(r.dosyalar) };
  }
  /** PDF için okuma düzeni; PDF'i yazı tipleriyle birlikte arayüz yazar (§10.11). */
  async eserKitabi({ evren, eser, sahneBasliklari = false, sahneler }: { evren: string; eser: string; sahneBasliklari?: boolean; sahneler?: string[] }) {
    const kitap = await this.kitapHazirla(evren, eser, !!sahneBasliklari, sahneler);
    return { dosyaKoku: this.dosyaKoku(kitap.ad), kitap };
  }
  async docxYaz({ evren, eser, sahneBasliklari = false, sahneler }: { evren: string; eser: string; sahneBasliklari?: boolean; sahneler?: string[] }) {
    const kitap = await this.kitapHazirla(evren, eser, !!sahneBasliklari, sahneler);
    return { dosyaAdi: `${this.dosyaKoku(kitap.ad)}.docx`, veri: await zipYaz(docxDosyalari(kitap)) };
  }
  async eserBaskiSayfasi({ evren, eser, sahneBasliklari = false, sahneler }: { evren: string; eser: string; sahneBasliklari?: boolean; sahneler?: string[] }) {
    const k = await this.kitapHazirla(evren, eser, !!sahneBasliklari, sahneler);
    return { html: cikti.eserBaskiSayfasi(this.evren(evren), eser, !!sahneBasliklari, this.ciktiSecimi(sahneler), { kapak: k.kapak ?? null, ekler: k.ekler ?? [], bolumGorselleri: bolumGorselHaritasi(k) }) };
  }
  /** Kitap görünümü ayarları ve seçenekleri: kapak olabilecek görseller, haritalar, çıktıda geçen kişi ve terim sayısı. */
  kitapGorunumu({ evren, eser, sahneler }: { evren: string; eser: string; sahneler?: string[] }) {
    const e = this.evren(evren);
    this.eserKontrol(e, eser);
    let sayilar = { kisiler: 0, terimler: 0 };
    try { const k = cikti.eserKitabi(e, eser, false, this.ciktiSecimi(sahneler)); const r = cikti.gecenKayitlar(e, k.sahneKodlari); sayilar = { kisiler: r.kisiler.length, terimler: r.terimler.length }; } catch { /* metin yok */ }
    const gorseller = e.db.selectObjects(`SELECT k.kod, k.ad, j.value gorsel FROM kayitlar k, json_each(k.gorseller) j WHERE k.silindi IS NULL ORDER BY (k.kod=?) DESC, k.ad`, [eser])
      .map((r) => ({ kayit: r.kod as string, ad: r.ad as string, gorsel: r.gorsel as string }));
    return {
      gorunum: cikti.gorunumOku(e, eser), gorseller,
      haritalar: e.db.selectObjects('SELECT kod, ad FROM haritalar WHERE silindi IS NULL ORDER BY ad').map((r) => ({ kod: r.kod as string, ad: r.ad as string, gorsel: cikti.haritaGorseli(e, r.kod as string)?.gorsel ?? null })),
      sayilar, takvimVar: !!takvimOku(e.db).aylar?.length,
    };
  }
  /** Çıktı öncesi denetim (K46, öneri 19): mağaza ve e-kitap okuyucuların istediği bilgiler, görsellerin alternatif metni
   *  ve çözünürlüğü, boş bölüm, dizgi bulguları, gözden geçirilmemiş sahneler. Metne dokunmaz. */
  ciktiDenetimi({ evren, eser, sahneler }: { evren: string; eser: string; sahneler?: string[] }): CiktiDenetimMaddesi[] {
    const e = this.evren(evren);
    this.eserKontrol(e, eser);
    const g = cikti.gorunumOku(e, eser);
    const secili = sahneler ? new Set(sahneler) : null;
    const l: CiktiDenetimMaddesi[] = [];
    const boyut = (ad: string) => { const r = e.db.selectObject('SELECT en, boy FROM medya WHERE ad=?', [ad]); return r ? { en: Number(r.en) || 0, boy: Number(r.boy) || 0 } : null; };
    l.push(g.yazar ? { tur: 'tamam', baslik: `Yazar adı: ${g.yazar}` } : { tur: 'uyari', baslik: 'Yazar adı yok', aciklama: 'Mağazalar ve e-kitap okuyucuları yazar adını ister. Kitap görünümünde yazın.' });
    const u = g.kunye, isbn = isbnGecerli(u.isbn);
    if (!u.yayinevi && !u.isbn && !u.baski && !u.telif) l.push({ tur: 'uyari', baslik: 'Künye yok', aciklama: 'Basılı kitapta ve mağazalarda yayınevi, ISBN, baskı ve telif bilgisi istenir. Kitap görünümünde doldurun; boşsa künye sayfası konmaz.' });
    else if (isbn === false) l.push({ tur: 'uyari', baslik: 'ISBN’nin son rakamı tutmuyor', aciklama: `“${u.isbn}” yanlış yazılmış olabilir; barkod konmaz.` });
    else if (isbn === null) l.push({ tur: 'bilgi', baslik: 'Künyede ISBN yok', aciklama: 'Mağazada satılacak basılı kitap için ISBN gerekir; kapağa barkod konmaz.' });
    else l.push({ tur: 'tamam', baslik: `Künye: ISBN ${u.isbn}` });
    if (g.qr.adres) l.push(/^https?:\/\//i.test(g.qr.adres) ? { tur: 'tamam', baslik: `Son sayfada QR kod: ${g.qr.adres}` } : { tur: 'uyari', baslik: 'QR kodun adresi “https://” ile başlamıyor', aciklama: `“${g.qr.adres}”: telefon bunu bağlantı olarak açmayabilir.` });
    if (!g.yazarHakkinda.trim()) l.push({ tur: 'uyari', baslik: '“Yazar hakkında” sayfası yok', aciklama: 'Kitabın sonuna yazar hakkında kısa bir yazı konabilir. Kitap görünümünde yazın.' });
    if (!g.kapak) l.push({ tur: 'uyari', baslik: 'Kapak görseli yok', aciklama: 'Mağazalar kapak görseli ister; seçilmezse yalnız ad yazılı sade kapak çıkar.' });
    else {
      const b = boyut(g.kapak);
      if (!b || !b.en) l.push({ tur: 'bilgi', baslik: 'Kapağın boyutu okunamadı' });
      else if (b.en < 1600 || b.boy < 2560) l.push({ tur: 'uyari', baslik: `Kapak ${b.en} × ${b.boy} piksel`, aciklama: 'Mağazaların çoğu en az 1600 × 2560 piksel ister (en ile boy oranı 1 : 1,6).' });
      else if (Math.abs(b.boy / b.en - 1.6) > 0.15) l.push({ tur: 'bilgi', baslik: `Kapak ${b.en} × ${b.boy} piksel`, aciklama: 'Boyutu yeterli; mağazaların önerdiği oran 1 : 1,6, kapağınız farklı.' });
      else l.push({ tur: 'tamam', baslik: `Kapak ${b.en} × ${b.boy} piksel` });
    }
    const agac = cikti.ciktiAgaci(e, eser);
    const bolumAdi = new Map(agac.bolumler.map((b) => [b.kod, b.ad]));
    const girenBolumler = agac.bolumler.filter((b) => !secili || b.sahneler.some((s) => secili.has(s.kod)));
    const gorseller: { ad: string; gorsel: string }[] = [];
    if (g.kapak) gorseller.push({ ad: 'Kapak', gorsel: g.kapak });
    for (const b of girenBolumler) if (g.bolumGorselleri[b.kod]) gorseller.push({ ad: `“${bolumAdi.get(b.kod)}” bölüm görseli`, gorsel: g.bolumGorselleri[b.kod] });
    const h = g.harita ? cikti.haritaGorseli(e, g.harita) : null;
    if (h) gorseller.push({ ad: `Harita: ${h.ad}`, gorsel: h.gorsel });
    const altsiz = gorseller.filter((x) => !g.altMetinler[x.gorsel]);
    if (gorseller.length) l.push(altsiz.length
      ? { tur: 'uyari', baslik: `${altsiz.length} görselin alternatif metni yok`, aciklama: `${altsiz.map((x) => x.ad).join(', ')}. Görmeyen okurlar için ekran okuyucu bu metni okur; yazılmazsa kapakta eser adı, haritada harita adı kullanılır, bölüm görseli süs sayılır.` }
      : { tur: 'tamam', baslik: `${gorseller.length} görselin hepsinin alternatif metni var` });
    const dusuk = gorseller.slice(g.kapak ? 1 : 0).filter((x) => { const b = boyut(x.gorsel); return b && b.en > 0 && b.en < 1000; });
    if (dusuk.length) l.push({ tur: 'uyari', baslik: `${dusuk.length} görsel 1000 pikselden dar`, aciklama: `${dusuk.map((x) => x.ad).join(', ')}: tam sayfada ve baskıda bulanık görünebilir.` });
    const tumSahneler = [...agac.dogrudan, ...agac.bolumler.flatMap((b) => b.sahneler)].filter((s) => !secili || secili.has(s.kod));
    const metinsiz = tumSahneler.filter((s) => !s.metinli);
    if (metinsiz.length) l.push({ tur: 'bilgi', baslik: `${metinsiz.length} sahnenin metni yok`, aciklama: `${metinsiz.slice(0, 8).map((s) => s.ad).join(', ')}${metinsiz.length > 8 ? '…' : ''}: çıktıya girmez.` });
    const bos = girenBolumler.filter((b) => !b.sahneler.some((s) => s.metinli && (!secili || secili.has(s.kod))));
    if (bos.length) l.push({ tur: 'uyari', baslik: `${bos.length} bölümün metni yok`, aciklama: `${bos.map((b) => b.ad).join(', ')}: bölüm başlığı boş sayfayla çıkar.` });
    const gozden = tumSahneler.filter((s) => s.metinli && s.calisma !== 'gozden_gecirildi');
    if (gozden.length) l.push({ tur: 'bilgi', baslik: `${gozden.length} sahne henüz “Gözden geçirildi” değil`, aciklama: `${gozden.slice(0, 8).map((s) => s.ad).join(', ')}${gozden.length > 8 ? '…' : ''}.` });
    let d: MetinDenetimiSonucu;
    try { d = this.metinDenetimi({ evren, kapsam: eser }); } catch { return l; }
    const dizgi = d.bulgular.filter((b) => (b.tur === 'dizgi' || b.tur === 'ek' || b.tur === 'karar') && b.karar?.durum !== 'kabul' && (!secili || secili.has(b.sahne.kod)));
    l.push(dizgi.length
      ? { tur: 'uyari', baslik: `${dizgi.length} dizgi ve yazım bulgusu`, aciklama: 'Çift boşluk, kapanmamış tırnak, özel ad ekleri, yazım kararlarınız. Araçlar › Metin denetimi sayfasına bakın.', bag: 'metin-denetimi' }
      : { tur: 'tamam', baslik: 'Dizgi ve yazım bulgusu yok' });
    return l;
  }
  kitapGorunumuYaz({ evren, eser, gorunum }: { evren: string; eser: string; gorunum: KitapGorunumu }) {
    const e = this.evren(evren);
    this.eserKontrol(e, eser);
    this.yaz(evren, [{ tur: 'kitap_gorunumu_yaz', veri: { kod: eser, gorunum: gorunumDuzelt(gorunum) } }], [eser]);
  }
  ciktiAgaci({ evren, eser }: { evren: string; eser: string }) {
    const e = this.evren(evren);
    this.eserKontrol(e, eser);
    return cikti.ciktiAgaci(e, eser);
  }
  belgeSunumu({ evren, kod }: { evren: string; kod: string }) {
    const e = this.evren(evren);
    const sunum = belgeMod.sunumOku(e, kod);
    const adlar: Record<string, string> = {};
    for (const k of [sunum.yazan, sunum.alici, sunum.yer, sunum.muhur, ...sunum.imzalayanlar]) if (k) adlar[k] = (e.db.selectValue('SELECT ad FROM kayitlar WHERE kod=?', [k]) as string | undefined) ?? 'Silinmiş kayıt';
    return { sunum, adlar };
  }
  belgeSunumuYaz({ evren, kod, sunum }: { evren: string; kod: string; sunum: BelgeSunumu }) {
    belgeMod.sunumYaz({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, kod, sunum);
  }
  belgeCiktisi({ evren, kod }: { evren: string; kod: string }) { return { html: belgeMod.belgeCiktisi(this.evren(evren), kod) }; }
  // ---------- Metin işaretleme (§5.7) ----------
  private isaretBaglami(evren: string): isaretMod.IsaretBaglami { return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }; }
  isaretAlanlari({ evren, hedef }: { evren: string; hedef: string }) { return isaretMod.isaretAlanlari(this.evren(evren), hedef); }
  metinIsaretiOlustur({ evren, ...g }: { evren: string; kayit: string; alan: string; hedef: string | null; hedefAlan?: string | null; iddia?: string; kritik?: boolean }) {
    return isaretMod.isaretOlustur(this.isaretBaglami(evren), g);
  }
  metinIsaretiYaz({ evren, kod, alan, deger }: { evren: string; kod: string; alan: isaretMod.IsaretAlaniAdi; deger: unknown }) { isaretMod.isaretYaz(this.isaretBaglami(evren), kod, alan, deger); }
  metinIsaretiSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) { isaretMod.isaretSil(this.isaretBaglami(evren), kod, !!geriYukle); }
  kayitIsaretleri({ evren, kod }: { evren: string; kod: string }) { return isaretMod.kayitIsaretleri(this.evren(evren), kod); }
  isaretIncelemeleri({ evren, kayit = null }: { evren: string; kayit?: string | null }) { return isaretMod.isaretIncelemeleri(this.evren(evren), kayit); }
  isaretKarari({ evren, anahtar, durum, gerekce = '', niyet = null }: { evren: string; anahtar: string; durum: 'kabul' | 'ertelendi' | 'duzeltildi' | null; gerekce?: string; niyet?: isaretMod.Niyet | null }) {
    isaretMod.isaretKarari(this.isaretBaglami(evren), String(anahtar), durum, gerekce, niyet);
  }
  private listeBaglami(evren: string): akilliListe.ListeBaglami { return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }; }
  akilliListeler({ evren }: { evren: string }) { return akilliListe.akilliListeler(this.evren(evren)); }
  akilliListe({ evren, kod }: { evren: string; kod: string }) { return akilliListe.akilliListe(this.evren(evren), kod); }
  akilliListeYaz({ evren, ...g }: { evren: string; kod?: string | null; ad: string; tur: string; formul: string; tarih: string }) { return akilliListe.akilliListeYaz(this.listeBaglami(evren), g); }
  akilliListeSil({ evren, kod, geriYukle }: { evren: string; kod: string; geriYukle?: boolean }) { akilliListe.akilliListeSil(this.listeBaglami(evren), kod, !!geriYukle); }
  // ---------- Okur yayını (K38, §11.2) ----------
  private yayinBaglami(evren: string): okurYayiniMod.YayinBaglami {
    return { b: this.durumBaglami(evren), medyaOku: (g) => (this.medya ? this.medya.oku(g) : Promise.resolve(null)) };
  }
  okurYayini({ evren, eser }: { evren: string; eser: string }) { return okurYayiniMod.okurYayini(this.yayinBaglami(evren), String(eser)); }
  private okurYayiniKaydet(evren: string, eser: string, ayar: OkurYayiniAyari, baski?: Omit<OkurYayiniBaskisi, 'no'>) {
    const e = this.evren(evren);
    this.eserKontrol(e, eser);
    const k = okurYayiniMod.kayitliOku(e, eser);
    const baskilar = [...(k?.baskilar ?? []), ...(baski ? [{ no: (k?.baskilar.length ?? 0) + 1, ...baski }] : [])].slice(-200);
    const veri = { ayar: okurYayiniMod.ayarDuzelt(ayar), anahtar: k?.anahtar ?? okurYayiniMod.yeniAnahtar(), baskilar };
    if (k && !baski && JSON.stringify(k.ayar) === JSON.stringify(veri.ayar)) return;
    this.yaz(evren, [{ tur: 'okur_yayini_yaz', veri: { eser, veri } }], []);
  }
  okurYayiniYaz({ evren, eser, ayar }: { evren: string; eser: string; ayar: OkurYayiniAyari }) { this.okurYayiniKaydet(evren, String(eser), ayar); }
  async okurYayiniTara({ evren, eser }: { evren: string; eser: string }) {
    const p = await okurYayiniMod.paketKur(this.yayinBaglami(evren), String(eser));
    return okurYayiniMod.tara(this.evren(evren), p);
  }
  async okurYayiniSayfasi({ evren, eser, dosya }: { evren: string; eser: string; dosya: string }) {
    return { html: okurYayiniMod.onizlemeSayfasi(await okurYayiniMod.paketKur(this.yayinBaglami(evren), String(eser)), String(dosya)) };
  }
  /** Paket yalnız taramada durduran ya da onay bekleyen eşleşme kalmadıysa verilir; her indirme bir baskı olarak yazılır. */
  async okurYayiniIndir({ evren, eser }: { evren: string; eser: string }) {
    const e = this.evren(evren);
    if (!okurYayiniMod.kayitliOku(e, eser)) this.okurYayiniKaydet(evren, eser, okurYayiniMod.BOS_AYAR);
    const p = await okurYayiniMod.paketKur(this.yayinBaglami(evren), String(eser));
    const t = okurYayiniMod.tara(e, p);
    if (t.durduran.length || t.bekleyen.length) throw new Error('Taramada çözülmemiş eşleşme var; paket indirilemez.');
    const veri = await zipYaz(okurYayiniMod.paketDosyalari(p));
    const o = p.kapsam.okuma, ayar = p.kapsam.ayar;
    const sinir = ayar.kip === 'tercih' || !ayar.sinir ? 'eserin sonuna kadar' : `${o.bolumler.find((b) => b.kod === ayar.sinir)?.sira}. bölüme kadar`;
    this.okurYayiniKaydet(evren, eser, ayar, { zaman: Date.now(), sinir, kip: ayar.kip, boyut: veri.length });
    const no = okurYayiniMod.kayitliOku(e, eser)?.baskilar.length ?? 1;
    const kisim = ayar.kip === 'tercih' || !ayar.sinir ? 'tamami' : `${o.bolumler.find((b) => b.kod === ayar.sinir)?.sira}-bolum`;
    return { dosyaAdi: `${this.dosyaKoku(o.eser.ad)}-rehber-${kisim}-baski-${no}.zip`, veri };
  }
  bilgiIsaretKodlari({ evren, kayit }: { evren: string; kayit: string }) { return bilgiDayanagi.bilgiIsaretKodlari(this.evren(evren), kayit); }
  isaretOzetleri({ evren, kodlar }: { evren: string; kodlar: string[] }) { return isaretMod.isaretOzetleri(this.evren(evren), Array.isArray(kodlar) ? kodlar.slice(0, 50) : []); }

  // ---------- Yayımlanmış eser kilidi (F18) ----------
  private readonly celismeOnbellegi = new Map<string, { sayi: number; liste: Omit<YayimCelismesi, 'karar'>[] }>();
  private yayimCelismeHam(e: EvrenVt, yayim: Record<string, unknown>) {
    const k = yayim.kod as string;
    const sayi = e.islemSayisi();
    const o = this.celismeOnbellegi.get(k);
    if (o && o.sayi === sayi) return o.liste;
    const liste = yayimMod.yayimCelismeleri(this.evren(yayim.surum as string), e, yayim.eser as string);
    this.celismeOnbellegi.set(k, { sayi, liste });
    return liste;
  }
  private yayimCelismeleriHesapla(e: EvrenVt, yayim: Record<string, unknown>): YayimCelismesi[] {
    const kararlar = new Map(e.db.selectObjects('SELECT anahtar, karar, imza FROM yayim_kararlari WHERE yayim=?', [yayim.kod as string]).map((r) => [r.anahtar as string, r]));
    return this.yayimCelismeHam(e, yayim).map((c) => {
      const r = kararlar.get(c.anahtar);
      return { ...c, karar: r && r.imza === JSON.stringify([c.once, c.sonra]) ? r.karar as string : null };
    });
  }
  /** Yanıtlanmamış çelişme sayısı (inceleme sayısına eklenir). */
  private acikYayimCelismeleri(e: EvrenVt) {
    let n = 0;
    for (const y of e.db.selectObjects('SELECT * FROM yayimlar WHERE silindi IS NULL')) n += this.yayimCelismeleriHesapla(e, y).filter((c) => !c.karar).length;
    return n;
  }
  yayimlar({ evren, eser = null }: { evren: string; eser?: string | null }) {
    const e = this.anaEvren(evren);
    return e.db.selectObjects(`SELECT y.*, s.ad surum_ad FROM yayimlar y JOIN evren_surumleri s ON s.kod=y.surum WHERE y.silindi IS NULL${eser ? ' AND y.eser=?' : ''} ORDER BY y.olusturma DESC`, eser ? [eser] : [])
      .map((r) => {
        const k = e.db.selectObject('SELECT ad, tur FROM kayitlar WHERE kod=?', [r.eser as string]);
        return { kod: r.kod as string, eser: { kod: r.eser as string, ad: (k?.ad as string) ?? 'Silinmiş eser', tur: (k?.tur as string) ?? 'eser' }, surum: { kod: r.surum as string, ad: r.surum_ad as string },
          baski: r.baski as string, olusturma: Number(r.olusturma), acik: this.yayimCelismeleriHesapla(e, r).filter((c) => !c.karar).length };
      });
  }
  /** Eseri yayımlar: evrenin bugünkü hâli adlandırılmış sürüm olur ve eser ona bağlanır. */
  yayimla({ evren, eser, baski }: { evren: string; eser: string; baski: string }) {
    const e = this.anaEvren(evren);
    const t = e.db.selectObject('SELECT ad, tur FROM kayitlar WHERE kod=? AND silindi IS NULL', [eser]);
    if (!t || t.tur !== 'eser') throw new Error('Eser bulunamadı.');
    const b = temizle(baski, { uzunluk: 120 });
    const surum = yeniKod(), kod = yeniKod();
    this.yaz(evren, [
      { tur: 'surum_olustur', veri: { kod: surum, ad: `${t.ad} · ${b}`, aciklama: 'Eser yayımlanırken saklandı.' } },
      { tur: 'yayim_olustur', veri: { kod, eser, surum, baski: b } },
    ], [eser]);
    return { kod };
  }
  private yayimBul(e: EvrenVt, kod: string) {
    const r = kodGecerliMi(kod) ? e.db.selectObject('SELECT * FROM yayimlar WHERE kod=? AND silindi IS NULL', [kod]) : undefined;
    if (!r) throw new Error('Yayım bulunamadı.');
    return r;
  }
  yayimSil({ evren, kod }: { evren: string; kod: string }) {
    const r = this.yayimBul(this.anaEvren(evren), kod);
    this.yaz(evren, [{ tur: 'yayim_sil', veri: { kod, eser: r.eser, baski: r.baski } }], [r.eser as string]);
  }
  yayimCelismeleri({ evren, yayim }: { evren: string; yayim: string }) {
    const e = this.anaEvren(evren);
    return this.yayimCelismeleriHesapla(e, this.yayimBul(e, yayim));
  }
  yayimKarari({ evren, yayim, anahtar, karar }: { evren: string; yayim: string; anahtar: string; karar: string | null }) {
    const e = this.anaEvren(evren);
    const y = this.yayimBul(e, yayim);
    const c = this.yayimCelismeHam(e, y).find((x) => x.anahtar === anahtar);
    if (!c) throw new Error('Bu çelişme artık yok.');
    if (karar !== null && !yayimMod.YAYIM_KARARLARI.some((k) => k.kod === karar)) throw new Error('Geçersiz karar.');
    this.yaz(evren, [{ tur: 'yayim_karari', veri: { yayim, anahtar, karar, imza: JSON.stringify([c.once, c.sonra]), eser: y.eser } }], [y.eser as string]);
  }

  // ---------- Deneme kopyaları (§9.7) ----------
  private readonly tabanlar = new Map<string, EvrenVt>();
  private dalBul(e: EvrenVt, kod: string) {
    const r = kodGecerliMi(kod) ? e.db.selectObject('SELECT * FROM dallar WHERE kod=?', [kod]) : undefined;
    if (!r) throw new Error('Deneme kopyası bulunamadı.');
    return r;
  }
  dallar({ evren }: { evren: string }) {
    return this.anaEvren(evren).db.selectObjects('SELECT * FROM dallar WHERE silindi IS NULL ORDER BY olusturma DESC')
      .map((r) => ({ kod: r.kod as string, ad: r.ad as string, aciklama: r.aciklama as string, olusturma: Number(r.olusturma) }));
  }
  dalOlustur({ evren, ad, aciklama = '' }: { evren: string; ad: string; aciklama?: string }) {
    this.anaEvren(evren);
    const kod = yeniKod();
    this.yaz(evren, [{ tur: 'dal_olustur', veri: { kod, ad: temizle(ad, { uzunluk: 120 }), aciklama: temizle(aciklama, { bos: true, uzunluk: 1000 }) } }]);
    this.evren(kod);
    return { kod };
  }
  dalYaz({ evren, kod, alan, deger }: { evren: string; kod: string; alan: 'ad' | 'aciklama'; deger: string }) {
    const r = this.dalBul(this.anaEvren(evren), kod);
    if (alan !== 'ad' && alan !== 'aciklama') throw new Error('Geçersiz alan.');
    const d = temizle(deger, { bos: alan === 'aciklama', uzunluk: alan === 'ad' ? 120 : 1000 });
    if (d === r[alan]) return;
    this.yaz(evren, [{ tur: 'dal_yaz', veri: { kod, alan, deger: d, dalAd: r.ad } }]);
  }
  dalSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) {
    const r = this.dalBul(this.anaEvren(evren), kod);
    if (!!r.silindi !== !!geriYukle) return;
    this.yaz(evren, [{ tur: geriYukle ? 'dal_geri_yukle' : 'dal_sil', veri: { kod, dalAd: r.ad } }]);
  }
  private dalUclari(evren: string, dal: string): dalMod.DalUclari {
    const ana = this.anaEvren(evren);
    const r = this.dalBul(ana, dal);
    let taban = this.tabanlar.get(dal);
    if (!taban) {
      const gordu = JSON.parse(r.gordu as string) as Record<string, number>;
      taban = new EvrenVt(this.gecici(), this.kurulum.kod);
      taban.disaridanAl(ana.islemler().filter((i) => i.sira <= (gordu[i.kurulum] ?? 0)));
      this.tabanlar.set(dal, taban);
    }
    return { taban, dal: this.evren(dal), ana, gordu: JSON.parse(r.gordu as string) as Record<string, number> };
  }
  /** Dalda ne değişti, ana evrende ne değişti (ikisi de ortak başlangıca göre) ve hangi birimler taşınabilir. */
  dalFarki({ evren, dal }: { evren: string; dal: string }) { return dalMod.dalFarki(this.dalUclari(evren, dal)); }
  /** Seçilen birimleri ana evrene yeni değişiklikler olarak yazar; hepsi tek işlem grubudur. */
  dalAktar({ evren, dal, birimler, eslemeler }: { evren: string; dal: string; birimler: string[]; eslemeler: Record<string, string> }) {
    if (!Array.isArray(birimler) || !birimler.length) throw new Error('Taşınacak bir şey seçin.');
    const { girdiler, birakilan } = dalMod.aktarimGirdileri(this.dalUclari(evren, dal), birimler, eslemeler ?? {}, this.aktor);
    if (girdiler.length) {
      const kayitlar = [...new Set(girdiler.flatMap((g) => [g.veri.kod, g.veri.kayit, g.veri.a, g.veri.b, g.veri.konu].filter((x): x is string => typeof x === 'string')))];
      this.yaz(evren, girdiler, kayitlar);
    }
    return { aktarilan: girdiler.length, birakilan };
  }

  // ---------- Gezinti ve görsel pano (§7) ----------
  private derlemeBaglami(evren: string): derlemeMod.DerlemeBaglami { return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }; }
  derlemeler({ evren, tur }: { evren: string; tur: derlemeMod.DerlemeTuru }) { return derlemeMod.derlemeler(this.evren(evren), tur); }
  derleme({ evren, kod }: { evren: string; kod: string }) { return derlemeMod.derleme(this.evren(evren), kod); }
  derlemeOlustur({ evren, tur, ad }: { evren: string; tur: derlemeMod.DerlemeTuru; ad: string }) { return derlemeMod.derlemeOlustur(this.derlemeBaglami(evren), tur, ad); }
  derlemeAdYaz({ evren, kod, ad }: { evren: string; kod: string; ad: string }) { derlemeMod.derlemeAdYaz(this.derlemeBaglami(evren), kod, ad); }
  gezintiYaz({ evren, kod, adimlar }: { evren: string; kod: string; adimlar: GezintiAdimi[] }) { derlemeMod.gezintiYaz(this.derlemeBaglami(evren), kod, adimlar); }
  panoYaz({ evren, kod, ogeler }: { evren: string; kod: string; ogeler: derlemeMod.SakliOge[] }) { derlemeMod.panoYaz(this.derlemeBaglami(evren), kod, ogeler); }
  /** Panoya doğrudan eklenen görsel; bir kayda bağlanmaz, yalnızca saklanır. */
  async panoGorseliSakla({ evren, dosyaAdi, tur, veri }: { evren: string; dosyaAdi: string; tur: string; veri: Uint8Array }) {
    const { ad, girdiler } = await this.gorselSakla(this.evren(evren), dosyaAdi, tur, veri);
    if (girdiler.length) this.yaz(evren, girdiler, []);
    return { ad };
  }
  tuval({ evren, kod }: { evren: string; kod: string }) { return tuvalMod.tuval(this.evren(evren), kod); }
  tuvalOgeYaz({ evren, kod, ogeler }: { evren: string; kod: string; ogeler: Partial<TuvalOgesi>[] }) { tuvalMod.tuvalOgeYaz(this.derlemeBaglami(evren), kod, ogeler); }
  /** K39: ilk satır kaydın adı, kalanı metni olur; öğe aynı kimlikle kart olur (oklar kimliğe bağlı olduğu için kalır). Tek işlem grubu. */
  tuvalOgesiniKaydet({ evren, kod, id, tur }: { evren: string; kod: string; id: string; tur: string }) {
    const e = this.evren(evren);
    const t = tuvalMod.tuval(e, kod);
    const o = t.ogeler.find((x) => x.id === id);
    if (!o) throw new Error('Öğe panoda bulunamadı.');
    if (!['not', 'yazi', 'balon', 'sekil'].includes(o.tur)) throw new Error('Yalnız not, yazı, balon ve şekil kayda dönüştürülebilir.');
    if (!turGecerli(tur)) throw new Error('Bilinmeyen tür.');
    const duz = o.metin.replace(/\r\n?/g, '\n').trim();
    if (!duz) throw new Error('Öğenin yazısı boş. Önce kaydın adını yazın.');
    const [ilk, ...kalan] = duz.split('\n');
    const ad = temizle(ilk.length > 80 ? ilk.slice(0, 80).replace(/\s+\S*$/, '') + '…' : ilk);
    const govde = kalan.join('\n').trim();
    const yeni = yeniKod();
    const kart: TuvalOgesi = { ...tuvalMod.ogeTemizle(e, o), tur: 'kart', kayit: yeni, metin: '', sekil: null, kalin: 0 };
    this.yaz(evren, [
      ...this.kayitGirdileri(yeni, { ad, tur, karar: 'fikir', ozet: '', spans: govde ? duzMetindenSpans(govde) : undefined }),
      { tur: 'tuval_oge', veri: { kod, ogeler: [kart], derlemeAd: t.ad } },
    ], [yeni]);
    return { kod: yeni, ad };
  }
  tuvalOgeSil({ evren, kod, idler }: { evren: string; kod: string; idler: string[] }) { tuvalMod.tuvalOgeSil(this.derlemeBaglami(evren), kod, idler); }
  derlemeSil({ evren, kod, geriYukle = false }: { evren: string; kod: string; geriYukle?: boolean }) { derlemeMod.derlemeSil(this.derlemeBaglami(evren), kod, !!geriYukle); }
  kayitDerlemeleri({ evren, kod }: { evren: string; kod: string }) { return derlemeMod.kayitDerlemeleri(this.evren(evren), kod); }

  kesintiZinciri({ evren, kaynak }: { evren: string; kaynak: string }) { return uretim.kesintiZinciri(this.evren(evren), kaynak); }
  uretimOzeti({ evren, urun }: { evren: string; urun: string }) { return uretim.uretimOzeti(this.evren(evren), urun); }
  dayaniklilikYaz({ evren, iliski, deger }: { evren: string; iliski: string; deger: Dayaniklilik | null }) {
    uretim.dayaniklilikYaz({ e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } }, iliski, deger);
  }
  geciselKayitlar({ evren, kok, eksen }: { evren: string; kok: string; eksen: 'kapsama' | 'bagli' | 'kultur' }) {
    if (!['kapsama', 'bagli', 'kultur'].includes(eksen)) throw new Error('Geçersiz seçim.');
    const e = this.evren(evren); this.kayitVarMi(e, kok);
    return kapsama.geciselKayitlar(e, kok, eksen);
  }
  altBirimlerdenToplananlar({ evren, kod }: { evren: string; kod: string }) { return kapsama.altBirimlerdenToplananlar(this.evren(evren), kod); }
  fetihCevabi({ evren, kod, gecis, alan, cevap }: { evren: string; kod: string; gecis: string; alan: string; cevap: { durum: 'suruyor' | 'yeni' | 'birlikte'; tarih?: string } | null }) {
    varsayilanMod.fetihCevabi(this.varsayilanBaglami(evren), kod, gecis, alan, cevap);
  }

  // ---------- Görseller (§10.12) ----------
  /** Görseli içerik adıyla saklar; medya tablosunda yoksa eklenecek işlemi verir (TK5). */
  private async gorselSakla(e: EvrenVt, dosyaAdi: string, tur: string, veri: Uint8Array) {
    if (!this.medya || !this.gorselIsle) throw new Error('Görsel saklama bu cihazda kullanılamıyor.');
    if (!(veri instanceof Uint8Array) || veri.length === 0) throw new Error('Dosya boş.');
    if (veri.length > 200 * 1024 * 1024) throw new Error('Dosya çok büyük (en çok 200 MB).');
    const g = await this.gorselIsle(veri, String(tur));
    const ad = await icerikAdi(g.veri);
    if (!(await this.medya.var(ad))) await this.medya.yaz(ad, g.veri);
    if (g.onizleme && !(await this.medya.var(onizlemeAdi(ad)))) await this.medya.yaz(onizlemeAdi(ad), g.onizleme);
    const girdiler: IslemGirdisi[] = [];
    if (e.db.selectValue('SELECT 1 FROM medya WHERE ad=?', [ad]) === undefined) {
      girdiler.push({ tur: 'medya_ekle', veri: { ad, tur: g.tur, boyut: g.veri.length, en: g.en, boy: g.boy, dosyaAdi: temizle(dosyaAdi, { bos: true }), onizleme: !!g.onizleme } });
    }
    return { ad, girdiler };
  }

  async gorselEkle({ evren, kod, dosyaAdi, tur, veri }: { evren: string; kod: string; dosyaAdi: string; tur: string; veri: Uint8Array }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    const { ad, girdiler } = await this.gorselSakla(e, dosyaAdi, tur, veri);
    const liste = JSON.parse(e.db.selectValue('SELECT gorseller FROM kayitlar WHERE kod=?', [kod]) as string) as string[];
    if (!liste.includes(ad)) girdiler.push({ tur: 'kayit_gorsel', veri: { kod, ekle: ad } });
    if (girdiler.length) this.yaz(evren, girdiler, [kod]);
    return { ad, yeni: girdiler.length > 0 };
  }

  kayitGorselCikar({ evren, kod, ad }: { evren: string; kod: string; ad: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kod);
    this.yaz(evren, [{ tur: 'kayit_gorsel', veri: { kod, cikar: String(ad) } }], [kod]);
  }

  /** Görselin kendisi ya da küçük önizlemesi. İndirilmemiş ile silinmiş ayrı söylenir (§10.8). */
  async gorsel({ evren, ad, onizleme = false }: { evren: string; ad: string; onizleme?: boolean }) {
    const e = this.evren(evren);
    if (!/^[0-9a-f]{64}$/.test(String(ad))) throw new Error('Geçersiz görsel adı.');
    const r = e.db.selectObject('SELECT tur, en, boy, dosya_adi FROM medya WHERE ad=?', [ad]);
    if (!r) return { durum: 'yok' as const };
    if (!this.medya) return { durum: 'indirilmemis' as const };
    const veri = (onizleme ? await this.medya.oku(onizlemeAdi(ad)) : null) ?? await this.medya.oku(ad);
    if (!veri) return { durum: 'indirilmemis' as const };
    const turu = onizleme && (await this.medya.var(onizlemeAdi(ad))) ? 'image/webp' : r.tur as string;
    return { durum: 'var' as const, veri, tur: turu, en: r.en as number, boy: r.boy as number, dosyaAdi: r.dosya_adi as string };
  }

  // ---------- İçe aktarım (§10.11, A6, T14) ----------
  private iceDosyalar(dosyalar: IceDosya[]): IceDosya[] {
    if (!Array.isArray(dosyalar) || dosyalar.length > 20000) throw new Error('Çok fazla dosya.');
    return dosyalar.map((d) => ({ yol: String(d.yol).replace(/\\/g, '/'), metin: typeof d.metin === 'string' ? d.metin : undefined,
      veri: d.veri instanceof Uint8Array ? d.veri : undefined, tur: d.tur ? String(d.tur) : undefined }));
  }

  iceAktarIncele({ dosyalar }: { dosyalar: IceDosya[] }): IceAktarimRaporu {
    return iceAktarimPlani(this.iceDosyalar(dosyalar)).rapor;
  }

  /** Programla gelen uydurma örnek evreni ayrı bir evren olarak kurar (§5.10, K28). */
  ornekEvrenKur() { return ornekEvreniKur(this); }
  /** Bir evrene çok sayıda yazıyı tek veritabanı işleminde yapar (§10.1; örnek evren kurulumu). */
  topluYaz<T>(evren: string, yap: () => Promise<T> | T): Promise<T> { return this.evren(evren).topluYaz(yap); }

  /** Dosyaları yeni bir evrene aktarır (ayrı alan); mevcut evrenlere dokunmaz. */
  async iceAktar({ dosyalar, evrenAdi }: { dosyalar: IceDosya[]; evrenAdi: string }) {
    const temiz = this.iceDosyalar(dosyalar);
    const { plan, rapor } = iceAktarimPlani(temiz);
    if (!plan.length) throw new Error('İçe alınacak kayıt bulunamadı.');
    const { kod: evren } = this.evrenOlustur({ ad: evrenAdi });
    const girdiler: IslemGirdisi[] = [];
    for (const p of plan) {
      girdiler.push(...this.kayitGirdileri(p.kod, { ad: temizle(p.ad), tur: p.tur, karar: p.karar, ozet: temizle(p.ozet, { bos: true, uzunluk: 500 }), spans: p.spans }));
      for (const l of p.lakaplar) girdiler.push({ tur: 'kayit_lakap', veri: { kod: p.kod, ekle: l } });
      for (const t of p.etiketler) girdiler.push({ tur: 'kayit_etiket', veri: { kod: p.kod, ekle: t } });
      if (p.okunus) girdiler.push({ tur: 'kayit_degistir', veri: { kod: p.kod, alan: 'okunus', deger: temizle(p.okunus, { bos: true }), onceki: '' } });
      if (p.tarih) girdiler.push({ tur: 'kayit_tarih', veri: { kod: p.kod, tarih: tarihCoz(p.tarih), onceki: null } });
    }
    // İçe alma yazılamazsa (ör. sınırı aşan bir değer) yeni açılan boş evren listede kalmaz.
    try { this.yaz(evren, girdiler); } catch (x) { this.evrenKaldir({ evren }); throw x; }
    const gorselHatalari: string[] = [];
    const dosyaHaritasi = new Map(temiz.filter((d) => d.veri).map((d) => [d.yol, d]));
    for (const p of plan) for (const yol of p.gorseller) {
      const d = dosyaHaritasi.get(yol)!;
      const tur = d.tur || ({ jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif' } as Record<string, string>)[yol.split('.').pop()!.toLowerCase()];
      try { await this.gorselEkle({ evren, kod: p.kod, dosyaAdi: yol.split('/').pop()!, tur, veri: d.veri! }); }
      catch (e) { gorselHatalari.push(`${yol}: ${kullaniciIletisi(e)}`); }
    }
    return { kod: evren, rapor, gorselHatalari };
  }

  // ---------- Dosyaya tam yedek ve geri yükleme (§10.11 taşınabilir paket) ----------
  /** Evrenin bütün işlem günlüğü ve görselleri tek bir paket dosyasında. Kayıpsız geri yüklenir. */
  async yedekAl({ evren }: { evren: string }) {
    const p = await this.paketYaz(evren, true);
    this.kurulum.ayarYaz(`son_yedek:${evren}`, String(p.zaman));
    // Bu cihazda dosyası olmayan görsel yedeğe giremez; ekran bunu "hazırlandı" iletisiyle birlikte söyler.
    return { dosyaAdi: p.dosyaAdi, veri: p.veri, eksikGorsel: p.eksikGorsel };
  }

  /**
   * Taşınabilir paket. Drive'daki dönemsel yedeklerde görseller pakete girmez: yedek klasöründe her görsel
   * bir kez saklanır (§10.10); paket hangi görselleri kullandığını yazar.
   */
  async paketYaz(evren: string, medyaDahil: boolean, yer: 'drive' | 'yerel' = 'drive') {
    const e = this.evren(evren);
    const bilgi = this.evrenBilgisi({ evren });
    // Paket bu anın günlüğüdür: hazırlanırken yazılan değişiklikler pakete karışmaz (sayısı paket.json'dakiyle tutar).
    const enFazlaNo = e.sonNo();
    const islemSayisi = e.islemSayisi(enFazlaNo);
    // Taşınabilir görüntü günlükle aynı anda (bu satırdan önce hiçbir await yok) alınır; yalnızca geri yüklemeyi hızlandırır.
    // Alınamazsa paket görüntüsüz yazılır (eski biçim); geri yükleme bütün günlükten kurar.
    let goruntu: { veri: Uint8Array; bilgi: { izdusumSurumu: number; anahtar: [number, string, number]; islemSayisi: number; ozet: string } } | null = null;
    if (this.sqlite3) {
      try {
        const g = e.goruntuTasi(this.sqlite3);
        if (g.bilgi.islemSayisi === islemSayisi) goruntu = { veri: g.veri, bilgi: { ...g.bilgi, ozet: await goruntuOzeti(g.veri) } };
      } catch { goruntu = null; }
    }
    // Bu cihazda dosyası olan deneme kopyaları da pakete girer (kendi günlükleriyle): yedek tek kaynak olsa da
    // dalda yazılanlar geri gelsin. Görselleri de pakete girer.
    const dallar = this.yedeklenecekDallar(e);
    const medyaAdlari = [...new Set([e, ...dallar.map((d) => d.e)].flatMap((x) =>
      (x.db.selectObjects('SELECT ad FROM medya ORDER BY olusturma') as { ad: string }[]).map((r) => r.ad)))];
    const dosyalar: ZipDosyasi[] = [];
    let eksik = 0;
    for (const ad of medyaDahil ? medyaAdlari : []) {
      const veri = await this.medya?.oku(ad);
      // Bu cihazda olmayan ya da içeriği adıyla tutmayan (bozuk) görsel yedeğe girmez; sayısı yazılır.
      if (!veri || (await icerikAdi(veri)) !== ad) { eksik++; continue; }
      // Görsel diskteki dosya olarak eklenir; gigabaytlarca görsel aynı anda belleğe alınmaz.
      dosyalar.push({ ad: `medya/${ad}`, veri: (await this.medya?.dosya?.(ad)) ?? veri, sikistirma: false });
      const o = onizlemeAdi(ad);
      const k = (await this.medya?.dosya?.(o)) ?? (await this.medya?.oku(o));
      if (k) dosyalar.push({ ad: `medya/${o}`, veri: k, sikistirma: false });
    }
    const simdi = Date.now();
    const paket = { bicim: 'dunya-atlasi-paket', paketSurumu: 1, veriBicimi: VERI_BICIMI, evren: { kod: evren, ad: bilgi.ad },
      olusturma: simdi, kurulum: { kod: this.kurulum.kod, ad: this.kurulum.ad }, islemSayisi, kayitSayisi: bilgi.kayitSayisi,
      medya: medyaAdlari.length, eksikMedya: eksik, medyaAyri: !medyaDahil, medyaAdlari, ...(medyaDahil ? {} : { donemsel: yer }),
      dallar: dallar.map((d) => ({ kod: d.kod, islemSayisi: d.islemSayisi })), ...(goruntu ? { goruntu: goruntu.bilgi } : {}) };
    const aciklama = [
      'Dünya Atlası evren paketi',
      '',
      `Evren: ${bilgi.ad}`,
      `Alındığı an: ${new Date(simdi).toISOString()}`,
      `Kayıt: ${bilgi.kayitSayisi} (çöp kutusunda ${bilgi.copSayisi})`,
      `Değişiklik: ${islemSayisi}`,
      ...(dallar.length ? [`Deneme kopyası: ${dallar.length}`] : []),
      medyaDahil ? `Görsel: ${medyaAdlari.length - eksik}${eksik ? ` (${eksik} görsel bu cihazda olmadığı için pakette yok)` : ''}`
        : `Görsel: ${medyaAdlari.length} (pakette değil; bu yedeğin durduğu klasördeki "medya" klasöründe, her görsel bir kez)`,
      '',
      'İçindekiler:',
      '- paket.json: paketin özeti ve veri biçimi sürümü',
      '- islemler.jsonl: evrende yapılmış bütün değişiklikler, yapıldıkları sırayla (her satır bir değişiklik).',
      '  Kayıtlar, metinler, bağlantılar, ilişkiler, tarihler ve sürüm geçmişi bunlardan yeniden kurulur.',
      ...(dallar.length ? ['- dallar/: deneme kopyalarının kendi değişiklikleri (her deneme kopyası için bir dosya)'] : []),
      ...(goruntu ? ['- goruntu.sqlite: sonuçların o andaki hâli; yalnızca geri yüklemeyi hızlandırır, olmasa da her şey değişikliklerden kurulur.'] : []),
      medyaDahil ? '- medya/: görseller, içerikleriyle adlandırılmış olarak (her görsel bir kez)' : '- görseller: bu yedeğin durduğu klasördeki "medya" klasöründe',
      '',
      medyaDahil ? 'Geri yüklemek için: Dünya Atlası > Evrenler > Yedekten geri yükle.'
        : yer === 'yerel' ? 'Geri yüklemek için: Dünya Atlası > evren > Yedek > Bu bilgisayardaki yedekler; ya da Evrenler > Yedekten geri yükle ile bu dosyayı seçin (görseller "medya" klasöründen alınır).'
        : 'Geri yüklemek için: Dünya Atlası > evren > Yedek > Drive\'daki yedekler.',
    ].join('\n');
    // Değişiklikler sayfa sayfa yazılır ve sıkıştırılır: çok büyük evrenin günlüğü tek bir metin olarak kurulmaz.
    const kodla = new TextEncoder();
    const gunlukYaz = (x: EvrenVt, son: number) => function* () {
      let ilk = true;
      for (const sayfa of x.islemSayfalari(undefined, son)) {
        let s = '';
        for (const i of sayfa) { s += (ilk ? '' : '\n') + JSON.stringify(islemSatiri(i)); ilk = false; }
        yield kodla.encode(s);
      }
    };
    const zip = await zipYazBlob([
      { ad: 'aciklama.txt', veri: kodla.encode(aciklama) },
      { ad: 'paket.json', veri: kodla.encode(JSON.stringify(paket, null, 2)) },
      { ad: 'islemler.jsonl', veri: gunlukYaz(e, enFazlaNo) },
      ...dallar.map((d) => ({ ad: `dallar/${d.kod}.jsonl`, veri: gunlukYaz(d.e, d.son) })),
      ...(goruntu ? [{ ad: GORUNTU_DOSYASI, veri: goruntu.veri }] : []),
      ...dosyalar,
    ]);
    // Günün adı bu bilgisayarın saatine göre (gece yarısından sonra alınan yedek yeni günün adını taşısın).
    const gun = gunYaz(simdi);
    // Dosya adı yalnız İngiliz harfleriyle: bazı tarayıcılar Türkçe harfli indirme adını yok sayıyor.
    const dosyaAdi = `${katla(bilgi.ad).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'evren'}-yedek-${gun}.zip`;
    return { dosyaAdi, veri: zip, zaman: simdi, medyaAdlari, ad: bilgi.ad, islemSayisi, eksikGorsel: eksik };
  }

  /** Evrenin bu cihazda dosyası olan deneme kopyaları (kaldırılmışlar da: geri getirilebilirler). */
  private yedeklenecekDallar(e: EvrenVt) {
    const l: { kod: string; e: EvrenVt; son: number; islemSayisi: number }[] = [];
    for (const r of e.db.selectObjects('SELECT kod FROM dallar ORDER BY olusturma') as { kod: string }[]) {
      if (!this.acik.has(r.kod) && this.kurulum.ayar(`dal_yerel:${r.kod}`) !== '1') continue;
      let d: EvrenVt;
      try { d = this.evren(r.kod); } catch { continue; }
      const son = d.sonNo();
      l.push({ kod: r.kod, e: d, son, islemSayisi: d.islemSayisi(son) });
    }
    return l;
  }

  sonYedek({ evren }: { evren: string }) {
    const v = this.kurulum.ayar(`son_yedek:${evren}`);
    return v ? Number(v) : null;
  }

  /**
   * Paketi açar. Paket bir dosya (Blob) olabilir: içi istendikçe okunur, gigabaytlarca yedek belleğe tek seferde
   * alınmaz. `islemler()` değişiklikleri sırayla ve her satırı denetleyerek verir; her çağrıda baştan okur.
   */
  private async paketAc(veri: Uint8Array | Blob) {
    if (!(veri instanceof Uint8Array) && !(veri instanceof Blob)) throw new Error('Dosya okunamadı.');
    const arsiv = await zipAc(veri);
    if (!arsiv.var('paket.json') || !arsiv.var('islemler.jsonl')) throw new Error('Bu dosya bir Dünya Atlası yedeği değil.');
    let paket;
    try { paket = JSON.parse(new TextDecoder().decode(await arsiv.oku('paket.json'))); } catch { throw new Error('Bu dosya bir Dünya Atlası yedeği değil.'); }
    if (paket?.bicim !== 'dunya-atlasi-paket') throw new Error('Bu dosya bir Dünya Atlası yedeği değil.');
    if (Number(paket.veriBicimi) > VERI_BICIMI) throw new Error('Bu yedek programın daha yeni bir sürümüyle alınmış. Önce programı güncelleyin.');
    if (!kodGecerliMi(paket.evren?.kod)) throw new Error('Yedekteki evren bilgisi bozuk.');
    async function* gunluk(ad: string): AsyncGenerator<Islem> {
      let n = 0;
      for await (const satir of arsiv.satirlar(ad)) {
        n++;
        let i;
        try { i = JSON.parse(satir); } catch { i = null; }
        if (!i || !kodGecerliMi(i.kod) || !kodGecerliMi(i.kurulum) || typeof i.tur !== 'string' || !Number.isInteger(i.sira)) throw new Error(`Yedekte bozuk bir değişiklik var (satır ${n}).`);
        yield { ...i, ikili: i.ikili ? b64Coz(i.ikili) : null };
      }
    }
    const islemler = () => gunluk('islemler.jsonl');
    // Deneme kopyalarının günlükleri (yeni paketlerde). Eski paketlerde yoktur: dallar açıldıkları andaki hâlden kurulur.
    const dallar = (Array.isArray(paket.dallar) ? paket.dallar : [])
      .filter((d: unknown): d is { kod: string; islemSayisi: number } => !!d && kodGecerliMi((d as { kod?: unknown }).kod)
        && Number.isInteger((d as { islemSayisi?: unknown }).islemSayisi) && arsiv.var(`dallar/${(d as { kod: string }).kod}.jsonl`));
    return { paket, arsiv, islemler, dallar, dalGunlugu: (kod: string) => gunluk(`dallar/${kod}.jsonl`) };
  }

  /**
   * Paketin listesinde olup ne paketin içinde ne bu cihazda bulunan görseller. Paketin kendi yazdığı eksik sayısına
   * güvenilmez: listedeki her görsel paketin gerçek içeriğiyle karşılaştırılır. Görselleri ayrı saklanan
   * Günlük yedekte (medyaAyri) görseller pakette değildir: geri yüklemede yedek klasörlerinden alınır, alınamayanlar
   * burada eksik çıkar.
   */
  private async yedektekiEksikGorseller(paket: { medyaAdlari?: unknown }, arsiv: ZipArsivi, bozuk: Set<string> = new Set(), icerigiDenetle = false) {
    if (!Array.isArray(paket.medyaAdlari)) return [];
    const eksik: string[] = [];
    for (const ad of paket.medyaAdlari) {
      if (typeof ad !== 'string' || (arsiv.var(`medya/${ad}`) && !bozuk.has(ad))) continue;
      if (this.medya && /^[0-9a-f]{64}$/.test(ad) && (await this.medya.var(ad))) {
        // Geri yüklemeden sonra: bu cihazdaki kopya bozuksa görsel gelmemiş sayılır.
        if (!icerigiDenetle) continue;
        const v = await this.medya.oku(ad).catch(() => null);
        if (v && (await icerikAdi(v)) === ad) continue;
      }
      eksik.push(ad);
    }
    return eksik;
  }

  /** Günlük yedeğin doğrulaması: paket açılır, her değişiklik satırı okunup denetlenir (bozuksa hata). */
  private async yedekDenetle(veri: Uint8Array | Blob) {
    const { paket, islemler } = await this.paketAc(veri);
    let islemSayisi = 0;
    for await (const _ of islemler()) islemSayisi++;
    return { evrenKod: paket.evren.kod as string, islemSayisi };
  }

  async yedekIncele({ veri }: { veri: Uint8Array | Blob }): Promise<YedekBilgisi> {
    const { paket, arsiv, islemler } = await this.paketAc(veri);
    // Her değişiklik satırı okunup denetlenir (bozuksa hata), ama bellekte biriktirilmez.
    let islemSayisi = 0, olusturma = 0;
    let dalSayisi = 0;
    for await (const i of islemler()) { islemSayisi++; if (i.tur === 'kayit_olustur') olusturma++; if (i.tur === 'dal_olustur') dalSayisi++; }
    const mevcut = this.kurulum.evrenler().find((x) => x.kod === paket.evren.kod);
    const adlar = Array.isArray(paket.medyaAdlari) ? paket.medyaAdlari : null;
    let eksik = await this.yedektekiEksikGorseller(paket, arsiv);
    if (paket.medyaAyri && eksik.length) {
      // Görselleri pakette olmayan günlük yedek: yedek klasörlerinde bulunanlar geri yüklemede oradan alınır.
      const bulunan = new Set<string>();
      for (const k of this.ayriGorselKaynaklari()) { try { for (const a of await k.gorselAdlari()) bulunan.add(a); } catch { /* ulaşılamadı */ } }
      eksik = eksik.filter((a) => !bulunan.has(a));
    }
    const medya = paket.medyaAyri && adlar ? adlar.length : arsiv.adlar.filter((a) => a.startsWith('medya/') && !a.endsWith('.onizleme')).length;
    return {
      evrenKod: paket.evren.kod, evrenAdi: String(paket.evren.ad), tarih: Number(paket.olusturma), islemSayisi,
      // Sıfır da geçerli bir sayıdır (bütün kayıtlar çöp kutusunda); yalnız alanı olmayan eski paketlerde sayılır.
      kayitSayisi: Number.isInteger(paket.kayitSayisi) && paket.kayitSayisi >= 0 ? paket.kayitSayisi : olusturma,
      // Eski paketlerde deneme kopyalarının kendi değişiklikleri yoktur: açıldıkları andaki hâlleriyle gelirler.
      denemeKopyalariEksik: dalSayisi > 0 && !Array.isArray(paket.dallar),
      medyaSayisi: medya, eksikMedya: adlar ? eksik.length : Number(paket.eksikMedya) || 0, mevcut: mevcut ? { kod: mevcut.kod, ad: mevcut.ad } : null,
      veriBicimi: Number(paket.veriBicimi),
    };
  }

  /**
   * Yedeği geri yükler. Evren bu cihazda yoksa kendi koduyla geri gelir; varsa mevcut evrene dokunulmaz,
   * yedek ayrı bir evren olarak açılır (kurtarma alanı, §10.8). İnceledikten sonra "yerine koy" denebilir.
   */
  /**
   * Yedeği geri yükler. Önce bütün yedek okunup denetlenir (bu sırada hiçbir şey yazılmaz); sonra görseller tek tek,
   * ardından değişiklikler parti parti yazılır. Yazma sürerken evren dosyası "yarım" diye işaretlidir: program bu sırada
   * kapanırsa yarım evren listeye girmez ve bir sonraki geri yüklemede silinip baştan kurulur.
   */
  async yedektenYukle({ veri }: { veri: Uint8Array | Blob }) {
    const { paket, arsiv, islemler, dallar, dalGunlugu } = await this.paketAc(veri);
    let sayi = 0, kendi = false;
    const dalKodlari: string[] = [];
    for await (const i of islemler()) {
      sayi++;
      if (i.kurulum === this.kurulum.kod) kendi = true;
      if (i.tur === 'dal_olustur' && kodGecerliMi(i.veri?.kod)) dalKodlari.push(i.veri.kod as string);
    }
    const beklenen = Number.isInteger(paket.islemSayisi) ? paket.islemSayisi : sayi;
    const eksikMesaji = (n: number) => `Bu yedek eksik ya da bozuk: ${beklenen} değişiklikten ${n} tanesi eksiksiz okunabildi. Yedek açılmadı; başka bir yedek deneyin.`;
    if (sayi !== beklenen) throw new Error(eksikMesaji(Math.min(sayi, beklenen)));
    // Deneme kopyalarının günlükleri de önceden okunup denetlenir; eksik olan dal yazılmaz (ana evren yine gelir).
    const dalSayilari = new Map<string, number>();
    for (const d of dallar) {
      let n = 0;
      // Bu cihazın yalnız deneme kopyasında yazdığı değişiklikler de "kendi" sayılır (eski PR #49, bulgu 1).
      try { for await (const i of dalGunlugu(d.kod)) { n++; if (i.kurulum === this.kurulum.kod) kendi = true; } } catch { continue; }
      if (n === d.islemSayisi && dalKodlari.includes(d.kod)) dalSayilari.set(d.kod, n);
    }
    // Yedekte bu cihazın kendi değişiklikleri varsa yedek her zaman ayrı bir evren olarak açılır: bu cihaz o evrende
    // yedekten sonra da yazmış olabilir (Drive'da); aynı kodla açılsaydı yeni yazılar o sıra numaralarını yeniden kullanırdı.
    const ayri = kendi || this.kurulum.evrenler().some((x) => x.kod === paket.evren.kod);
    const kod = ayri ? yeniKod() : paket.evren.kod as string;
    // Ayrı açılan evrenin deneme kopyaları yeni kodlar alır: asıl evrenin deneme kopyalarıyla aynı dosyayı (ve Drive'daki
    // aynı dosyaları) paylaşmasınlar; kopyada yazılan asıl evrene geçmesin.
    const dalHaritasi = new Map(ayri ? dalKodlari.map((k) => [k, yeniKod()] as const) : []);
    const dalKodunu = (i: Islem): Islem => (dalHaritasi.size ? { ...i, veri: kodlariDegistir(i.veri, dalHaritasi) as Islem['veri'] } : i);
    // Görseller tek tek. Bozuk görsel yazılmaz ama kayıtların ve metinlerin geri gelmesini engellemez; eksik sayılır.
    const bozuk = new Set<string>();
    // Günlük yedekte görseller pakette değil: bilinen yedek klasörlerinden (bu bilgisayar, Drive) alınır.
    let klasordeBozuk = new Set<string>();
    if (paket.medyaAyri && Array.isArray(paket.medyaAdlari)) {
      klasordeBozuk = await this.ayriGorselleriGetir(paket.medyaAdlari.filter((a: unknown): a is string => typeof a === 'string' && /^[0-9a-f]{64}$/.test(a)));
    }
    for (const ad of arsiv.adlar) {
      if (!ad.startsWith('medya/') || !this.medya) continue;
      const dosya = ad.slice('medya/'.length);
      if (!/^[0-9a-f]{64}(\.onizleme)?$/.test(dosya)) continue;
      const asil = dosya.replace(/\.onizleme$/, '');
      let icerik: Uint8Array;
      try { icerik = await arsiv.oku(ad); } catch { bozuk.add(asil); continue; }
      if (dosya === asil && (await icerikAdi(icerik)) !== dosya) { bozuk.add(asil); continue; }
      // Bu cihazdaki aynı adlı görsel bozulmuşsa yedekteki sağlam görselle değiştirilir.
      if (await this.medya.var(dosya)) {
        if (dosya !== asil) continue;
        const yerel = await this.medya.oku(dosya).catch(() => null);
        if (yerel && (await icerikAdi(yerel)) === dosya) continue;
      }
      await this.medya.yaz(dosya, icerik);
    }
    // Taşınabilir görüntü: yalnız paketin bildirdiği, bu sürümün tablolarına uyan, baytları özetiyle tutan görüntü ve
    // deneme kopyası kodları değişmeyen durumda kullanılır. Değilse sessizce bütün günlük uygulanır (eski yol).
    let goruntu: { veri: Uint8Array; bilgi: { izdusumSurumu: number; anahtar: [number, string, number]; islemSayisi: number } } | null = null;
    const gb = paket.goruntu;
    if (this.sqlite3 && !dalHaritasi.size && gb && gb.izdusumSurumu === IZDUSUM_SURUMU && Array.isArray(gb.anahtar) && gb.anahtar.length === 3
      && typeof gb.anahtar[0] === 'number' && typeof gb.anahtar[1] === 'string' && typeof gb.anahtar[2] === 'number'
      && gb.islemSayisi === beklenen && typeof gb.ozet === 'string' && arsiv.var(GORUNTU_DOSYASI)) {
      try {
        const v = await arsiv.oku(GORUNTU_DOSYASI);
        if ((await goruntuOzeti(v)) === gb.ozet) goruntu = { veri: v, bilgi: { izdusumSurumu: gb.izdusumSurumu, anahtar: gb.anahtar as [number, string, number], islemSayisi: gb.islemSayisi } };
      } catch { goruntu = null; }
    }
    const e = this.temizEvrenAc(kod);
    const yarimiSil = () => { e.db.close(); for (const ek of ['', '-journal']) this.dosyaSil(`/evren-${kod}.db${ek}`); };
    if (e.islemSayisi() > 0) throw new Error('Bu evren bu cihazda zaten var.');
    e.db.exec("INSERT INTO meta VALUES('yarim', '1') ON CONFLICT(k) DO UPDATE SET v=excluded.v");
    evrenKoduYaz(e.db, kod);
    // Eksik ya da tekrarlanan satırlı yedek yarım bir evren kurar; açılmaz, kurulan yarım evren silinir.
    let alinan = 0, bekleyen = 0;
    try {
      let parti: Islem[] = [];
      for await (const i of islemler()) {
        parti.push(dalKodunu(i));
        if (parti.length >= Hizmet.geriYuklemePartisi) { alinan += e.disaridanAl(parti, !!goruntu).alinan; parti = []; }
      }
      const r = e.disaridanAl(parti, !!goruntu);
      alinan += r.alinan; bekleyen = r.bekleyen;
    } catch (x) { yarimiSil(); throw x; }
    if (bekleyen > 0 || alinan !== sayi || alinan !== beklenen) {
      yarimiSil();
      throw new Error(eksikMesaji(alinan));
    }
    // Günlük eksiksiz alındı; tablolar görüntüden (uymazsa bütün günlükten) kurulur.
    if (goruntu) {
      try { e.goruntudenKur(this.sqlite3!, goruntu.veri, goruntu.bilgi); }
      catch (x) { yarimiSil(); throw x; }
    }
    const adi = (e.db.selectValue("SELECT v FROM evren WHERE k='ad'") as string | undefined) ?? String(paket.evren.ad);
    const gosterilen = ayri ? `${adi} (yedekten, ${new Date(Number(paket.olusturma)).toLocaleDateString('tr-TR')})` : adi;
    if (ayri) e.islemYap([{ tur: 'evren_adlandir', veri: { ad: gosterilen } }]);
    e.db.exec("DELETE FROM meta WHERE k='yarim'");
    this.kurulum.evrenEkle(kod, gosterilen, Number(e.db.selectValue("SELECT v FROM evren WHERE k='olusturma'")) || Date.now());
    this.acik.set(kod, e);
    // Deneme kopyaları kendi günlükleriyle. Bu cihazda dosyası zaten olan dala yalnız eksik değişiklikleri eklenir.
    const gelmeyenDallar: string[] = [];
    for (const eski of dalKodlari) {
      const n = dalSayilari.get(eski);
      if (n === undefined) continue;
      const dk = dalHaritasi.get(eski) ?? eski;
      let d: EvrenVt | null = null;
      try {
        d = this.evrenVt(dk, this.ac(`/evren-${dk}.db`));
        let parti: Islem[] = [];
        for await (const i of dalGunlugu(eski)) {
          parti.push(dalKodunu(i));
          if (parti.length >= Hizmet.geriYuklemePartisi) { d.disaridanAl(parti); parti = []; }
        }
        d.disaridanAl(parti);
        this.kurulum.ayarYaz(`dal_yerel:${dk}`, '1');
        this.acik.set(dk, d);
        this.bagli.set(dk, { tur: 'dal', evren: kod });
      } catch {
        gelmeyenDallar.push((e.db.selectValue('SELECT ad FROM dallar WHERE kod=?', [dk]) as string | undefined) ?? 'Deneme kopyası');
      }
    }
    // Kayıtlar ve metinler eksiksiz geldi; gelmeyen görseller sessizce atlanmaz, listesi sonuçla döner.
    const gelmeyen = await this.yedektekiEksikGorseller(paket, arsiv, bozuk, true);
    return { kod, ayri, eksikGorseller: gelmeyen.filter((a) => !klasordeBozuk.has(a)), bozukGorseller: gelmeyen.filter((a) => klasordeBozuk.has(a)), ...(gelmeyenDallar.length ? { gelmeyenDallar } : {}) };
  }

  /** Geri yüklemede değişiklikler bu büyüklükte partilerle yazılır (sınamalar küçültebilir). */
  static geriYuklemePartisi = 5000;

  /** Geri yüklenen kopyayı asıl evrenin yerine koyar: kopya asıl adı alır, asıl "eski" diye adlanır. Hiçbir şey silinmez. */
  evrenYerineKoy({ kopya, asil }: { kopya: string; asil: string }) {
    if (kopya === asil) throw new Error('Aynı evren.');
    const asilAd = this.evrenBilgisi({ evren: asil }).ad;
    this.evrenBilgisi({ evren: kopya });
    const eski = `${asilAd} (eski, ${new Date().toLocaleDateString('tr-TR')})`;
    this.evrenAdlandir({ evren: asil, ad: eski });
    this.evrenAdlandir({ evren: kopya, ad: asilAd });
  }
  yasananSure({ evren, kisi, olay }: { evren: string; kisi: string; olay: string }) {
    const e = this.evren(evren);
    this.kayitVarMi(e, kisi); this.kayitVarMi(e, olay);
    return kisiYasananSure(this.durumBaglami(evren), kisi, this.olayTarihi(e, olay), olay);
  }
  private uyarlamaBaglami(evren: string): uyarlama.UyarlamaBaglami {
    return { e: this.anaEvren(evren), dalAc: (kod) => this.evren(kod), yaz: (g, k) => { this.yaz(evren, g, k); } };
  }
  uyarlamaListesi({ evren, eser }: { evren: string; eser?: string | null }) { return uyarlama.liste(this.uyarlamaBaglami(evren), eser ?? null); }
  uyarlamaAdaylari({ evren, dal }: { evren: string; dal?: string | null }) { return uyarlama.adaylar(this.uyarlamaBaglami(evren), dal ?? null); }
  uyarlamaYaz({ evren, kod, tanim }: { evren: string; kod?: string | null; tanim: UyarlamaTanimi }) { return uyarlama.yaz(this.uyarlamaBaglami(evren), kod ?? null, tanim); }
  uyarlamaSil({ evren, kod }: { evren: string; kod: string }) { uyarlama.sil(this.uyarlamaBaglami(evren), kod); }
  uyarlamaGozdenGecir({ evren, kod }: { evren: string; kod: string }) { uyarlama.gozdenGecir(this.uyarlamaBaglami(evren), kod); }
  private donusumBaglami(evren: string): donusum.DonusumBaglami {
    return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); }, kayitGirdileri: (k, v) => this.kayitGirdileri(k, v) };
  }
  donusumListesi({ evren, kayit }: { evren: string; kayit: string }) { return donusum.liste(this.evren(evren), kayit); }
  donusumSecenekleri({ evren }: { evren: string }) { return donusum.secenekler(this.evren(evren)); }
  donusumYaz({ evren, kod, tanim, yeniKayitlar }: { evren: string; kod?: string | null; tanim: DonusumGirdisi; yeniKayitlar?: DonusumYeniKaydi[] }) { return donusum.yaz(this.donusumBaglami(evren), kod ?? null, tanim, yeniKayitlar); }
  donusumGeriAl({ evren, kod }: { evren: string; kod: string }) { donusum.geriAl(this.donusumBaglami(evren), kod); }
  kalabalikOku({ evren, kayit, tarih }: { evren: string; kayit: string; tarih?: string | null }) { return kalabalik.oku(this.durumBaglami(evren), kayit, tarih ?? null); }
  kalabalikGozlemYaz({ evren, kod, tanim }: { evren: string; kod?: string | null; tanim: KalabalikGozlemi }) { return kalabalik.yaz(this.durumBaglami(evren), 'gozlem', kod ?? null, tanim); }
  kalabalikOlayYaz({ evren, kod, tanim }: { evren: string; kod?: string | null; tanim: KalabalikOlayi }) { return kalabalik.yaz(this.durumBaglami(evren), 'olay', kod ?? null, tanim); }
  kalabalikKaldir({ evren, kod, bicim, geriYukle }: { evren: string; kod: string; bicim: 'gozlem' | 'olay'; geriYukle?: boolean }) { kalabalik.kaldir(this.durumBaglami(evren), bicim, kod, !!geriYukle); }
  haritaKunyesi({ evren, harita }: { evren: string; harita: string }) { return haritaKunye.haritaKunyesi(this.evren(evren), harita); }
  haritaKunyeleri({ evren }: { evren: string }) { return haritaKunye.haritaKunyeleri(this.evren(evren)); }
  haritaKunyeYaz({ evren, harita, tanim }: { evren: string; harita: string; tanim: HaritaKunyeTanimi | null }) {
    const e = this.evren(evren);
    haritaKunye.haritaKunyeYaz(e, (is, k) => { this.yaz(evren, is, k); }, harita, tanim);
  }
  private surecSorumluBaglami(evren: string): surecSorumlu.SurecSorumluBaglami {
    return { e: this.evren(evren), yaz: (g, k) => this.yaz(evren, g, k) };
  }
  olaySurecSorumlulari({ evren, olay }: { evren: string; olay: string }) { return surecSorumlu.olaySurecSorumlulari(this.evren(evren), olay); }
  surecAdimSorumlusuYaz({ evren, olay, kural, adim, sorumlu }: { evren: string; olay: string; kural: string; adim: string; sorumlu: string | null }) {
    surecSorumlu.surecAdimSorumlusuYaz(this.surecSorumluBaglami(evren), olay, kural, adim, sorumlu);
  }
  surecEngelEkle({ evren, olay, kural, tur, kayit, not }: { evren: string; olay: string; kural: string; tur: SurecEngelTuru; kayit: string; not?: string }) {
    return surecSorumlu.surecEngelEkle(this.surecSorumluBaglami(evren), olay, kural, tur, kayit, not);
  }
  surecEngelDegistir({ evren, olay, kural, tur, kod, kayit, not }: { evren: string; olay: string; kural: string; tur: SurecEngelTuru; kod: string; kayit?: string; not?: string }) {
    surecSorumlu.surecEngelDegistir(this.surecSorumluBaglami(evren), olay, kural, tur, kod, { kayit, not });
  }
  surecEngelSil({ evren, olay, kural, tur, kod }: { evren: string; olay: string; kural: string; tur: SurecEngelTuru; kod: string }) {
    surecSorumlu.surecEngelSil(this.surecSorumluBaglami(evren), olay, kural, tur, kod);
  }
  private kaliciIzBaglami(evren: string): kaliciIz.KaliciIzBaglami {
    const e = this.evren(evren);
    return { e, yaz: (g, k) => { this.yaz(evren, g, k); }, olayTarihi: (kod) => this.olayTarihi(e, kod) };
  }
  olayIzleri({ evren, olay }: { evren: string; olay: string }) { return kaliciIz.olayIzleri(this.kaliciIzBaglami(evren), olay); }
  mekanIzKatmanlari({ evren, yer }: { evren: string; yer: string }) { return kaliciIz.mekanIzKatmanlari(this.kaliciIzBaglami(evren), yer); }
  izKaydiYaz({ evren, ...girdi }: { evren: string; kod?: string | null; olay: string; tur: KaliciIzTuru; ad: string; yer?: string | null; bitis?: string | EvrenTarihi | null; gercekKoken?: string; anlatilanHikaye?: string }) {
    return kaliciIz.izKaydiYaz(this.kaliciIzBaglami(evren), girdi);
  }
  izKaydiSil({ evren, kod }: { evren: string; kod: string }) { kaliciIz.izKaydiSil(this.kaliciIzBaglami(evren), kod); }
  izKaydiGeriYukle({ evren, kod }: { evren: string; kod: string }) { kaliciIz.izKaydiGeriYukle(this.kaliciIzBaglami(evren), kod); }
  private olcekliBaglami(evren: string): olcekli.OlcekliBaglami {
    return { e: this.evren(evren), yaz: (g, k) => { this.yaz(evren, g, k); } };
  }
  olcekliHaritaDurumu({ evren, harita }: { evren: string; harita: string }) { return olcekli.olcekliHaritaDurumu(this.evren(evren), harita); }
  olcekliOlcekYaz({ evren, harita, olcek, varsayilanHizlar }: { evren: string; harita: string; olcek: OlcekliOlcekTanimi | null; varsayilanHizlar?: OlcekliHizKurali[] }) {
    olcekli.olcekliOlcekYaz(this.olcekliBaglami(evren), harita, olcek, varsayilanHizlar);
  }
  olcekliVarsayilanHizYaz({ evren, harita, varsayilanHizlar }: { evren: string; harita: string; varsayilanHizlar: OlcekliHizKurali[] }) {
    olcekli.olcekliVarsayilanHizYaz(this.olcekliBaglami(evren), harita, varsayilanHizlar);
  }
  olcekliAraziYaz({ evren, harita, kod, tanim }: { evren: string; harita: string; kod?: string | null; tanim: OlcekliAraziGirdisi }) {
    return olcekli.olcekliAraziYaz(this.olcekliBaglami(evren), harita, kod, tanim);
  }
  olcekliAraziSil({ evren, kod, geriYukle }: { evren: string; kod: string; geriYukle?: boolean }) {
    olcekli.olcekliAraziSil(this.olcekliBaglami(evren), kod, !!geriYukle);
  }
  olcekliOlcum({ evren, ...a }: { evren: string; harita: string; baslangic: [number, number]; bitis: [number, number]; ulasim?: string | null; mevsim?: string | null; katman?: string | null; izgaraBolumu?: number }) {
    return olcekli.olcekliOlcum(this.evren(evren), a);
  }
  olcekliKonturlar({ evren, ...a }: { evren: string; harita: string; baslangic: [number, number]; ulasim: string; mevsim?: string | null; katman?: string | null; izgaraBolumu?: number }) {
    return olcekli.olcekliKonturlar(this.evren(evren), a);
  }
}
