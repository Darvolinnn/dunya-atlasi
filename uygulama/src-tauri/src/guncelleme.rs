// Programın Drive'dan kendiliğinden güncellenmesi (K47, DEVIR §0.35). GitHub'daki derleme, `main`'in her yeni
// sürümünü kullanıcının Drive'ındaki programa ait gizli klasöre (drive.appdata) koyar: Windows kurulum dosyası
// `guncelleme-windows.exe`, tablet paketi `guncelleme-tablet.apk`. Dosyanın Drive bilgilerinde derleme numarası ve
// SHA-256 parmak izi durur (`appProperties`: `derleme`, `sha256`). Program açıkken birkaç saatte bir bakar; daha yeni
// derleme varsa arka planda indirir ve parmak izini denetler. Parmak izi tutmayan dosya silinir, kurulmaz.
// - Windows: indirilen kurulum dosyası program kapanınca sessiz kurulur (`/S /UPDATE`); kullanıcıya bir şey sorulmaz.
// - Tablet: Android sessiz kuruluma izin vermez; sayfada "Güncelle" şeridi çıkar, kurulum Android'in "Yükle" sorusuyla
//   (`MainActivity.kt` `DunyaGuncelleme.kur`).
// Bütün paket iner (yalnız değişen dosyalar değil): yarım kalan indirme kurulmaz, kurulum ya tam olur ya hiç.
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::time::Duration;

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tokio::io::AsyncWriteExt;

pub const DRIVE: &str = "https://www.googleapis.com/drive/v3";
/// Drive'daki dosyanın adı ve indirilince bu cihazdaki adı.
#[cfg(not(target_os = "android"))]
pub const DRIVE_ADI: &str = "guncelleme-windows.exe";
#[cfg(not(target_os = "android"))]
pub const YEREL_AD: &str = "Dunya-Atlasi-kurulum.exe";
#[cfg(target_os = "android")]
pub const DRIVE_ADI: &str = "guncelleme-tablet.apk";
/// `MainActivity.kt` aynı adı okur.
#[cfg(target_os = "android")]
pub const YEREL_AD: &str = "Dunya-Atlasi-tablet.apk";
/// Program açıldıktan bu kadar sonra ilk bakış (açılıştaki eşitlemeyi bekletmesin).
#[cfg(target_os = "android")]
pub const ILK_BEKLEME: Duration = Duration::from_secs(20);
#[cfg(not(target_os = "android"))]
pub const ILK_BEKLEME: Duration = Duration::from_secs(90);
/// Sonraki bakışlar arasındaki süre.
pub const ARALIK: Duration = Duration::from_secs(3 * 3600);
/// Güncelleme durumu değiştiğinde (ör. indirme bitince) sayfaya gönderilen olay adı.
pub const OLAY_ADI: &str = "guncelleme-durumu";
/// Aynı derleme en çok bu kadar kez kurulmaya çalışılır; kurulum hep yarıda kalıyorsa her kapanışta denenmez.
const EN_COK_DENEME: u32 = 3;

/// Bu programın derleme numarası (`main`'deki işleme sayısı). GitHub derlemesi verir; elle yapılan derlemede yoktur
/// ve o zaman program kendini güncellemez.
pub fn derleme() -> Option<u64> {
    option_env!("DUNYA_DERLEME").and_then(|s| s.trim().parse().ok())
}

/// Şimdiki zaman (Unix milisaniye).
pub fn simdi_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

/// Arayüze verilen güncelleme durumu (K47): kurulu derleme, hazır yeni derleme, son denetim zamanı ve sonucu.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DurumOzeti {
    pub kurulu: Option<u64>,
    pub hazir: Option<u64>,
    pub son_denetim: Option<u64>,
    /// "bekleniyor" | "denetleniyor" | "indiriliyor" | "guncel" | "hazir" | "hata"
    pub sonuc: String,
    pub neden: Option<String>,
}

/// Çalışan uygulamada son güncelleme denetiminin saklandığı durum ve eşzamanlı denetim kilidi.
pub struct Durum {
    ozet: std::sync::Mutex<DurumOzeti>,
    kilit: tokio::sync::Mutex<()>,
}

