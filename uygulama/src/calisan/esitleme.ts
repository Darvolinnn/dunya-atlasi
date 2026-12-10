// Drive eşitlemesi (§10). Taşıyıcıdan bağımsızdır: Drive ile de, sınamada bellekteki sahte depo ile de çalışır.
//
// Uzak depodaki dosyalar (hepsi Drive'ın uygulama klasöründe, kullanıcıya görünmez; TK4):
// - parça:    bir kurulumun art arda işlemleri (ilk–son sıra). Yüklendikten sonra değişmez (K15).
// - görüntü:  evrenin bütün işlemleri; hangi işlemlere kadar olduğunu söyler. Yeni kurulum önce bunu indirir.
// - izdüşüm:  sonuç tablolarının sıkıştırılmış taşınabilir SQLite görüntüsü; yeni kurulumu hızlandırır.
// - kurulum:  her kurulumun kendi durum dosyası: adı, son görülme, bu evrende neye kadar aldığı.
// - medya:    içerikle adlandırılmış görseller (§10.12).
// Deneme kopyaları (§9.7) aynı düzenle, kendi kodlarıyla eşitlenir; dosyalarında `ana` özelliği bağlı oldukları
// evreni gösterir. Bir deneme kopyası, ana evreni eşitlenirken ardından eşitlenir.
// Her kurulum yalnızca kendi dosyalarını yazar ve siler; başkasının dosyasına dokunmaz (§10.2).
import { VERI_BICIMI, type Islem } from '../alan/islem';
import { kodGecerliMi } from '../alan/kod';
import { zamanYaz } from '../alan/islem-metni';
import { islemDosyasiOku, islemDosyasiYaz, jsonAc, jsonPaketle, sikistir, sikistirmaAc } from '../alan/paket';
import { goruntuOzeti, type GoruntuBilgisi } from './anlik-goruntu';
import type { EvrenVt } from './evren-vt';
import { IZDUSUM_SURUMU } from './izdusum';
import type { KurulumVt } from './kurulum-vt';
import { icerikAdi, onizlemeAdi, type MedyaDeposu } from './medya';

export const PROTOKOL = 1;
const UYGULAMA = 'dunya-atlasi';
/** Bir kurulumun kaç parçasından sonra yeni anlık görüntü yazılır. */
export const GORUNTU_ARALIGI = 40;
/** Bu işlem sayısının altındaki evrenler için Drive'a `izdusum` yazılmaz (tam günlük zaten <1 sn). */
export const IZDUSUM_ISLEM_ESIGI = 1_000;
/**
 * Bir parçaya en çok bu kadar işlem girer (bir işlem grubu bölünmez); daha çoğu birkaç parçaya bölünür. Bir kurulum son
 * görüntüsünden beri bu kadar işlem gönderdiyse yeni görüntü de yazar: yeni cihaz çok sayıda işlemi tek seferde değil,
 * görüntüden parça parça alır. Sınamalar küçültebilir.
 */
export const sinirlar = { parca: 20_000, /** Görüntüden işlemler bu büyüklükte partilerle alınır. */ parti: 5000, /** Sınamalar küçültebilir. */ izdusumEsigi: IZDUSUM_ISLEM_ESIGI };

export interface UzakDosya { id: string; ad: string; ozellikler: Record<string, string> }

/** Uzak depo (Drive uygulama klasörü). Dosyalar özelliklerle bulunur. */
export interface Tasiyici {
  listele(ozellikler: Record<string, string>): Promise<UzakDosya[]>;
  indir(id: string): Promise<Uint8Array>;
  /** id verilirse o dosyanın içeriğini değiştirir, yoksa yeni dosya oluşturur. */
  yukle(ad: string, ozellikler: Record<string, string>, veri: Uint8Array, id?: string): Promise<UzakDosya>;
  sil(id: string): Promise<void>;
}

/** Google izni yok ya da süresi doldu: yazma sürer, kullanıcı dokununca yenilenir (§10.8, TK3). */
export class IzinHatasi extends Error {}

/** Drive'dan indirilip açılmış ve özeti doğrulanmış taşınabilir izdüşüm görüntüsü. */
export interface HazirGoruntu {
  veri: Uint8Array;
  bilgi: Pick<GoruntuBilgisi, 'izdusumSurumu' | 'anahtar' | 'islemSayisi'>;
}

/** Eşitlemenin hizmetten istediği erişim. */
export interface EsitlemeErisimi {
  kurulum: KurulumVt;
  medya: MedyaDeposu | null;
  evrenVt(kod: string): EvrenVt;
  evrenler(): { kod: string; ad: string }[];
  islemleriAl(evren: string, islemler: Islem[]): { alinan: number; bekleyen: number };
  evreniDisaridanKur(kod: string, islemler: Islem[]): void;
  /**
   * Başka cihazdaki evreni `uygulamasiz` günlük alımı + taşınabilir görüntüyle kurar. SQLite modülü yoksa tanımsızdır.
   * `al` bütün işlem partilerini `ekle`'ye aktarır; bitince `goruntudenKur` (kuyrukla) çalıştırılır.
   */
  evreniGoruntuyleKur?(kod: string, goruntu: HazirGoruntu, al: (ekle: (islemler: Islem[]) => void) => Promise<void>): Promise<boolean>;
  /**
   * Evrenin silinmemiş deneme kopyaları: açıldıkları andaki görülenler (`gordu`) ve bu cihazda bulunup bulunmadığı.
   * Bu cihazda olmayan bir kopya ancak Drive'da dosyası varsa kurulur.
   */
  dallar(evren: string): { kod: string; ad: string; gordu: Record<string, number>; yerel: boolean }[];
  /** Taşınabilir izdüşüm görüntüsü üretir (Drive `izdusum` dosyası için); sqlite3 yoksa null döner. */
  goruntuTasi(evren: string): { veri: Uint8Array; bilgi: Omit<GoruntuBilgisi, 'ozet'> } | null;
}

