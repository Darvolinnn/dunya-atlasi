# Devir notu: işi devralan ajan için

*Son güncelleme: 10 Aralık 2026 akşam (#119–#123; §0.33, geri yükleme A2). Önceki: 10 Aralık 2026, öğleden sonra (#115–#118; §0.33, geri yükleme A2 planı). Önceki: 10 Aralık 2026 (3B harita: #112 ve #113; §0.33). Önceki: 9 Aralık 2026, gece (9 Aralık birleşmeleri #96–#110: hata avı 6–7, tablet SAF ve S Pen, geri yükleme Aşama 1, DEVIR bölünmesi; §0.21, §0.33, §3.2). Önceki: 9 Aralık 2026, akşam (güncelleme kartı ve tablet şeridi; Drive'dan güncelleme iki cihazda doğrulandı; §0.35). Önceki: 7 Aralık 2026 (Paket F 3B harita, taslak PR #92, 9 Aralık'ta main'e alındı; §0.33). Önceki: 9 Aralık 2026 (dördüncü hata avının yeniden denetimi §0.22, K39 taslaklarının hepsi onaylandı §0.26, Türkçe arayüz metinleri §0.36). Önceki: 6 Aralık 2026 (program Drive'dan kendini günceller, K47; §0.35). Önceki: 2 Aralık 2026 (Alhora'dan 29 özellik, K46; plan §0.33). Önceki: 25 Kasım 2026 (panelleri sürükleyerek kapatma, K44; §0.31). Önceki: 25 Kasım 2026 (K43 kodlandı, onay bekliyor; §0.30). Önceki: 24 Kasım 2026 (kipli sade arayüz, K43; §0.30). Önceki: 24 Kasım 2026 (arayüz canlılığı, K41; §0.29). Önceki: 24 Kasım 2026 (beşinci kapsamlı hata avı; §0.28). Önceki: 24 Kasım 2026 (tablette Google Drive ve cihazlar arası devir, K40; §0.27). Önceki: 24 Kasım 2026 (ikinci dış öneri raporu, 16 madde: taslaklar; §0.26). Önceki: 24 Kasım 2026 (K38 bitti, PR #58 main'de; §0.25). Önceki: 23 Kasım 2026 (dış öneri raporu A–F: dört küçük düzeltme; §0.24). Önceki: 23 Kasım 2026 (K37: yazar.io tanıtımlarından dört özellik kodlandı; §0.23). Önceki: 15 Kasım 2026 (tablet uygulaması başladı; §0.21). Önceki: 7 Kasım 2026 (iki dış hata avı raporu doğrulandı ve düzeltildi; §0.20). Önceki: 7 Kasım 2026 (proje bitti sayıldı, eski dosya ve dallar temizlendi; §0.19). Önceki: 7 Kasım 2026 (üst şerit çıkınca sayfanın kaydırma istemesi düzeltildi; §0.18). Önceki: 6 Kasım 2026 (K36: çıktıda sahne seçimi, grafik grupları, yan panel genişliği; §0.17). Önceki: 6 Kasım 2026 (iki dış öneri belgesi, kayıt açılırken gezinti düzeltmesi ve dört geçiş; §0.16). Önceki: 6 Kasım 2026 (K35: eserin PDF ve Word çıktısı; §0.15). Önceki: 6 Kasım 2026 (K34: daktilo kipi ve pencere hafızası, biçim çubuğunun arkasından metin görünmesi düzeltildi; §0.14). Önceki: 6 Kasım 2026 (gece altını renkleri, K33; §0.13). Önceki: 26 Ekim 2026 (Türkçe dil düzeltmeleri ve kullanıcının bilgisayarındaki eski kopyaların temizliği; §0.12). Önceki: 23 Ekim 2026, akşam (tablet için plan, iş başlamadı; §0.11). Önceki: 23 Ekim 2026, gece (ikinci kapsamlı hata avı: formül, Türkçe sayı, dışa/içe aktarma, fotoğraf bilgisi, teknik iletiler; aşağıda §0.10). Önceki: 22 Ekim gece (kapsamlı hata avı: veri kaybı, eşitleme, dış rapordaki DA-01…DA-05 ve gösterim hataları, §0.9). Önceki: 22 Ekim gece (dış öneri raporunun denetimi ve Windows aygıt adlarının kapatılması, §0.8). Önceki: 22 Ekim gece (uygulama simgesi, §0.7). Önceki: 22 Ekim gece (hesapların doğruluk denetimi ve üç sınır hatasının düzeltmesi, aşağıda §0.6). Önceki: 22 Ekim akşam (K32: kısa ve yumuşak arayüz geçişleri, §0.5). Önceki: 22 Ekim gece (K31: bu bilgisayarda günlük yedek ve Windows parola kasasında hatırlanan Google bağlantısı; kullanıcının bilgisayarında çıkan iki sınama sorununun düzeltmesi; aşağıda §0.4). Önceki: 21 Ekim gece (veri güvenliği son kontrolü, #28, §0.3). İzdüşüm sürümü (`IZDUSUM_SURUMU`): **65**. Sınama: 121 dosya, 642 sınama (2'si yalnız `AGIR=1` ile çalışan ağır yük sınaması) ve 14 Rust sınaması (+1 yalnız Windows'ta: gerçek parola kasası); tarayıcıda 52 akış sınaması. GitHub Actions'ta otomatik denetim var (Ubuntu ve Windows, Node 22).*

Bu dosya, projeyi devralan bir yazılım ajanının kullanıcıya hiçbir şey sormadan kaldığı yerden devam edebilmesi için yazıldı. Davranışın tek kaynağı yine `tasarim/dunya-atlasi-tasarim.md` belgesidir; bu not yalnızca **durum, kalan işler ve çalışma yöntemi**dir. Bu dosya ile tasarım çelişirse tasarım geçerlidir.

**Her işin sonunda bu dosyayı güncelle:** durum tablosu, kalan işler ve son kayıt. Bir sonraki ajan buradan başlayacak.

**Bölünmüş dosya (9 Aralık 2026):** açık maddesi kalmayan bölümler `DEVIR-ARSIV.md`'ye taşındı; burada yalnız başlıkları ve bir yönlendirme satırı durur. Atıf yapılan bir bölümü okumak için `node C:/Users/Kaan/Documents/ajan-hafiza/bolum.mjs <numara>` (ör. `0.22`, tasarım için `§8.8`). Arşivi ve tasarım belgesini baştan okuma.

---

## 0. Devralan ajan için kısa başlangıç (20 Ekim 2026)

- **Durum:** tasarımdaki bütün "Tasarım" maddeleri, K28, K29 ve **K30 (dört ekranın yeni düzeni: yazma, ağ, zaman çizelgesi, harita; kullanıcı ekranları 20 Ekim akşamı onayladı)** `main`'de (#19, #20). Bekleyen kod işi yok; açık PR yalnız #1 (Windows uygulaması). Kullanıcının bilgisayarında `gh` yok ve oturumun güvenlik denetimi doğrudan `main`'e birleştirmeyi ve `paket/**`'e göndermeyi engelledi: o bilgisayarda çalışırken dal gönderilir, PR'ı kullanıcı GitHub'da açıp birleştirir.
- **Kullanıcıdan bekleyenler:** Windows kurulum dosyasını denemek ve Google izinli adreslerine `http://localhost:41730` eklemek (§3.3-4); K16 gerçek kullanım. Birleşik karar listesinde kararı bekleyen madde kalmadı (K29: B3, B13, C8, C9, C10, E1 ve "Henüz yazılmayanlar" alındı; C3, C5 alınmadı; D2, D3 sonraya).
- **Windows dalı güncel:** `main` (#20'ye kadar) Windows dalına alındı (20 Ekim gece, `d6372fb`); kullanıcının bilgisayarına 21:26 derlemesi kuruldu; kurulum dosyası yeniden derlenir. Çakışma çıkarsa DEVIR'de `main`'in tablosu, tasarımda iki tarafın birleşimi alınır.
- **Ajanın kendiliğinden yapabileceği küçük işler:** §3.3-6 (Google hesabı gerekir) ve 7. `metinBelleginiTemizle` sızıntısı ve örnek evren hızı K30 dalında yapıldı.
- **Yeni iş gelirse:** §2'deki kurallar (arayüzde önce taslak, birleştirme, kullanıcının bilgisayarını güncelleme), §4 tarif, §5 denetim. İş bitince bu dosyayı güncelle.

## 0.1 Son kontrol (21 Ekim 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.1`).*

## 0.2 Değerlendirme raporu ve güvenilirlik düzeltmeleri (21 Ekim 2026, akşam)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.2`).*

## 0.3 Veri güvenliği son kontrolü (21 Ekim 2026, gece)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.3`).*

## 0.4 Bu bilgisayarda günlük yedek ve hatırlanan Google bağlantısı (K31, 21 Ekim 2026, gece)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.4`).*

## 0.5 Arayüz geçişleri (K32, 22 Ekim 2026, akşam)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.5`).*

## 0.6 Hesapların doğruluk denetimi (22 Ekim 2026, gece)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.6`).*

## 0.7 Uygulama simgesi (22 Ekim 2026, gece)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.7`).*

## 0.8 Dış öneri raporunun denetimi (22 Ekim 2026, gece)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.8`).*

## 0.9 Hata avı (22 Ekim 2026, gece)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.9`).*

## 0.10 İkinci hata avı (22–23 Ekim 2026, gece)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.10`).*

## 0.11 Tablet (Galaxy Tab S11 Ultra) için plan (23 Ekim 2026; 15 Kasım'da başladı, §0.21)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.11`).*

## 0.12 Türkçe dil düzeltmeleri ve bilgisayardaki eski kopyalar (26 Ekim 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.12`).*

## 0.13 Animasyon raporu ve gece altını renkleri (K33, 6 Kasım 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.13`).*

## 0.14 Daktilo kipi ve pencere hafızası (K34; kodlama 22 Ekim, birleştirme 6 Kasım 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.14`).*

## 0.15 Eserin PDF ve Word çıktısı (K35, 6 Kasım 2026)

Kullanıcı (6 Kasım): "Dışarı aktar ile yazılan metnin PDF ve .docx olarak dışarı aktarılabilmesi." Kapsam sorusuna yanıtı: yalnız romanın kendisi (okunacak metin), evren kayıtları değil. Önceden eser için EPUB ve yazdırma penceresi ("PDF olarak kaydet") vardı; doğrudan PDF dosyası ve Word yoktu. Tasarım: §1 K35, §10.11.
- [x] **Okuma düzeni:** `alan/kitap.ts` (`Kitap`, `bloklaraCevir`: paragraf, başlık, alıntı; kalın/eğik parçalar; bağlantılar düz metin; denetim karakterleri atılır). `calisan/cikti.ts` `eserKitabi`: bölüm/sahne sırası, "Giriş", vazgeçilenler EPUB'la aynı.
- [x] **Word:** `alan/docx.ts` `docxDosyalari` Office Open XML'i elle yazar, `zipYaz` ile paketlenir (ek kütüphane yok). A4, Times New Roman 12 pt, 1,5 satır, 2,5 cm kenar (yayınevi gönderim düzeni; kullanıcı 6 Kasım: "Yayınevleri ne kullanıyorsa aynısını yap"), ilk satır girintisi (bölüm/ayraç/başlık sonrası girintisiz), bölüm "Başlık 1" + yeni sayfa, sahne adı "Başlık 2", ayraç `* * *`, dil tr-TR, otomatik tireleme, altta sayfa numarası (kapakta yok). İstek `docxYaz`. LibreOffice ile açılıp PDF'e çevrilerek denendi.
- [x] **PDF:** `alan/pdf.ts` `pdfYaz` (`pdf-lib` 1.17.1 + `@pdf-lib/fontkit` 1.1.1). Yazı tipi Literata (normal, eğik, kalın, kalın eğik; `@expo-google-fonts/literata` 0.4.3 paketindeki TTF'ler, OFL) altküme olarak gömülür; satır bölme ve iki yana yaslama elle; öksüz satır önlenir; sığmayan uzun kelime harf harf bölünür. 13,5×21 cm (Türkiye'de yaygın roman ölçüsü), 11 pt, 1,3 satır; kapak, bölüm yeni sayfada, altta numara. PDF arayüzde yazılır (`Cikti.tsx`): çalışan `eserKitabi` döner, `alan/pdf` ve yazı tipleri (`arayuz/yazi-tipleri.ts`, Vite `?url`) yalnız düğmeye basılınca yüklenir (~1,1 MB betik + 4×~250 KB yazı tipi, derlemede programın içinde; ağ gerekmez). `pdftotext` ile Türkçe harflerin metin olarak çıktığı denendi.
- [x] **Ekran:** `Cikti.tsx` `CiktiDugmeleri` (PDF indir, Word (.docx) indir, EPUB indir, Yazdır; sahne adları seçeneği) eserin sayfasındaki "Çıktı"da ve Yedek sekmesindeki yeni "Eseri dışa aktar (PDF, Word, EPUB)" kartında (`EserDisaAktarma`; birden çok eserde seçim kutusu). Rehber metni (yedek) güncellendi. Ayrı taslak yapılmadı (mevcut kart düzeni); ekran görüntüsü kullanıcıya gösterildi.
- [x] **Sınamalar:** `test/pdf-docx.test.ts` (4; `PDF_ORNEK=yol.pdf` verilirse örnek PDF ve .docx yazar), `e2e/cikti.spec.ts` (Yedek sekmesinden iki dosya iner).
- **Not:** bulutta `e2e/cokme.spec.ts` (çökme sınamaları) bu değişiklikten bağımsız olarak `main`'de de düştü (yeni Chromium 1243); GitHub denetimine bakılır.
- [ ] Kullanıcı Windows'ta gerçek eserle PDF ve Word çıktısına bakacak (yazı boyu, sayfa ölçüsü değişikliği istenirse yapılır). Bölüm ya da tek sahne çıktısı istenmedi.

## 0.16 İki dış öneri belgesi; gezinti düzeltmesi ve dört geçiş (6 Kasım 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.16`).*

## 0.17 Çıktıda sahne seçimi, grafik grupları, yan panel genişliği (K36, 6 Kasım 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.17`).*

## 0.18 Üst şerit çıkınca sayfanın kaydırma istemesi düzeltildi (7 Kasım 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.18`).*

## 0.19 Proje bitti; eski dosya ve dalların temizliği (7 Kasım 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.19`).*

## 0.20 İki dış hata avı raporu (7 Kasım 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.20`).*

## 0.21 Tablet (Android) uygulaması: iş başladı (15 Kasım 2026)

Kullanıcı tableti bilgisayara bağlayıp "başla" dedi. **Plan §0.11 ve `analiz/tablet-port-plani.md` geçerli** (kullanıcı 15 Kasım): 1. sürümde Google yok, evren yedek dosyasıyla taşınır; arayüz dokunma ve S Pen'e uyarlanır, taslaklar önce kullanıcıya. **İkinci Claude hesabı paralel değil, sırayla:** bu hesabın kullanım hakkı bitince kullanıcı ötekine geçer. A/B bölüşümü yok; her adımdan sonra bu bölüm güncellenip gönderilir, devralan buradan sürer.
- Tablet: Galaxy Tab S11 Ultra (SM-X930), Android 17, USB hata ayıklama açık. PC'de adb: `C:\Users\Kaan\AppData\Local\Android\Sdk\platform-tools\adb.exe` (Android Studio'nun SDK'sı kurulu). Kullanıcı isteğiyle tablet bağlı/şarjdayken ekranı kapatmaz: `adb shell settings put global stay_on_while_plugged_in 7` (geri almak için `0`).
- Kabuk düzeni: programın kendisi `src-tauri/src/lib.rs` (`run()`, Android giriş noktası); `main.rs` yalnız Windows girişi. Masaüstüne özgü parçalar `cfg(desktop)`: tek pencere, pencere hafızası, yerel adres (41730), pencere boyutu, Google'dan sonra öne getirme. Android'de sayfa uygulamanın kendi dosyalarından `https://tauri.localhost` adresinden gelir (`use_https_scheme(true)`); bu adres veritabanı deposuna bağlıdır, değiştirilmez. İzinler `capabilities/android.json` (Google istekleri yok). Windows kimliği ve kapı değişmedi.
- Android projesi `src-tauri/gen/android` depoda (`tauri android init`). İmza: `gen/android/keystore.properties` (depoda değil) varsa sürüm derlemesi o anahtarla imzalanır.
- GitHub: `.github/workflows/android.yml` APK'yı derler; `main` + imza anahtarı → "android" sürüm sayfası (`Dunya-Atlasi-tablet.apk`), öteki dallar ya da imzasız → "android-deneme". Gizli değerler: `ANDROID_IMZA_DEPOSU` (anahtar deposu base64), `ANDROID_IMZA_PAROLASI`; takma ad `dunya-atlasi`.
- Bulutta derleme: Android SDK oturumla gider (`cmdline-tools` → `platform-tools`, `platforms;android-36`, `build-tools;35.0.0`, `ndk;27.2.12479018`); `npx tauri android build --debug --apk --target aarch64`. Ajan vekili Maven Central'da ara sıra 429/404 veriyor; Gradle bulamadığını önbelleğe alır. Yerel derleme bu yüzden takılabilir; GitHub derlemesi esas.

Adımlar:
- [x] Tablet bağlantısı, uyku ayarı.
- [x] Kabuğu Android'e açma (lib.rs, cfg(desktop)), Android projesi, GitHub derlemesi. Windows: Rust sınamaları kütüphaneye geçince sınama dosyası pencere bileşenleri bildirimi olmadan açılmıyordu; bildirim artık `build.rs`'te bağlayıcıyla gömülür (`windows/uygulama.manifest`, tauri-build'in varsayılanıyla aynı içerik), Windows derlemesi yeşil.
- [x] 0. aşama (15 Kasım 12:56 tablet saati): "android-deneme" APK'sı (deneme anahtarı, 175 MB) `adb install -r` ile kuruldu ve açıldı. Ekran görüntüsüyle doğrulandı: Evrenler sayfası; "Örnek evreni aç" ~30 sn'de kuruldu (veritabanı ve metin birleştirme çalışıyor); uygulama kapatılıp açılınca evren duruyor. Bellek (örnek evren açıkken) PSS ~270 MB. Görülenler: (a) üstteki sistem çubuğu sayfanın üst şeridinin üstüne biniyor (kenardan kenara çizim, boşluk bırakılmalı); (b) alt şeritte "Tarayıcı kalıcı depolama izni vermedi" ve "Kurulum: Android · Chrome" yazıyor (tablet uygulaması için uyarlanmalı); (c) Google ve yedek klasörü henüz Android'e göre değil.
- [x] 1. aşama: kalıcı imza anahtarı. Anahtar kullanıcının bilgisayarında üretildi: `C:\\Users\\Kaan\\Documents\\Dunya-Atlasi-imza\\` (`dunya-atlasi-imza.jks`, `ANDROID_IMZA_DEPOSU.txt` base64, `ANDROID_IMZA_PAROLASI.txt`); depo klonunun (`Documents\\Writing`) dışında. Kaybolursa tablet güncellemeyi kabul etmez; kullanıcıdan yedeklemesi istendi. Kullanıcı 15 Kasım'da iki değeri "Repository secrets"e ekledi (ilk denemede başka sekmeye gitmişti; derleme "İmza değerleri görünüyor mu" adımında uzunluklarını yazar). İmzalı sürüm APK'sı ~12,5 MB (sertifika `CN=Dunya Atlasi`, SHA-256 `de045b55…e151`). Tabletteki deneme anahtarlı uygulama kaldırılıp imzalısı kuruldu (14:16 tablet saati); bundan sonra `adb install -r` ile veri silinmeden güncellenir.
- Deneme anahtarlı APK'lar artık Rust hata ayıklama bilgisi olmadan (~47 MB); kullanıcının bağlantısı yavaş (~150 KB/sn), büyük dosyayı PC'de indirmek uzun sürüyor. Yöntem: APK'yı bulutta indirip `/mnt/project-files/tablet/`e koy, `device_commit_files` ile `Writing\\tablet\\`e gönder (dosya başına 25 MB sınırı var), sonra `adb install -r`.
- [x] Sistem çubukları (imzalı APK'da ekran görüntüsüyle doğrulandı, 15 Kasım 14:16): `MainActivity.kt` sayfaya saat/pil çubuğu, gezinme çubuğu, kamera çentiği ve ekran klavyesi kadar boşluk bırakır; çubuklar koyu zeminde (`#14110D`). Açık temada üst çubuk koyu kalır (bilerek; sayfa rengini çubuğa taşımak ayrı iş).
- [x] Alt şerit tablete uyarlandı: kurulum adı "Android · uygulama" (sayfa görüntüleyici "; wv)" imi), tablet uygulamasında tarayıcı kalıcılık yazısı gösterilmez. Windows ve tarayıcı değişmedi. Tablette görülecek (sonraki APK).
- Kullanıcının bilgisayarındaki klon `Documents\Writing` deposudur; tablet denemelik dosyalar `Writing\tablet\` altında, `.git/info/exclude` ile dışarıda tutulur.
- [ ] 2. aşama: depolama, büyük evrenle ölçüm (4 GB altı), yedek klasörü (Android'de `document_dir` yerine), yedek dosyasıyla taşıma.
- [x] Günlük yedek klasörü Android'de SAF ile seçilir ve atomik yazılır (#104). [ ] Tablette denenecek.
- [x] (9 Aralık, eski PR #52'den alındı) Tablette "Yedek al" ve dışa aktarmalar (Markdown, PDF, Word, EPUB, kapak, alfabe yazı tipi, yazarlık kanıtı, görünüm resimleri) sayfa görüntüleyicisi indirme yapamadığı için kaybolmuyor: kabuk isteği `indirilenlere_kaydet` dosyayı tabletin İndirilenler klasörüne yazar (aynı adda dosya varsa "(2)" eki; üstüne yazmaz), Çıktı ekranı kaydedilen adı gösterir (`veri/indir.ts` `dosyaKaydet`, `Cikti.tsx` `indir`). İstek yalnız `capabilities/android.json`'da izinli; Windows'ta kapalı (Rust sınaması). Android'in buluta otomatik yedeği kapalı (`allowBackup=false`). #52'nin Google girişi parçası K40 (§0.27) ile zaten main'deydi, alınmadı. [ ] Tablette denenecek.
- [x] 4. aşama: S Pen ve dokunma arayüzü — dokunma kipi, avuç içi reddi, harita kalemi, el yazısı, uzun basma, kalemle seçme (#105). [ ] Tablette denenecek (avuç eşiği, yan düğme, Samsung el yazısı).
- [x] Tasarım belgesinde tablet satırları (§14.3, §17) "ertelendi"den çıkarıldı (#97).

## 0.22 Dördüncü kapsamlı hata avı (7 Kasım 2026; eski PR #49)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.22`).*

## 0.23 Yazar.io tanıtımlarından dört özellik (K37, 23 Kasım 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.23`).*

## 0.24 Dış öneri raporu (A–F) ve dört küçük düzeltme (23 Kasım 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.24`).*

## 0.25 Öneri raporundaki açıkların hepsi (K38, 23 Kasım 2026'da başladı)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.25`).*

## 0.26 İkinci dış öneri raporu: 16 madde (K39, 24 Kasım 2026'da karar)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.26`).*

## 0.27 Tablette Google Drive eşitlemesi ve cihazlar arası devir (K40, 24 Kasım 2026)

Kullanıcı 23 Kasım'da sıradaki işleri sıraladı, 24 Kasım'da "bunları sırayla yap" dedi: (1) tablette Google Drive eşitlemesi, (2) F47 cihazlar arası devir, (3) açık uçlar (taslak PR #49'un §0.21 numarası, evren listesindeki iki "Deneme 1", kenara alınan 4 DEVIR satırı), (4) büyük evrenle hız/eşitleme sınaması. Sonra ayrı bir kapsamlı hata avı gelecek. Dal `claude/project-thread-zi140r`.

**1. Tablette Google (TK3 tablet kısmı):**
- Yol: Windows'takiyle aynı masaüstü istemcisi ve yerel dönüş adresi (`google.rs`). Tablette `tarayicida_ac` (`lib.rs`, `cfg(mobile)`) `tauri-plugin-opener` ile Chrome'u açar; Google yanıtı tabletteki `127.0.0.1:<rastgele>` adresine gönderir; yanıt sayfası (`SAYFA_TAMAM`, yalnız Android) "Dünya Atlası'na dön" düğmesi ve kendiliğinden `dunyaatlasi://geri` adresine gider (`AndroidManifest.xml` intent-filter; `singleTask` olduğu için açık uygulama öne gelir). Android 11+ için `<queries>` (https VIEW) eklendi.
- Yenileme anahtarı: `google::DosyaKasasi` uygulamanın veri klasöründe `google-yenileme` (geçici dosya + yerine taşıma). Windows'ta parola kasası değişmedi.
- İzinler `capabilities/android.json`: `allow-google-izin`, `allow-google-cikis`. `android.yml` derlemeye `GOOGLE_MASAUSTU_ISTEMCI/GIZLI` gizli değerlerini verir.
- Neden Android'e özgü Google girişi (Credential Manager / AuthorizationClient) değil: Google Cloud'da yeni Android istemcisi ve imzanın SHA-1 parmak izi kaydı gerekirdi (kullanıcıya iş). Masaüstü istemcisi Google Cloud'da değişiklik istemez.
- Bilinen risk: Android arka plandaki uygulamayı dondurabilir; o zaman Chrome yerel adreste bekler, kullanıcı uygulamaya dönünce iş biter. Tablette denenecek.
- Arayüz: Eşitleme sayfasında tablet için tek cümle ("Google sayfası tarayıcıda açılır; izin verdikten sonra “Dünya Atlası'na dön” düğmesine dokunun…").
- [x] Kod, Rust sınaması (`tablet_kasasi_dosyada_saklar_okur_siler`).
- [x] APK derlemesi (`main` `1d25876`, doğru istemci kimliği gömülü) tablete kuruldu (24 Kasım 18:18 tablet saati).
- [x] Tablette Google girişi (24 Kasım 18:36 tablet saati, `b7bfbe8` deneme sürümü): "bağlı", Drive'daki evrenler "Drive'da olup bu cihazda olmayan evrenler" listesinde görünüyor (ekrandan doğrulandı). [x] Eşitleme (24 Kasım 18:43): kullanıcı tablette "deneme"yi indirip "Denenecek" eserini ekledi; Windows'taki gerçek programda (paket dışı `AppData\Local\Dünya Atlası`) eser ve "Kaldığınız yer · 18:41 · Android · uygulama cihazında" (F47) göründü. Windows'ta Google bağlı ("Drive'a gönderildi · 18:43"): yeni gizli değer çalışıyor.
- 24 Kasım 18:24 (tablet saati) denemesi: tarayıcı (Samsung Internet) açıldı, izin verildi, kod uygulamaya geldi; ama jeton isteği "Google'a ulaşılamadı" verdi. Neden: Android 17 arka plandaki uygulamanın internetini keser (`dumpsys netpolicy`: `blocked=APP_BACKGROUND`, logcat "Destroyed live tcp sockets for uids={10429}"). Düzeltme: `google.rs` izin kodunu aldıktan sonra bağlantı hatasında jeton isteğini 3 dakikaya kadar 2 sn arayla yeniler (`BAGLANTI_BEKLEME`); kullanıcı "Dünya Atlası'na dön"e dokununca uygulama öne gelir ve istek geçer.

**2. Çalışma devri (F47, kayıtlı veriye dayanan kısmı; tasarım §5.9):**
- `kaldigiYerYaz` artık `dayanak` (bu cihazın o ana kadarki son değişikliğinin sırası, `gorulenler()[kurulum]`) yazar; kurulum dosyasıyla öbür cihaza gider (değişiklik yok, `kaldigi` olduğu gibi taşınır).
- `kaldigiYer` iki alan döner: `eksik` (öbür cihazdan gelen yerin dayanağı bu cihazın o cihazdan aldığından büyük) ve `baskaCihazda` (öbür cihazda son 30 dakikada açık kayıt, `ACIK_SAYILMA`).
- Ekran: `Masa.tsx` `DevirUyarisi` (Genel bakış ve Yaz sayfasındaki "Kaldığınız yer" kartları; bağlıysa "Şimdi eşitle"), `YazEkrani.tsx` `BaskaCihazdaAcik` (yazma ekranının üstünde soluk satır, dakikada bir yenilenir; odak kipinde gizli).
- Alınmayanlar: seçili varsayımlar, açık karşılaştırma (kayıtlı seçim yok; K11).
- Taslak resimleri `/mnt/project-files/taslaklar/f47/` (depoda değil). [x] Kullanıcı onayladı (24 Kasım 14:47 UTC, "Uygun, böyle yap"); `main`e alındı.
- Sınama: `test/esitleme.test.ts` "çalışma devri (F47)".

**3. Açık uçlar:** Drive'daki iki "Deneme 1" için kullanıcı "Sil" seçti (24 Kasım 18:45); program Drive'dan silemiyordu → K42: Eşitleme sayfasında hiçbir cihazda olmayan evrene "Drive'dan sil" (`esitleme.ts` `uzakEvreniSil`, sınama `dal-esitleme.test.ts`). [x] Tablette (`4649cfd` deneme sürümü) iki "Deneme 1" (7 Kasım 11:15) bu düğmeyle silindi; onay sorusu Android'de çıkıyor (24 Kasım 18:56). [x] Görünüş onaylandı (24 Kasım 18:57, "Uygun, main'e al"), `main`e alındı (PR #67). Drive'da Ekim'den kalma 15'ten fazla deneme evreni daha var; kullanıcıya soruldu. [x] PR #49'un notu §0.22 olarak alındı, PR kapatıldı. [x] §0.19'daki eski dallar silinmiş (işlendi). [x] İki "Deneme 1" silindi (yukarıda). [x] `Writing` klonundaki kenara alınan satırlara bakıldı (24 Kasım 23:05, `stash@{0}` "DEVIR yerel satırlar 2026-11-23"): 26 Ekim'de yazılmış bir "Güncel Türkçe dil incelemesi" notu. Rapor kullanıcının bilgisayarında `analiz/turkce-dil-incelemesi-2026-10-26-guncel.md` (depoda değil); `95adf08` üzerinde 7 öncelikli bulgu ve 7 editoryal öneri; o gün hiçbiri uygulanmadı (deneme kopyalarının eşitlenmediğini söyleyen eski açıklama, yedekte koşulsuz eksiksizlik güvencesi, Windows izin yenileme anlatımı, dil ilişkisinin eksik karşı yönü, ilişki tablosunun erişilebilirlik cümleleri). Not burada saklandı; stash yerinde bırakıldı. [x] Kullanıcı "yap onu" dedi (24 Kasım 23:00); bulgular bugünkü koda karşı denetlendi. Zaten düzelmiş: D01 (deneme kopyası eşitlenir diyor), D04 ("türeyen ya da sözcük alan"), D05 (hücre adı "X satırı, Y sütunu: …", tamlama yok), D06. Düzeltilen (yalnız ekran metni, veri adları aynı): D02 Tasima tam yedek metni (görseller "bu cihazda bulunan", eksik olursa söylenir), D03 rehber Google izni (Windows/tablet kendisi yeniler; tarayıcıda bir saat), D07 ∅ açıklaması, E01 "Hangi konuda karar verdiniz?", E02 Hesaplar belirsiz sıra cümlesi, E03 "Yeniden hesaplanan tarihler ve yaşlar", E04 "bu konu dosyası için seçin", E05 Kalabalık "Yaklaşık sayı"/"Ortak üye sayısı", E06 Gökyüzü formu ve hata iletileri "uydu" (Takvim'in "Ay ekle"si değişmedi), E07 dil yeterliliği cümlesi. [x] Tablet güncellendi (24 Kasım 23:08): tablette 15:54 UTC'den kalma eski bir derleme vardı; `android` sürümündeki `3141084` APK'sı (sha256 b0ca0e6f…) `adb install -r` ile kuruldu, kurulu base.apk özeti aynı; tablet kilitli olduğu için ekrandan bakılmadı. [x] Düzeltmeler `main`de (PR #69, `4437053`). Tablete `4437053` APK'sı kuruldu (24 Kasım 23:36, base.apk sha256 1530e5a8… sürümle aynı; tablet kilitliydi, ekrandan bakılmadı). Windows'a otomatik görev 25 Kasım 00:00'da kurdu (günlük: indirildi 7.544.890 bayt = sürüm dosyası, kurulum çıkış 0; ekrandan bakılmadı).
- **Windows kurulumu (24 Kasım 22:00 TR, Görev Zamanlayıcı):** `3141084` (PR #67 ve #68) indirildi (7.542.100 bayt = sürüm sayfasındaki dosya), kuruldu, program paket dışı yoldan açıldı (günlük `Documents\dunya-kurulum-gunluk.txt`). Ekrandan doğrulanamadı: bilgisayar kilitliydi.

**4. Büyük evren (24 Kasım, bulut, Node, `AGIR=1 npx vitest run test/agir-yuk.test.ts --silent=false`):** 201.761 değişiklik / 3.880 kayıt: kurma 120 sn, dosyaya yedek 11,4 MB 5,2 sn, geri yükleme 48,7 sn, Drive'a ilk gönderme 13 dosya 22,8 MB 8,4 sn, yeni cihaza indirme 46,2 sn, yığın 43,6 MB. 270.001 değişiklik (611 milyon harflik günlük): yedek 12,8 sn, geri yükleme 31,6 sn. [x] Tablette gerçek bellek ve süre (24 Kasım): büyük evren 8 sn altında açıldı, bellek ~0,6–0,65 GB (uygulama ~384 MB + sayfa ~227 MB), 4 GB sınırının çok altında. Yöntem: `/mnt/project-files/tablet/olcum-yedek.zip` (aynı 201.761 değişiklikli uydurma evren) tablette "Yedekten geri yükle" ile açılıp `adb shell dumpsys meminfo io.github.darvolinnn.dunyaatlasi` ile ölçülecek (4 GB altı şart). Tablet kilitliyken yapılamıyor; kullanıcı gerekir.
- APK (`ad0d50d`) tablete kuruldu: `lastUpdateTime=2026-11-24 17:09:21` (tablet saati). Açılış denenemedi: ekran kilitli.
- **24 Kasım 14:51, tablette "invalid_client":** Google sayfasına giden `client_id` imza parolasıydı. GitHub gizli değerlerinden `GOOGLE_MASAUSTU_ISTEMCI` imza parolasını (24 harf), `GOOGLE_MASAUSTU_GIZLI` anahtar deposunu (base64, 5680 harf) taşıyor (büyük olasılıkla 15 Kasım'da imza değerleri eklenirken yanlış satıra yazıldı). Sonuç: (a) Windows'ta da Google girişi o günden beri çalışamaz; (b) imza anahtarı ve parolası herkese açık sürüm sayfalarındaki kurulum dosyalarına (Windows `.exe`, tablet `.apk`) gömüldü. Yapılan: derleme artık istemciyi biçimine bakarak alır, yanlışsa Google'sız derler (PR #63); yeni `main` derlemeleri "windows" ve "android" sayfalarındaki dosyaları temizleriyle değiştirir. Silme isteği izin denetimine takıldı: "android-deneme" sayfasındaki eski APK'yı kullanıcı siler ya da dal derlemesi üstüne yazar. [x] GitHub'daki iki Google değeri doğru istemci kimliği ve yeni gizliyle yazıldı (24 Kasım 15:03–15:09 UTC; değerler depoda yok). [x] Karar (kullanıcı, "Değiştir"): imza anahtarı değiştirildi; yeni anahtar kullanıcının `Belgeler\Dunya-Atlasi-imza` klasöründe, GitHub `ANDROID_IMZA_DEPOSU/PAROLASI` yenilendi. Eski imzalı uygulama tabletten kaldırılıp yenisi kuruldu (tablette yalnız deneme evreni vardı). [x] Üç sürüm sayfasındaki dosyalar (`android`, `android-deneme`, `windows`) eski parolayı artık içermiyor (denetlendi). [x] Windows'ta yeni kurulumla Google bağlı (24 Kasım 18:43). [ ] Google Cloud'daki eski istemci gizlisi (yeni gizli eklenmeden önceki) kapatılabilir: kullanıcı işi, isteğe bağlı.
- Tablet simgesi Tauri'nin varsayılanıydı; `icons/icon.png`'den Android simgeleri (`mipmap-*`, uyarlanabilir simge `mipmap-anydpi-v26`, zemin `#481C2D`) üretildi. [x] Tablet ana ekranından doğrulandı (Windows simgesiyle aynı).

## 0.28 Beşinci kapsamlı hata avı (24 Kasım 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.28`).*

## 0.29 Arayüz canlılığı (K41, 24 Kasım 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.29`).*

## 0.30 Kipli sade arayüz (K43, 24 Kasım 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.30`).*

## 0.31 Panelleri sürükleyerek kapatma ve geri hareketi (K44, 25 Kasım 2026)

Kullanıcı (25 Kasım, tablet ekran resmiyle): sayfa rehberi ("?") sağa sürüklenerek kapansın, aşağı kaydırınca Kapat kaybolmasın; benzer kolaylıkları önersin. Önerilen altı maddeden 1–5'i seçti ("1-5 i yap"); 6 (dokunmatikte küçük düğmeleri ~40 piksele büyütmek, görünüş değişikliği) alınmadı. Ek istek: fareyle de çalışsın, kayarak (animasyonlu) kapansın. Taslak: `/mnt/project-files/taslaklar/yardim-paneli/` (depoda değil). Tasarım §12.2, §12.4, K44.
- [x] `arayuz/surukle-kapat.ts` `useSurukleKapat(ref, kapat, { yon, bolge })`: parmak, kalem, fare; panel eli izler; yolun 1/3'ü ya da 0,5 px/ms fırlatma kapatır, değilse yaylı geri döner; kapanış kalan yolu hızla kayarak tamamlar. Yazı alanı, editör, kaydırıcı, `.panel-tutamagi`'nda (fareyle bağlantıda da) başlamaz. `data-suruklendi` → `kapanis.ts` çıkış kopyası oynamaz. CSS: panellere `touch-action: pan-y`; dar ekranda `.yan-panel-basi` `pan-x`; `html.panel-surukleniyor` yazı seçimini kapatır.
- [x] Uygulanan yerler: sayfa rehberi, yazma bağlam paneli (sürükleyince "kapalı" tercihi yazılır), harita çekmecesi ve takvim çekmecesi (≤900 px'te sayfanın içine indiği için sürüklenmez), yan panel (geniş: sağa; ≤900 px: başlığından aşağı).
- [x] Kapatma satırı yapışkan: `.rehber-ust`, `.yaz-baglami-basi` (≥2200 px ayrı boşluk), `.harita-cekmece > .cekmece-kapat`, `.takvim-cekmece-kapat`.
- [x] `arayuz/geri-kapat.ts` `useGeriIleKapat(acik, kapat)` / `<GeriIleKapat>`: açılınca aynı adresle `history.pushState({geriPanel: n})`; `popstate` bu sayfada açılmış, işareti gelinen yerden yeni panelleri kapatır; panel başka yoldan kapanınca işaret `history.back()` ile geri alınır (o olay yutulur); açık paneli olmayan eski işarete gelinirse bir adım daha geri gidilir. Kullanılan yerler: rehber, yan panel, takvim çekmecesi, dar ekranda bağlam paneli. Harita çekmecesi (kendiliğinden açık) ve geniş ekrandaki bağlam paneli kullanmaz. Tablette Tauri'nin geri hareketi web görünümünün geçmişinde geri gider (koddan çıkarım; tablette denenecek).
- [x] Sınama: `e2e/surukle-kapat.spec.ts` (5). Bulutta 726 birim, 71 tarayıcı sınaması geçti.
- [x] `main`e birleşti (PR #79, `a511d49`). Tablet: APK (sha256 db232871…) 25 Kasım 22:07 TR'de `adb install -r` ile kuruldu, kurulu base.apk özeti aynı; tablet kilitliydi, ekrandan bakılmadı. Windows: kullanıcı programı kapatınca görev elle başlatıldı (22:13 TR), günlükte `kurulum cikis 0`, sürüm dosyası 19:06:46Z; gerçek klasördeki program `index-Ct2H1Tsx.css` sunuyor ve içinde yeni kural (`panel-surukleniyor`) var; ekrandan bakılmadı.
- [ ] Tablette elle deneme (parmakla sürükleme, geri hareketi): kullanıcıda.

## 0.32 Dokuz maddelik öneri: metin denetimi, ad benzerliği, sesli okuma (K45, 25 Kasım 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.32`).*

## 0.33 Alhora'dan 29 özellik (K46, 2 Aralık 2026)

Kullanıcı (2 Aralık) bilgisayarındaki Alhora 1.44.0 programının denenmesini istedi. Bulut oturumundan ekran denetimiyle (computer use) denendi; fark listesi `/mnt/project-files/analiz/alhora-karsilastirma-2026-12-02.md` (depoda değil). Kullanıcı 30 madde seçti (19:42 UTC); 20 (yapay zekâ) çıkarıldı, 29 (kenar olguları) yalnız harf eşleşmesiyle, 21 (harita) gerçek ve ayrıntılı 3B (19:45 UTC). Tasarımda K46. Not: listede "yok" denen ad üretici (§15-4, `calisan/dil.ts` `adUret`) ve ay evreleri (§15-7, `Gokyuzu.tsx`) vardı; yalnız eksik kısımları yapılır.

Çalışma: kolaydan zora, her paket ayrı dal ve PR; ekranı değiştiren her madde önce resimli taslak (kullanıcı onayı), sonra kod, sınama, birleştirme, Windows kurulumu doğrulama. Her maddenin tanımı kodlandıkça tasarımın ilgili bölümüne yazılır. Listedeki numaralar fark listesinin numaralarıdır.

- [x] **Paket A, yazma ekranı:** (8) kıvrık tırnak ve yapıştırma temizliği · (5) bölümü buradan böl, önsöz/sonsöz · (7) süreli yazma turları ve ortam sesleri · (2) dipnot ve son not (EPUB, PDF, Word çıktısında da) · (4) tam sayfa görsel ve bölüm açılış düzeni.
  - [x] (8), (7), (5): PR #82 main'de (2 Aralık 20:13 UTC, kullanıcı "Birleştir"); (8)(7) resimleri onaylı. (5) resimleri de onaylandı (20:30 UTC).
  - [x] (5): "Sahne ⋯ → Bölümü buradan böl…" (`anlati.ts` `bolumBol`, geri alma `bolumBolGeriAl`), "Bölüm ⋯ → Önsöz yap / Sonsöz yap / Olağan bölüm yap" (`bolumTuruYap`, alan `bolum_turu`, `bolum` şablonu). Önsöz/sonsözün ağaçtaki numarası 0'dır, etiket `bolumEtiketi`; çıktıda numarasız, sayım olağan bölümlerle sürer. Yeni istekler `calisan/vt.ts` izin listesine eklendi. Sınama `test/k46-bolum.test.ts`, `e2e/k46.spec.ts`. Taslak resimler `/mnt/project-files/taslaklar/k46/3-5`.
  - [x] (2): şema işareti `dipnot` (değer not metni; `metin-sema.ts`'de en dışta), `arayuz/dipnot.ts`, biçim çubuğunda "Dipnot", şerit ve form (`MetinEditoru.tsx`). Çıktı: `Parca.dipnot` (`alan/kitap.ts`), `KitapGorunumu.notlar` ('dipnot' | 'sonnot'), EPUB/yazdırma `calisan/cikti.ts`, Word `alan/docx.ts` (footnotes/endnotes.xml), PDF `alan/pdf.ts` (sayfa altı yer ayırma), Markdown `[^n]`. Evren içi belge çıktısı (`calisan/belge.ts`) notları yazmaz. Sınama `test/k46-dipnot.test.ts`, `e2e/k46.spec.ts`. PR #83 main'de (2 Aralık 20:37 UTC, kullanıcı "Hepsi uygundur"). Taslak resimler `taslaklar/k46/6-9`.
  - [x] (4): `KitapGorunumu.baslikYeri` ('ust' | 'asagi' | 'ayri') ve `bolumGorselleri` (bölüm kodu → görsel); `KitapBolumu.kod/gorsel` (`hizmet.ts` `kitapHazirla` doldurur). PDF, Word, EPUB ve yazdırma sayfası. Metin içi görsel yapılmadı (şemaya gömülü blok gerekir). Sınama `test/k46-bolum-acilisi.test.ts`, e2e. Taslak resimler `taslaklar/k46/10-11`. PR #83 ile main'de.
- [x] **Paket A tamam.** [ ] Windows kurulumu ekrandan doğrulanacak.
- [x] **Paket B, plan:** (10) sahne gerilimi 0–10 · (11) sahne amacı listesi · (9) bölüm nabzı · (12) mantar pano · (13) plan belgesi şablonları. PR #84 main'de (2 Aralık 21:07 UTC, kullanıcı "Birleştir"; resimler taslaklar/k46/12-16).
  - Çalışan: `calisan/plan.ts` (`planAlaniYaz`: sahne `gerilim` '0'–'10' ve `amac`, bölüm `amac` ve `calisma`; `eserPanosu`; `planBelgesiOlustur`, `PLAN_BELGELERI`). İstekler `vt.ts` izin listesinde. Şablon: sahneye `amac`, `gerilim` (`GERILIM`), bölüme `amac`, `calisma`; not türüne `plan`. `montaj.ts` `olayOrgusu` sütunlarına `gerilim`, `amac`. Örnek evrende gerilim ve amaç dolu.
  - Ekran: `arayuz/PlanPanosu.tsx` (GerilimHucresi, GerilimSecici, AmacGirdisi, SahneAmaclari, MantarPano); `OlayOrgusu.tsx` görünüş düğmeleri (Masa · Mantar pano · Sahne amaçları), satırlara Gerilim ve Amaç; `NotPanosu.tsx` "Plan belgesi aç".
  - **Eski hata bulundu ve düzeltildi:** başlık ve alıntı, sayfa yeniden açılınca düz paragraf görünüyordu (blok türü ileti yolunda `{ val }` nesnesine dönüyor, `@automerge/prosemirror` yalnız Automerge'ün kendi yazı türünü tanıyor). `metin-sema.ts` `bloklariOnar` her `updateSpans` öncesinde, `spanlardanBelge` her belge kurulurken kullanılır; `pmDocFromSpans`'ı doğrudan çağırma. Daha önce saklananlar okunurken onarılır.
  - Sınama: `test/k46-plan.test.ts` (4), `e2e/k46.spec.ts` (gerilim/pano, plan belgesi, başlığın korunması).
- [x] **Paket C, inceleme:** (15) ek metin ölçümleri (Türkçeye uyarlanmış; İngilizceye özgü -ly zarf ve İngilizce okunabilirlik formülü yerine Türkçe karşılıkları) · (16) bulgu inceleme akışı · (17) taslakları ölçümle karşılaştırma · (18) yazım kararları listesi · (19) alternatif metin ve çıktı öncesi denetim · (29) kenar olguları.
  - [x] (15) ölçümler, (16) inceleme akışı, (18) yazım kararları kodlandı (2 Aralık; `alan/metin-olcumu.ts`, `alan/yazim-kararlari.ts`, `MetinDenetimi.tsx`; resimler taslaklar/k46/17-18). 
  - [x] (17) taslakla ölçüm karşılaştırması (`metinOlcumuKarsilastir`, adlandırılmış sürümle; resim 19). 
  - [x] (19) yazar adı, görsellerde alternatif metin, çıktıdan önce denetim (`ciktiDenetimi`; resim 20). 
  - [x] (29) kenar olguları (`alan/kenar-olgulari.ts`, `KenarOlgulari.tsx`; resimler 21-22). PR #85 main'de (3 Aralık 06:0x UTC, kullanıcı "Birleştir"). Windows kurulum betiği (Belgeler\dunya-kur.ps1) artık denetimden sonra programı kapatıyor (kullanıcı onayı 3 Aralık).
- [x] **Paket D, dünya (PR #86, main 3 Aralık; görünüş kullanıcı onaylı):** [x] (26) artık yıl kuralı, aylar takvimde (§3.4; `tarih.ts` `artik`, `yilBasi`, `aylarYili`; yıl başı hesabı her yerde `yilBasi`/`eksenYili` ile, `yilParcasi` yalnız süre ve ortalama için; istek `gokyuzuAyi`; test `k46-artik-yil`, e2e taslak 23–24) · [x] (24) dil atölyesi eksikleri (§15-4; `alan/dil-sozcugu.ts`, `DilSozcugu` `sinif/anlamlar/ornek/ceviri`; `Dil.tsx` `SozcukFormu`, ad üreticide “Sözlüğe al”; taslak 25–26) · [x] (27) dünya tablosu (§7 satırı; `alan/dunya-tablosu.ts` formül ve tablo okuma, `calisan/dunya-tablosu.ts`, istekler `dunyaTablosu`/`tabloHesaplariYaz`/`tabloAktar`, işlem `tablo_hesaplari_yaz`, `arayuz/DunyaTablosu.tsx`, Araçlar › İlişkiler; test `k46-dunya-tablosu`; taslak 27–29) · [x] (28) bağ zinciri ve ağı resim olarak kaydetme (§7 Ağ satırı; `calisan/gorunum.ts` `agGrafi`/`bagZinciri`, istek `bagZinciri`; `Gorunumler.tsx` `BagZinciriPaneli`, `resimKaydet` (biçemler öğelere işlenir, PNG tuval üzerinden 2 kat; dosya adı Türkçe harfsiz, çünkü Chromium başka harfli adı "download" diye kaydediyor); test `k46-bag-zinciri`; taslak 30–31) · [x] (25) elle çizilen alfabe ve yazı tipi (§15-4 satırı; `alan/alfabe.ts` çizgi doğrulama ve harf eşleme, `alan/yazi-tipi.ts` TrueType yazıcı (bağımlılık yok; fontkit, pdf-lib, fontTools ve Chromium denetçisi dosyayı kabul etti), işlem `alfabe_yaz`, istek `alfabeYaz`, `DilBilgisi.alfabe`; `arayuz/Alfabe.tsx`; test `k46-alfabe`; taslak 32–34).
  - *Sahne amacı sınamasının GitHub'da arada düşmesi (3 Aralık):* kök neden: `AmacGirdisi` açılışında `useEffect(() => setV(deger))` ekran boyandıktan sonra çalışır; GitHub'daki ekransız tarayıcıda boyama geç geldiği için kutu açılır açılmaz yazılan metin bu etkiyle eski değere dönüyordu (CI izinde değer yazımı Preact'in kendi bileşen çizimindendi). İlk hâl (`value={deger}`) ayrıca her yenilemede yazılanı siliyordu. Düzeltme: girdi denetimsiz (`defaultValue`), dışarıdan gelen değer yalnız kutu odakta değilken yazılır. Aynı türden ikinci hata dünya tablosunda: Enter ile kaydedilen hücre kapanınca gelen blur ikinci kez kaydediyor, ikinci kaydın sonu o arada açılan başka hücreyi kapatıyordu; `bitir` bir kez çalışır, kayıt yalnız kendi hücresini kapatır. Sınama: `requestAnimationFrame` geciktirilerek ekransız tarayıcının zamanlaması yerelde üretilir (eski kodda düşer, yenide geçer).
  - *Kurulum (3 Aralık 16:02 TR):* otomatik görev 11:00'deki denemede yarıda kalmıştı (günlükte yalnız "basla"; sürüm dosyası güncellenmediği için sonraki denetimler program açıkken bekledi). Görev elle başlatıldı: günlükte `kurulum cikis 0`, sürüm dosyası 08:22:15Z. Program masaüstü kısayolundan (gerçek klasör) açılıp ekrandan bakıldı: Araçlar'da "Dünya tablosu" kartı var; sonra kapatıldı. Tablet USB ile bağlı değildi (`adb devices` boş); APK (sha256 8523fb7d…) PC'de `Downloads\Dunya-Atlasi-tablet.apk`'ya indirildi, tablet bağlanınca `adb install -r`.
- [ ] **Paket E, çıktı ve kişisel:** (43) yazma istatistiği · (33) cihaz önizlemesi · (36) kapak açılımı ve eksik sayfa uyarısı · (35) basılı kitap modeli ve QR · (40) yazarlık kanıtı.
  - [x] (43) yazma istatistiği kodlandı (3 Aralık; §5.10 satırı). Kullanıcı kararları: cihazlar birleşik, sayım bugünden (`alan/yazma-istatistigi.ts` `BASLANGIC_GUNU` 2026-12-03), ısı haritası 12 hafta. Ölçüm `calisan/yazma-istatistigi.ts` (`metin` işleminin `temel` ve `basliklar` hâlleri belgenin kendisinden okunur; ölçülen işlem yerel `yazma_olcumleri` tablosunda), istek `yazmaIstatistigi`, ekran `arayuz/YazmaIstatistigi.tsx` (Araçlar › Kurgu, sekme `istatistik`). Sınama `test/k46-yazma-istatistigi.test.ts`, e2e. Taslak resimler 35–37 (36–37 uydurma geçmişle: `ORNEK_YEDEK=<zip> npx vitest run test/k46-istatistik-ornegi.test.ts` yedeği üretir; resim için `BASLANGIC_GUNU` geçici olarak geriye alındı). [x] Görünüş onaylandı (3 Aralık 13:19 UTC, "Onaylıyorum").
  - [x] (33) cihaz önizlemesi kodlandı (3 Aralık; §10.11 satırı). Kullanıcı kararı: kitap görünümü yanında tam ekran, bütün kitap sayfa sayfa. `arayuz/CihazOnizlemesi.tsx` (akan metin: `eserBaskiSayfasi` HTML'i çerçevede CSS sütunlarıyla sayfalanır, gövde `translateX` ile kaydırılır; PDF sayfaları: `alan/pdf.ts` `pdfIzi` (pdf-lib `insertPage` sarılır, `addPage` de onu çağırır) tuvale çizilir, yazı tipleri `FontFace` ile). `Cikti.tsx` "Cihazda önizle". Sınama `test/k46-cihaz-onizlemesi.test.ts` (iz ile PDF aynı sayfa sayısı), e2e. Taslak resimler 38–42. [x] Görünüş onaylandı (3 Aralık 13:35 UTC, "Onaylıyorum").
  - [x] (36) künye, "Yazar hakkında" ve kapak açılımı kodlandı (3 Aralık; §10.11 iki satır). Kullanıcı kararı: ikisi de önerildiği gibi. `alan/kitap.ts` (künye, kâğıt, sırt, ISBN), `alan/kapak-acilimi.ts` (PDF, EAN-13), `arayuz/BasiliKapak.tsx`, `KitapGorunumu.tsx` alanları, `ciktiDenetimi` üç madde; künye ve ek sayfası PDF/Word/EPUB/yazdırmada. Kitap görünümünde iki hata da giderildi: art arda iki değişiklikte ikincisi ilkini siliyordu; yazarken araya giren yenileme yazılanı geri alıyordu. Barkod çizilen görüntüden okunarak doğrulandı. Sınama `test/k46-kapak-acilimi.test.ts`, e2e. Taslak resimler 43–47. [x] Görünüş onaylandı sayıldı (5 Aralık, "Devam et"). Tablet: Paket D APK adb ile kuruldu (5 Aralık).
  - [x] (35) basılı kitap modeli ve QR kodlandı (5 Aralık; §10.11 satırı). Kullanıcı kararı: "Önerdiğim gibi" (3B model, cilt, yaldız, kurdele, kutu, son sayfada QR). `alan/qr.ts` (`qrcode-generator` 2.0.4 bağımlılığı; sınamada okumak için geliştirme bağımlılığı `jsqr` 1.4.0), `arayuz/KitapModeli.tsx` (CSS 3B), `BasiliKapak.tsx` seçenekleri, QR sayfası PDF/Word (GIF)/EPUB (SVG)/yazdırmada, `kitap.ts` `ozelBaski`, `qr`, sert ciltte sırt. QR, PDF sayfası görüntüsünden okunarak doğrulandı. Sınama `test/k46-kitap-modeli-qr.test.ts`, e2e. Taslak resimler 48–54. [x] Görünüş onaylandı (5 Aralık 15:10 UTC, "Onaylıyorum").
  - [x] (40) yazarlık kanıtı kodlandı (5 Aralık; §10.11 satırı). Kullanıcı kararı: "Önerdiğim gibi" (bütün geçmişten zincir, sertifika PDF, metinsiz kanıt dosyası, programda doğrulama). `alan/yazarlik-kaniti.ts` (zincir, SHA-256), `alan/yazarlik-sertifikasi.ts`, `calisan/yazarlik-kaniti.ts`, istekler `yazarlikKaniti`, `yazarlikKanitiDogrula`, `arayuz/YazarlikKaniti.tsx` (Araçlar, Kurgu grubu, `#/e/<evren>/kanit`). Sınama `test/k46-yazarlik-kaniti.test.ts`, e2e (e2e'de dosya yolu Türkçe harfli klasörde olunca `setInputFiles` dosyayı vermiyor; içerikle verilir). Taslak resimler 55–58. [x] Görünüş onaylandı (5 Aralık 15:25 UTC, "Onaylıyorum"). Paket E'nin bütün maddeleri kodlandı.
- [ ] **Paket F, 3B harita:** önce teknik deney (tablette ve Windows'ta 3B çizim hızı, bellek; depo dışında, §14.3), sonra (21) arazi üretimi ve fırçalar, (22) görünüş biçimleri, (23) yolculuk süresi, yükselti profili, canlandırma. Var olan harita (görsel yükle, işaretle, ölçek, rota) korunur; 3B harita yeni bir harita türüdür.
  - [~] (7 Aralık, thread "Gerçek 3B haritayı ekle") Kullanıcıya dört soru soruldu (en büyük boyut, harita resmi altlık mı, işaret/rota/zaman kaydırıcısı 3B'de mi, deney yolu); öneriler: 4.000 km'ye kadar, altlık isteğe bağlı, hepsi evet, deney sayfası. Kullanıcı kararı (7 Aralık 14:05 UTC): yüklenen harita resmi isteğe bağlı altlık olur, **evet**; işaretler, yer kayıtları, rotalar ve zaman kaydırıcısı 3B haritada da olur, **evet**. Boyut sorusunda kullanıcı Dünya ölçeğini sordu; seçenekler soruldu (kıta 4.000 km / bütün dünya küre + ayrıntılı bölgeler (önerilen) / bütün dünya düz). **Kullanıcı kararı (14:07 UTC): bütün dünya**; aynı dünya hem düz hem kendi şeklinde (küre, geoit, başka gezegen şekilleri, fantastik şekiller) modellenir ve düzenlenir. Sorulan: şekil listesi (önerilen: küre, basık küre, yumurta/uzamış, disk, halka), geoitin basık küreyle karşılanması, düz açılım (enlem-boylam), boyut girişi ve ayrıntı (genel ~10 km, bölge ~100 m). **Kullanıcı (14:08 UTC): "hepsi önerdiğin gibi olsun".**
  - [x] Tasarım §8.8 yazıldı (geçmiş satırı da). [x] 3B harita kodu `main`'de (#92; deneme sayfaları silindi): `alan/dunya3b/sekil.ts` (şekiller, açılım, kendi sin/cos), `arazi.ts` (Perlin gürültü, kaba ızgara + ince katmanlar, kara payı alanla tartılır, küçük çukurlar doldurulur, kara şekilleri, fırçalar, nehir + göl + haliç, `araziKur`), `yolculuk.ts` (A*, Tobler hızı, kendi exp), `arayuz/dunya3b/cizici.ts` (WebGL2, 65×65 parça, dörtlü ağaç, eteklik, seçim için uv kodlayan ikinci geçiş, dört biçim), `Dunya3B.tsx` (ekran), `YeniDunya.tsx` (form), `arazi-calisani.ts` + `uretim-calisani.ts` (üretim satır öbekleriyle yardımcı çalışanlara bölünür; Dünya büyüklüğünde tek çekirdekte ~24 sn, bölünce birkaç sn). Sınama `test/k46-dunya3b.test.ts`.
  - [x] Taslak resimler `/mnt/project-files/taslaklar/k46-3b/1-11` gönderildi; kullanıcı 7 Aralık 14:47 UTC "Taslaklar güzel" dedi (onay).
  - [x] Kaydetme (7 Aralık): `calisan/dunya.ts`, `alan/dunya3b/denetim.ts`; işlemler `dunya_olustur`, `dunya_yaz`, `dunya_islemi`, `dunya_islemi_sil`, `dunya_yazisi_yaz`, `dunya_yazisi_sil`; tablolar `dunyalar`, `dunya_islemleri` (saat, kurulum, sıra ile sıralı: her cihazda aynı arazi), `dunya_yazilari`. Harita satırı `haritalar`da 1×1 uzay: işaret ve çizimler u, v; şekil değişince yer değişmez. İzdüşüm 62 (yerinde geçiş yok: eski sürümün düşürdüğü işaretler de baştan kurulumda gelsin). İstekler `dunyaOlustur`, `dunyaYaz`, `dunyaIslemi`, `dunyaIslemiSil` (son değişikliği geri al), `dunyaYazisiYaz` (vt.ts izin listesinde). Sınama `test/k46-dunya-kayit.test.ts` (4).
  - [x] Ekran kayda bağlandı: Haritalar'da "Üç boyutlu dünya oluştur", dünya kartı, `DunyaGorunumu.tsx`; fırça darbesi bırakılınca tek değişiklik, kara şekli, nehir, göl, yazı, Geri al (Ctrl+Z), şekil ve üretim ayarları.
  - [x] Kullanıcı isteği (7 Aralık 14:47): tablette görüntü kalitesi daha yüksek. Karar (öneri, PC varsayılanı soruldu): arazi verisi her cihazda aynı; yalnız çizim kalitesi cihaz ayarı (Katmanlar > Görüntü kalitesi: Dengeli / Yüksek / En yüksek; piksel oranı, parça eşiği, üçgen sınırı, yüzey ayrıntısı). Her cihaz En yüksek ile açılır (En yüksekte Windows saniyede 140, tablet 40 kare; kullanıcı 7 Aralık 14:53–14:57 "okey"); saniyede ~24 karenin altına düşerse bir kademe iner; `localStorage` `dunya3b-kalite`, eşitlenmez.
  - [x] Kalite deneme sayfası (Claude sayfası "3B harita kalite denemesi", https://claude.ai/artifact/3gNsmZLausaQdW173WZjTp): deneme sayfaları silindi, 3B harita kodu `main`'de (#92).
  - [x] İşaret koyma 3B'de: Kesin yer / Yaklaşık bölge (150 km) tıklanınca kayıt seçilir (`isaretKoy`, u, v); işaretler ve listedekiler kayda bağlantı, listede "Göster".
  - [x] Bölge ve yol çizimi 3B'de: köşeler tıklanır, Bitir/Enter, kayıt seçilir (`cizimEkle`, u, v); var olan çizimler kayıt rengiyle, zaman kaydırıcısında geçersizler gizli.
  - [x] Yapılanlar: yolculuk takvime bağlandı ve "Rota olarak kaydet" Rota kaydı açar; altlık resmi (tablo `dunya_altliklari`, izdüşüm 63); araç çubuğu 800 px yüksekliğe sığar; varsayılan basık küre "Oluştur" düzeltmesi (#112). Arazi önbelleği IndexedDB'de; taslak sayfa silindi (#113).
  - [x] 100 m ayrıntılı bölge — aşama 1 hesap ve kayıt (#115): `alan/dunya3b/bolge.ts`, `dunya_bolgesi_ac`/`sil`, tablo `dunya_bolgeleri`, izdüşüm 63→64.
  - [x] 100 m ayrıntılı bölge — aşama 2a parçalı hesap ve cihaz önbelleği (#116): `yardimci-havuzu.ts` ile satır öbekli bölme ve bölge önbelleği.
  - [x] Tarayıcı akış sınamaları: 3B harita yolculuk-Rota ve altlık (#117, `e2e/k46-dunya-akislar.spec.ts`).
  - [x] 100 m ayrıntılı bölge — aşama 2b ekran (#122): bölge adı ve yeniden adlandırma (`dunya_bolgesi_adla`, izdüşüm 64→65), ince doku çizimi, bölge aracı/form/Katmanlar listesi ve sınır çizgisi, bölgede ince fırça ve kara şekli, sığ nehir yatağı (`test/k46-dunya3b-bolge.test.ts`, `e2e/k46-dunya-bolge.spec.ts`).
  - [ ] Kalan: tablette deneme.
  - [~] Deney sayfası hazırlandı (depo dışında, §14.3; yalnız kullanıcının açabildiği Claude sayfası "3B harita deneyi"): ham WebGL2, R32F yükselti dokusu + 257×257'lik parçalar, arazi üretimi (gürültü, 1024–4096²), damla aşınması, nehir akışı (sayma sıralı D8), 512–4096² çizim hızı, fırça, 8192² doku. Bulut tarayıcısında (yazılım çizimi) çalıştığı doğrulandı.
  - [x] Cihaz deneyi sonuçları (7 Aralık, kullanıcı iki cihazda Claude uygulamasında çalıştırdı): **Windows** (RTX 3060 Laptop, D3D11, en büyük doku 16384): 512²–2048² 165 kare/sn (ekran sınırı), 4096² (33,6 M üçgen) 110 kare/sn, fırça 0,2 ms; 8192² R32F doku açılamadı; üretim 4096² 8,2 sn. **Tablet** (Mali-G925, en büyük doku 8192, ölçek 1,75): 1024² 120 kare/sn, 2048² (8,4 M üçgen) 96 kare/sn (en yavaş %5 17 ms), 4096² 33 kare/sn (75 ms), fırça 0,4 ms; 8192² açıldı; üretim 4096² 3,9 sn, aşınma 1024² 330 ms, nehir 4096² 437 ms. **Sonuç:** ham WebGL2 yeter (kütüphane gerekmez); aynı anda en çok ~8 M üçgen, yakın yer ayrıntılı uzak yer kaba (parçalı ayrıntı düzeyi); yükselti 4096'lık parçalara bölünür (tek 8192 dokuya güvenilmez); üretim ve nehir hesabı çalışanda, parça parça.

## 0.34 Claude eklentileri: Frontend Design ve Tauri MCP (5 Aralık 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.34`).*

## 0.35 Program Drive'dan kendini günceller (K47, 6 Aralık 2026)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 0.35`).*

## 0.36 Türkçe arayüz metinleri (9 Aralık 2026)

Kullanıcıya görünen metinler tek tek okundu (§3.3-7'nin "Türkçe metinlerin tek tek okunması" kısmı); §0.12 ve §0.27'de düzeltilenler tekrarlanmadı. Yalnız kesin hatalar düzeltildi, anlam ve davranış değişmedi.
- [x] Kullanıcıya sızan iç kodlar ve terimler: ilişki ve tür kodu yerine Türkçe adı (`calisan/yayim.ts`, `calisan/yogunluk.ts`), içe aktarma iletilerinde "HTML"/"JSON" yerine "web sayfası kodu"/"veri dosyası", birimi tanımsız dünya tablosu sütununda "(undefined)" çıkmaz (`DunyaTablosu.tsx`).
- [x] Üretilen cümlelerde ek ve dilbilgisi (`formul.ts`, `bakim.ts` "Her gün/ay/yıl", `Harita.tsx` yüzde eki, `Takvim.tsx`, `bilgi-dayanagi.ts`, `kosul-masasi.ts`, `OkurYayini.tsx` vb.), "PDF'nin", "ISBN’nin".
- [x] TDK yazımı: "Ör.", "Ön söz"/"Son söz" (`api.ts` `bolumEtiketi`), "ön koşul", "vâris", "bilim kurgu", "kâğıt", "yer altı", "Edebî"; noktalama düzeltmeleri; eski terim "masa" yerine "konu dosyası" (`Masalar.tsx`).
- [x] Sınamalar: `test/kosul-masasi.test.ts`, `e2e/cikti.spec.ts`, `e2e/k46.spec.ts` yeni metinlere göre güncellendi. 801 birim sınaması geçti, `tsc` temiz.
- [ ] Kullanıcı kararı bekleyen üslup önerileri (değiştirilmedi): "öğe"→"öge" (50 yer), "önizleme"→"ön izleme" (26), "eşadlı"→"eş adlı"; "ayraç/parantez" ve "kelime/sözcük" terim birliği; düz/kıvrık tırnak birliği; "veya"→"ya da"; `Esitleme.tsx` "Windows'ta" yerine "cihazınızda"; `YazmaIstatistigi.tsx` "Bu gün"→"O gün"; "Lejant"→"İşaretlerin anlamı"; "bulunmadı"→"bulunamadı"; "novella"→"kısa roman".

## 1. Önce oku (sırayla)

1. `AGENTS.md`: bağlayıcı kurallar.
2. Bu dosya.
3. `tasarim/dunya-atlasi-tasarim.md`: §0 (okuma ve güncelleme kuralları), §0.4 (konu dizini), §1.3 (teknik kararlar), §14 (geliştirme sırası), §16.1 (fikirler F01–F35 ve durumları), §18 (kod için bağlayıcı sözleşmeler). Bir maddeyi kodlamadan önce o maddenin satırını ve bağlantı verdiği bölümleri oku.

## 2. Kullanıcı ve çalışma tercihi

- Kullanıcı Türkçe yazar; ona Türkçe, kısa ve sade cevap ver. Programdaki metinlerde hitap "siz"dir (kullanıcı kararı, 19 Ekim 2026; §12.4). Arayüzdeki ve hata iletilerindeki her metin Türkçedir; kullanıcıya görünen metinde programlama terimi olmaz.
- Her adım bitince DEVIR.md'de yapılan ve yapılacak adımlar güncellenir ve gönderilir (kullanıcı isteği, 19 Ekim 2026).
- **Yapılanları daima anlat** (kullanıcı isteği, 20 Ekim 2026): her işin sonunda kullanıcıya neyin yapıldığını, neyin denendiğini ve neyin onayını beklediğini sade Türkçe ile yaz; DEVIR'i güncellemeyi unutma.
- Kullanıcının açık tercihi: **bir aşama ya da madde bitince onay beklemeden sıradakine geç.** Yalnızca geri alınamaz işlerde (zorla gönderme, toplu silme, dışarıya mesaj) ya da kullanıcının vermesi gereken bir kararda dur ve sor.
- **PR'ları ajan birleştirir (kullanıcı kararı, 19 Ekim 2026; 20 Ekim'de "İzin veriyorum" ile yeniden):** otomatik denetim (Ubuntu, Windows, tarayıcı) yeşil ve çakışma yoksa PR'ı ajan kendisi `main`'e birleştirir; kırmızıysa önce düzeltir. Görünüşü değiştiren işlerde birleştirmeden önce ekran görüntüsü gösterilip onay alınır (aşağıdaki taslak kuralı). Kullanıcı yazılımcı değil; kod incelemesi beklenmez.
- **Arayüz değişikliklerinde önce taslak:** görünüşü ya da düzeni değiştiren bir işe kodlayarak başlama; önce seçenekli bir taslak göster, kullanıcı seçince kodla (kullanıcı isteği, 19 Ekim 2026).
- **İş bulutta yapılır (kullanıcı kararı, 19 Ekim 2026):** kodlama bulut oturumunda yapılır; masaüstüne ve oradaki programa dokunulmaz, zip oraya konmaz. Windows denetimini GitHub'daki Windows işi yapar.
- **`main`'e giren her değişiklik kullanıcının bilgisayarına da gelir (kullanıcı kuralı, 20 Ekim 2026):** bir PR birleşince bilgisayardaki `C:\Users\Kaan\Documents\Writing` klasöründe (Uzaktan Denetim oturumuyla) `main` dalında olduğu denetlenir, `git pull origin main` yapılır (izlenen dosyada yerel değişiklik varsa dokunulmaz, bildirilir), `package.json` değiştiyse `uygulama`'da `npm install`, geliştirme sunucusu (`npm run dev`, 5173) çalışmıyorsa başlatılır. Bunu Remote Control oturumu yapar (`start_rc_session`). Klasördeki izlenmeyen dosyalara (raporlar, `dunya-atlasi-*` klasörleri, `analiz/` kopyaları) dokunulmaz. O bilgisayarda `gh` kurulu değil.
- Tablet ve iPhone denemeleri süresiz ertelendi; yalnız Windows (19 Ekim 2026).
- Kullanıcı bazen başka ajanları (GPT/Codex, Argon) ayrı dallarda paralel çalıştırır. Onlara verilecek promptları sen yazarsın; dalları sen birleştirir, sürümü sen artırır, denetimi sen yaparsın (bkz. §6).

## 3. Durum

### 3.1 Bitenler

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 3.1`).*

### 3.2 Açık PR'lar ve dallar

| PR | Dal | Ne | Durum |
|---|---|---|---|
| — | — | Açık PR kalmadı | — |

Birleşenler: #2 (19 Ekim akşam oturumu), #5 (ilerleme şeridi, evren kaldırma, anlık görüntü), #6 (K27 rehberli yazarlık: menü adları, rehber, sorular, seri, alternatifler, olay örgüsü masası, karakter yolu, Şimdi; #5 inceleme bulguları), #7 (K27 sonraya bırakılanlar, boş alanları gizleme, yeni evren hızı), #8 (DEVIR), #9 (İlk adımlarda "Yap", eser oluşunca sahne kutusu, sıradaki adım satırı), #10 (DEVIR), #11 ve #12 (kullanım kolaylığı araştırması, yazar.io karşılaştırması, birleşik karar listesi; yalnız belge), #13 (K28 kullanım kolaylığı paketi, koyu tema, son çalışma özeti, iki yedek hatası), #14 (örnek evren D1 ve bu devir notu), #15 (DEVIR), #16 (K29: `@`, alıntı, soru setleri, Henüz yazılmayanlar), #17 (K29: geri al şeridi, soy ağacında kişiler arası bağlar, bağlantısız adlar), #18 (DEVIR), #19 (K30 arayüz taslakları, örnek evren hızı), #20 (gezinti çubuğu ekrana sığar, DEVIR), #96 (altıncı hata avı: 9 düzeltme), #97 (tasarım belgesi tablet satırları), #98 (tablet yedek dosyası seçicisi), #99 (hata avı 6: şömine ve önizleme), #100 (hata avı 6: Android izni, sürükleme, kapak), #101 (yedekten hızlı geri yükleme, Aşama 1), #102 (hata avı 7: sınamalar, .YAZILIYOR), #103 (hata avı 7: formül, Google, docx), #104 (tablet günlük yedek klasörü SAF), #105 (tablet 4: S Pen ve dokunma), #106 (eski 4. hata avı dalı birleşti), #107 (geri yükleme ölçüm raporu), #108 (AGENTS.md: DEVIR baştan okunmaz), #109 (DEVIR bölündü: DEVIR-ARSIV.md), #110 (e2e tema sınaması seçicisi).

Paralel ajan paketlerinin (`paket/**`) hepsi birleştirildi; bekleyen paket yok. Promptlar kullanıcının proje klasöründe `paket-promptlari/` altındadır, depoda değildir.

### 3.3 Açık işler (önerilen sıra)

**Kullanıcının kararı ya da işi gereken:**
00. **K30 arayüz taslakları (kullanıcı 20 Ekim akşamı "taslaktaki öneriler mantıklı, onları uygulayalım").** Taslak başka bir oturumda hazırlanmıştı (kullanıcının bilgisayarında geçici klasörde `taslak.html`, depoda değil); seçenekler: yazma 1A sessiz sayfa / 1B kenar notları / 1C sekmeli bağlam, ilişkiler 2A odak halkası / 2B bağ tablosu / 2C tek tuval, zaman 3A şeritler / 3B tarih defteri / 3C okuma sırası × evren zamanı, harita 4A tam ekran / 4B atlas ve yer kartı / 4C zaman kaydırıcılı harita. Önerilen ve kodlanan: 1A+1C, 2A+2B, 3A+3B, 4A+4B. Alınmayanlar: 1B, 2C, 3C (yeni karar ister); 4C belgede var (§8.2 zaman kaydırıcısı) ama ayrı iş olarak sonraya kaldı. Taslaktaki "?" düğmesinin menüye girmesi K25'e aykırı olduğu için yapılmadı. Kullanıcı ekranları onayladı; #19 ile `main`'de, Windows dalına alındı.
0. **K29 (kullanıcı 20 Ekim; PR #16 ve #17).** Kullanıcı kararı bekleyenlerden B3, B13, C8, C9, C10, E1 ve sayfa adını seçti; C3 ve C5 alınmadı. Taslak seçimi: B3 A (altta şerit), C10 A (kesik çizgi ve adı), E1 A (metnin altında katlı liste). **Kodlandı:** `@` ile bağlantı (`baglanti-eklentisi.ts` `kelimeBasiMi`, `onEk`); Alıntı türü (`alinti`, ilişkiler `soyler`, `alinti_gecer`, `ALINTI_TURLERI`); eşya, inanç, canlı, teknoloji, ritüel, dönem soru setleri ve örnekleri; "Eksik kayıtlar" → "Henüz yazılmayanlar"; soy ağacında kişiler arası bağlar (`gorunum.soyAgaci` `kisilerArasi`, `disaridakiler`; ağacı genişletmez; `Gorunumler.tsx` katman ve seçim); bağlantısız adlar (`alan/bagsiz-ad.ts` saf eşleştirme, `arayuz/BagsizAdlar.tsx` editörün altında, istekler `adDizini`, `bagsizAdAyari`, işlem `bagsiz_ad_ayari`, evren anahtarları `bagsiz:hic:<kod>`, `bagsiz:atla:<yer>`; büyük harfle başlayan ad metinde küçük harfle geçerse önerilmez); "Geri al" şeridi (`onay.ts` `geriAlinabilir`, `GeriAlSeridi.tsx` uygulama kökünde, 8 sn, üstüne gelince durur). Geri yükleme yolu olan silmeler ve liste kaldırmaları şeride geçti; tersi henüz olmayanlar (değişim, kayıttan görsel çıkarma, varsayım, kural örneği, uyarlama eşlemesi, kalıcı iz, süreç engeli, dair inanç) ve karar soranlar onay sorusunda kaldı (§10.8). Sınamalar: `test/k29.test.ts`, `test/bagsiz-ad.test.ts`, `test/gorunum.test.ts` (kişiler arası), `e2e/k29.spec.ts` (5 akış).

0b. **K28 kullanım kolaylığı paketi (kullanıcı 20 Ekim'de "Al" önerilenlerin hepsini seçti: B1, B2, B4–B12, C1, C2, C4, C6, C7, D1).** Dal `claude/project-thread-xspzg2`. Taslak seçimi (20 Ekim 12:33): T1 B (yol ve sayaç üst şeritte), T2 A (rozet renkli), T4 A (andıkları/ananlar yan yana), T5 B (durum sütunları, A'daki gibi renkli durum çipleri), T6 A+B (evren oluşturma kutusunda açıklamalı kartlar); T3, T7, T8 tek seçenekti. **Kodlandı:** tür grubu renkleri (`grupSinifi`, `--tg-*`), kelime sayacı ve odak kipi (`YazEkrani`, `kisayollar.ts`'te `ODAK_OLAYI`), boş sahne yardımı (`sonParagraf` isteği), yol satırında seri, palette nereden/rozet/kısayol ve `?` ile Kısayollar listesi, andıkları/ananlar, önce üç soru (`ONDE_SORU`), not panosu (`NotPanosu.tsx`, istek `notPanosu`, `MeseleListesi.celiskiNotlari`), "Ne yazıyorsunuz?" (işlem `evren_kurgu_turu`, istek `kurguTuruYaz`, `KURGU_TURLERI`, `KurguBaglami`), son yedek satırı (`SonYedekSatiri`; "doğrulandı" yalnız Drive yedeğinde), araç tanıtımı (`AracTanitimi`, istek `aracTanitimlari`, cihazda `dunya-atlasi:arac-tanitimlari`), boş sayfalar (`BosSayfa`, `YeniKarti`). Testler: `test/kolaylik.test.ts`, `e2e/kolaylik.spec.ts`. Aynı dalda Codex raporunun iki yedek hatası da düzeltildi (kullanıcı 20 Ekim'de listeye ekledi): eksik/tekrarlı satırlı ya da sayısı tutmayan yedek açılmaz ve yarım evren silinir (`yedektenYukle`, `test/tasima.test.ts`); dosya yedeği "indirildi" yerine "hazırlandı, indirme başlatıldı" der. Kullanıcının 20 Ekim 13:32 istekleri de kodlandı: program **koyu temayla açılır** (`arayuz/tema.ts`, cihazda `dunya-atlasi:tema`; "Eşitleme ve cihazlar" sayfasında Görünüm: Koyu / Açık / Cihazın ayarı), kurgu türü kartları tür grubu renklerini alır (`KURGU_TURLERI[].renk`), Genel bakışta "Kaldığınız yer" kartında **son çalışmanın özeti** (`calisan/son-calisma.ts`, istek `sonCalisma`; oturum = aralarında 2 saatten uzun boşluk olmayan son işlemler). `metinBelleginiTemizle`'deki küçük bellek sızıntısı (A.free yok) açık kaldı. K28 PR #13 ile main'e girdi (20 Ekim, kullanıcı onayıyla). **Örnek evren (D1)** kullanıcı içeriği onaylayınca kodlandı: `calisan/ornek-evren.ts` (`ornekEvreniKur`, istek `ornekEvrenKur`; kayıtlar `iceAktar` ile, kalanı olağan isteklerle), harita görseli `calisan/ornek-harita.ts` (programla gelen düz renkli PNG), Evrenler sayfasında "Örnek evreni aç"; sınama `test/ornek-evren.test.ts` ve `e2e/kolaylik.spec.ts`. Kurulum tarayıcıda ~12 sn sürüyor (yaklaşık 200 ayrı kayıt işlemi; her biri diske ayrı yazılır); hızlandırmak için işlemleri toplu yazmak gerekir, yapılmadı. Örnek evren PR #14 ile main'e girdi (20 Ekim). **K28 bitti.** Kararı bekleyen maddeler (B3, B13, C3, C5, C8–C10, E1) ve sonraya bırakılanlar (D2, D3) kullanıcı seçmeden kodlanmaz. Bulut oturumunun güvenlik denetimi PR birleştirmeyi o oturumda kullanıcının açık onayı olmadan engelleyebilir; engellerse kullanıcıdan tek cümlelik onay iste.

1. **Windows uygulamasını dene** (#9 ile yeniden derlendi): kurup aç, yeni evren ve İlk adımlardaki "Yap", seri sayfası, olay örgüsü masası, boş alanları gizleme.
2. **Büyük evrende hız ve bellek.** Kullanıcı kararı (19 Ekim): seri büyüklüğünde (Red Rising gibi, ~1 milyon kelime; taslak ve düzeltmelerle 300.000–1.500.000 işlem) evren dakikalar içinde kurulmalı; bellek bilgisayarda 16 GB'a kadar kabul, **tablette 4 GB altı şart**. Tanım §10.1 "Tablolar günlükten baştan kurulabilir".
   - [x] **Adım 1: metni toplu uygula, bellekte yalnız son kullanılanlar** (`99ba813`). Ölçüm (gerçekçi karışım: 400 sahne, sahne başına 2.500 kelimeye kadar cümle cümle yazma, sonra düzeltme turları, işlemlerin %80'i metin):

     | İşlem | Önce: yeni cihaz | Şimdi: yeni cihaz | Şimdi: baştan kurma | Bellek artışı (yeni cihaz) |
     |---|---|---|---|---|
     | 21.800 | 154 sn | 9,3 sn | 10,2 sn | 253 MB → 192 MB |
     | 40.800 | 319 sn | — | — | — |
     | 63.400 | — | 25 sn | 21 sn | +247 MB |
     | 153.400 | — | 60 sn | 49 sn | süreç toplamı ~0,8 GB (iki cihaz + 106 MB işlem dosyası aynı süreçte) |

     153.400 işlemde (19 Ekim): veritabanı 146 MB, iki anlık görüntüyle 165 MB; geç gelen işlemle eşitleme 0,12 sn (görüntüden, 20 işlem uygulandı); arama 115 ms. Ölçüm Node'da; gerçek tarayıcı belleği (tablet sınırı 4 GB) ayrıca ölçülmeli.

     Neden yavaştı: her metin kaydı uygulanırken belge baştan okunuyor (`A.spans`) ve baştan paketleniyordu (`A.save`); Automerge'ün değişikliği işlemesi (`A.loadIncremental`) de değişiklik başına pahalıydı. Toplu yolun kuralları `izdusum.ts` "Toplu uygulama" yorumunda; eşdeğerlik sınaması `test/toplu-metin.test.ts`.
   - [x] **Automerge bellek sızıntısı kapatıldı** (`2253aa4`): her metin kaydı belgenin tam kopyasını (`A.clone`) alıp bırakıyordu; Automerge belleği çöp toplayıcıya görünmediği için birikiyordu (3.000 kayıtta +1,2 GB; 70.000 kayıtta modül 4 GB sınırında çöktü). Geçici kopyalar `try/finally` ile `A.free`; 32'yi aşıp bellekten çıkan belge de bırakılır. Şimdi 3.000 kayıtta +26 MB. **Yeni bir `A.clone`/`A.from`/`A.load` yazarken sonucu iş bitince `A.free` ile bırak** (`A.view`, `A.change`, `A.loadIncremental`, `A.merge` yeni bellek açmaz).
   - [ ] **Tablette gerçek bellek ölçümü:** yukarıdaki bellek sayıları Node sınama sürecinin (iki cihaz birden). Tarayıcıda büyük bir evrenle (açılış, yazma, baştan kurma) ölçülmeli; tablet 4 GB'ın altında kalmalı. Wasm belleği büyüyünce küçülmez; tepe değer önemli.
   - [x] **Program güncellemesinde ilerleme şeridi** (kullanıcı kararı "A", 19 Ekim; §10.7): `EvrenVt` ilerleme bildirir (5.000 işlemden büyük evrende, 2.000 işlemde bir), çalışan `postMessage({ ilerleme })`, `arayuz/Hazirlanma.tsx` şerit. Sınama `test/ilerleme.test.ts`.
   - [x] **Adım 2: anlık görüntüden kurma** (`calisan/anlik-goruntu.ts`). Her 5.000 işlemde (`EvrenVt.goruntuAraligi`) iki yuvalı görüntü (`goruntuler` tablosu, `goruntu<yuva>_<tablo>` kopyaları, `rowid` korunur). `disaridanAl` geç gelen işlemin anahtarından önceki görüntüyü yükleyip yalnız sonrasını uygular, sonrakileri siler; izdüşüm sürümü değişince hepsi silinir. 63.400 işlemde iki cihaz eşitlemesi 20,8 sn → 0,05 sn; görüntü alma 0,02 sn, görüntü başına ~9 MB. Eşdeğerlik sınaması `test/anlik-goruntu.test.ts` (bütün tablolar, satır sırasıyla; yanlış görüntü seçildiğinde kırıldığı denendi). Not: metin çatışma tabloları sahne sahne işlendiği için sahneler arası satır sırası yola göre değişir; yalnızca sahne içinde okunur, çatışma listesi tam sıralanır.
   - [ ] **Yedekten geri yükleme ve yeni cihaz** (21 Ekim gece: artık parça parça ve bellek sınırı yok, §0.3; 200 bin işlemde 49 sn) hâlâ bütün günlüğü uygular (63.400 işlemde ~25 sn). Hızlanması için görüntünün yedekle / Drive'la taşınması gerekir (Adım 3). Evren belli aralıklarla tabloların anlık görüntüsünü saklar; geçmişe düşen işlem ve yedekten dönüş baştan değil görüntüden işler. **Program güncellemesi** ayrıca düşünülmeli: (a) tabloları silmeden yerinde dönüştürme ya da (b) yeni tabloları arka planda kurarken eskileriyle yazmaya devam. Kullanıcı A'yı seçti (beklenir, şerit gösterilir); yerinde dönüştürme ileriye. Kullanıcı yazılımcı değil; günlük hayat ya da bilgisayar örnekleri tercih ediyor, laboratuvar benzetmesi istemiyor.
   - [ ] **Adım 3 (öneri): yeni cihaza günlük yerine anlık görüntü gönderme.** Eşitleme biçimi değişir; yalnız Adım 1–2'den sonra yeni cihaza indirme hâlâ yavaşsa.
   - [x] **Aşama 2 (Drive anlık görüntüyle yeni cihaz):** plan `analiz/geri-yukleme-asama2-plani.md` (#118). Kararlar (10 Ara): 1.000 işlemden küçük evrene görüntü yazılmaz; görüntü parçalarıyla birlikte ve izdüşüm sürümü değişince bir kez yazılır; deneme kopyaları aynı eşikle; arka planda eski günlük indirme kapsam dışı.
     - [x] PR 1 (#119): kuyruklu görüntü (`goruntudenKur(…, kuyruk)`, isteğe bağlı `gorulen`, geri dönüş yolları).
     - [x] PR 2 (#121): Drive'a izdüşüm görüntüsü yazma ve eski `izdusum` temizliği.
     - [x] PR 3 (#123): yeni cihazda görüntüden kurma, bozuk/uyumsuz görüntüde tam günlüğe dönüş, `meta=yarim` ile yarıda kalan kurulumun açılışta tamamlanması.
     - [ ] Kalan: gerçek Drive ile iki cihaz denemesi.
   Ölçüm kalıbı: geçici vitest dosyası (`test/_*.test.ts`, depoya girmez); `Hizmet` bellekte; `metinKaydet` dönüşündeki `basliklar` sonraki kaydın `temel`'i; işlemler JSON'a (ikili base64) yazılıp ayrı süreçte `evreniDisaridanKur` ve `evren(...).yenidenKur()` ölçülür.
3. **Rehberli arayüz ve rehberli yazarlık (DEVIR §3.5):** hepsi kodlandı (İlk adımlar, menü adları, Aşama C, K27 paketleri P1–P10 ve sonraya bırakılanlar). Açık soru: "Eksik kayıtlar" adı "eksik listesi değil" ilkesiyle gerilimli; kullanıcı isterse "Henüz yazılmayanlar" yapılır.
4. **Windows uygulaması (PR #1):** kurup denemek; Google izinli adreslerine `http://localhost:41730` eklemek. Kabul akışı: tam yedek → uygulamaya ayrı evren olarak yükle → metin ve görsel denetimi; eski kopya korunur. Gerçek kurulumda denenecekler: açılış, yeniden açılış, ikinci başlatma, yedek, geri yükleme, EPUB/PDF, Google izin yenilemesi. Ayarlarda görünen sürüm ve derleme tarihi.
5. **K16:** iki haftalık gerçek kullanım (kod işi değil).
5b. **Dış öneri raporundan yeni fikirler (22 Ekim; §0.8, §0.14):** kullanıcı daktilo kipi ile pencere konum/boyut hafızasını seçti (K34, kodlandı ve `main`'de). Düğme yeri: kullanıcı 6 Kasım'da **B ("Sahne ⋯" menüsü)** seçti. Alınmayanlar: dışa aktarmada bölüm/sahne seçimi ve çalışma durumu süzgeci, sözlük denetimini yazarken metinde göstermek, harita işaretlerinin kaydın tarihine göre gizlenmesi ve kafile konumu, iki tarafı da düzenlenebilen bölünmüş görünüm, Windows bildirimleri. K11 gereği §16'ya girmediler.

**Ajanın yapabileceği (karar gerekmeyen):**
6. **Gerçek Drive'da büyük görsel yükleme denemesi:** parça parça ve kaldığı yerden yükleme yalnız sahte Drive'la sınandı. 308 yanıtındaki `Range` başlığı tarayıcıdan okunamazsa ara parçalar ulaşmış sayılır; son parça 308 alırsa durum sorulur ve ulaşan kısım 0 sayılır (doğru ama baştan gönderir; §0.9 DA-01). Gerçek Drive'da başlığın okunduğu görülürse bu yol hiç kullanılmaz. Google hesabı gerektirir.
7. **Türkçe:** ~5.800 kullanıcıya görünen metnin bilinen kalıpları tarandı (sen hitabı yok, programlama terimi birkaç tane kalmıştı, düzeltildi) ve 70 uzun açıklama örneklemi okundu; çoğu doğal. Tek tek okunmadı. Kullanıcı garip bulduğu ekranları bildirdikçe düzeltilir. `alan/sablon.ts` varsayılan sorudaki "söz" tekrarı ("Söylenmemiş bir söz … tutulmamış bir söz") kayıtlı şablon değeri olduğu için bilerek değiştirilmedi.

**Ertelenen:** tablet ve iPhone (§14.3, kullanıcı 19 Ekim'de süresiz erteledi; tablet için 23 Ekim'de plan yapıldı, başlanmadı: §0.11); ana ekran uygulaması (uygulama tanımı, çevrimdışı katman, Cloudflare Pages yayını, "güncelleme hazır" davranışı).

"Öneri" durumundaki fikirler kodlanmaz; yeni fikir eklenmez (K11).

### 3.4 Biten işlerden kalan dersler

- **Kullanıcının bilgisayarında çalışırken (20 Ekim, K30 oturumu):** `gh` yok, PR açılamaz (dal gönderilir, bağlantı kullanıcıya verilir). Tarayıcıda açılan sürüm (5173) çalışma klasörünün içindeki ayrı kopyadan, `Writing\dunya-atlasi`'den sunulur; `main` güncellenince o kopyada da `git pull` yapılmalı (19 Ekim'den beri geride kalmıştı). PR'da Node 22 ile bütün sınamalar geçti. Eşitleme sınaması "eski parçalar … temizlenir" yük altında bir kez kırıldı, tek başına hep geçiyor. Kullanıcının kendi sunucusu 5173'te çalışıyor olabilir; ona dokunmamak için ayrı sunucu `npx vite --port 5199 --strictPort` ve tarayıcı sınamaları geçici bir yapılandırmayla (`playwright.config`'i 5199'a çeviren, depoya girmeyen bir dosya; `webServer: undefined`) ve `PW_CHROMIUM` = Edge yolu (`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`) ile çalıştırılır. Ayrı köken ayrı tarayıcı deposudur; kullanıcının evrenlerine dokunulmaz. **Windows'ta Python ile dosya yazarken `newline=''` ver**, yoksa satır sonları CRLF olur (depo LF ister; `git ls-files --eol` ile denetle).
- **(Giderildi, §0.2: sınama artık çöp toplayıp yığının boş kısmını düşüyor.)** Eski not: **`test/bellek-sizintisi.test.ts` bu bilgisayarda (Node 24) kırılıyor** (2.000 kayıtta ~106 MB, sınır 80 MB; K30'dan önce de kırılıyordu). Otomatik denetim Node 22 kullanır ve orada geçer. Ölçüm 4.000 kayda uzatılınca artış sürüyor (~22 MB / 1.000 kayıt); belgenin geçmişi büyüdükçe `A.save` tepe belleğinin büyümesi olabilir, kesin neden bulunmadı. Bulutta (Linux, Node 22) yeniden ölçülmeli.
- **Gezinti çubuğu kendisi kaymaz (kullanıcı 20 Ekim gece):** Windows'ta 2K ekran %150–175 ölçekle ~1700×900 ya da ~1460×765 alan verir; menü içeriği taşınca çubuğun kendi kaydırması oluşuyor, kullanıcı bunu "yazarken soldaki menü de kayıyor" diye gördü. Şimdi çubuk ekrana sığar (`overflow: hidden`); uzun eser ağacı, açık grafik listesi ve "Diğer" kendi alanında kayar (`overscroll-behavior: contain`), kısa ekranda öğeler sıkışır. Sınama `e2e/taslaklar.spec.ts` (1463×765). Tauri penceresi WebView2'de uzaktan hata ayıklama bağlantısı açmıyor (ortam değişkeni yok sayılıyor); uygulamadaki sorun aynı ölçülerle Edge'de yeniden üretilir.
- **Bağlam panelindeki düğmelere "Yap" ile gitmek:** `yonlendirme.ts` `dugme` adımı artık `main` ile birlikte `.yaz-baglami` içindeki düğmeleri de arar (sekme ve "Düzenle" düğmeleri panelde, `main`'in dışında).

- **Sayfa rehberi (K25, §12.4):** yeni sayfa eklerken `rehber-metinleri.ts`'e rehberini ekle, başlığa `<SayfaYardimi sayfa="…" />` koy. Metinler "siz" hitabıyla; düğmeler kısa. Kaydedilen değerler (seçenek adları, şablon alan adları, gerekçe ve sonuç sabitleri) Türkçe düzeltmelerinde bilerek değiştirilmez.
- **Dosya adları:** aynı klasörde yalnız harf büyüklüğüyle ayrılan iki dosya Windows derlemesini kırar; `test/dosya-adlari.test.ts` yakalar.
- **Esc ve odak dinleyicileri `useLayoutEffect` ile bağlanır.** Preact `useEffect` bir sonraki kareyi bekler; görüntüsüz tarayıcıda kare geç gelince panel göründüğü an basılan Esc kaçıyordu. Açılışta değeri sıfırlayan etkiler ilk çizimde çalışmamalı (`TarihAlani`). Tarayıcı sınamaları bu durumu `window.requestAnimationFrame = () => 0` ile üretir.
- **Bağlam paneli** tercihi üç değerli (`dunya-atlasi:yazma-baglami-kapali`: `1` kapalı, `0` açık, yok = seçilmedi); seçilmemişse boş sahnede kapalı. Sahne "boş" = `sahneBaglamiBos` (`Anlati.tsx`).
- **Durum özeti** evren içinde `Esitleme.tsx` `DurumOzeti`; Evrenler sayfasında eski tek satır (`EsitlemeOzeti`).
- **Tarayıcı sınamaları:** `uygulama/e2e/akislar.spec.ts`, `npm run sina:tarayici`; bulutta `PW_CHROMIUM=/opt/pw-browsers/chromium`. "Rehberli arayüz" kodlanırsa ilk açılışta başlangıç sorusu gelir; `e2e/yardimci.ts` `sahneAc` ona göre güncellenmeli.
- **Kurtarma taslağı:** `metinKaydet` taslağı aynı istekte siler (kayıt isteğinden önce yazılmışsa); kurtarma alanına yazılamazsa asıl taslak silinmez.
- **İstemci:** çalışan yüklenemez ya da çökerse bekleyen istekler hatayla biter; açılış hata ekranında "Yeniden dene".
- **Masaüstü dili:** fareyle kullanılan ekranlarda "dokunun" değil "tıklayın" (`dddfbda`, başka oturum); "Vazgeçilmişler" → "Vazgeçilen kayıtlar", başlangıç sorusunda "merkez çatışması" → "ana çatışması".
- `test/kural-atolyesi.test.ts` "tarih ve geçerlilik aralığı" sınaması bütün sınamalar birlikte çalışınca ara sıra kırılıyormuş, tek başına hep geçiyor (başka oturumun notu; nedeni bulunmadı).
- Windows'ta bir kez görülen `esitleme.test.ts` "kullanım dışı cihaz temizliği bekletmez" kırılması (yük altında süre); GitHub'daki Windows işinde yinelenirse kök nedeni aranır.

### 3.5 Rehberli arayüz ve rehberli yazarlık (kullanıcı isteği, 19 Ekim 2026; kodlandı)

*Bitti, açık madde yok: tam metin `DEVIR-ARSIV.md`'de aynı numarayla (`node bolum.mjs 3.5`).*

## 4. Kod yapısı ve yeni bir özellik ekleme tarifi

`uygulama/src/`:
- `alan/`: tarayıcıdan bağımsız kurallar ve arayüzün de kullandığı sabitler (ör. `alan/anlatim.ts`, `alan/delil.ts`). Arayüz `calisan/` altından içe aktarma yapmaz.
- `calisan/`: veritabanı çalışanı. `hizmet.ts` (bütün istekler), `izdusum.ts` (işlemlerin tablolara uygulanması), her özellik için ayrı modül.
- `veri/api.ts`: istek ve veri tipleri; `Istekler` arayüzü.
- `arayuz/`: ekranlar. Ortak çerçeve (gezinti çubuğu, eser ağacı, sayfa ve görünüm listeleri `ANA_SAYFALAR`, `DIGER_SAYFALAR`, `GORUNUMLER`) `Kabuk.tsx`; yazma ekranı `YazEkrani.tsx`; kayıt sayfası `KayitEkrani.tsx`; öteki sayfalar `EvrenEkrani.tsx`. Yeni bir sayfa ya da görünüm `Kabuk.tsx` listesine ve `EvrenEkrani.tsx`'e eklenir; komut paleti listeyi kendisi okur.

Yeni bir yazma isteği eklemek (sırayla):
1. `veri/api.ts`: tipler `export interface EvrenDali {` satırının önüne; istek satırı `Istekler` içine.
2. `calisan/vt.ts`: istek adını `IZINLI` kümesine ekle (eklenmezse arayüz çağıramaz).
3. Özellik modülü `calisan/<ad>.ts`: doğrulama ve okuma. Yazma yalnızca `b.yaz(girdiler, ilgiliKayitlar)` ile; birden çok girdi tek işlem grubudur.
4. `calisan/izdusum.ts`: tablo (`CREATE TABLE IF NOT EXISTS …`), tablo adı `IZDUSUM_TABLOLARI`'na, uygulayıcı `UYGULAYICILAR`'a. Uygulayıcı her alan için `alanYaz(db, i, nesne, alan, deger)` çağırır; iki cihazdaki farklı yazım böyle çatışma olarak görünür. **Tablo eklenince ya da tablonun türetilişi değişince `IZDUSUM_SURUMU`'nu 1 artır.**
5. `calisan/hizmet.ts`: modül içe aktarması ve istek yöntemi; `catismalar` yöntemine etiket dalı, `alanCatismasiCoz` yöntemine çözüm dalı (`delil` ve `anlatim` dalları örnektir).
6. `alan/islem-metni.ts`: işlem günlüğünde görünen Türkçe açıklama.
7. Arayüz bileşeni ve `KayitEkrani.tsx` ya da `EvrenEkrani.tsx` satırı; gerekirse `arayuz/stil.css` sonuna sınıflar.
8. `test/<ad>.test.ts`: bellekte SQLite ile `Hizmet` (kalıp: `test/delil.test.ts`). İki cihaz çatışması kalıbı: `test/anlatim.test.ts`.

Deneme kopyaları: dalda her cihaz kendi kurulum koduyla yazar (eski dallarda yazar dalın kodudur); dalın kendi işlemleri `gordu`'dan (açıldığı an) sonraki işlemlerdir (`dalIslemleri`). Eşitlemede dal, ana evreninin ardından kendi koduyla ve Drive dosyalarında `ana` özelliğiyle eşitlenir; bu cihazda hiç açılmamış ve Drive'da dosyası olmayan dal kurulmaz, silinen dal eşitlenmez. Eşitleme ekranı dalların yalnızca bu cihazda olan ve bekleyen değişikliklerini ayrıca gösterir.

Kurallar: veritabanına yalnızca `EvrenVt.islemYap()` (hizmette `this.yaz`) yazar; serbest metinden anlam çıkarılmaz; kayıt kodları `yonlendir` ile birleşmiş kayda çevrilir; yeni kod `yeniKod()`. Günün adı (dosya adları, yedek günleri, "bugün") bilgisayarın saatine göre `gunYaz` (`calisan/donemsel-yedek.ts`) ile yazılır; `toISOString().slice(0, 10)` UTC verir ve Türkiye'de gece yarısından sonra dünün tarihini yazar. Denetimin Linux işi sınamaları UTC+14'te (`TZ=Pacific/Kiritimati`) koşturur.

## 5. Komutlar ve denetim

- `cd uygulama && npm ci`, sonra `npm test` (bütün sınamalar) ve `npm run denetle` (tür denetimi). İkisi de hatasız olmadan kayıt yapma.
- `npm run dev` → http://localhost:5173 (Google girişine izin verilen adres bu).
- Tauri MCP ile çalışan programı denetlemek: `npm run uygulama:mcp` (yalnız deneme derlemesi; §0.34).
- Arayüzü denemek için Playwright kullanılabilir: yeni evren oluştur, kayıt oluştur, bölümü kullan, tarayıcı konsolunda hata olmadığını gör. Ekran görüntülerini depoya koyma.

## 6. Paralel ajan dallarını birleştirme

- Dal promptunda şunlar olmalı: önce okunacaklar, görev, yeni dosyalar, ortak dosyalara **yalnızca ekleme** ve ekleme yerleri (bir satırın hemen önü/ardı), `IZDUSUM_SURUMU`'na dokunmama, işlem adı öneki, yasaklar, sınama listesi, `paket/<ad>` dalına gönderme.
- Birleştirme: `git fetch origin && git merge --no-ff origin/paket/<ad>`.
- **Çakışma eklemlerine dikkat:** iki taraf aynı yere satır eklediğinde git ortak kapanış satırlarını (`}`, `},`, `);`) bir kez yazıp diğerini düşürebilir. Her çakışma bölgesini elle oku; özellikle `izdusum.ts` içindeki SQL dizgelerinde kapanmayan `);` tür denetiminde görünmez, yalnızca çalışırken bozulur. Birleştirmeden sonra `npm test` mutlaka çalışsın.
- Tablolu her paket için `IZDUSUM_SURUMU`'nu 1 artır ve birleştirme kaydına yaz.
- Satır içi `import('../veri/api').Tip` gibi yazımları dosya başındaki içe aktarmaya çevir.
- **Silme, kaldırma ve geri dönüşü zor her düğme önce sorar:** `arayuz/onay.ts` içindeki `onayla('… kaldırılsın mı?')` ile (kullanıcı isteği, 19 Ekim 2026). Yeni eklenen her silme düğmesi de böyle olmalı.
- Kayıt sayfasına eklenen bölüm boşken sayfayı kalabalıklaştırmasın: tek bir sade düğmeye iner ya da hiç görünmez (ör. `Donusum.tsx`, `Kalabalik.tsx`).
- Birleştirdikten sonra tarayıcıda dene, sonra bu dosyanın §3'ünü güncelle.

## 7. Git

- Bulut oturumu kendisine verilen dalda (`claude/...`) çalışır, PR açar ve denetim yeşilse kendisi birleştirir (§2). Birleşen PR'ın dalı yeni iş için güncel `main`'den yeniden başlatılır. Aynı anda birden çok oturum çalışıyorsa DEVIR.md gibi ortak dosyalarda çakışma çıkar; birleştirmeden önce `main` dala alınır. Paralel ajanlar `paket/<ad>` dallarında çalışır.
- Kayıt mesajları Türkçedir: ilk satır kısa başlık (ör. "Delil geçmişi ve soruşturma masası (F08)"), altında ne değiştiği ve yeni tablo varsa izdüşüm sürümü.
- Zorla gönderme (force push) yapma; başkasının dalının geçmişini yeniden yazma.
- Depo herkese açıktır: sır, gerçek evren içeriği, dışa aktarılmış veri, ekran görüntüsü ve lisans dosyası girmez. Test ve örnek adları uydurmadır.
