# Yedekten Geri Yükleme ve Yeni Cihaz Hızı — Ölçüm ve Öneri Raporu

- **Durum:** tam
- **Tarih:** 9 Aralık 2026
- **Dal:** `ajan/antigravity2-geri-yukleme-olcum`
- **İzdüşüm sürümü (`IZDUSUM_SURUMU`):** 61

## 0. Başlangıç Denetim Durumu

- `npm run -s denetle`: temiz (çıkış kodu `0`)
- `npx vitest run`: **155 geçmiş, 2 atlanmış** dosya (157); **801 geçmiş, 3 atlanmış** sınama (804), süre 76,9 sn.

---

## 1. Bugünkü Geri Yükleme ve Yeni Cihaz Yolunun Kod Analizi

### 1.1 Dosyaya Tam Yedek ve Dönemsel Yedek (Yerel / Drive)

- **Yedek oluşturma:**
  - `Hizmet.yedekAl` (`uygulama/src/calisan/hizmet.ts:4280-4285`) → `Hizmet.paketYaz(evren, true)` (`hizmet.ts:4291-4363`).
  - Dönemsel yedekler (Drive ve yerel klasör): `DonemselYedek.yedekAl` (`uygulama/src/calisan/donemsel-yedek.ts:104`) → `paketYaz(evren, false, yer)`.
  - `paketYaz`, `EvrenVt.sonNo()` ile anlık üst sınırı sabitleyip (`hizmet.ts:4295`) `EvrenVt.islemSayfalari` (`evren-vt.ts:481-492`, 2.000'erlik sayfalar) üzerinden tüm işlem günlüğünü `islemler.jsonl` olarak `zipYazBlob` (`hizmet.ts:4351-4357`) ile ZIP64 paketine yazar.
  - **Paketin içeriği:** `aciklama.txt`, `paket.json` (`paketSurumu: 1`, `veriBicimi`, `islemSayisi`, `medyaAdlari`, `dallar`), `islemler.jsonl`, varsa `dallar/<kod>.jsonl` ve (tam yedekte) `medya/<hash>`.
  - **Anlık görüntü yok:** Pakette ne `IZDUSUM_TABLOLARI` ne de `goruntuler` / `goruntu<yuva>_*` tabloları bulunur.

- **Yedekten geri yükleme:**
  - `Hizmet.yedektenYukle` (`hizmet.ts:4480-4584`); dönemsel Drive/yerel yedekler de `DonemselYedek.geriYukle` (`donemsel-yedek.ts:239-241`) üzerinden aynı fonksiyona gelir.
  - **1. geçiş (doğrulama ve tarama, `hizmet.ts:4484-4499`):** `paketAc` (`hizmet.ts:4387-4412`) ile `islemler.jsonl` satır satır açılır, JSON ayrıştırılır, base64 çözülür, satır sayısı `paket.islemSayisi` ile karşılaştırılır; `i.kurulum === this.kurulum.kod` (`kendi`) ve `dal_olustur` kodları toplanır.
  - **2. geçiş (yazma ve yeniden kurma, `hizmet.ts:4541-4548`):** `islemler.jsonl` baştan tekrar okunur; işlemler `Hizmet.geriYuklemePartisi = 5000` (`hizmet.ts:4587`) büyüklüğünde partilerle `e.disaridanAl(parti)`'ye verilir.
  - **`EvrenVt.disaridanAl` (`evren-vt.ts:305-401`):** Her işlem önce `islemler` tablosuna eklenir (`this.kaydet`, `evren-vt.ts:359, 403-408`), ardından `this.uygula(islem)` (`evren-vt.ts:361, 410-419`) ile `IZDUSUM_TABLOLARI`'na uygulanır (metinlerde `topluBaslat`/`topluBitir` toplu Automerge yolu kullanılır). Ayrıca her 5.000 işlemde (`EvrenVt.goruntuAraligi = 5000`, `evren-vt.ts:93`) `goruntuGerekirseAl()` (`evren-vt.ts:391, 452-457`) yerel anlık görüntü alır.

### 1.2 Yeni Cihazda Drive'dan İndirme

- **Drive'daki "görüntü" dosyası:**
  - `Esitleme.birimEsitle` (`uygulama/src/calisan/esitleme.ts:309-327`), 40 parçada bir (`GORUNTU_ARALIGI = 40`, `esitleme.ts:22`) veya 20.000 yeni işlemde (`sinirlar.parca = 20_000`, `esitleme.ts:28`) ya da uzak depoda eksik kapsam varsa `tur: 'goruntu'` dosyası yükler.
  - **Önemli ayrım:** Drive'daki `tur: 'goruntu'` dosyası SQLite izdüşüm tabloları değildir; `islemDosyasiYaz(..., e.islemSayfalari(undefined, enFazlaNo))` (`esitleme.ts:321-322`) ile üretilen **sıkıştırılmış (gzip) tam işlem günlüğüdür** (`alan/paket.ts:68-82`). Amacı çok sayıda küçük `parca` dosyasını tek dosyada toplamaktır.

- **Yeni cihazın indirme yolu:**
  - `Hizmet.evreniIndir` (`hizmet.ts:850-853`) → `Esitleme.evreniIndir` (`esitleme.ts:150-162`).
  - `Esitleme.uzakIslemler` (`esitleme.ts:168-219`), boş `gorulen = {}` ile önce en yüksek kapsamlı `tur: 'goruntu'` dosyasını indirir (`dosyaOku`, `esitleme.ts:222-228` → `islemDosyasiOku`, `paket.ts:91-147`) ve `sinirlar.parti = 5000` (`esitleme.ts:28`) büyüklüğünde partilerle geri çağırır; ardından görüntüden sonraki `parca` dosyalarını ekler.
  - İlk parti `Hizmet.evreniDisaridanKur` (`hizmet.ts:599-611`) üzerinden yeni `EvrenVt` açıp `e.disaridanAl(islemler)` çağırır (`hizmet.ts:603`); sonraki partiler `Hizmet.islemleriAl` (`hizmet.ts:585-596`) üzerinden yine `e.disaridanAl(islemler)` çağırır.
  - Sonuç: Yeni cihaz da tüm işlem günlüğünü baştan `uygula` ile işleyerek izdüşüm tablolarını sıfırdan kurar.

### 1.3 Mevcut Yerel Anlık Görüntü (Adım 2)

- `uygulama/src/calisan/anlik-goruntu.ts`:
  - `goruntuAl` (`anlik-goruntu.ts:41-47`): 89 izdüşüm tablosunun (`IZDUSUM_TABLOLARI`, `izdusum.ts:871-890`) her birini `CREATE TABLE goruntu<yuva>_<tablo> AS SELECT rowid AS goruntu_rowid, * FROM <tablo>` ile iki yuvadan (`1` veya `2`) en eskisinin üzerine kopyalar ve `goruntuler(yuva, saat, kurulum, sira, islem, surum)` kaydını yazar (`surum = IZDUSUM_SURUMU = 61`).
  - `goruntuBul` (`anlik-goruntu.ts:50-52`) ve `goruntuYukle` (`anlik-goruntu.ts:67-73`): Şu an **yalnızca** `EvrenVt.disaridanAl` içinde daha önceye düşen (geç gelen) işlem olduğunda (`evren-vt.ts:384-386, 428`) kullanılır; `goruntuYukle` tabloları `rowid` sırasını koruyarak geri yükler ve yalnızca `goruntu.anahtar` sonrasındaki işlemler uygulanır.
  - `IZDUSUM_SURUMU` değişince (`evren-vt.ts:137, 144`) veya `YERINDE_GECISLER` çalıştığında eski görüntüler `goruntuleriSil` (`anlik-goruntu.ts:55-64`) ile temizlenir.

---

## 2. Ölçümler

### 2.1 Ölçüm Düzeni ve İş Yükü

- **Ortam:** Windows, Node + Vitest 5 (`@sqlite.org/sqlite-wasm` `:memory:` veritabanı). Wasm belleği büyüyünce küçülmediği için her ölçüm **ayrı Node sürecinde** ve **2 kez** çalıştırıldı; tepe bellek `process.memoryUsage()` (`rss`, `heapUsed`) ve `sqlite3.wasm.heap8u().byteLength` ile alındı.
- **İş yükü (gerçekçi karışım):** ~%75 `metinKaydet` (önceki `metinKaydet` dönüşündeki `basliklar` sonraki kaydın `temel`'i; sahne başına en fazla 18 paragraf oluşturma ve satır düzenleme), ~%20 `kayitDegistir` (`ozet`), ~%5 `iliskiEkle`. Sahne sayısı 10k'da 150, 30k'da 188, 63k'da 394 (+ 50 karakter/mekân).
- **Görüntüden kurma simülasyonu (`anlik-goruntu` yolu):**
  - **Taze görüntü (0 kuyruk + tam günlük):** Yedek anında dışarı aktarılmış sıkıştırılmış SQLite izdüşüm görüntüsü (`IZDUSUM_TABLOLARI`, `rowid` korunarak) yeni veritabanına yüklenir + tüm işlem günlüğü `islemler` tablosuna `uygula` çalıştırılmadan yazılır (§10.1 değişmezi korunur).
  - **Kuyruklu görüntü (~2.500 kuyruk + tam günlük):** `EvrenVt.goruntuAraligi = 5000` için ortalama kuyruk (`2.500` işlem) önce alınmış görüntü yüklenir + tüm günlük yazılır + yalnız son `2.500` işlem `topluBaslat/topluBitir` ile uygulanır.
  - **Yalnız görüntü + 2.500 kuyruk (Drive Adım 3 üst sınırı):** Görüntü yüklenir + yalnız son `2.500` kuyruk işlem yazılıp uygulanır (eski günlüğün arka planda / istek üzerine indirilmesi senaryosu).

### 2.2 Karşılaştırmalı Özet Tablo (3 Boy, 2'şer Tur)

| Boy | Yedek ZIP | Sıkıştırılmış Görüntü (Ham) | Bugünkü `yedektenYukle` (T1 / T2) | Bugünkü Yeni Cihaz (T1 / T2) | Taze Görüntü + Tam Günlük (T1 / T2) | Kuyruklu (~2.500) + Tam Günlük (T1 / T2) | Yalnız Görüntü + 2.500 Kuyruk (T1 / T2) | Hızlanma (Taze) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **10.000** | 1,42 MB | 0,65 MB (5,04 MB) | 8,79 / 8,14 sn | 7,93 / 7,93 sn | 3,56 / 1,71 sn | 3,43 / 3,36 sn | 3,25 / 3,06 sn | ~3,2× (T2: 4,8×) |
| **30.000** | 4,80 MB | 1,27 MB (6,04 MB) | 26,94 / 26,65 sn | 27,34 / 28,89 sn | 2,10 / 2,01 sn | 5,06 / 5,10 sn | 4,20 / 4,18 sn | **~13,0×** |
| **63.000** | 10,21 MB | 2,87 MB (10,59 MB) | 84,18 / 82,73 sn | 86,41 / 83,00 sn | 4,18 / 4,35 sn | 9,52 / 9,56 sn | 7,49 / 7,88 sn | **~19,6×** |

> **150.000 işlem neden atlandı?** %75 Automerge metin ağırlıklı gerçekçi karışımla 63.000 işlemlik veri setini üretmek bu makinede tek başına **10 dk 30 sn** (`metinKaydet` içindeki `A.updateSpans` nedeniyle) ve 63k ölçümlerini 2'şer tur çalıştırmak **7 dk 40 sn** sürdü. 150.000 işlemde üretim ~25–30 dk, 2'şer turluk geri yükleme ve yeni cihaz ölçümleri ~15 dk (toplam ~40–45 dk) süreceği için atlandı. Bunun yerine aynı iş yüküyle 3. boy olarak **30.000 işlem** ölçüldü. 10k → 30k → 63k eğrisinden 150.000 işlem kestirimi: bugünkü yol **~3,5–5 dk** (Automerge geçmişi uzadıkça doğrusalüstü artış), taze görüntüden kurma + tam günlük yazma **~10–12 sn** (~20–30× hızlanma).

### 2.3 Ayrıntılı Sonuçlar — ~10.000 İşlem (150 sahne, 50 karakter/mekân)

- **Yedek alma:** 0,59 sn — **Yedek ZIP:** 1,42 MB (Drive ilk gönderme: 0,52 sn, 2 dosya, 1,42 MB)
- **Anlık görüntü:** Ham SQLite 5,04 MB, gzip 0,65 MB (dışarı aktarma + gzip: 0,48 sn; yerel `goruntuAl`: 0,030 sn; yerel `goruntuYukle`: 0,092 sn)

| Yol | 1. Tur (sn) | 2. Tur (sn) | Tepe RSS (MB) | Yığın / Wasm (MB) | Süre Dağılımı |
|---|---:|---:|---:|---:|---|
| Bugünkü `yedektenYukle` | 8,79 | 8,14 | 322,2 / 327,4 | 101,5 / 20,1 | 2 geçiş okuma + 10k `uygula` |
| Bugünkü yeni cihaz | 7,93 | 7,93 | 327,0 / 325,3 | 101,4 / 20,1 | 5k partiler + 10k `uygula` |
| Taze görüntü + tam günlük | 3,56 | 1,71 | 278,2 / 278,3 | 66,5–66,9 / 16,7 | Görüntü: 0,88–1,95 sn, günlük yaz: 0,83–1,61 sn |
| Kuyruklu (2.500) + tam günlük | 3,43 | 3,36 | 295,8 / 295,3 | 78,6–79,0 / 16,7 | Görüntü: ~0,53 sn, yaz: ~0,50 sn, kuyruk uygula: ~2,35 sn |
| Yalnız görüntü + 2.500 kuyruk | 3,25 | 3,06 | 294,6 / 297,5 | 90,5–90,4 / 16,7 | Görüntü: ~0,53 sn, 2,5k yaz: ~0,22 sn, uygula: ~2,40 sn |

### 2.4 Ayrıntılı Sonuçlar — ~30.000 İşlem (188 sahne, 50 karakter/mekân)

- **Yedek alma:** 1,48 sn — **Yedek ZIP:** 4,80 MB (Drive ilk gönderme: 2,77 sn, 4 dosya, 9,59 MB)
- **Anlık görüntü:** Ham SQLite 6,04 MB, gzip 1,27 MB (dışarı aktarma + gzip: 0,59 sn; yerel `goruntuAl`: 0,038 sn; yerel `goruntuYukle`: 0,095 sn)

| Yol | 1. Tur (sn) | 2. Tur (sn) | Tepe RSS (MB) | Yığın / Wasm (MB) | Süre Dağılımı |
|---|---:|---:|---:|---:|---|
| Bugünkü `yedektenYukle` | 26,94 | 26,65 | 355,4 / 327,0 | 72,5–82,0 / 41,8 | 2 geçiş okuma + 30k `uygula` |
| Bugünkü yeni cihaz | 27,34 | 28,89 | 328,5 / 325,6 | 80,6–80,8 / 41,8 | 5k partiler + 30k `uygula` |
| Taze görüntü + tam günlük | 2,10 | 2,01 | 308,6 / 309,1 | 82,3 / 29,0 | Görüntü: ~0,67 sn, 30k yaz: ~1,38 sn |
| Kuyruklu (2.500) + tam günlük | 5,06 | 5,10 | 328,0 / 328,6 | 72,8–72,5 / 29,0 | Görüntü: ~0,62 sn, 30k yaz: ~1,39 sn, kuyruk uygula: ~3,07 sn |
| Yalnız görüntü + 2.500 kuyruk | 4,20 | 4,18 | 321,6 / 317,6 | 68,0–68,1 / 20,1 | Görüntü: ~0,63 sn, 2,5k yaz: ~0,47 sn, uygula: ~3,09 sn |

### 2.5 Ayrıntılı Sonuçlar — ~63.000 İşlem (394 sahne, 50 karakter/mekân)

- **Yedek alma:** 3,13 sn — **Yedek ZIP:** 10,21 MB (Drive ilk gönderme: 6,02 sn, 6 dosya, toplam 20,42 MB)
- **Anlık görüntü:** Ham SQLite 10,59 MB, gzip 2,87 MB (dışarı aktarma + gzip: 1,21 sn; yerel `goruntuAl`: 0,051 sn; yerel `goruntuYukle`: 0,187 sn)

| Yol | 1. Tur (sn) | 2. Tur (sn) | Tepe RSS (MB) | Yığın / Wasm (MB) | Süre Dağılımı |
|---|---:|---:|---:|---:|---|
| Bugünkü `yedektenYukle` | 84,18 | 82,73 | 369,1 / 368,8 | 82,6–80,9 / 72,3 | 2 geçiş okuma + 63k `uygula` |
| Bugünkü yeni cihaz | 86,41 | 83,00 | 367,8 / 368,1 | 81,9–81,8 / 72,3 | 5k partiler + 63k `uygula` |
| Taze görüntü + tam günlük | 4,18 | 4,35 | 376,9 / 376,8 | 84,7–85,5 / 58,8 | Görüntü: ~1,21 sn, 63k yaz: ~3,06 sn |
| Kuyruklu (2.500) + tam günlük | 9,52 | 9,56 | 398,8 / 397,1 | 102,0–103,9 / 58,8 | Görüntü: ~1,26 sn, 63k yaz: 3,00 sn, kuyruk uygula: ~5,28 sn |
| Yalnız görüntü + 2.500 kuyruk | 7,49 | 7,88 | 376,1 / 370,0 | 97,1–96,4 / 34,0 | Görüntü: ~1,20 sn, 2,5k yaz: ~0,95 sn, uygula: ~5,53 sn |

### 2.6 Ölçümlerden Çıkan Temel Bulgular

1. **Darboğaz neredeyse tamamen Automerge `uygula` tekrarıdır:** 63k işlemde `islemler` tablosuna 63.000 satırın tamamını yazmak yalnız **3,0 sn**, sıkıştırılmış SQLite izdüşüm görüntüsünü açıp yüklemek **1,2 sn** sürüyor. Kalan **~79 sn** (%95) işlemlerin tek tek uygulanmasından geliyor.
2. **Taze görüntü, kuyruklu görüntüden ~2× hızlıdır:** 63k'da yalnız 2.500 kuyruk işlemi uygulamak bile **5,28 sn** tutuyor (tüm görüntüyü yükleyip 63k günlüğü yazmaktan daha uzun). Yedek alırken taze görüntü almak ise yalnız **1,21 sn** sürüyor.
3. **Boyut maliyeti düşüktür:** 63k işlemde sıkıştırılmış görüntü **2,87 MB** (10,21 MB yedek ZIP'in %28'i).
4. **Bellek (tablet 4 GB sınırı):** Wasm belleği 63k'da bugünkü yolda **72,3 MB**, taze görüntü + tam günlükte **58,8 MB** (-%19), yalnız görüntü + kuyrukta **34,0 MB** (-%53); toplam süreç RSS'i tüm koşullarda 400 MB altında.

---

## 3. Öneriler

### Seçenek A: Yedek Paketine İsteğe Bağlı Taze İzdüşüm Görüntüsü Eklemek

- **Nasıl çalışır:**
  - `Hizmet.paketYaz`, `enFazlaNo` anındaki `IZDUSUM_TABLOLARI`'nı (satır sırası `rowid` korunarak) tek başına taşınabilir bir SQLite dosyası (`goruntu.sqlite`) olarak `sqlite3_js_db_export` ile dışarı aktarır ve ZIP içine ekler (ZIP zaten sıkıştırır; 63k'da ~2,87 MB eklenir). `paket.json` içine isteğe bağlı `goruntu: { izdusumSurumu: IZDUSUM_SURUMU, anahtar: [saat, kurulum, sira], islemSayisi }` alanı eklenir (`paketSurumu` 1 kalabilir veya 2 yapılır; `veriBicimi` değişmez).
  - `Hizmet.yedektenYukle`: `islemler.jsonl` doğrulaması aynen korunur. Pakette `goruntu.sqlite` varsa, `izdusumSurumu === IZDUSUM_SURUMU` (veya `YERINDE_GECISLER` zinciriyle geçilebiliyorsa) ve `goruntu.islemSayisi === paket.islemSayisi` ise:
    1. `goruntu.sqlite` açılıp `IZDUSUM_TABLOLARI` yeni veritabanına yüklenir (`PRAGMA foreign_keys=OFF` altında, işlem bitince tekrar `ON`).
    2. `islemler.jsonl` satırları `uygula` çalıştırılmadan `islemler` tablosuna topluca yazılır (sıra, `gordu` ve `CatallanmaHatasi` kontrolleri korunarak); varsa görüntü sonrasındaki kuyruk işlemler uygulanır.
    3. **Özel durum (`ayri && dallar.length > 0`):** Ayrı açılan evrende deneme kopyalarının kodları `dalHaritasi` ile değiştiği için ya `dallar` tablosundaki kodlar güncellenir ya da bu dar durumda güvenli olarak bugünkü tam günlük yoluna düşülür.
- **Beklenen kazanç (ölçümden):** 10k'da **3–4,8×**, 30k'da **13×**, 63k'da **~19,6×** (83,5 sn → 4,3 sn). Dosya yedeği, bu bilgisayardaki günlük yedek ve Drive günlük yedeği olmak üzere **3 geri yükleme yolunun hepsi birden** hızlanır. Yedek alma süresi +1,2 sn, dosya boyutu +%28 (63k'da +2,87 MB).
- **Değişecek dosyalar:** `src/calisan/anlik-goruntu.ts` (`goruntuDisariAktar`, `goruntuIceriYukle`), `src/calisan/evren-vt.ts` (görüntü + günlüğü `uygula`'sız alma yöntemi), `src/calisan/hizmet.ts` (`paketYaz`, `paketAc`, `yedektenYukle`).
- **Yedek biçimi uyumluluğu:** Tam geriye uyumlu. Eski yedeklerde `goruntu.sqlite` yoktur → bugünkü tam günlük yolundan açılır. Eski program sürümleri de `islemler.jsonl` ve `paket.json` değişmediği için yeni yedekleri açıp tam günlükten kurabilir (`goruntu.sqlite`'ı yok sayar).
- **Risk ve izdüşüm sürümü yönetimi:**
  - `IZDUSUM_SURUMU` değişmişse (ör. yeni program sürümü eski yedeği açıyorsa): `goruntu.izdusumSurumu !== IZDUSUM_SURUMU` görülür; `YERINDE_GECISLER` zinciri varsa görüntü yüklenip yerinde geçiş uygulanabilir, yoksa görüntü sessizce yok sayılır ve tam günlükten (`disaridanAl`) kurulur.
  - `goruntu.sqlite` bozuksa veya `PRAGMA integrity_check` / sürüm / satır özeti tutmuyorsa yine hata vermeden tam günlük yoluna düşülür. `islemler.jsonl` her zaman tek kaynak (§10.1) olarak kalır.
- **Tahmini iş büyüklüğü:** Küçük–orta (~2–3 gün, ~250–350 satır kod + sınamalar).
- **Sınama planı:**
  - Eşdeğerlik sınaması: `test/anlik-goruntu.test.ts` kalıbıyla tüm 89 `IZDUSUM_TABLOLARI` tablosu (satır sırası dahil) ve metin içerikleri, görüntüyle geri yükleme ile tam günlükten geri yükleme arasında birebir karşılaştırılır.
  - Geriye uyumluluk: `goruntu.sqlite` olmayan eski yedek açılır.
  - Sürüm uyuşmazlığı ve bozuk görüntü: `izdusumSurumu: 1` veya bozuk baytlı `goruntu.sqlite` içeren yedek sessizce tam günlükten eksiksiz açılır.
  - Ayrı evren (`ayri=true`) + deneme kopyaları (`dallar`) senaryosu.

---

### Seçenek B: Drive Eşitlemesinde Yeni Cihaza İzdüşüm Görüntüsü Göndermek (Adım 3)

- **Nasıl çalışır:**
  - `Esitleme.birimEsitle` mevcut `tur: 'goruntu'` (tam işlem günlüğü) dosyasına ek olarak, periyodik olarak `tur: 'izdusum'` dosyası (gzip sıkıştırılmış SQLite izdüşüm görüntüsü) yükler; Drive dosya özelliklerine `izdusumSurumu`, `saat`, `kurulum`, `sira` ve `s_<kurulum>` alanları yazılır.
  - Yeni cihaz `Esitleme.evreniIndir` çağrısında `izdusumSurumu === IZDUSUM_SURUMU` olan en kapsamlı `tur: 'izdusum'` dosyasını indirip tabloları kurar; ardından `tur: 'goruntu'` + `parca` dosyalarındaki işlemleri `islemler` tablosuna yazar ve yalnız görüntünün anahtarından sonraki kuyruk işlemleri uygular.
  - *(İsteğe bağlı türev: eski günlüğü arka planda indirme — 63k'da süreyi ~9,5 sn'den ~7,5 sn'ye, Wasm belleğini %53 azaltır; ancak arka plan indirme bitmeden sürüm geçmişi, deneme kopyası açma ve `IZDUSUM_SURUMU` yükseltmesi için ek durum yönetimi gerekir.)*
- **Beklenen kazanç (ölçümden):** Yeni cihazda 63k işlemde 84,7 sn → **~4,3–9,5 sn** (~9–20× hızlanma; kuyruk uzunluğuna bağlı).
- **Değişecek dosyalar:** `src/calisan/anlik-goruntu.ts`, `src/calisan/evren-vt.ts`, `src/calisan/esitleme.ts` (`birimEsitle`, `evreniIndir`, `uzakIslemler`, temizlik), `src/calisan/hizmet.ts` (`evreniDisaridanKur`), `test/esitleme.test.ts` ve `test/uzun-kullanim.test.ts`.
- **Uyumluluk ve risk:**
  - `PROTOKOL = 1` bozulmaz: eski cihazlar `tur: 'izdusum'` dosyalarını görmezden gelir ve `tur: 'goruntu'` + `parca` ile çalışmayı sürdürür.
  - İzdüşüm sürümü uyuşmazlığı: farklı sürümdeki cihazların yüklediği `tur: 'izdusum'` dosyaları `izdusumSurumu` özelliğinden elenir; uygun dosya yoksa mevcut tam günlük yoluna düşülür.
  - Ek riskler: Drive'da evren başına ek ~2,87 MB (@63k) depolama ve ek ağ isteği; birden fazla cihaz farklı sürümlerdeyse hangi `izdusum` dosyasının temizleneceği kuralı; yarıda kesilen indirmede yarım durumun temizlenmesi; `evreniIndir` tek başına yedekten geri yüklemeyi hızlandırmaz.
- **Tahmini iş büyüklüğü:** Orta (~4–5 gün, ~400–600 satır kod + çok cihazlı/kesintili eşitleme sınamaları).
- **Sınama planı:**
  - `BellekTasiyici` ile yeni cihazda `evreniIndir`: `izdusum` + kuyruk parçalarından kurulan evren, tüm 89 tabloda tam günlükten kurulanla birebir aynı.
  - Farklı `izdusumSurumu` ve bozuk `izdusum` dosyasında sessizce tam günlük yoluna düşme.
  - Eski cihazla birlikte çalışma (`izdusum` dosyası yokken veya görmezden gelinirken) ve kopan indirme / temizlik sınamaları.

---

### Seçenek C: Aşamalı Hibrit (Önce Seçenek A ile Ortak Görüntü Katmanı, Sonra Seçenek B)

- **Nasıl çalışır:**
  - **Aşama 1 (Seçenek A):** `anlik-goruntu.ts` içine taşınabilir görüntü dışarı/içeri aktarım (`goruntuDisariAktar` / `goruntuIceriYukle`) ve `EvrenVt` içine `goruntuyleKur` eklenir; `paketYaz` ve `yedektenYukle` bunu kullanır.
  - **Aşama 2 (Seçenek B):** Aynı görüntü biçimi ve aynı `goruntuyleKur` yolu `esitleme.ts` (`tur: 'izdusum'` + `evreniIndir`) tarafından yeniden kullanılır; eşitleme tarafında yalnızca ~150 satırlık taşıma ve sürüm seçimi kodu eklenir.
- **Beklenen kazanç:** Hem tüm yedek geri yükleme yollarında (dosya, yerel, Drive günlük) **~13–20×**, hem yeni cihazda Drive'dan indirmede **~9–20×** hızlanma; tek bir ortak ve sınanmış görüntü biçimi.
- **Risk ve uyumluluk:** Aşama 1 eşitleme protokolüne hiç dokunmadan üretimde doğrulanır; Aşama 2 ayrı ve küçük bir PR olarak üstüne gelir. Eski yedekler ve eski cihazlar her iki aşamada da kesintisiz çalışır.
- **Tahmini iş büyüklüğü:** Toplam ~5–6 gün (Aşama 1: 2–3 gün, Aşama 2: 2–3 gün; kod tekrarı yok).

---

## 4. Tavsiye

**Tavsiye edilen seçenek: Seçenek C (Aşama 1: Seçenek A'yı önce uygulamak; Aşama 2: aynı ortak görüntü katmanını Drive eşitlemesine — Seçenek B — bağlamak).**

**Gerekçe:**
1. **En yüksek getiri / en düşük risk sırası:** Aşama 1 (Seçenek A), eşitleme protokolüne dokunmadan üç geri yükleme yolunu (dosya yedeği, yerel günlük yedek, Drive günlük yedeği) birden **~19,6×** (63k'da 83,5 sn → 4,3 sn) hızlandırır ve yedek boyutuna yalnız ~%28 (+2,87 MB) ekler.
2. **Sıfır veri kaybı güvencesi (§10.1):** `islemler.jsonl` her zaman tam olarak pakette ve veritabanında kalır; `IZDUSUM_SURUMU` uyuşmazlığında veya bozuk görüntüde sistem sessizce bugünkü tam günlük yoluna düşer.
3. **Ortak temel:** Aşama 1'de kurulan `goruntuDisariAktar` / `goruntuIceriYukle` ve `EvrenVt.goruntuyleKur` işlevleri Aşama 2'de (Drive Adım 3) doğrudan yeniden kullanılır; böylece yeni cihaz kurulumu da düşük ek maliyetle aynı hızlanmayı kazanır.
4. **Arka planda günlük indirme ertelenmeli:** Ölçümler 63.000 günlük satırını `uygula` olmadan SQLite'a yazmanın yalnız **3,0 sn** sürdüğünü gösterdi. Sadece 2–3 sn daha kazanmak için eksik günlükle çalışma karmaşıklığına (sürüm geçmişi, dal açma, şema yükseltme) girmeye gerek yoktur.