impl Durum {
    pub fn yeni(kurulu: Option<u64>, hazir: Option<u64>) -> Self {
        let (sonuc, neden) = match (kurulu, hazir) {
            (None, _) => (
                "hata".to_string(),
                Some("Bu kurulumda sürüm bilgisi yok; kendiliğinden güncelleme kapalı.".to_string()),
            ),
            (Some(_), Some(_)) => ("hazir".to_string(), None),
            (Some(_), None) => ("bekleniyor".to_string(), None),
        };
        Durum {
            ozet: std::sync::Mutex::new(DurumOzeti {
                kurulu,
                hazir,
                son_denetim: None,
                sonuc,
                neden,
            }),
            kilit: tokio::sync::Mutex::new(()),
        }
    }

    pub fn ozet(&self) -> DurumOzeti {
        self.ozet.lock().unwrap().clone()
    }

    pub fn guncelle(&self, f: impl FnOnce(&mut DurumOzeti)) -> DurumOzeti {
        let mut g = self.ozet.lock().unwrap();
        f(&mut g);
        g.clone()
    }

    pub fn kilit(&self) -> &tokio::sync::Mutex<()> {
        &self.kilit
    }
}

/// İndirilmiş, parmak izi denetlenmiş ve kurulmayı bekleyen sürüm.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Hazir {
    pub derleme: u64,
    pub sha256: String,
    #[serde(default)]
    pub denemeler: u32,
}

#[derive(Deserialize)]
struct Liste {
    #[serde(default)]
    files: Vec<DriveDosyasi>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct DriveDosyasi {
    id: String,
    #[serde(default)]
    app_properties: HashMap<String, String>,
}

fn sha_gecerli(s: &str) -> bool {
    s.len() == 64 && s.bytes().all(|b| b.is_ascii_hexdigit())
}

/// İndirme klasörü (Windows'ta `%LOCALAPPDATA%\<kimlik>\guncelleme`, tablette uygulamanın önbelleğinde `guncelleme`).
pub struct Klasor(pub PathBuf);

impl Klasor {
    pub fn dosya(&self) -> PathBuf {
        self.0.join(YEREL_AD)
    }
    fn bilgi(&self) -> PathBuf {
        self.0.join("hazir.json")
    }
    fn bilgi_oku(&self) -> Option<Hazir> {
        serde_json::from_slice(&std::fs::read(self.bilgi()).ok()?).ok()
    }
    fn bilgi_yaz(&self, h: &Hazir) {
        let gecici = self.0.join("hazir.yaziliyor");
        if std::fs::write(&gecici, serde_json::to_vec(h).unwrap_or_default()).is_ok() {
            let _ = std::fs::rename(&gecici, self.bilgi());
        }
    }
    /// İndirilenleri siler (kurulmuş ya da artık eski).
    pub fn temizle(&self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }

    /// Bu programdan yeni ve kurulmaya hazır sürüm. Bu program o sürümse ya da daha yeniyse indirilenler silinir.
    pub fn hazir(&self, kendi: u64) -> Option<Hazir> {
        let h = self.bilgi_oku()?;
        if h.derleme <= kendi || !self.dosya().is_file() {
            self.temizle();
            return None;
        }
        Some(h)
    }