interface KurulumDosyasi {
  protokol: number; veriBicimi: number; kod: string; ad: string; sonGorulme: number;
  evren: string; evrenAdi: string;
  /** Bu kurulumun bu evrende aldığı işlemler: kurulum → son sıra. */
  aldigi: Record<string, number>;
  /** Bu kurulumun "artık kullanılmıyor" diye işaretlediği kurulumlar (§10.5). */
  kullanimDisi: string[];
  /** Bu kurulumda bu evrende kalınan yer (§5.9); öbür cihazlar en yenisini gösterir. */
  kaldigi?: { zaman: number } & Record<string, unknown>;
}
interface IslemDosyasi { protokol: number; veriBicimi: number; evren: string; kurulum: string; gorulen?: Record<string, number>; islemler: Record<string, unknown>[] }

export interface CihazDurumu { kod: string; ad: string; sonGorulme: number; kullanimDisi: boolean; bekleyen: number; buCihaz: boolean }
export interface EvrenEsitlemeDurumu {
  kod: string; ad: string; esitlenir: boolean; sonEsitleme: number | null;
  /** Bu cihazda yapılıp henüz Drive'a gönderilmemiş değişiklik sayısı (§10.8). */
  yalnizBuCihazda: number;
  /** Gördüğü bir işlem henüz gelmediği için bekleyen değişiklikler. */
  bekleyen: number;
  /** Daha yeni bir program sürümüyle yazılmış, bu sürümün okuyamadığı dosya var. */
  guncellemeGerekli: boolean;
  cihazlar: CihazDurumu[];
  /** Bu cihazdaki deneme kopyaları (§9.7); ana evrenle birlikte eşitlenir. */
  denemeler: { kod: string; ad: string; yalnizBuCihazda: number; bekleyen: number }[];
}

const ozellikYap = (evren: string, tur: string, ek: Record<string, string> = {}) => ({ uygulama: UYGULAMA, evren, tur, ...ek });

/** Bir cihazda bu süre içinde eşitlenmiş evren Drive'dan silinmez (K42): o cihazda hâlâ olabilir. */
export const SILME_BEKLEMESI = 14 * 24 * 60 * 60_000;

export class Esitleme {
  constructor(private readonly x: EsitlemeErisimi, private readonly tasiyici: Tasiyici | null) {}
  /** Bu oturumda içeriği doğrulanmış yerel görseller (`evren:ad`); her eşitlemede yeniden okunmasın. */
  private readonly dogrulananGorseller = new Set<string>();

  private get t(): Tasiyici {
    if (!this.tasiyici) throw new IzinHatasi('Google Drive bağlantısı yok.');
    return this.tasiyici;
  }

  private get kurulum() { return this.x.kurulum; }
  private ayar(k: string) { return this.kurulum.ayar(k); }

  esitlenirMi(evren: string) { return this.ayar(`esitle:${evren}`) !== '0'; }
  gonderilen(evren: string) { return Number(this.ayar(`gonderilen:${evren}`) ?? 0); }

  /** Drive'da olup bu cihazda olmayan evrenler (kurulum dosyalarından bulunur). */
  async uzakEvrenler(): Promise<{ kod: string; ad: string; sonGorulme: number }[]> {
    const yerel = new Set(this.x.evrenler().map((e) => e.kod));
    const sonuc = new Map<string, { kod: string; ad: string; sonGorulme: number }>();
    for (const d of await this.t.listele({ uygulama: UYGULAMA, tur: 'kurulum' })) {
      const evren = d.ozellikler.evren;
      if (!kodGecerliMi(evren) || yerel.has(evren) || d.ozellikler.ana) continue; // deneme kopyası ayrı bir evren değildir
      const zaman = Number(d.ozellikler.zaman) || 0;
      const onceki = sonuc.get(evren);
      if (!onceki || onceki.sonGorulme < zaman) sonuc.set(evren, { kod: evren, ad: d.ozellikler.evrenAdi || 'Adsız evren', sonGorulme: zaman });
    }
    return [...sonuc.values()];
  }

