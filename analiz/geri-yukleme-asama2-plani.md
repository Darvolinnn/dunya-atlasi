# Geri Yükleme Hızlandırması — Aşama 2 (Seçenek B) Uygulama Planı

- **Kapsam:** Yeni cihazda Drive'dan evren indirirken (`Esitleme.evreniIndir`) tam işlem günlüğünü baştan uygulamak yerine taşınabilir SQLite izdüşüm görüntüsü + kuyruk uygulamak (`DEVIR.md` §3.3 Adım 3; ölçüm temeli: `analiz/geri-yukleme-olcum-raporu.md`).
- **Durum:** Plan raporu (uygulama kodu değişmedi; Aşama 1 `main`'de, `IZDUSUM_SURUMU = 61`).

## 1. Bugünkü Yeni Cihaz Kurulumu ve Darboğaz
1. `Hizmet.evreniIndir` (`hizmet.ts:857`) → `Esitleme.evreniIndir` (`esitleme.ts:150`) evrenin tüm Drive dosyalarını listeler.
2. `Esitleme.uzakIslemler` (`esitleme.ts:168`) boş `gorulen={}` ile en kapsamlı `tur: 'goruntu'` dosyasını (gzip tam işlem günlüğü; SQLite tablosu değil) indirir, `sinirlar.parti = 5000` partilerle verir; ardından kapsanmayan `parca` dosyalarını ekler.
3. İlk partide `Hizmet.evreniDisaridanKur` (`hizmet.ts:606`), sonrakilerde `Hizmet.islemleriAl` (`hizmet.ts:592`) her partiyi `EvrenVt.disaridanAl(islemler)` (`uygulamasiz = false`) ile işler: işlemler `islemler` tablosuna yazılır **ve** 89 izdüşüm tablosu + Automerge metinleri sıfırdan `uygula()` ile kurulur; her 5.000 işlemde yerel görüntü alınır.
4. Kurulum bitince `evreniEsitle` görselleri, kurulum dosyasını ve deneme kopyalarını eşitler.
5. **Darboğaz (ölçüm raporundan):** 10k işlemde **7,93 sn**, 30k'da **27,3–28,9 sn**, 63k'da **83,0–86,4 sn** (Wasm 72,3 MB). 63k'da sürenin ~%95'i (~79 sn) Automerge `uygula()` tekrarıdır; 63k satırı `islemler` tablosuna yazmak yalnız **3,0 sn**, sıkıştırılmış SQLite görüntüsünü (2,87 MB) açıp yüklemek **1,2 sn** sürer. 153.400 işlemde kestirim **~3,5–5 dk**'dır.

## 2. Önerilen Değişiklik (Drive'da `tur: 'izdusum'`)
- **Dosya biçimi ve ad:** `tur: 'izdusum'`, ad `dunya-atlasi-<evren>-izdusum-<kurulum>-<zaman>`. İçerik: Aşama 1'in `EvrenVt.goruntuTasi` (`evren-vt.ts:475`) → `goruntuDisaAktar` (`anlik-goruntu.ts:94`) çıktısının `sikistir()` (`alan/paket.ts:24`, gzip) ile sıkıştırılmış hâli (63k'da ~2,87 MB).
- **Görüntü içi bilgi ve Drive özellikleri:**
  - `tg_bilgi` tablosuna mevcut `surum, saat, kurulum, sira, islem` alanlarına ek olarak `gorulen` (yazan cihazın o andaki `{kurulum: sonSira}` JSON özeti) yazılır.
  - Drive `appProperties` (30 anahtar / 124 bayt sınırı içinde, ~11 anahtar): `uygulama`, `evren`, `tur='izdusum'`, `kurulum`, `zaman`, `izdusumSurumu`, `saat`, `aKurulum`, `sira`, `islem`, `ozet` (SHA-256 hex, 64 bayt), varsa `ana`.