    /// Windows: kapanışta kurulacak dosya. Parmak izi yeniden denetlenir; deneme sayısı artırılır.
    pub fn kurulacak(&self, kendi: u64) -> Option<PathBuf> {
        let mut h = self.hazir(kendi)?;
        if h.denemeler >= EN_COK_DENEME {
            return None;
        }
        let dosya = self.dosya();
        if dosya_ozeti(&dosya)? != h.sha256 {
            self.temizle();
            return None;
        }
        h.denemeler += 1;
        self.bilgi_yaz(&h);
        Some(dosya)
    }
}

fn dosya_ozeti(yol: &Path) -> Option<String> {
    let mut f = std::fs::File::open(yol).ok()?;
    let mut s = Sha256::new();
    std::io::copy(&mut f, &mut s).ok()?;
    Some(hex(&s.finalize()))
}

fn hex(b: &[u8]) -> String {
    b.iter().map(|x| format!("{x:02x}")).collect()
}

fn istemci() -> Result<reqwest::Client, String> {
    // İndirme yavaş bağlantıda dakikalar sürebilir; bağlantı kurma ayrıca sınırlıdır.
    reqwest::Client::builder()
        .connect_timeout(Duration::from_secs(30))
        .timeout(Duration::from_secs(45 * 60))
        .build()
        .map_err(|_| "İnternet bağlantısı yok ya da Drive'a ulaşılamadı.".to_string())
}

fn durum_hatasi(kod: reqwest::StatusCode) -> String {
    if kod == reqwest::StatusCode::UNAUTHORIZED || kod == reqwest::StatusCode::FORBIDDEN {
        "Google Drive izni yok ya da süresi dolmuş. Yeniden bağlanın.".to_string()
    } else {
        "Drive'dan yanıt alınamadı.".to_string()
    }
}

/// Drive'a bakar; bu programdan yeni derleme varsa indirip denetler. Dönen değer kurulmaya hazır sürümdür.
/// `api`: Drive adresi (sınamada sahte sunucu).
#[cfg_attr(not(test), allow(dead_code))]
pub async fn denetle(api: &str, jeton: &str, klasor: &Klasor, kendi: u64) -> Result<Option<Hazir>, String> {
    denetle_izleyerek(api, jeton, klasor, kendi, |_| {}).await
}

/// `denetle` ile aynıdır; indirme başlamadan önce yeni derleme numarasıyla `indiriliyor` çağrılır.
pub async fn denetle_izleyerek(
    api: &str,
    jeton: &str,
    klasor: &Klasor,
    kendi: u64,
    mut indiriliyor: impl FnMut(u64),
) -> Result<Option<Hazir>, String> {
    let h = istemci()?;
    let r = h
        .get(format!("{api}/files"))
        .bearer_auth(jeton)
        .query(&[
            ("spaces", "appDataFolder"),
            ("q", &format!("name = '{DRIVE_ADI}' and trashed = false")),
            ("fields", "files(id,appProperties)"),
            ("pageSize", "10"),
        ])
        .send()
        .await
        .map_err(|_| "İnternet bağlantısı yok ya da Drive'a ulaşılamadı.".to_string())?;
    if !r.status().is_success() {
        return Err(durum_hatasi(r.status()));
    }
    let liste: Liste = r.json().await.map_err(|_| "Drive'dan gelen bilgi okunamadı.".to_string())?;
    // Birden çok dosya varsa (iki derleme aynı anda yüklediyse) en yenisi alınır.
    let en_yeni = liste
        .files
        .into_iter()
        .filter_map(|d| {
            let derleme = d.app_properties.get("derleme")?.trim().parse::<u64>().ok()?;
            let sha = d.app_properties.get("sha256")?.trim().to_ascii_lowercase();
            sha_gecerli(&sha).then_some((derleme, sha, d.id))
        })
        .max_by_key(|x| x.0);
    let Some((derleme, sha256, id)) = en_yeni else {
        return Err("Drive'da güncelleme dosyası bulunamadı.".into());
    };
    if derleme <= kendi {
        klasor.hazir(kendi);
        return Ok(None);
    }
    if let Some(h) = klasor.hazir(kendi) {
        if h.derleme == derleme && h.sha256 == sha256 {
            return Ok(Some(h));
        }
    }
    indiriliyor(derleme);
    // Önceki doğrulanmış sürüm yeni indirme başarıyla bitene dek korunur; indirme koparsa kaybolmaz.
    std::fs::create_dir_all(&klasor.0).map_err(|_| "İndirme klasörü açılamadı.".to_string())?;
    let gecici = klasor.0.join(format!("{YEREL_AD}.indiriliyor"));
    let indirildi = indir(&h, api, jeton, &id, &gecici).await;
    let ozet = match indirildi {
        Ok(o) => o,
        Err(e) => {
            let _ = std::fs::remove_file(&gecici);
            return Err(e);
        }
    };
    // Dosya indirilirken Drive'da yenisi yüklendiyse parmak izi tutmaz: kurulmaz, sonraki bakışta yenisi iner.
    if ozet != sha256 {
        let _ = std::fs::remove_file(&gecici);
        return Err("İndirilen dosyanın parmak izi tutmadı; güvenlik için silindi.".into());
    }
    std::fs::rename(&gecici, klasor.dosya()).map_err(|_| "İndirilen dosya yerine konamadı.".to_string())?;
    let hazir = Hazir { derleme, sha256, denemeler: 0 };
    klasor.bilgi_yaz(&hazir);
    Ok(Some(hazir))
}

async fn indir(h: &reqwest::Client, api: &str, jeton: &str, id: &str, hedef: &Path) -> Result<String, String> {
    let mut r = h
        .get(format!("{api}/files/{id}"))
        .bearer_auth(jeton)
        .query(&[("alt", "media")])
        .send()
        .await
        .map_err(|_| "İnternet bağlantısı yok ya da Drive'a ulaşılamadı.".to_string())?;
    if !r.status().is_success() {
        return Err(durum_hatasi(r.status()));
    }
    let mut f = tokio::fs::File::create(hedef).await.map_err(|_| "İndirme dosyası açılamadı.".to_string())?;
    let mut s = Sha256::new();
    while let Some(parca) = r.chunk().await.map_err(|_| "İndirme yarıda kaldı. İnternet bağlantısını denetleyin.".to_string())? {
        s.update(&parca);
        f.write_all(&parca).await.map_err(|_| "İndirme diske yazılamadı.".to_string())?;
    }
    f.flush().await.map_err(|_| "İndirme diske yazılamadı.".to_string())?;
    f.sync_all().await.map_err(|_| "İndirme diske yazılamadı.".to_string())?;
    Ok(hex(&s.finalize()))
}

/// Windows: program kapanırken bekleyen sürümü sessiz kurar. Kurulum programı Dünya Atlası'nın kapanmasını bekler
/// (açık kalırsa kapatır); evrenler `%LOCALAPPDATA%`'dadır ve güncellemede silinmez (`windows/kaldirma.nsh`).
#[cfg(windows)]
pub fn kapanista_kur(klasor: &Klasor) {
    use std::os::windows::process::CommandExt;
    let Some(kendi) = derleme() else { return };
    let Some(dosya) = klasor.kurulacak(kendi) else { return };
    const DETACHED_PROCESS: u32 = 0x0000_0008;
    const CREATE_NEW_PROCESS_GROUP: u32 = 0x0000_0200;
    let _ = std::process::Command::new(dosya)
        .args(["/S", "/UPDATE"])
        .creation_flags(DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP)
        .spawn();
}

#[cfg(test)]
mod sinama {
    use super::*;
    use std::sync::{Arc, Mutex};
    use tokio::io::{AsyncReadExt, AsyncWriteExt};
    use tokio::net::TcpListener;