  /**
   * Hiçbir cihazda olmayan bir evrenin Drive'daki bütün dosyalarını (deneme kopyaları dahil) siler (K42). Bu cihazdaki
   * evren silinmez; son `SILME_BEKLEMESI` içinde bir cihazda eşitlenmiş evren de silinmez (o cihazda hâlâ olabilir).
   * `once`, eşitleme dosyalarından önce silinecekleri (Drive yedekleri) siler. Kurulum dosyaları en son silinir:
   * yarıda kalırsa evren listede kalır, silme yeniden denenebilir.
   */
  async uzakEvreniSil(evren: string, once: (kodlar: string[]) => Promise<void> = async () => {}) {
    if (!kodGecerliMi(evren)) throw new Error('Evren bulunamadı.');
    if (this.x.evrenler().some((e) => e.kod === evren)) throw new Error('Bu evren bu cihazda. Drive\'dan silmek için önce bu cihazdan kaldırın.');
    const simdi = Date.now();
    const yakin = (await this.t.listele({ uygulama: UYGULAMA, tur: 'kurulum', evren }))
      .map((d) => ({ kod: d.ozellikler.kurulum, zaman: Number(d.ozellikler.zaman) || 0 }))
      .filter((k) => simdi - k.zaman < SILME_BEKLEMESI).sort((a, b) => b.zaman - a.zaman)[0];
    if (yakin) {
      const ad = yakin.kod ? this.kurulum.kurulumAdi(yakin.kod) : null;
      throw new Error(`Bu evren ${zamanYaz(yakin.zaman)} tarihinde ${ad ? `“${ad}” cihazında` : 'başka bir cihazda'} eşitlendi; orada hâlâ duruyor olabilir. Drive'dan yalnız 14 günden uzun süredir hiçbir cihazda eşitlenmemiş evrenler silinir.`);
    }
    const dallar = new Set((await this.t.listele({ uygulama: UYGULAMA, ana: evren })).map((d) => d.ozellikler.evren).filter((k) => kodGecerliMi(k) && k !== evren));
    const kodlar = [...dallar, evren];
    await once(kodlar);
    const dosyalar: UzakDosya[] = [];
    for (const kod of kodlar) dosyalar.push(...await this.t.listele({ uygulama: UYGULAMA, evren: kod }));
    const kurulumMu = (d: UzakDosya) => d.ozellikler.tur === 'kurulum';
    for (const d of [...dosyalar.filter((d) => !kurulumMu(d)), ...dosyalar.filter(kurulumMu)]) await this.t.sil(d.id);
  }

  /**
   * Drive'daki bir evreni bu cihaza indirir. Uyumlu bir `izdusum` görüntüsü varsa günlüğü `uygulamasiz` alıp tabloları
   * görüntü + kuyruktan kurar; yoksa ya da görüntü okunamazsa eski yolla (tam günlükten) kurar. Görüntüdeki işlemler
   * parti parti alınır (çok büyük evren belleğe tek seferde alınmaz).
   */
  async evreniIndir(evren: string) {
    if (!kodGecerliMi(evren)) throw new Error('Evren bulunamadı.');
    const dosyalar = await this.t.listele({ uygulama: UYGULAMA, evren });
    const izdusum = this.x.evreniGoruntuyleKur ? await this.enIyiIzdusumuIndir(dosyalar) : null;
    let kuruldu = false;
    if (izdusum && this.x.evreniGoruntuyleKur) {
      kuruldu = await this.x.evreniGoruntuyleKur(evren, izdusum, async (ekle) => {
        await this.uzakIslemler(dosyalar, {}, (islemler) => { if (islemler.length) ekle(islemler); });
      });
    } else {
      await this.uzakIslemler(dosyalar, {}, (islemler) => {
        if (!islemler.length) return;
        if (!kuruldu) { this.x.evreniDisaridanKur(evren, islemler); kuruldu = true; }
        else this.x.islemleriAl(evren, islemler);
      });
    }
    if (!kuruldu) throw new Error('Bu evrenin Drive\'da okunabilir değişikliği yok.');
    this.kurulum.ayarYaz(`esitle:${evren}`, '1');
    await this.evreniEsitle(evren);
  }

  /**
   * Drive listesinde sürümü bu programla aynı olan en kapsamlı (en çok işlemli, eşitlikte en yeni) `izdusum` dosyasını
   * indirir, sıkıştırmasını açar ve SHA-256 özetini doğrular. Uygun dosya yoksa ya da indirme/açma/özet hatasında
   * `null` döner (çağıran tam günlük yoluna düşer).
   */
  private async enIyiIzdusumuIndir(dosyalar: UzakDosya[]): Promise<HazirGoruntu | null> {
    const adaylar = dosyalar
      .filter((d) => d.ozellikler.tur === 'izdusum' && Number(d.ozellikler.izdusumSurumu) === IZDUSUM_SURUMU)
      .map((d) => ({
        d,
        saat: Number(d.ozellikler.saat),
        aKurulum: d.ozellikler.aKurulum,
        sira: Number(d.ozellikler.sira),
        islem: Number(d.ozellikler.islem),
        zaman: Number(d.ozellikler.zaman) || 0,
        ozet: d.ozellikler.ozet,
      }))
      .filter((a) => Number.isInteger(a.saat) && kodGecerliMi(a.aKurulum) && Number.isInteger(a.sira) && a.sira > 0
        && Number.isInteger(a.islem) && a.islem > 0 && typeof a.ozet === 'string' && a.ozet.length > 0)
      .sort((a, b) => b.islem - a.islem || b.zaman - a.zaman);
    const secilen = adaylar[0];
    if (!secilen) return null;
    try {
      const sikistirilmis = await this.t.indir(secilen.d.id);
      const veri = await sikistirmaAc(sikistirilmis);
      if ((await goruntuOzeti(veri)) !== secilen.ozet) {
        console.warn(`[esitleme] İzdüşüm özeti tutmuyor (${secilen.d.ad}), günlükten kuruluyor.`);
        return null;
      }
      return {
        veri,
        bilgi: {
          izdusumSurumu: IZDUSUM_SURUMU,
          anahtar: [secilen.saat, secilen.aKurulum, secilen.sira],
          islemSayisi: secilen.islem,
        },
      };
    } catch (err) {
      console.warn(`[esitleme] İzdüşüm indirilemedi veya açılamadı (${secilen.d.ad}), günlükten kuruluyor: ${err instanceof Error ? err.message : String(err)}`);
      return null;
    }
  }

