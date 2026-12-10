// İşlemlerin kullanıcıya gösterilen açıklaması. Programlama terimi kullanılmaz (§10.7).
import { KARARLAR, KURGU_TURLERI, turBul } from './turler';
import { iliskiTuruBul } from './iliski-turleri';

const derlemeAdi = (t: unknown) => t === 'pano' ? 'görsel panosu' : t === 'tuval' ? 'panosu' : 'gezintisi';
type Aciklayici = (veri: Record<string, unknown>, ad: (kod: unknown) => string) => string;

const ALAN_ADI: Record<string, string> = { ad: 'Ad', tur: 'Tür', ozet: 'Kısa özet', okunus: 'Okunuş', karar: 'Karar durumu' };
const kararAdi = (k: unknown) => KARARLAR.find((x) => x.kod === k)?.ad ?? String(k);
const deger = (alan: string, v: unknown) => alan === 'tur' ? turBul(String(v)).ad : alan === 'karar' ? kararAdi(v) : String(v ?? '');

const ACIKLAMALAR: Record<string, Aciklayici> = {
  evren_olustur: (v) => `Evren oluşturuldu: “${v.ad}”`,
  bagsiz_ad_ayari: (v, ad) => String(v.anahtar).startsWith('hic:')
    ? (v.deger ? `“${ad(String(v.anahtar).slice(4))}” bağlantısız ad olarak artık önerilmeyecek` : `“${ad(String(v.anahtar).slice(4))}” yeniden önerilecek`)
    : (v.deger ? 'Bir bağlantısız ad önerisi geçildi' : 'Geçilen bir bağlantısız ad önerisi geri alındı'),
  kesilen_parca: (v) => v.sil ? 'Kesilen bir parça çekmeceden çıkarıldı' : 'Kesilen bir parça çekmeceye kondu',
  yazim_kararlari_yaz: () => 'Yazım kararları güncellendi',
  alfabe_yaz: (v, ad) => v.kalinlik !== undefined ? `${ad(v.dil)}: alfabenin çizgi kalınlığı değişti` : `${ad(v.dil)}: alfabede “${String(v.harf)}” işareti ${v.cizgiler ? 'çizildi' : 'silindi'}`,
  tablo_hesaplari_yaz: () => 'Dünya tablosunun hesaplanan sütunları değişti',
  kenar_olgulari_yaz: (v) => `Kenar olguları güncellendi${v.ad ? `: ${v.ad}` : ''}`,
  surum_adi: (v) => v.ad ? `Metnin bir hâline ad verildi: “${v.ad}”` : 'Metnin bir hâlinin adı kaldırıldı',
  gorsel_odak: (v) => v.odak ? 'Görselin küçük resim odağı değişti' : 'Görselin küçük resim odağı ortaya döndü',
  bag_gorunumu: (v) => v.gorunum ? 'Bağlantı görünümü değişti' : 'Bağlantı görünümü varsayılana döndü',
  evren_adlandir: (v) => `Evrenin adı “${v.ad}” oldu`,
  seri_okuma_yollari: (v, ad) => `${ad(v.seri)}: okuma yolları değişti`,
  evren_kurgu_turu: (v) => v.kurgu ? `Ne yazdığınız: ${KURGU_TURLERI.find((k) => k.kod === v.kurgu)?.ad ?? v.kurgu}` : 'Ne yazdığınız seçimi kaldırıldı',
  evren_etkin_calisma: (v, ad) => v.kod ? `Şu an çalışılan: “${ad(v.kod)}”` : 'Şu an çalışılan iş temizlendi',
  kayit_olustur: (v) => `${turBul(String(v.tur)).ad} oluşturuldu: “${v.ad}”`,
  kayit_degistir: (v, ad) => {
    const alan = String(v.alan);
    if (v.cozum) return `${ad(v.kod)}: ${(ALAN_ADI[alan] ?? alan).toLocaleLowerCase('tr-TR')} için iki cihazdaki değerlerden biri seçildi${alan === 'ozet' ? '' : ` (“${deger(alan, v.deger)}”)`}`;
    if (alan === 'ozet') return `${ad(v.kod)}: kısa özet değişti`;
    const once = deger(alan, v.onceki), sonra = deger(alan, v.deger);
    return `${ad(v.kod)}: ${ALAN_ADI[alan] ?? alan} ${once ? `“${once}” → ` : ''}“${sonra}”`;
  },
  kayit_lakap: (v, ad) => v.ekle ? `${ad(v.kod)}: lakap eklendi: “${v.ekle}”` : `${ad(v.kod)}: lakap çıkarıldı: “${v.cikar}”`,
  kayit_etiket: (v, ad) => v.ekle ? `${ad(v.kod)}: etiket eklendi: “${v.ekle}”` : `${ad(v.kod)}: etiket çıkarıldı: “${v.cikar}”`,
  kayit_sil: (v, ad) => `${ad(v.kod)}: çöp kutusuna taşındı`,
  kayit_geri_yukle: (v, ad) => `${ad(v.kod)}: çöp kutusundan geri getirildi`,
  kayit_tarih: (v, ad) => {
    const t = (x: unknown) => (x as { ifade?: string } | null)?.ifade ?? '';
    return t(v.tarih) ? `${ad(v.kod)}: evren tarihi “${t(v.tarih)}” oldu` : `${ad(v.kod)}: evren tarihi kaldırıldı`;
  },
  kayit_alan_karar: (v, ad) => `${ad(v.kod)}: ${(ALAN_ADI[String(v.alan)] ?? (v.alan === 'tarih' ? 'Evren tarihi' : String(v.ad ?? 'bir alan'))).toLocaleLowerCase('tr-TR')} artık “${kararAdi(v.karar)}”`,
  kayit_gorsel: (v, ad) => v.ekle ? `${ad(v.kod)}: görsel eklendi` : `${ad(v.kod)}: görsel çıkarıldı`,
  medya_ekle: (v) => `Görsel saklandı${v.dosyaAdi ? `: ${v.dosyaAdi}` : ''}`,
  iliski_ekle: (v, ad) => `${ad(v.a)} → ${iliskiTuruBul(String(v.tur)).aIcin.toLocaleLowerCase('tr-TR')}: ${ad(v.b)}`,
  iliski_degistir: (v) => {
    const alan = ({ baslangic: 'başlangıcı', bitis: 'bitişi', aciklama: 'açıklaması', karar: 'karar durumu', rol: 'rolü' } as Record<string, string>)[String(v.alan)] ?? 'bir alanı';
    return `Bir ilişkinin ${alan} değişti`;
  },
  iliski_sil: (v, ad) => `İlişki kaldırıldı: ${ad(v.a)} – ${ad(v.b)}`,
  iliski_geri_yukle: (v, ad) => `İlişki geri getirildi: ${ad(v.a)} – ${ad(v.b)}`,
  degisim_ekle: (v, ad) => `${ad(v.olay)}: değişim kaydedildi: “${v.metin}”${v.konu ? ` (${ad(v.konu)})` : ''}`,
  degisim_sil: (v, ad) => `${ad(v.olay)}: değişim kaldırıldı: “${v.metin}”`,
  surum_olustur: (v) => `Evren sürümü adlandırıldı: “${v.ad}”`,
  surum_yaz: (v) => `“${v.surumAd}” sürümünün ${v.alan === 'ad' ? 'adı' : 'açıklaması'} değişti`,
  surum_sil: (v) => `“${v.surumAd}” sürümü kaldırıldı`,
  surum_geri_yukle: (v) => `“${v.surumAd}” sürümü geri getirildi`,
  dal_olustur: (v) => `Deneme kopyası açıldı: “${v.ad}”`,
  dal_yaz: (v) => `“${v.dalAd}” deneme kopyasının ${v.alan === 'ad' ? 'adı' : 'açıklaması'} değişti`,
  dal_sil: (v) => `“${v.dalAd}” deneme kopyası kaldırıldı`,
  dal_geri_yukle: (v) => `“${v.dalAd}” deneme kopyası geri getirildi`,
  yayim_olustur: (v, ad) => `${ad(v.eser)} yayımlandı: ${v.baski}`,
  yayim_sil: (v, ad) => `${ad(v.eser)}: “${v.baski}” yayımı kaldırıldı`,
  yayim_karari: (v, ad) => `${ad(v.eser)}: yayımlanan eserle çelişen bir değişiklik için karar verildi`,
  metin_isareti_olustur: (v, ad) => `${ad(v.kayit)}: bir cümle ${v.hedef ? `${ad(v.hedef)} kaydına bağlandı` : 'işaretlendi'}${v.kritik ? ' (kritik)' : ''}`,
  metin_isareti_yaz: (v, ad) => `${ad(v.kayit)}: işaretli cümlenin ${({ hedef: 'bağlı olduğu kayıt', hedefAlan: 'bağlı olduğu bilgi', iddia: 'iddiası', kritik: 'önemi', imza: 'dayandığı sürüm', metin: 'onaylanan hâli' } as Record<string, string>)[String(v.alan)] ?? 'bilgisi'} ${v.cozum ? 'için iki cihazdaki değerlerden biri seçildi' : 'değişti'}`,
  metin_isareti_sil: (v, ad) => `${ad(v.kayit)}: cümle işareti kaldırıldı`,
  metin_isareti_geri_yukle: (v, ad) => `${ad(v.kayit)}: cümle işareti geri getirildi`,
  belge_sunumu_yaz: (v, ad) => `${ad(v.kod)}: belgenin sunumu değişti`,
  akilli_liste_yaz: (v) => `“${v.ad}” akıllı listesi kaydedildi`,
  okur_yayini_yaz: () => 'Okur yayınının ayarı kaydedildi',
  akilli_liste_sil: (v) => `“${v.ad}” akıllı listesi kaldırıldı`,
  akilli_liste_geri_yukle: (v) => `“${v.ad}” akıllı listesi geri getirildi`,
  gokyuzu_yaz: () => 'Gökyüzü tanımı değişti',
  sozluk_yaz: (v) => `“${(v.tanim as { ad?: string })?.ad ?? 'Sözlük'}” sözlüğü ${v.cozum ? 'için iki cihazdaki değerlerden biri seçildi' : 'kaydedildi'}`,
  sozluk_sil: () => 'Sözlük kaldırıldı',
  sozluk_geri_yukle: () => 'Sözlük geri getirildi',
  sozluk_isareti: (v) => v.bilerek ? 'Sözlük eşleşmesi bilerek bırakıldı' : 'Sözlük eşleşmesinin işareti kaldırıldı',
  anlatim_yaz: (v) => `“${v.soru ?? 'Soru'}” sorusunun dosyasında bir anlatım ${v.cozum ? 'için iki cihazdaki değerlerden biri seçildi' : 'kaydedildi'}`,
  anlatim_sil: (v) => `“${v.soru ?? 'Soru'}” sorusunun dosyasından bir anlatım kaldırıldı`,
  anlatim_geri_yukle: (v) => `“${v.soru ?? 'Soru'}” sorusunun dosyasına bir anlatım geri getirildi`,
  kullanim_masasi_yaz: (v, ad) => `${ad(v.kod)}: kullanım masası ${v.cozum ? 'için iki cihazdaki değerlerden biri seçildi' : 'değişti'}`,
  delil_yaz: (v, ad) => `${ad(v.kod)}: delil geçmişi ${v.cozum ? 'için iki cihazdaki değerlerden biri seçildi' : 'değişti'}`,
  yerlesim_yaz: (v, ad) => `${ad(v.sahne)}: sahne yerleşimi değişti`,
  sozlesme_madde_yaz: (v) => `Sözleşme maddesi kaydedildi: “${(v.tanim as { metin: string }).metin}”`,
  sozlesme_madde_sil: () => 'Sözleşme maddesi kaldırıldı',
  sozlesme_madde_geri_yukle: () => 'Sözleşme maddesi geri getirildi',
  sozlesme_disarida_yaz: (v, ad) => `${ad(v.eser)}: sözleşme maddesi ${v.disarida ? 'dışarıda bırakıldı' : 'yeniden geçerli sayıldı'}`,
  hak_ekle: () => 'Hak veya yükümlülük kaydı eklendi',
  hak_degistir: (v) => v.cozum ? 'Hak kaydı için iki cihazdaki değerlerden biri seçildi' : 'Hak veya yükümlülük kaydı düzenlendi',
  hak_sil: () => 'Hak veya yükümlülük kaydı kaldırıldı',
  hak_geri_yukle: () => 'Hak veya yükümlülük kaydı geri getirildi',
  hak_tanima_yaz: () => 'Bir otoritenin hakkı tanıyıp tanımadığı kaydedildi',
  bakim_tanim_yaz: (v) => `“${v.ad ?? 'Bakım'}” bakım tanımı ${v.cozum ? 'için iki cihazdaki değerlerden biri seçildi' : 'kaydedildi'}`,
  bakim_tanim_sil: () => 'Bakım tanımı kaldırıldı',
  bakim_tanim_geri_yukle: () => 'Bakım tanımı geri getirildi',
  bakim_kaydi_yaz: () => 'Bakım kaydedildi',
  bakim_kaydi_sil: () => 'Bakım kaydı kaldırıldı',
  bakim_kaydi_geri_yukle: () => 'Bakım kaydı geri getirildi',
  derleme_yaz: (v) => `“${v.derlemeAd}” ${derlemeAdi(v.derlemeTuru)}: ${v.alan === 'ad' ? (v.derlemeAd === v.deger ? 'oluşturuldu' : `adı “${v.deger}” oldu`) : v.derlemeTuru === 'pano' ? 'görseller değişti' : 'adımlar değişti'}`,
  derleme_sil: (v) => `“${v.derlemeAd}” ${derlemeAdi(v.derlemeTuru)} kaldırıldı`,
  tuval_oge: (v) => `“${v.derlemeAd}” panosu: ${Array.isArray(v.ogeler) && v.ogeler.length > 1 ? `${v.ogeler.length} öğe değişti` : 'bir öğe değişti'}`,
  tuval_oge_sil: (v) => `“${v.derlemeAd}” panosu: ${Array.isArray(v.idler) && v.idler.length > 1 ? `${v.idler.length} öğe kaldırıldı` : 'bir öğe kaldırıldı'}`,
  derleme_geri_yukle: (v) => `“${v.derlemeAd}” ${derlemeAdi(v.derlemeTuru)} geri getirildi`,
  masa_olustur: (v) => `Konu dosyası kuruldu: “${v.ad}”`,
  masa_yaz: (v) => `“${v.masaAd}” konu dosyası: ${({ ad: 'adı', amac: 'çözmeye çalışılan soru', notlar: 'notlar', bas: 'tarih aralığının başı', bit: 'tarih aralığının sonu', paket: 'seçili varsayım paketi', uyeler: 'bağlı kayıtlar' } as Record<string, string>)[String(v.alan)] ?? 'bir alanı'} değişti`,
  masa_sil: (v) => `“${v.masaAd}” konu dosyası kaldırıldı`,
  masa_geri_yukle: (v) => `“${v.masaAd}” konu dosyası geri getirildi`,
  paket_olustur: (v) => `Varsayım paketi oluşturuldu: “${v.ad}”`,
  paket_yaz: (v) => `“${v.paketAd}” paketi: ${({ ad: 'adı', aciklama: 'açıklaması', varsayimlar: 'varsayımları' } as Record<string, string>)[String(v.alan)] ?? 'bir alanı'} değişti`,
  paket_sil: (v) => `“${v.paketAd}” varsayım paketi kaldırıldı`,
  paket_geri_yukle: (v) => `“${v.paketAd}” varsayım paketi geri getirildi`,
  iz_olustur: (v, ad) => `${ad(v.konu)}: izlenen ayrıntı eklendi: “${v.ad}”`,
  iz_degistir: (v, ad) => `${v.konu ? `${ad(v.konu)}: ` : ''}izlenen ayrıntının tanımı değişti: “${(v.tanim as { ad?: string } | null)?.ad ?? ''}”`,
  iz_sil: (v, ad) => `${ad(v.konu)}: izlenen ayrıntı kaldırıldı: “${v.ad}”`,
  iz_geri_yukle: (v, ad) => `${ad(v.konu)}: izlenen ayrıntı geri getirildi: “${v.ad}”`,
  alan_boslugu: (v, ad) => `${ad(v.kod)}: “${v.ad ?? 'alan'}” ${({ acik: 'bilerek açık bırakıldı', bilinmiyor: 'evrende bilinmiyor olarak işaretlendi', gecersiz: 'bu kayıt için geçersiz sayıldı' } as Record<string, string>)[String(v.tur)] ?? 'yeniden düşünülecekler arasına alındı'}`,
  varsayilan_karari: (v, ad) => `${ad(v.kod)}: “${v.ad ?? 'alan'}” için ${({ birlikte: 'kaynaklar birlikte geçerli sayıldı', kapsam: 'kaynakların kapsamları farklı sayıldı', oncelik: 'kaynaklar arasında öncelik seçildi' } as Record<string, string>)[String((v.karar as { durum?: string } | null)?.durum)] ?? 'kaynaklar arasındaki karar geri alındı'}`,
  dayaniklilik_yaz: (v, ad) => `${v.a ? `${ad(v.a)} – ${ad(v.b)}: ` : ''}${v.deger ? 'dayanma süresi ya da ikamesi yazıldı' : 'dayanma süresi kaldırıldı'}`,
  kanal_yaz: (v, ad) => `${ad(v.kod)}: haberleşme bağlantıları değişti`,
  haber_cikis_yaz: (v, ad) => `${ad(v.kod)}: haberin çıkış yeri ${(v.cikis as { yer?: string } | null)?.yer ? `“${ad((v.cikis as { yer: string }).yer)}” olarak ` : ''}kaydedildi`,
  dil_yaz: (v, ad) => `${ad(v.kod)}: dil tanımı değişti`,
  ad_bicimi_yaz: (v, ad) => `${ad(v.kayit)}: ${ad(v.dil)} dilindeki biçimi ${v.deger ? `“${(v.deger as { bicim?: string }).bicim ?? ''}” olarak kaydedildi` : 'kaldırıldı'}`,
  dil_yeterliligi_yaz: (v, ad) => `${v.a ? `${ad(v.a)} – ${ad(v.b)}: ` : ''}dil yeterliliği ${v.deger ? 'kaydedildi' : 'kaldırıldı'}`,
  teknoloji_yaz: (v, ad) => `${ad(v.kod)}: teknolojinin düzeyleri ya da yayılma kayıtları değişti`,
  motif_yorum_yaz: (v, ad) => `${ad(v.kod)}: motifin yorumları değişti`,
  kalitim_ozelligi_yaz: (v) => v.tanim ? `Kalıtım özelliği kaydedildi: “${(v.tanim as { ad?: string }).ad ?? ''}”` : 'Kalıtım özelliği kaldırıldı',
  kalitim_degeri_yaz: (v, ad) => `${ad(v.kisi)}: kalıtım özelliğindeki değeri ${v.deger ? 'kaydedildi' : 'kaldırıldı'}`,
  veraset_yaz: (v, ad) => `${ad(v.kod)}: veraset kuralı ${v.tanim ? 'kaydedildi' : 'kaldırıldı'}`,
  sahne_niyeti_yaz: (v, ad) => `${ad(v.sahne)}: sahnenin niyet işaretleri değişti`,
  montaj_hedefi_yaz: (v, ad) => `${ad(v.eser)}: bir sorunun hedefi ${v.hedef === 'surpriz' ? 'sürpriz oldu' : v.hedef === 'gerilim' ? 'gerilim oldu' : 'kaldırıldı'}`,
  gundelik_yaz: (v, ad) => `${ad(v.yer)}: gündelik hayat kartları değişti`,
  hukuk_kurali_olustur: (v, ad) => `${ad(v.sahip)}: hukuk kuralı eklendi: “${(v.tanim as { ad?: string } | null)?.ad ?? ''}”`,
  hukuk_kurali_yaz: (v, ad) => `${v.sahip ? `${ad(v.sahip)}: ` : ''}“${(v.tanim as { ad?: string } | null)?.ad ?? 'hukuk'}” kuralının tanımı değişti`,
  hukuk_kurali_sil: (v, ad) => `${ad(v.sahip)}: hukuk kuralı kaldırıldı: “${v.ad}”`,
  hukuk_kurali_geri_yukle: (v, ad) => `${ad(v.sahip)}: hukuk kuralı geri getirildi: “${v.ad}”`,
  kural_ornegi_yaz: (v, ad) => `${v.sahip ? `${ad(v.sahip)}: ` : ''}“${v.kuralAd ?? 'kural'}” kuralının örnek durumu kaydedildi${v.cozum ? ' (iki cihazdaki değerlerden biri seçildi)' : ''}`,
  kural_ornegi_sil: (v, ad) => `${v.sahip ? `${ad(v.sahip)}: ` : ''}“${v.kuralAd ?? 'kural'}” kuralının bir örnek durumu kaldırıldı`,
  baglam_parcasi_yaz: (v, ad) => `${ad(v.kayit)}: sahnedeki bir parçanın bağlamı kaydedildi${v.cozum ? ' (iki cihazdaki değerlerden biri seçildi)' : ''}`,
  metin_kullanim_yaz: (v, ad) => `${ad(v.hedef)}: “${ad(v.kaynak)}” metninin kullanımı kaydedildi${v.cozum ? ' (iki cihazdaki değerlerden biri seçildi)' : ''}`,
  metin_kullanim_sil: (v, ad) => `${ad(v.hedef)}: “${ad(v.kaynak)}” metniyle bağ kaldırıldı`,
  baglam_parcasi_sil: (v, ad) => `${ad(v.kayit)}: sahnedeki bir parçanın bağlamı kaldırıldı`,
  dair_inanc_yaz: (v, ad) => `${v.konu ? `${ad(v.konu)}: başkasının` : 'Başkasının'} bildiğine dair inanç kaydedildi: ${ad((v.tanim as { sanan?: string } | null)?.sanan)}, ${ad((v.tanim as { hakkinda?: string } | null)?.hakkinda)} hakkında${v.cozum ? ' (iki cihazdaki değerlerden biri seçildi)' : ''}`,
  dair_inanc_sil: (v, ad) => `${v.konu ? `${ad(v.konu)}: başkasının` : 'Başkasının'} bildiğine dair inanç kaldırıldı: ${ad(v.sanan)}, ${ad(v.hakkinda)} hakkında${v.cozum ? ' (iki cihazdaki değerlerden biri seçildi)' : ''}`,
  surec_kurali_olustur: (v, ad) => `${ad(v.sahip)}: süreç kuralı eklendi: “${v.ad}”`,
  surec_kurali_yaz: (v, ad) => `${v.sahip ? `${ad(v.sahip)}: ` : ''}“${(v.tanim as { ad?: string } | null)?.ad ?? 'süreç'}” kuralının tanımı değişti`,
  surec_kurali_sil: (v, ad) => `${ad(v.sahip)}: süreç kuralı kaldırıldı: “${v.ad}”`,
  surec_kurali_geri_yukle: (v, ad) => `${ad(v.sahip)}: süreç kuralı geri getirildi: “${v.ad}”`,
  surec_bagla: (v, ad) => `${ad(v.olay)}: “${v.ad ?? 'süreç'}” kuralı ${v.bagli ? 'bağlandı' : 'çıkarıldı'}`,
  surec_adimi: (v, ad) => `${ad(v.olay)}: “${v.kuralAd ?? 'süreç'}” kuralında “${v.adimAd ?? 'adım'}” ${({ planlandi: 'planlandı', basladi: 'başladı', tamam: 'tamamlandı', yarida: 'yarıda kaldı', yapilmadi: 'yapılmadı' } as Record<string, string>)[String(v.durum)] ?? 'kaydı kaldırıldı'}`,
  surec_fiili: (v, ad) => `${ad(v.olay)}: ${v.ad ? `fiilen uygulanan kural “${v.ad}” olarak seçildi` : 'fiilen uygulanan kural seçimi kaldırıldı'}`,
  fetih_cevabi: (v, ad) => {
    const c = v.cevap as { durum?: string; tarih?: { ifade?: string } | null } | null;
    const ne = !c ? 'henüz karar verilmedi' : c.durum === 'suruyor' ? 'eski uygulama sürüyor' : c.durum === 'birlikte' ? 'eski ve yeni uygulama birlikte geçerli' : `yeni uygulama ${c.tarih?.ifade ? `${c.tarih.ifade} tarihinde ` : ''}başladı`;
    return `${ad(v.kod)}: “${v.ad ?? 'alan'}” bağlılık değişikliğinden sonra ${ne}`;
  },
  iz_gozlem: (v, ad) => `${ad(v.sahne)}: “${v.izAd ?? 'ayrıntı'}” ${v.deger ? `sahne ${v.an === 'bas' ? 'başında' : 'sonunda'} “${v.deger}” olarak gözlendi` : `için sahne ${v.an === 'bas' ? 'başındaki' : 'sonundaki'} gözlem kaldırıldı`}`,
  anlati_yerlestir: (v, ad) => v.ust ? `${ad(v.kod)}: ${ad(v.ust)} içinde yeri değişti` : `${ad(v.kod)}: eser yapısından çıkarıldı`,
  durum_ekle: (v, ad) => v.niyet === 'bu_tarihten' ? `${ad(v.konu)}: “${v.ozellik}” yeni tarihten itibaren “${v.hedef ? ad(v.hedef) : v.deger}” oldu` : `${ad(v.konu)}: durum eklendi: “${v.ozellik}: ${v.hedef ? ad(v.hedef) : v.deger}”`,
  durum_degistir: (v, ad) => `${ad(v.konu)}: “${v.ozellik}” durumunun ${({ deger: 'değeri', hedef: 'değeri', kip: 'süresi', baslangic: 'başlangıcı', bitis: 'bitişi', karar: 'karar durumu', ozellik: 'adı' } as Record<string, string>)[String(v.alan)] ?? 'bir alanı'} değişti`,
  durum_sil: (v, ad) => `${ad(v.konu)}: “${v.ozellik}” durumu kaldırıldı`,
  durum_geri_yukle: (v, ad) => `${ad(v.konu)}: “${v.ozellik}” durumu geri getirildi`,
  harita_olustur: (v, ad) => `Harita eklendi: “${v.ad}”${v.yer ? ` (${ad(v.yer)})` : ''}`,
  harita_degistir: (v, ad) => v.alan === 'ad' ? `Haritanın adı değişti: “${v.deger}”` : v.deger ? `“${v.haritaAd}” haritası ${ad(v.deger)} kaydına bağlandı` : `“${v.haritaAd}” haritasının bağlı olduğu yer kaldırıldı`,
  harita_katman_ekle: (v) => `“${v.haritaAd}” haritasına katman eklendi: “${(v.katman as { ad: string }).ad}”`,
  harita_katman: (v) => v.alan === 'ad' ? `“${v.haritaAd}” haritasında katmanın adı değişti: “${v.deger}”`
    : v.alan === 'silindi' ? `“${v.haritaAd}” haritasında “${v.katmanAd ?? 'katman'}” ${v.deger ? 'kaldırıldı' : 'geri getirildi'}`
      : v.alan === 'gorsel' ? `“${v.haritaAd}” haritasında “${v.katmanAd ?? 'katman'}” görseli değişti`
        : `“${v.haritaAd}” haritasında “${v.katmanAd ?? 'katman'}” yeniden hizalandı`,
  cizim_ekle: (v, ad) => `${ad(v.kayit)}: “${v.haritaAd}” haritasına ${v.bicim === 'yol' ? 'yol çizildi' : v.kip === 'iddia' ? 'iddia edilen bölge çizildi' : 'bölge çizildi'}`,
  cizim_degistir: (v, ad) => `${ad(v.kayit)}: “${v.haritaAd}” haritasındaki ${v.bicim === 'yol' ? 'yolun' : 'bölgenin'} ${({ noktalar: 'sınırı', kayit: 'bağlı olduğu kayıt', kip: 'türü', baslangic: 'başlangıcı', bitis: 'bitişi' } as Record<string, string>)[v.alan as string] ?? 'bilgisi'} değişti`,
  cizim_sil: (v, ad) => `${ad(v.kayit)}: “${v.haritaAd}” haritasındaki ${v.bicim === 'yol' ? 'yol' : 'bölge'} kaldırıldı`,
  cizim_geri_yukle: (v, ad) => `${ad(v.kayit)}: “${v.haritaAd}” haritasındaki ${v.bicim === 'yol' ? 'yol' : 'bölge'} geri getirildi`,
  rota_sart_yaz: (v, ad) => `${ad(v.rota)}: geçiş şartları değişti${v.cozum ? ' (iki cihazdaki değerlerden biri seçildi)' : ''}`,
  rota_yaz: (v, ad) => `${ad(v.kod)}: rotanın uçları, mesafesi ya da süreleri değişti`,
  yolculuk_yaz: (v, ad) => `${ad(v.kod)}: yolculuğun aşamaları değişti`,
  harita_sil: (v) => `“${v.haritaAd}” haritası kaldırıldı`,
  harita_geri_yukle: (v) => `“${v.haritaAd}” haritası geri getirildi`,
  isaret_koy: (v, ad) => `${ad(v.kayit)}: “${v.haritaAd}” haritasında işaretlendi`,
  isaret_degistir: (v, ad) => v.alan === 'konum' ? `${ad(v.kayit)}: “${v.haritaAd}” haritasındaki yeri değişti` : `“${v.haritaAd}” haritasındaki işaret ${ad(v.deger)} kaydına bağlandı`,
  isaret_sil: (v, ad) => `${ad(v.kayit)}: “${v.haritaAd}” haritasındaki işaret kaldırıldı`,
  isaret_geri_yukle: (v, ad) => `${ad(v.kayit)}: “${v.haritaAd}” haritasındaki işaret geri getirildi`,
  kayit_birlestir: (v, ad) => `“${v.kaynakAd}” kaydı ${ad(v.hedef)} ile birleştirildi`,
  birlesme_geri_al: (v, ad) => `“${v.kaynakAd}” ile ${ad(v.hedef)} birleştirmesi geri alındı`,
  inceleme_karari: (v) => v.durum === 'kabul' ? `İnceleme: “${v.baslik}” ${v.istisna === 'kapsam' ? 'bu kuralın kapsamı dışında sayıldı' : 'gerekçesiyle kabul edildi'}` : v.durum === 'ertelendi' ? `İnceleme: “${v.baslik}” ertelendi` : v.durum === 'duzeltildi' ? `İnceleme: “${v.baslik}” düzeltildiği için kapandı` : `İnceleme: “${v.baslik}” yeniden açıldı`,
  takvim_yaz: (v) => v.kod
    ? (v.takvim ? `“${(v.takvim as { ad: string }).ad}” takvimi ${(v.takvim as { surum: number }).surum === 1 ? 'eklendi' : 'değişti'}` : (v.ad ? `“${v.ad}” takvimi kaldırıldı` : 'Bir takvim kaldırıldı'))
    : v.takvim ? `Evrenin takvimi değişti (sürüm ${(v.takvim as { surum: number }).surum}). Tarihlerin yeri yeniden hesaplandı` : 'Evrenin takvimi varsayılana döndü',
  akis_yaz: (v) => v.akis ? `“${(v.akis as { ad: string }).ad}” zaman akışı kaydedildi` : (v.ad ? `“${v.ad}” zaman akışı kaldırıldı` : 'Bir zaman akışı kaldırıldı'),
  sablon_yaz: (v) => v.sablon ? `“${turBul(String(v.tur)).ad}” şablonu değişti` : `“${turBul(String(v.tur)).ad}” şablonu varsayılana döndü`,
  kayit_alan: (v, ad) => `${ad(v.kod)}: “${v.ad ?? 'alan'}” ${v.deger === null || v.deger === '' || v.deger === false ? 'boşaltıldı' : 'değişti'}`,
  soru_cevapla: (v, ad) => {
    const kim = v.kod === 'evren' ? 'Evren' : ad(v.kod);
    const s = v.metin ? `“${v.metin}”` : 'bir soru';
    return v.durum === 'cevaplandi' ? `${kim}: ${s} cevaplandı` : v.durum === 'sonra' ? `${kim}: ${s} sonraya bırakıldı`
      : v.durum === 'ilgisiz' ? `${kim}: ${s} ilgisiz olarak işaretlendi` : `${kim}: ${s} yeniden açıldı`;
  },
  kayit_soru_seti: (v, ad) => `${ad(v.kod)}: soru seti ${v.ekle ? 'eklendi' : 'çıkarıldı'}`,
  catisma_coz: (v, ad) => v.tur === 'silme' ? `${ad(v.kayit)}: silinmiş olarak kalmasına karar verildi (başka cihazdaki değişiklikler incelendi)`
    : `${ad(v.kayit)}: iki cihazda birlikte değişen metin incelendi`,
  gorunurluk_yaz: (v, ad) => {
    const g = v.deger as { katman: string | null; bilenler: string[] } | null;
    const ne = v.nesne === 'iliski' ? 'Bir ilişki' : ad(v.kod);
    return !g ? `${ne}: evrenin gerçeği olarak işaretlendi` : g.katman ? `${ne}: yalnızca ${ad(g.katman)} böyle sanıyor` : `${ne}: gizli. Yalnızca şunlar biliyor: ${g.bilenler.map(ad).join(', ')}`;
  },
  iddia_ekle: (v, ad) => `${ad(v.konu)}: soru eklendi: “${v.soru}”`,
  iddia_degistir: (v, ad) => `${ad(v.konu)}: “${v.soru}” sorusunun ${({ soru: 'metni', secenekler: 'olası cevapları', gercek: 'gerçeği', karar: 'karar durumu' } as Record<string, string>)[String(v.alan)] ?? 'bir alanı'} değişti`,
  iddia_sil: (v, ad) => `${ad(v.konu)}: “${v.soru}” sorusu kaldırıldı`,
  iddia_geri_yukle: (v, ad) => `${ad(v.konu)}: “${v.soru}” sorusu geri getirildi`,
  bilgi_ekle: (v, ad) => `${ad(v.bilen)}: “${v.soru}” hakkındaki bilgisi kaydedildi`,
  bilgi_degistir: (v, ad) => `${ad(v.bilen)}: “${v.soru}” hakkındaki bilgisi değişti`,
  bilgi_sil: (v, ad) => `${ad(v.bilen)}: “${v.soru}” hakkındaki bilgisi kaldırıldı`,
  bilgi_geri_yukle: (v, ad) => `${ad(v.bilen)}: “${v.soru}” hakkındaki bilgisi geri getirildi`,
  metin: (v, ad) => v.adDuzeltme ? `${ad(v.kayit)}: bağlantıda “${ad(v.adDuzeltme)}” adı düzeltildi` : v.geriYukleme ? `${ad(v.kayit)}: metnin eski bir sürümü geri getirildi` : `${ad(v.kayit)}: metin kaydedildi`,
  uyarlama_yaz: () => 'Uyarlama eşlemesi kaydedildi',
  uyarlama_gozden_gecir: () => 'Uyarlama eşlemesi gözden geçirildi',
  uyarlama_sil: (v) => v.silindi === false ? 'Uyarlama eşlemesi geri getirildi' : 'Uyarlama eşlemesi kaldırıldı',
  donusum_yaz: () => 'Evren içi dönüşüm kaydedildi',
  donusum_geri_al: () => 'Evren içi dönüşüm geri alındı',
  kalabalik_gozlem_yaz: () => 'Kalabalık gözlemi kaydedildi',
  kalabalik_olay_yaz: () => 'Kalabalığı değiştiren olay kaydedildi',
  kalabalik_gozlem_sil: (v) => v.silindi === false ? 'Kalabalık gözlemi geri getirildi' : 'Kalabalık gözlemi kaldırıldı',
  kalabalik_olay_sil: (v) => v.silindi === false ? 'Kalabalık olayı geri getirildi' : 'Kalabalık olayı kaldırıldı',
  harita_kunye_yaz: (v) => `“${v.haritaAd || 'Harita'}” haritası: künye ${v.tanim ? 'kaydedildi' : 'kaldırıldı'}`,
  surec_sorumlu_adim_yaz: (v, ad) => `${ad(v.olay)}: “${v.kuralAd ?? 'süreç'}” kuralında “${v.adimAd ?? 'adım'}” adımının sorumlusu ${v.sorumlu ? ad(v.sorumlu) + ' olarak kaydedildi' : 'kaldırıldı'}`,
  surec_sorumlu_engel_yaz: (v, ad) => `${ad(v.olay)}: “${v.kuralAd ?? 'süreç'}” kuralında ${v.engelTuru === 'veto' ? 'fiilî veto' : 'durdurabilecekler'} listesi güncellendi`,
  iz_kaydi_yaz: (v, ad) => `${ad(v.olay)}: “${v.ad}” ${v.tur === 'kisa_vadeli' ? 'kısa vadeli sonucu' : 'kalıcı izi'} kaydedildi`,
  iz_kaydi_sil: (v, ad) => `${ad(v.olay)}: “${v.ad ?? 'iz kaydı'}” kaldırıldı`,
  iz_kaydi_geri_yukle: (v, ad) => `${ad(v.olay)}: “${v.ad ?? 'iz kaydı'}” geri getirildi`,
  olcekli_olcek_yaz: (v) => `“${v.haritaAd || 'Harita'}” haritası: ölçek ${v.olcek ? 'kaydedildi' : 'kaldırıldı'}`,
  olcekli_varsayilan_hiz_yaz: (v) => `“${v.haritaAd || 'Harita'}” haritası: varsayılan arazi hızları güncellendi`,
  olcekli_arazi_yaz: (v) => `“${v.haritaAd || 'Harita'}” haritası: arazi tanımı kaydedildi`,
  olcekli_arazi_sil: (v) => `“${v.haritaAd || 'Harita'}” haritası: arazi ${v.silindi === false ? 'geri getirildi' : 'kaldırıldı'}`,
  dunya_olustur: (v) => `“${v.ad}” dünya haritası oluşturuldu`,
  dunya_yaz: (v) => `“${v.haritaAd || 'Harita'}” dünyası: ${[v.sekil ? 'şekil' : '', v.uretim !== undefined ? 'üretim ayarı' : '', v.bicim ? 'görünüş biçimi' : '', v.altlik !== undefined ? 'altlık resmi' : ''].filter(Boolean).join(', ') || 'ayar'} değişti`,
  dunya_islemi: (v) => `“${v.haritaAd || 'Harita'}” dünyası: ${DUNYA_ISLEM_ADI[(v.islem as { tur?: string } | null)?.tur ?? ''] ?? 'arazi değişti'}`,
  dunya_islemi_sil: (v) => `“${v.haritaAd || 'Harita'}” dünyası: arazi değişikliği ${v.silindi === false ? 'geri getirildi' : 'geri alındı'}`,
  dunya_bolgesi_ac: (v) => `“${v.haritaAd || 'Harita'}” dünyası: ayrıntılı bölge açıldı`,
  dunya_bolgesi_adla: (v) => `“${v.haritaAd || 'Harita'}” dünyası: ayrıntılı bölgenin adı ${v.ad ? `“${v.ad}” oldu` : 'kaldırıldı'}`,
  dunya_bolgesi_sil: (v) => `“${v.haritaAd || 'Harita'}” dünyası: ayrıntılı bölge ${v.silindi === false ? 'geri getirildi' : 'kaldırıldı'}`,
  dunya_yazisi_yaz: (v) => `“${v.haritaAd || 'Harita'}” dünyası: “${(v.deger as { metin?: string } | null)?.metin ?? 'yazı'}” yazısı kaydedildi`,
  dunya_yazisi_sil: (v) => `“${v.haritaAd || 'Harita'}” dünyası: yazı ${v.silindi === false ? 'geri getirildi' : 'kaldırıldı'}`,
};
const DUNYA_ISLEM_ADI: Record<string, string> = { 'kara-sekli': 'kara şekli kondu', firca: 'arazi fırçayla değişti', nehir: 'nehir eklendi', gol: 'göl eklendi' };

/** Kullanıcının yaptığı bir değişiklik sayılmayan, başka bir işlemin parçası olan adımlar (listelerde gösterilmez). */
export const gizliAdimMi = (tur: string, veri: Record<string, unknown>) => tur === 'metin' && veri.ilk === true;

/** Bir işlemin açıklaması. `ad`, kayıt kodunu kullanıcının tanıdığı ada çevirir. */
export function islemAciklamasi(tur: string, veri: Record<string, unknown>, ad: (kod: unknown) => string = () => 'Kayıt'): string {
  return ACIKLAMALAR[tur]?.(veri, ad) ?? 'Programın bu sürümünün tanımadığı bir değişiklik (korunuyor)';
}

const saatBicimi = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
const yalnizSaat = new Intl.DateTimeFormat('tr-TR', { timeStyle: 'short' });
export const zamanYaz = (t: number) => saatBicimi.format(new Date(t));
export const saatYaz = (t: number) => yalnizSaat.format(new Date(t));