    /// Drive'ı taklit eden sunucu: liste isteğine `liste`, indirme isteğine `icerik` döner; gelen yolları kaydeder.
    async fn sahte_drive(liste: String, icerik: Vec<u8>) -> (String, Arc<Mutex<Vec<String>>>) {
        let d = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let adres = format!("http://{}", d.local_addr().unwrap());
        let gelen = Arc::new(Mutex::new(Vec::new()));
        let g = gelen.clone();
        tokio::spawn(async move {
            loop {
                let Ok((mut a, _)) = d.accept().await else { break };
                let mut t = vec![0u8; 8192];
                let n = a.read(&mut t).await.unwrap_or(0);
                let istek = String::from_utf8_lossy(&t[..n]).to_string();
                let yol = istek.lines().next().and_then(|s| s.split_whitespace().nth(1)).unwrap_or("").to_string();
                assert!(istek.to_ascii_lowercase().contains("authorization: bearer j1"));
                g.lock().unwrap().push(yol.clone());
                let govde: Vec<u8> = if yol.contains("alt=media") { icerik.clone() } else { liste.clone().into_bytes() };
                let bas = format!("HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", govde.len());
                let _ = a.write_all(bas.as_bytes()).await;
                let _ = a.write_all(&govde).await;
            }
        });
        (adres, gelen)
    }

    fn ozet(b: &[u8]) -> String {
        hex(&Sha256::digest(b))
    }

    fn klasor() -> (tempfile_yok::Gecici, Klasor) {
        let g = tempfile_yok::Gecici::yeni();
        let k = Klasor(g.0.join("guncelleme"));
        (g, k)
    }

    /// Geçici klasör (yeni bağımlılık eklememek için).
    mod tempfile_yok {
        pub struct Gecici(pub std::path::PathBuf);
        impl Gecici {
            pub fn yeni() -> Self {
                use rand::RngCore;
                let mut b = [0u8; 8];
                rand::thread_rng().fill_bytes(&mut b);
                let y = std::env::temp_dir().join(format!("dunya-guncelleme-{}", b.iter().map(|x| format!("{x:02x}")).collect::<String>()));
                std::fs::create_dir_all(&y).unwrap();
                Gecici(y)
            }
        }
        impl Drop for Gecici {
            fn drop(&mut self) {
                let _ = std::fs::remove_dir_all(&self.0);
            }
        }
    }