  /**
   * Görülenlerden sonraki işlemleri uzak dosyalardan toplar; gerekirse önce anlık görüntüyü kullanır. `al` verilirse
   * görüntünün işlemleri uygulama sırasıyla parti parti, ardından parçaların işlemleri birlikte ona verilir.
   */
  private async uzakIslemler(dosyalar: UzakDosya[], gorulen: Record<string, number>, al?: (islemler: Islem[]) => void): Promise<Islem[]> {
    const parcalar = dosyalar.filter((d) => d.ozellikler.tur === 'parca' && kodGecerliMi(d.ozellikler.kurulum))
      .map((d) => ({ d, kurulum: d.ozellikler.kurulum, ilk: Number(d.ozellikler.ilk), son: Number(d.ozellikler.son) }))
      .filter((p) => Number.isInteger(p.ilk) && Number.isInteger(p.son) && p.son >= p.ilk);
    const islemler: Islem[] = [];
    // Tek tek eklenir: push(...dizi) çok büyük dizide yığını taşırır.
    const ekle = al ?? ((l: Islem[]) => { for (const i of l) islemler.push(i); });
    const elde = { ...gorulen };
    // Parçalar bir kurulum için baştan art arda gelmiyorsa (eski parçalar temizlenmiş) görüntü gerekir.
    const bosluk = (g: Record<string, number>) => {
      const kurulumlar = new Set(parcalar.map((p) => p.kurulum));
      for (const k of kurulumlar) {
        let son = g[k] ?? 0;
        for (const p of parcalar.filter((x) => x.kurulum === k).sort((a, b) => a.ilk - b.ilk)) {
          if (p.son <= son) continue;
          if (p.ilk > son + 1) return true;
          son = p.son;
        }
      }
      return false;
    };
    // Parçaların ulaşamadığı işlemleri bir görüntü kapsıyorsa (ör. parçası hiç yüklenmemiş bir yazarın işlemleri) görüntü gerekir.
    const eksikKapsam = () => {
      const k = this.goruntuKapsami(dosyalar);
      const ulasilan = { ...elde };
      for (const p of [...parcalar].sort((a, b) => a.ilk - b.ilk)) if (p.ilk <= (ulasilan[p.kurulum] ?? 0) + 1) ulasilan[p.kurulum] = Math.max(ulasilan[p.kurulum] ?? 0, p.son);
      return Object.entries(k).some(([x, s]) => (ulasilan[x] ?? 0) < s);
    };
    // Görüntü, eldekinin ötesinde en çok işlemi kapsayandır (zamanına bakılmaz: cihaz saatleri tutmayabilir). Bir görüntü
    // boşluğu kapatmazsa (ör. bir cihazın görüntüsü öbürünün temizlenmiş parçalarını kapsamıyor) sıradaki de okunur.
    const okunan = new Set<string>();
    while (bosluk(elde) || !Object.keys(elde).length || eksikKapsam()) {
      const katki = (d: UzakDosya) => Object.entries(d.ozellikler).reduce((n, [a, v]) =>
        (a.startsWith('s_') && kodGecerliMi(a.slice(2)) ? n + Math.max(0, (Number(v) || 0) - (elde[a.slice(2)] ?? 0)) : n), 0);
      const goruntu = dosyalar.filter((d) => d.ozellikler.tur === 'goruntu' && !okunan.has(d.id))
        .map((d) => ({ d, n: katki(d) })).filter((x) => x.n > 0 || !okunan.size)
        .sort((a, b) => b.n - a.n || Number(b.d.ozellikler.zaman) - Number(a.d.ozellikler.zaman))[0]?.d;
      if (!goruntu) break;
      okunan.add(goruntu.id);
      const once = { ...elde };
      const g = await this.dosyaOku(goruntu, (parti) => ekle(parti.filter((i) => (once[i.kurulum] ?? 0) < i.sira)));
      for (const [k, s] of Object.entries(g.gorulen ?? {})) elde[k] = Math.max(elde[k] ?? 0, s);
    }
    const parcaIslemleri: Islem[] = [];
    for (const p of parcalar.sort((a, b) => a.kurulum.localeCompare(b.kurulum) || a.ilk - b.ilk)) {
      if (p.son <= (elde[p.kurulum] ?? 0)) continue;
      const dosya = await this.dosyaOku(p.d);
      for (const i of dosya.islemler) if (i.sira > (elde[p.kurulum] ?? 0)) parcaIslemleri.push(i);
    }
    if (parcaIslemleri.length) ekle(parcaIslemleri);
    return islemler;
  }