- **Ne zaman ve hangi cihaz yazar:** `Esitleme.birimEsitle` adım 5'te (`esitleme.ts:309`) işlem sayısı eşiği aşıldığında (öneri: `>= 1.000`), şu iki durumda yazılır: (a) yeni `tur: 'goruntu'` yazıldığında veya (b) Drive'da `IZDUSUM_SURUMU` ile uyumlu hiç `tur: 'izdusum'` dosyası yoksa (sürüm yükseltme sonrası). Her cihaz yalnız kendi `izdusum` dosyasını yazar ve yükleme başarılı olunca yalnız kendi eski `izdusum` dosyalarını siler (§10.2). `uzakEvreniSil` (`esitleme.ts:141`) tüm türleri sildiği için ek iş gerekmez.
- **Yeni cihazın seçimi ve kurulumu:**
  1. `evreniIndir` listelenen dosyalardan `tur === 'izdusum'` ve `izdusumSurumu === IZDUSUM_SURUMU` olanlar içinde en yüksek `islem` sayılı (eşitlikte en yeni `zaman`) dosyayı seçer, indirip `sikistirmaAc()` + `goruntuOzeti()` ile `ozet` doğrulaması yapar.
  2. Uygun görüntü varsa evren Aşama 1'deki `meta='yarim'` korumasıyla açılır; `uzakIslemler` tüm `goruntu` + `parca` partilerini `e.disaridanAl(parti, true)` (`uygulamasiz = true`) ile `islemler` tablosuna yazar (§10.1 tek kaynak korunur).
  3. Tüm günlük bitince genelleştirilmiş `EvrenVt.goruntudenKur(sqlite3, veri, bilgi)` çalışır: `goruntuIceAl` (`anlik-goruntu.ts:136`) ile 89 tabloyu kurar; `tg_bilgi.gorulen` dışında kalan (kuyruk) işlemleri bulur. Kuyruktaki tüm işlemlerin anahtarı `bilgi.anahtar`'dan büyükse yalnız kuyruk `topluBaslat/topluBitir` ile uygulanır. Kuyrukta `anahtar <= bilgi.anahtar` (geç gelen) işlem varsa görüntü geçersiz sayılır ve otomatik `yenidenKur('kurulum')` çalışır.
  4. `meta='yarim'` silinir, `kurulum.evrenEkle` çağrılır ve `evreniEsitle` tamamlanır.
- **Aşama 1 yeniden kullanımı:** `goruntuDisaAktar`, `goruntuIceAl`, `goruntuOzeti`, `EvrenVt.goruntuTasi`, `disaridanAl(..., true)` ve `meta='yarim'` temizlik kalıbı doğrudan kullanılır; yalnız `goruntudenKur` kuyruk + `gorulen` denetimiyle genişletilir.

## 3. Uyumluluk, Uç Durumlar ve Geri Dönüş Yolu
- **Eski sürüm cihazlar:** `PROTOKOL = 1` ve `VERI_BICIMI` değişmez. Eski sürümler `tur: 'izdusum'` dosyalarını görmezden gelir; `tur: 'goruntu'` + `parca` ile kesintisiz çalışır.
- **Görüntüsü olmayan / küçük evren:** Uygun `izdusum` bulunmazsa mevcut tam günlük yolu (`uygulamasiz = false`) çalışır.
- **Bozuk / yarım görüntü veya sürüm uyuşmazlığı:** Gzip açma hatası, SHA-256 uyuşmazlığı, SQLite/sütun hatası, `izdusumSurumu` farkı veya geç gelen işlem tespitinde hata fırlatılmaz; sessizce tam günlükten `yenidenKur('kurulum')` yoluna düşülür.
- **Yarıda kesilen indirme:** `uygulamasiz` kurulumda tablolar kurulum bitene dek boştur; `meta='yarim'` ile `kurulum.evrenEkle` sona alınır. İndirme koparsa sonraki denemede yarım `.db` silinip baştan kurulur.
- **Eşzamanlı yazan iki cihaz:** Dosya adları `kurulum` kodunu içerdiği ve her cihaz yalnız kendi dosyasını sildiği için yazma çakışması olmaz. Yeni cihaz en yüksek `islem` sayılı görüntüyü seçer; öbür cihazın daha yeni işlemleri kuyruk olur, daha eski saatli işlemleri varsa güvenlik kontrolü tam günlüğe döner.
- **Geri dönüş yolu:** `izdusum` yalnızca hızlandırmadır (§10.1); tek bayrakla kapatılabilir, Drive'daki `izdusum` dosyaları silinse de veri kaybı olmaz.