    #[tokio::test]
    async fn yeni_derleme_indirilir_ve_denetlenir() {
        let icerik = b"yeni kurulum dosyasi".to_vec();
        let liste = format!(r#"{{"files":[{{"id":"eski","appProperties":{{"derleme":"90","sha256":"{}"}}}},{{"id":"yeni","appProperties":{{"derleme":"120","sha256":"{}"}}}}]}}"#, "a".repeat(64), ozet(&icerik));
        let (api, gelen) = sahte_drive(liste, icerik.clone()).await;
        let (_g, k) = klasor();
        let h = denetle(&api, "j1", &k, 100).await.unwrap().unwrap();
        assert_eq!(h.derleme, 120);
        assert_eq!(std::fs::read(k.dosya()).unwrap(), icerik);
        assert!(gelen.lock().unwrap().iter().any(|y| y.starts_with("/files/yeni?alt=media")));
        assert!(gelen.lock().unwrap()[0].contains("appDataFolder"));
        // İkinci bakışta yeniden indirilmez.
        assert_eq!(denetle(&api, "j1", &k, 100).await.unwrap(), Some(h.clone()));
        assert_eq!(gelen.lock().unwrap().iter().filter(|y| y.contains("alt=media")).count(), 1);
        assert_eq!(k.hazir(100), Some(h));
    }

    #[tokio::test]
    async fn parmak_izi_tutmazsa_kurulmaz() {
        let liste = format!(r#"{{"files":[{{"id":"x","appProperties":{{"derleme":"120","sha256":"{}"}}}}]}}"#, "b".repeat(64));
        let (api, _) = sahte_drive(liste, b"bozuk".to_vec()).await;
        let (_g, k) = klasor();
        assert!(denetle(&api, "j1", &k, 100).await.is_err());
        assert_eq!(k.hazir(100), None);
        assert!(!k.dosya().exists());
    }

    #[tokio::test]
    async fn bu_surum_ya_da_eskisi_indirilmez() {
        let icerik = b"ayni".to_vec();
        let liste = format!(r#"{{"files":[{{"id":"x","appProperties":{{"derleme":"100","sha256":"{}"}}}}]}}"#, ozet(&icerik));
        let (api, gelen) = sahte_drive(liste, icerik).await;
        let (_g, k) = klasor();
        assert_eq!(denetle(&api, "j1", &k, 100).await.unwrap(), None);
        assert!(!gelen.lock().unwrap().iter().any(|y| y.contains("alt=media")));
    }

    #[test]
    fn kurulunca_temizlenir_ve_deneme_sinirli() {
        let (_g, k) = klasor();
        std::fs::create_dir_all(&k.0).unwrap();
        std::fs::write(k.dosya(), b"kurulum").unwrap();
        k.bilgi_yaz(&Hazir { derleme: 120, sha256: ozet(b"kurulum"), denemeler: 0 });
        for _ in 0..EN_COK_DENEME {
            assert_eq!(k.kurulacak(100), Some(k.dosya()));
        }
        assert_eq!(k.kurulacak(100), None);
        // Yeni sürüm kurulup program açılınca indirilenler silinir.
        assert_eq!(k.hazir(120), None);
        assert!(!k.0.exists());
    }

    #[test]
    fn diskte_bozulan_dosya_kurulmaz() {
        let (_g, k) = klasor();
        std::fs::create_dir_all(&k.0).unwrap();
        std::fs::write(k.dosya(), b"bozuldu").unwrap();
        k.bilgi_yaz(&Hazir { derleme: 120, sha256: ozet(b"kurulum"), denemeler: 0 });
        assert_eq!(k.kurulacak(100), None);
        assert!(!k.dosya().exists());
    }

    async fn sahte_hata_sunucusu(durum_satiri: &'static str) -> String {
        let d = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let adres = format!("http://{}", d.local_addr().unwrap());
        tokio::spawn(async move {
            if let Ok((mut a, _)) = d.accept().await {
                let mut t = vec![0u8; 4096];
                let _ = a.read(&mut t).await;
                let yanit = format!("HTTP/1.1 {durum_satiri}\r\nContent-Length: 2\r\nConnection: close\r\n\r\n{{}}");
                let _ = a.write_all(yanit.as_bytes()).await;
            }
        });
        adres
    }

    #[tokio::test]
    async fn dosya_bulunamadi_hatasi_verir() {
        let (api, _) = sahte_drive(r#"{"files":[]}"#.into(), vec![]).await;
        let (_g, k) = klasor();
        let hata = denetle(&api, "j1", &k, 100).await.unwrap_err();
        assert!(hata.contains("bulunamadı"), "{hata}");
    }

    #[tokio::test]
    async fn yetki_hatasi_izin_mesaji_verir() {
        let api = sahte_hata_sunucusu("401 Unauthorized").await;
        let (_g, k) = klasor();
        let hata = denetle(&api, "j1", &k, 100).await.unwrap_err();
        assert!(hata.contains("izni"), "{hata}");
    }

    #[tokio::test]
    async fn baglanti_hatasi_turkce_neden_verir() {
        let d = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let adres = format!("http://{}", d.local_addr().unwrap());
        drop(d);
        let (_g, k) = klasor();
        let hata = denetle(&adres, "j1", &k, 100).await.unwrap_err();
        assert!(hata.contains("ulaşılamadı"), "{hata}");
    }

    #[tokio::test]
    async fn indiriliyor_geri_cagrimi_yalniz_indirmede_calisir() {
        let icerik = b"yeni paket".to_vec();
        let liste = format!(r#"{{"files":[{{"id":"yeni","appProperties":{{"derleme":"120","sha256":"{}"}}}}]}}"#, ozet(&icerik));
        let (api, _) = sahte_drive(liste, icerik).await;
        let (_g, k) = klasor();
        let mut bildirilen = Vec::new();
        let h = denetle_izleyerek(&api, "j1", &k, 100, |d| bildirilen.push(d)).await.unwrap().unwrap();
        assert_eq!(h.derleme, 120);
        assert_eq!(bildirilen, vec![120]);
        // İkinci bakışta zaten inmiş olduğu için yeniden indiriliyor bildirimi yapılmaz.
        bildirilen.clear();
        assert_eq!(denetle_izleyerek(&api, "j1", &k, 100, |d| bildirilen.push(d)).await.unwrap(), Some(h));
        assert!(bildirilen.is_empty());
    }

    #[test]
    fn durum_saklanir_ve_guncellenir() {
        let d0 = Durum::yeni(None, None);
        assert_eq!(d0.ozet().sonuc, "hata");
        assert!(d0.ozet().neden.as_deref().unwrap_or("").contains("sürüm bilgisi"));

        let d1 = Durum::yeni(Some(569), Some(577));
        assert_eq!(d1.ozet().sonuc, "hazir");
        assert_eq!(d1.ozet().hazir, Some(577));

        let d2 = Durum::yeni(Some(569), None);
        assert_eq!(d2.ozet().sonuc, "bekleniyor");
        let son = d2.guncelle(|x| {
            x.son_denetim = Some(1_700_000_000_000);
            x.sonuc = "guncel".into();
        });
        assert_eq!(son.sonuc, "guncel");
        assert_eq!(d2.ozet().son_denetim, Some(1_700_000_000_000));
    }

    #[tokio::test]
    async fn yeni_indirme_basarisizsa_onceki_hazir_surum_korunur() {
        let icerik = b"hazir kurulum 120".to_vec();
        let liste1 = format!(r#"{{"files":[{{"id":"v120","appProperties":{{"derleme":"120","sha256":"{}"}}}}]}}"#, ozet(&icerik));
        let (api1, _) = sahte_drive(liste1, icerik.clone()).await;
        let (_g, k) = klasor();
        let h1 = denetle(&api1, "j1", &k, 100).await.unwrap().unwrap();
        assert_eq!(h1.derleme, 120);
        // Daha yeni 130 sürümü parmak izi uyuşmazlığıyla başarısız olur; 120 korunmalıdır.
        let liste2 = format!(r#"{{"files":[{{"id":"v130","appProperties":{{"derleme":"130","sha256":"{}"}}}}]}}"#, "c".repeat(64));
        let (api2, _) = sahte_drive(liste2, b"bozuk 130".to_vec()).await;
        assert!(denetle(&api2, "j1", &k, 100).await.is_err());
        assert_eq!(k.hazir(100), Some(h1));
        assert_eq!(std::fs::read(k.dosya()).unwrap(), icerik);
    }
}