  /** İşlem dosyasını okur; `her` verilirse işlemler parti parti ona verilir. Yeni sürümün dosyası okunmaz. */
  private async dosyaOku(d: UzakDosya, her?: (islemler: Islem[]) => void): Promise<{ islemler: Islem[]; gorulen?: Record<string, number> }> {
    const x = await islemDosyasiOku(await this.t.indir(d.id), {
      her, parti: sinirlar.parti,
      basliktan: (b) => { if (Number(b.protokol) > PROTOKOL || Number(b.veriBicimi) > VERI_BICIMI) throw new GuncellemeGerekli(); },
    });
    return { islemler: x.islemler, gorulen: x.baslik.gorulen as Record<string, number> | undefined };
  }

  /** Bir evreni eşitler: önce alır, sonra gönderir; görseller, görüntü, kurulum dosyası ve temizlik. */
  async evreniEsitle(evren: string): Promise<void> {
    if (!this.esitlenirMi(evren)) return;
    await this.birimEsitle(evren, null);
    // Deneme kopyaları: bu cihazda olanlar ya da Drive'da dosyası olanlar.
    for (const d of this.x.dallar(evren)) {
      if (!d.yerel && !(await this.t.listele({ uygulama: UYGULAMA, evren: d.kod })).length) continue;
      // Kopyanın açıldığı andaki işlemler ana evrenle birlikte zaten gider; gönderilecekler ondan sonrakilerdir.
      const ben = this.kurulum.kod;
      if (this.ayar(`gonderilen:${d.kod}`) === undefined) this.kurulum.ayarYaz(`gonderilen:${d.kod}`, String(d.gordu[ben] ?? 0));
      await this.birimEsitle(d.kod, evren);
    }
  }