## 4. Sınama Planı ve Beklenen Ölçümler
- **Birim (`test/esitleme-izdusum.test.ts`):** `BellekTasiyici` ile (1) 89 tablo tam eşdeğerlik (0 kuyruk ve kuyruklu), (2) geç gelen (`<= anahtar`) işlemde tam günlüğe güvenli geri dönüş, (3) farklı `izdusumSurumu` / bozuk bayt / yanlış `ozet` / görüntüsüz evren geri dönüşü, (4) eski cihazın `izdusum` dosyasını yok sayması, (5) iki cihaz eşzamanlı yazım ve kendi eski `izdusum` temizliği, (6) yarım indirmede `meta='yarim'` temizliği.
- **E2E (`e2e/`):** Sahte Drive taşıyıcısıyla yeni cihazda `evreniIndir` → evrenin arayüzde eksiksiz açılması.
- **Ölçüm hedefleri (`analiz/geri-yukleme-olcum-raporu.md` temelli):**

| Evren Boyu | Önce (`evreniIndir`) | Sonra (0 kuyruk) | Sonra (~2.500 kuyruk) | Not |
|---|---:|---:|---:|---|
| **63.400 işlem** | ~83–86 sn | ~4,2–4,5 sn (~19×) | ~9,5 sn (~9×) | 63k ölçümünden; +~2,9 MB indirme |
| **153.400 işlem** | ~210–300 sn | ~10–12 sn (~20–25×) | ~16–20 sn (~12–15×) | 63k'dan kestirim; gerçek kuyruk süresi belirsiz |

## 5. Uygulama Sırası (Küçük PR'lar)
1. **PR 1 — Kuyruklu görüntü katmanı** (`anlik-goruntu.ts`, `evren-vt.ts`, birim sınaması; ~130–170 satır): `tg_bilgi`'ye isteğe bağlı `gorulen`, `goruntudenKur`'da kuyruk uygulama + geç gelen işlemde `yenidenKur` geri dönüşü. Aşama 1 yedek geri yükleme uyumluluğu korunur.
2. **PR 2 — Drive'a `izdusum` yazma ve temizlik** (`esitleme.ts`, `hizmet.ts`, birim sınaması; ~120–160 satır): `EsitlemeErisimi`'ne `goruntuTasi`, `birimEsitle` adım 5'te eşik üstü gzip `izdusum` yükleme ve kendi eski `izdusum` temizliği.
3. **PR 3 — Yeni cihazda görüntüden kurma** (`esitleme.ts`, `hizmet.ts`, birim + e2e sınaması; ~160–210 satır): `evreniIndir`'de en iyi `izdusum` seçimi, `meta='yarim'` + `uygulamasiz` alım + kuyruklu `goruntudenKur`, tüm geri dönüş yolları.
4. **PR 4 — Ölçüm doğrulaması** (isteğe bağlı, ~50 satır): 63.400 işlemde `BellekTasiyici` ile önce/sonra ölçüm ve ölçüm raporuna ekleme.

## 6. Kullanıcıya Sorulacak Kararlar
1. **Alt işlem eşiği:** Küçük evrenlerde `tur: 'izdusum'` yüklenmesin mi? (Öneri: `>= 1.000` işlem; altında tam günlük <1 sn.)
2. **Yazma sıklığı:** Yalnız `tur: 'goruntu'` yazılırken (40 parça / 20.000 işlem) + uyumlu `izdusum` yoksa mı yazılsın, yoksa kuyruğu kısa tutmak için daha sık mı (ör. her 5.000 işlemde)? (Öneri: `goruntu` ile birlikte + sürüm değişiminde bir kez.)
3. **Deneme kopyaları:** Aynı `>= 1.000` işlem eşiğiyle büyük deneme kopyaları da `izdusum` yazsın mı, yoksa yalnız ana evrenler mi? (Öneri: ortak `birimEsitle` yoluyla ikisi de.)
4. **Arka planda günlük indirme:** Tam günlüğü `uygula`'sız yazmak 63k'da yalnız 3 sn sürdüğü için, eski günlüğü arka planda indirme karmaşıklığı kapsam dışı bırakılsın mı? (Öneri: evet, kapsam dışı kalsın.)