  /** Bir evreni ya da deneme kopyasını (`ana` verilirse) eşitler. */
  private async birimEsitle(evren: string, ana: string | null): Promise<void> {
    const e = this.x.evrenVt(evren);
    const ben = this.kurulum.kod;
    const ozellik = (kod: string, tur: string, ek: Record<string, string> = {}) => ozellikYap(kod, tur, ana ? { ...ek, ana } : ek);
    let dosyalar = await this.t.listele({ uygulama: UYGULAMA, evren });

    // 1. Al.
    let guncellemeGerekli = false;
    try {
      // Bu kurulumun kendi parçaları yalnızca burada yoksa alınır (ör. evren kaldırılıp yeniden indirildiyse deneme
      // kopyasında bu cihazın yaptıkları yalnızca Drive'dadır; alınmazsa sıra numaraları yeniden kullanılırdı).
      const yerel = e.gorulenler();
      const gelen = await this.uzakIslemler(dosyalar.filter((d) => d.ozellikler.kurulum !== ben || d.ozellikler.tur === 'goruntu'
        || Number(d.ozellikler.son) > (yerel[ben] ?? 0)), yerel);
      if (gelen.length) this.x.islemleriAl(evren, gelen);
    } catch (err) {
      if (!(err instanceof GuncellemeGerekli)) throw err;
      guncellemeGerekli = true;
    }
    this.kurulum.ayarYaz(`guncelleme:${evren}`, guncellemeGerekli ? '1' : '0');

    // 2. Gönder: bu kurulumun gönderilmemiş işlemleri; çoksa birkaç parçaya bölünerek (bir işlem grubu bölünmez, §10.4).
    // Her parçadan sonra neye kadar gönderildiği yazılır: gönderme yarıda kesilirse kalan yerden sürer.
    const kendiParcalari = dosyalar.filter((d) => d.ozellikler.tur === 'parca' && d.ozellikler.kurulum === ben);
    let gonderilen = Math.max(this.gonderilen(evren), ...kendiParcalari.map((d) => Number(d.ozellikler.son) || 0));
    while ((e.gorulenler()[ben] ?? 0) > gonderilen) {
      const islemler = e.kurulumIslemleri(ben, gonderilen, sinirlar.parca);
      if (!islemler.length) break;
      const ilk = islemler[0].sira, son = islemler[islemler.length - 1].sira;
      const veri = await islemDosyasiYaz({ protokol: PROTOKOL, veriBicimi: VERI_BICIMI, evren, kurulum: ben } satisfies Omit<IslemDosyasi, 'islemler'>, [islemler]);
      const d = await this.t.yukle(`${UYGULAMA}-${evren}-parca-${ben}-${ilk}-${son}`, ozellik(evren, 'parca', { kurulum: ben, ilk: String(ilk), son: String(son) }), veri);
      dosyalar = [...dosyalar, d];
      gonderilen = son;
      this.kurulum.ayarYaz(`gonderilen:${evren}`, String(gonderilen));
    }
    this.kurulum.ayarYaz(`gonderilen:${evren}`, String(gonderilen));

    // 3. Görseller: eksik olanlar iki yönde (Windows ve tablette hepsi indirilir, §10.12).
    await this.medyaEsitle(evren, e, dosyalar, ozellik);

    // 4. Kurulum dosyaları: öbür cihazların adları ve neye kadar aldıkları.
    const kurulumDosyalari = await this.kurulumDosyalari(dosyalar);
    const kullanimDisi = new Set(kurulumDosyalari.flatMap((k) => k.kullanimDisi));
    for (const k of this.kullanimDisiListesi()) kullanimDisi.add(k);
    for (const k of kurulumDosyalari) if (k.kod !== ben) this.kurulum.kurulumKaydet(k.kod, k.ad, k.sonGorulme);
    this.kaldigiYeriAl(evren, kurulumDosyalari.filter((k) => k.kod !== ben));
    const simdi = Date.now();
    let kaldigi: KurulumDosyasi['kaldigi'];
    try { kaldigi = JSON.parse(this.ayar(`kaldigi:${evren}`) ?? 'null') ?? undefined; } catch { kaldigi = undefined; }
    const benim: KurulumDosyasi = {
      protokol: PROTOKOL, veriBicimi: VERI_BICIMI, kod: ben, ad: this.kurulum.ad, sonGorulme: simdi, evren,
      evrenAdi: (e.db.selectValue("SELECT v FROM evren WHERE k='ad'") as string) ?? '', aldigi: e.gorulenler(),
      kullanimDisi: this.kullanimDisiListesi(), kaldigi,
    };
    const benimkiler = dosyalar.filter((d) => d.ozellikler.tur === 'kurulum' && d.ozellikler.kurulum === ben)
      .sort((a, b) => Number(b.ozellikler.zaman) - Number(a.ozellikler.zaman));
    await this.t.yukle(`${UYGULAMA}-${evren}-kurulum-${ben}`, ozellik(evren, 'kurulum', { kurulum: ben, zaman: String(simdi), evrenAdi: benim.evrenAdi.slice(0, 100) }),
      await jsonPaketle(benim), benimkiler[0]?.id);
    // Yanıtı yolda kaybolup yeniden denenen bir yükleme durum dosyasını ikilemiş olabilir: fazlası silinir. Kalsaydı
    // güncellenmeyen kopya öbür cihazlara bu cihazı iki kez gösterir ve eski parçaların temizliğini sonsuza dek durdururdu.
    for (const d of benimkiler.slice(1)) await this.t.sil(d.id);
    this.kurulum.ayarYaz(`cihazlar:${evren}`, JSON.stringify([...kurulumDosyalari.filter((k) => k.kod !== ben), benim]
      .map((k) => ({ kod: k.kod, ad: k.ad, sonGorulme: k.sonGorulme, aldigi: k.aldigi }))));

    // 5. Anlık görüntü: Drive'da olmayan başka kurulum işlemleri varsa (ör. yedekten gelen evren) ya da bu
    // kurulumun son görüntüden beri çok parçası olduysa.
    const goruntuler = dosyalar.filter((d) => d.ozellikler.tur === 'goruntu');
    const kapsama = this.kapsama(dosyalar);
    const tum = e.gorulenler();
    const enFazlaNo = e.sonNo(); // görüntü tam bu anın günlüğü olur; aradaki yazılar karışmaz
    const eksikVar = Object.entries(tum).some(([k, s]) => (kapsama[k] ?? 0) < s);
    const kendiGoruntum = goruntuler.filter((d) => d.ozellikler.kurulum === ben);
    const sonGoruntuSirasi = Math.max(0, ...kendiGoruntum.map((d) => Number(d.ozellikler[`s_${ben}`]) || 0));
    const yeniParca = kendiParcalari.filter((d) => Number(d.ozellikler.ilk) > sonGoruntuSirasi).length;
    let yeniGoruntu: UzakDosya | null = null;
    if (eksikVar || yeniParca >= GORUNTU_ARALIGI || gonderilen - sonGoruntuSirasi >= sinirlar.parca) {
      const veri = await islemDosyasiYaz({ protokol: PROTOKOL, veriBicimi: VERI_BICIMI, evren, kurulum: ben, gorulen: tum } satisfies Omit<IslemDosyasi, 'islemler'>,
        e.islemSayfalari(undefined, enFazlaNo));
      yeniGoruntu = await this.t.yukle(`${UYGULAMA}-${evren}-goruntu-${ben}-${simdi}`,
        ozellik(evren, 'goruntu', { kurulum: ben, zaman: String(simdi), ...Object.fromEntries(Object.entries(tum).slice(0, 24).map(([k, s]) => [`s_${k}`, String(s)])) }), veri);
      for (const d of kendiGoruntum) await this.t.sil(d.id); // yalnızca kendi eski görüntülerimi
      dosyalar = [...dosyalar.filter((d) => !kendiGoruntum.includes(d)), yeniGoruntu];
    }

    // 5b. Taşınabilir izdüşüm görüntüsü: eşik üstü evrenlerde yeni `goruntu` ile birlikte ya da Drive'da
    // bu sürümle uyumlu hiç `izdusum` yoksa bir kez yüklenir. Yalnız hızlandırmadır; hata eşitlemeyi durdurmaz.
    const izdusumler = dosyalar.filter((d) => d.ozellikler.tur === 'izdusum');
    const uyumluIzdusumVar = izdusumler.some((d) => Number(d.ozellikler.izdusumSurumu) === IZDUSUM_SURUMU);
    if (e.islemSayisi() >= sinirlar.izdusumEsigi && (yeniGoruntu !== null || !uyumluIzdusumVar)) {
      try {
        const g = this.x.goruntuTasi(evren);
        if (g && g.bilgi.islemSayisi >= sinirlar.izdusumEsigi) {
          const [ozet, sikistirilmis] = await Promise.all([goruntuOzeti(g.veri), sikistir(g.veri)]);
          const yeniIzdusum = await this.t.yukle(
            `${UYGULAMA}-${evren}-izdusum-${ben}-${simdi}`,
            ozellik(evren, 'izdusum', {
              kurulum: ben,
              zaman: String(simdi),
              izdusumSurumu: String(g.bilgi.izdusumSurumu),
              saat: String(g.bilgi.anahtar[0]),
              aKurulum: g.bilgi.anahtar[1],
              sira: String(g.bilgi.anahtar[2]),
              islem: String(g.bilgi.islemSayisi),
              ozet,
            }),
            sikistirilmis,
          );
          const kendiIzdusumlerim = izdusumler.filter((d) => d.ozellikler.kurulum === ben);
          for (const d of kendiIzdusumlerim) await this.t.sil(d.id); // yalnızca kendi eski izdüşümlerimi (§10.2)
          dosyalar = [...dosyalar.filter((d) => !kendiIzdusumlerim.includes(d)), yeniIzdusum];
        }
      } catch (err) {
        console.warn(`[esitleme] İzdüşüm görüntüsü yüklenemedi (${evren}): ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    // 6. Temizlik (§10.2): kendi parçalarımdan, bütün etkin kurulumların aldığı ve bir görüntünün kapsadığı
    // olanlar silinir. Kullanım dışı kurulumlar beklenmez (§10.5).
    const etkin = [...kurulumDosyalari.filter((k) => k.kod !== ben), benim].filter((k) => !kullanimDisi.has(k.kod));
    const goruntuKapsami = this.goruntuKapsami(dosyalar);
    for (const d of kendiParcalari) {
      const son = Number(d.ozellikler.son);
      if ((goruntuKapsami[ben] ?? 0) < son) continue;
      if (!etkin.every((k) => (k.aldigi[ben] ?? 0) >= son)) continue;
      await this.t.sil(d.id);
    }
    this.kurulum.ayarYaz(`son_esitleme:${evren}`, String(Date.now()));
  }

  /** Uzak depodaki parça ve görüntülerin kapsadığı işlemler: kurulum → son sıra. */
  private kapsama(dosyalar: UzakDosya[]) {
    const k = this.goruntuKapsami(dosyalar);
    const parcalar = dosyalar.filter((d) => d.ozellikler.tur === 'parca')
      .map((d) => ({ kurulum: d.ozellikler.kurulum, ilk: Number(d.ozellikler.ilk), son: Number(d.ozellikler.son) })).sort((a, b) => a.ilk - b.ilk);
    for (const p of parcalar) if (p.ilk <= (k[p.kurulum] ?? 0) + 1) k[p.kurulum] = Math.max(k[p.kurulum] ?? 0, p.son);
    return k;
  }
  private goruntuKapsami(dosyalar: UzakDosya[]) {
    const k: Record<string, number> = {};
    for (const d of dosyalar.filter((x) => x.ozellikler.tur === 'goruntu')) {
      // Görüntünün kapsadığı işlemler özelliklerinde yazılıdır: s_<kurulum> = son sıra.
      for (const [a, v] of Object.entries(d.ozellikler)) {
        if (a.startsWith('s_') && kodGecerliMi(a.slice(2)) && Number.isInteger(Number(v))) k[a.slice(2)] = Math.max(k[a.slice(2)] ?? 0, Number(v));
      }
    }
    return k;
  }

  private async kurulumDosyalari(dosyalar: UzakDosya[]): Promise<KurulumDosyasi[]> {
    // Bir kurulumun birden çok durum dosyası varsa (ikilenmiş yükleme) en son güncelleneni geçerlidir.
    const sonuc = new Map<string, KurulumDosyasi>();
    for (const d of dosyalar.filter((x) => x.ozellikler.tur === 'kurulum' && kodGecerliMi(x.ozellikler.kurulum))) {
      try {
        const k = await jsonAc<KurulumDosyasi>(await this.t.indir(d.id));
        if (k.kod !== d.ozellikler.kurulum) continue;
        const o = sonuc.get(k.kod);
        if (!o || Number(k.sonGorulme) > Number(o.sonGorulme)) sonuc.set(k.kod, { ...k, ad: String(k.ad).slice(0, 100), kullanimDisi: Array.isArray(k.kullanimDisi) ? k.kullanimDisi : [] });
      } catch { /* okunamayan durum dosyası atlanır */ }
    }
    return [...sonuc.values()];
  }

  private async medyaEsitle(evren: string, e: EvrenVt, dosyalar: UzakDosya[], ozellik: typeof ozellikYap) {
    const depo = this.x.medya;
    if (!depo) return;
    const uzak = new Map(dosyalar.filter((d) => d.ozellikler.tur === 'medya').map((d) => [d.ozellikler.ad, d]));
    const adlar = (e.db.selectObjects('SELECT ad FROM medya') as { ad: string }[]).map((r) => r.ad);
    for (const ad of adlar) {
      for (const dosya of [ad, onizlemeAdi(ad)]) {
        const yerelde = await depo.var(dosya);
        const d = uzak.get(dosya);
        if (yerelde && !d) {
          const veri = await depo.oku(dosya);
          // İçeriği adıyla tutmayan (bozuk) görsel Drive'a gönderilmez; bozukluk öbür cihazlara yayılmasın.
          if (veri && (dosya !== ad || (await icerikAdi(veri)) === ad)) await this.t.yukle(`${UYGULAMA}-${evren}-medya-${dosya}`, ozellik(evren, 'medya', { ad: dosya }), veri);
        } else if (!yerelde && d) {
          const veri = await this.t.indir(d.id);
          // İçerikle adlandırıldığı için bozuk ya da değiştirilmiş görsel kabul edilmez.
          if (dosya === ad && (await icerikAdi(veri)) !== ad) continue;
          await depo.yaz(dosya, veri);
        } else if (yerelde && d && dosya === ad && !this.dogrulananGorseller.has(`${evren}:${ad}`)) {
          // Bu cihazdaki görsel bozulmuşsa (içeriği adını tutmuyorsa) Drive'daki sağlam kopyayla değiştirilir.
          const yerel = await depo.oku(dosya);
          if (yerel && (await icerikAdi(yerel)) === ad) { this.dogrulananGorseller.add(`${evren}:${ad}`); continue; }
          const veri = await this.t.indir(d.id);
          if ((await icerikAdi(veri)) !== ad) continue;
          await depo.yaz(dosya, veri);
          this.dogrulananGorseller.add(`${evren}:${ad}`);
        }
      }
    }
  }

  /** Öbür cihazlarda kalınan yerlerin en yenisi saklanır; bu cihazdakinden yeniyse Masa'da o gösterilir. */
  private kaldigiYeriAl(evren: string, digerleri: KurulumDosyasi[]) {
    let mevcut = 0;
    try { mevcut = Number(JSON.parse(this.ayar(`kaldigi_uzak:${evren}`) ?? 'null')?.zaman) || 0; } catch { /* yok */ }
    for (const k of digerleri) {
      const y = k.kaldigi;
      if (!y || typeof y !== 'object' || !(Number(y.zaman) > mevcut)) continue;
      mevcut = Number(y.zaman);
      this.kurulum.ayarYaz(`kaldigi_uzak:${evren}`, JSON.stringify({ ...y, cihaz: k.kod }));
    }
  }

  private kullanimDisiListesi(): string[] {
    try { return JSON.parse(this.ayar('kullanim_disi') ?? '[]'); } catch { return []; }
  }
  kullanimDisiIsaretle(kod: string, disi: boolean) {
    const l = new Set(this.kullanimDisiListesi());
    if (disi) l.add(kod); else l.delete(kod);
    this.kurulum.ayarYaz('kullanim_disi', JSON.stringify([...l]));
  }

  /** Görünen eşitleme durumu (§10.8). */
  durum(evren: string, ad: string): EvrenEsitlemeDurumu {
    const ben = this.kurulum.kod;
    const e = this.x.evrenVt(evren);
    const gorulen = e.gorulenler();
    const gonderilen = this.gonderilen(evren);
    let cihazlar: { kod: string; ad: string; sonGorulme: number; aldigi: Record<string, number> }[] = [];
    try { cihazlar = JSON.parse(this.ayar(`cihazlar:${evren}`) ?? '[]'); } catch { /* yok */ }
    const disi = new Set(this.kullanimDisiListesi());
    const sonEsitleme = this.ayar(`son_esitleme:${evren}`);
    return {
      kod: evren, ad, esitlenir: this.esitlenirMi(evren), sonEsitleme: sonEsitleme ? Number(sonEsitleme) : null,
      yalnizBuCihazda: Math.max(0, (gorulen[ben] ?? 0) - gonderilen), bekleyen: e.bekleyenSayisi(),
      guncellemeGerekli: this.ayar(`guncelleme:${evren}`) === '1',
      cihazlar: cihazlar.map((c) => ({
        kod: c.kod, ad: c.kod === ben ? this.kurulum.ad : (this.kurulum.kurulumAdi(c.kod) ?? c.ad), sonGorulme: c.sonGorulme, kullanimDisi: disi.has(c.kod), buCihaz: c.kod === ben,
        // Bu cihazın gönderdiği değişikliklerden o cihazın henüz almadıkları.
        bekleyen: c.kod === ben ? 0 : Math.max(0, gonderilen - (c.aldigi[ben] ?? 0)),
      })),
      // Dosyası bu cihazda olmayan deneme kopyası açılmaz (açmak boş dosya yaratır).
      denemeler: this.x.dallar(evren).filter((d) => d.yerel || this.ayar(`gonderilen:${d.kod}`) !== undefined).map((d) => {
        const de = this.x.evrenVt(d.kod);
        const gonderildi = Number(this.ayar(`gonderilen:${d.kod}`) ?? d.gordu[ben] ?? 0);
        return { kod: d.kod, ad: d.ad, yalnizBuCihazda: Math.max(0, (de.gorulenler()[ben] ?? 0) - gonderildi), bekleyen: de.bekleyenSayisi() };
      }),
    };
  }
}

export class GuncellemeGerekli extends Error {
  constructor() { super('Bu evrenin bazı değişiklikleri programın daha yeni bir sürümüyle yazılmış. Verileriniz korundu; program güncellenince okunacak.'); }
}
