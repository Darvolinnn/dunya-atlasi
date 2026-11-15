// Dünya Atlası'nın kabuğu (TK6): Windows uygulaması ve Android (tablet) uygulaması aynı koddan derlenir.
// Program yine aynı web kodudur. Windows'ta kabuk kendi penceresini açar ve dosyaları bu bilgisayarda sabit bir yerel
// adresten sunar. Adres sabittir, çünkü tarayıcı depolaması (veritabanı) ve Google'ın izin verdiği adres buna bağlıdır:
// değiştirilirse eski veri görünmez. Android'de sayfa uygulamanın kendi adresinden gelir (masaüstüne özgü parçalar
// `cfg(desktop)` ile ayrılır; DEVIR §0.21).
mod google;
mod guncelleme;
mod yerel_yedek;

use tauri::ipc::{InvokeBody, Request, Response};
use tauri::{webview::NewWindowResponse, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};

/// Drive izni (TK3). Masaüstü istemcisi derlemeye konmamışsa `None` döner; program o zaman eski yoldan bağlanır.
/// `sessiz` (program açılırken): yalnız saklı anahtarla bağlanır, tarayıcı açılmaz; anahtar yoksa `None`.
#[tauri::command]
async fn google_izin<R: tauri::Runtime>(app: tauri::AppHandle<R>, durum: tauri::State<'_, google::Durum>, eposta: Option<String>, sessiz: Option<bool>) -> Result<Option<google::Izin>, String> {
    let Some(ist) = google::derlemedeki_istemci() else { return Ok(None) };
    let sessiz = sessiz.unwrap_or(false);
    let izin = durum
        .izin(&ist, &google::Uclar::default(), eposta, sessiz, |adres| tarayicida_ac(&app, adres))
        .await?;
    // İzin tarayıcıda verildi; program yeniden öne gelsin.
    #[cfg(desktop)]
    if !sessiz {
        if let Some(p) = app.get_webview_window("ana") {
            let _ = p.unminimize();
            let _ = p.set_focus();
        }
    }
    Ok(izin)
}

/// Google'ın izin sayfası cihazın tarayıcısında açılır. Android'de uygulamanın kendi sayfasında açılamaz (Google izin
/// vermez); tarayıcı uygulaması açılır, izin verilince sayfa uygulamaya geri götürür.
#[cfg(desktop)]
fn tarayicida_ac<R: tauri::Runtime>(_: &tauri::AppHandle<R>, adres: &str) -> Result<(), String> {
    open::that_detached(adres).map_err(|_| "Tarayıcı açılamadı. Varsayılan tarayıcınızı denetleyin.".to_string())
}

#[cfg(mobile)]
fn tarayicida_ac<R: tauri::Runtime>(app: &tauri::AppHandle<R>, adres: &str) -> Result<(), String> {
    use tauri_plugin_opener::OpenerExt;
    app.opener().open_url(adres, None::<&str>).map_err(|_| "Tarayıcı açılamadı. Tablette bir tarayıcı (Chrome) kurulu olmalı.".to_string())
}

/// Sınamalarda yedek klasörü Belgeler yerine buradadır.
#[cfg(test)]
struct SinamaYedekYeri(std::path::PathBuf);

/// Belgeler\Dünya Atlası yedekleri (K31). Belgeler klasörü başka bir yere taşınmışsa (ör. OneDrive) oradadır.
fn yedek_klasoru<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> Result<yerel_yedek::Klasor, String> {
    #[cfg(test)]
    if let Some(y) = app.try_state::<SinamaYedekYeri>() {
        return Ok(yerel_yedek::Klasor::new(y.0.clone()));
    }
    let belgeler = app.path().document_dir().map_err(|_| "Belgeler klasörü bulunamadı.".to_string())?;
    Ok(yerel_yedek::Klasor::new(belgeler.join(yerel_yedek::KLASOR_ADI)))
}

/// Disk işleri pencereyi bekletmesin diye ayrı iş parçacığında yapılır.
async fn arkada<T: Send + 'static>(is: impl FnOnce() -> Result<T, String> + Send + 'static) -> Result<T, String> {
    tauri::async_runtime::spawn_blocking(is).await.map_err(|_| "Yedek klasörü işi yarıda kaldı.".to_string())?
}

/// Yedek klasörünün yeri (ekranda gösterilir).
#[tauri::command]
async fn yerel_yedek_yeri<R: tauri::Runtime>(app: tauri::AppHandle<R>) -> Result<String, String> {
    Ok(yedek_klasoru(&app)?.kok().to_string_lossy().into_owned())
}

#[tauri::command]
async fn yerel_yedek_listele<R: tauri::Runtime>(app: tauri::AppHandle<R>, alt: String) -> Result<Vec<yerel_yedek::Dosya>, String> {
    let k = yedek_klasoru(&app)?;
    arkada(move || k.listele(&alt)).await
}

#[tauri::command]
async fn yerel_yedek_oku<R: tauri::Runtime>(app: tauri::AppHandle<R>, alt: String, ad: String) -> Result<Response, String> {
    let k = yedek_klasoru(&app)?;
    Ok(Response::new(arkada(move || k.oku(&alt, &ad)).await?))
}

/// Dosyanın baytları isteğin gövdesinde, yeri ve adı başlıklarda (Türkçe harfler için yüzde kodlu) gelir.
#[tauri::command]
async fn yerel_yedek_yaz<R: tauri::Runtime>(app: tauri::AppHandle<R>, request: Request<'_>) -> Result<(), String> {
    let baslik = |ad: &str| -> Result<String, String> {
        let h = request.headers().get(ad).and_then(|v| v.to_str().ok()).ok_or("Yedek dosyasının adı eksik.")?;
        percent_encoding::percent_decode_str(h).decode_utf8().map(|s| s.into_owned()).map_err(|_| "Yedek dosyasının adı okunamadı.".to_string())
    };
    let (alt, ad) = (baslik("alt")?, baslik("ad")?);
    // Sayfa baytları doğrudan gönderir; tarayıcı motoru o yolu kapatmışsa (yedek yol) sayı dizisi olarak gelir.
    let veri: Vec<u8> = match request.body() {
        InvokeBody::Raw(v) => v.clone(),
        InvokeBody::Json(serde_json::Value::Array(d)) => d
            .iter()
            .map(|x| x.as_u64().filter(|n| *n <= 255).map(|n| n as u8))
            .collect::<Option<_>>()
            .ok_or("Yedek dosyası bozuk geldi.")?,
        _ => return Err("Yedek dosyası boş geldi.".into()),
    };
    let k = yedek_klasoru(&app)?;
    arkada(move || k.yaz(&alt, &ad, &veri)).await
}

#[tauri::command]
async fn yerel_yedek_sil<R: tauri::Runtime>(app: tauri::AppHandle<R>, alt: String, ad: String) -> Result<(), String> {
    let k = yedek_klasoru(&app)?;
    arkada(move || k.sil(&alt, &ad)).await
}

/// Yedek klasörünü Dosya Gezgini'nde açar.
#[tauri::command]
async fn yerel_yedek_klasoru_ac<R: tauri::Runtime>(app: tauri::AppHandle<R>) -> Result<(), String> {
    let k = yedek_klasoru(&app)?;
    std::fs::create_dir_all(k.kok()).map_err(|_| "Yedek klasörü oluşturulamadı.".to_string())?;
    open::that_detached(k.kok()).map_err(|_| "Klasör açılamadı.".to_string())
}

/// Sayfa süren kaydını bitirince pencereyi kapatır (K38, kapanışta bekleme). Pencereyi yalnız kendisi kapatabilir.
#[tauri::command]
fn pencereyi_kapat<R: tauri::Runtime>(window: tauri::WebviewWindow<R>) {
    let _ = window.destroy();
}

/// Windows: kapat düğmesine basılınca pencere hemen kapanmaz; sayfaya haber verilir, sayfa süren metin kaydını,
/// yedeği ya da yüklemeyi bitirip `pencereyi_kapat` ister. Sayfa yanıt vermezse en çok `KAPANIS_SINIRI` sonra kapanır;
/// ikinci kapat isteği beklemeden kapatır.
#[cfg(desktop)]
const KAPANIS_SINIRI: std::time::Duration = std::time::Duration::from_secs(5);

#[cfg(desktop)]
fn kapanisi_beklet<R: tauri::Runtime>(w: &tauri::WebviewWindow<R>) {
    let kapaniyor = std::sync::Arc::new(std::sync::atomic::AtomicBool::new(false));
    let pencere = w.clone();
    w.on_window_event(move |olay| {
        if let tauri::WindowEvent::CloseRequested { api, .. } = olay {
            if kapaniyor.swap(true, std::sync::atomic::Ordering::SeqCst) {
                return;
            }
            api.prevent_close();
            if pencere.eval("window.dispatchEvent(new Event('dunya-atlasi:kapanis'))").is_err() {
                let _ = pencere.destroy();
                return;
            }
            let p = pencere.clone();
            std::thread::spawn(move || {
                std::thread::sleep(KAPANIS_SINIRI);
                let _ = p.destroy();
            });
        }
    });
}

/// Tablet uygulamasında "Yedek al" ve dışa aktarmalar: sayfa görüntüleyicisi indirme yapamadığı için dosya tabletin
/// İndirilenler klasörüne yazılır (izin gerekmez; Dosyalarım'da görünür). Aynı adda dosya varsa "(2)" gibi bir ek alır.
/// Dönen değer kaydedilen dosyanın adıdır. Windows'ta bu isteğe izin verilmez (`capabilities/ana.json`).
#[tauri::command]
async fn indirilenlere_kaydet<R: tauri::Runtime>(app: tauri::AppHandle<R>, request: Request<'_>) -> Result<String, String> {
    let ad = request.headers().get("ad").and_then(|v| v.to_str().ok()).ok_or("Dosyanın adı eksik.")?;
    let ad = percent_encoding::percent_decode_str(ad).decode_utf8().map_err(|_| "Dosyanın adı okunamadı.".to_string())?.into_owned();
    if ad.is_empty() || ad.starts_with('.') || ad.contains(['/', '\\', '\0']) {
        return Err("Dosyanın adı geçersiz.".into());
    }
    // Sayfa baytları doğrudan gönderir; tarayıcı motoru o yolu kapatmışsa (yedek yol) sayı dizisi olarak gelir.
    let veri: Vec<u8> = match request.body() {
        InvokeBody::Raw(v) => v.clone(),
        InvokeBody::Json(serde_json::Value::Array(d)) => d
            .iter()
            .map(|x| x.as_u64().filter(|n| *n <= 255).map(|n| n as u8))
            .collect::<Option<_>>()
            .ok_or("Dosya bozuk geldi.")?,
        _ => return Err("Dosya boş geldi.".into()),
    };
    #[cfg(mobile)]
    let klasor = app.path().home_dir().map_err(|_| "İndirilenler klasörü bulunamadı.".to_string())?.join("Download");
    #[cfg(desktop)]
    let klasor = app.path().download_dir().map_err(|_| "İndirilenler klasörü bulunamadı.".to_string())?;
    arkada(move || indirilenlere_yaz(&klasor, &ad, &veri)).await
}

fn indirilenlere_yaz(klasor: &std::path::Path, ad: &str, veri: &[u8]) -> Result<String, String> {
    use std::io::Write;
    std::fs::create_dir_all(klasor).map_err(|_| "İndirilenler klasörü açılamadı.".to_string())?;
    let (kok, uzanti) = match ad.rfind('.') { Some(i) if i > 0 => (&ad[..i], &ad[i..]), _ => (ad, "") };
    for n in 1..1000 {
        let aday = if n == 1 { ad.to_string() } else { format!("{kok} ({n}){uzanti}") };
        // Var olan dosyanın üstüne yazılmaz: yalnız yoksa oluşturulur.
        match std::fs::OpenOptions::new().write(true).create_new(true).open(klasor.join(&aday)) {
            Ok(mut f) => {
                if f.write_all(veri).and_then(|_| f.sync_all()).is_err() {
                    let _ = std::fs::remove_file(klasor.join(&aday));
                    return Err("Dosya İndirilenler klasörüne yazılamadı.".into());
                }
                return Ok(aday);
            }
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => continue,
            Err(_) => return Err("Dosya İndirilenler klasörüne yazılamadı.".into()),
        }
    }
    Err("İndirilenler klasöründe bu adda çok fazla dosya var.".into())
}

/// Kabuğun bütün istekleri; `build.rs` ve `capabilities/ana.json` ile aynı liste olmalı.
macro_rules! istekler {
    () => {
        tauri::generate_handler![
            google_izin, google_cikis, yerel_yedek_yeri, yerel_yedek_listele, yerel_yedek_oku, yerel_yedek_yaz,
            yerel_yedek_sil, yerel_yedek_klasoru_ac, pencereyi_kapat, guncelleme_durumu, guncelleme_denetle, indirilenlere_kaydet
        ]
    };
}

/// Programın Drive'dan inen yeni sürümü için klasör (K47).
fn guncelleme_klasoru<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> Option<guncelleme::Klasor> {
    app.path().app_cache_dir().ok().map(|d| guncelleme::Klasor(d.join("guncelleme")))
}

/// Son güncelleme denetiminin durumu ve varsa kurulmaya hazır yeni sürüm (K47).
#[tauri::command]
fn guncelleme_durumu<R: tauri::Runtime>(app: tauri::AppHandle<R>) -> guncelleme::DurumOzeti {
    let g = app.state::<guncelleme::Durum>();
    let mut o = g.ozet();
    if let (Some(kendi), Some(klasor)) = (guncelleme::derleme(), guncelleme_klasoru(&app)) {
        let hazir = klasor.hazir(kendi).map(|h| h.derleme);
        if hazir != o.hazir {
            o = g.guncelle(|d| {
                d.hazir = hazir;
                if hazir.is_some() && d.sonuc == "bekleniyor" {
                    d.sonuc = "hazir".into();
                } else if hazir.is_none() && d.sonuc == "hazir" {
                    d.sonuc = "bekleniyor".into();
                }
            });
        }
    }
    o
}

/// Kullanıcının "Şimdi denetle" düğmesiyle hemen güncelleme araması (K47).
#[tauri::command]
async fn guncelleme_denetle<R: tauri::Runtime>(app: tauri::AppHandle<R>) -> guncelleme::DurumOzeti {
    guncelleme_denetle_ic(&app).await
}

/// Drive'da yeni sürüm arar, varsa indirir; her aşamada sonucu saklar ve sayfaya `guncelleme-durumu` olayı gönderir.
async fn guncelleme_denetle_ic<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> guncelleme::DurumOzeti {
    let g = app.state::<guncelleme::Durum>();
    let Ok(_kilit) = g.kilit().try_lock() else {
        return g.ozet();
    };
    let yay = |o: &guncelleme::DurumOzeti| {
        let _ = app.emit(guncelleme::OLAY_ADI, o);
    };
    let hata_yaz = |neden: String| {
        let o = g.guncelle(|d| {
            d.son_denetim = Some(guncelleme::simdi_ms());
            d.sonuc = "hata".into();
            d.neden = Some(neden);
        });
        yay(&o);
        o
    };
    let Some(kendi) = guncelleme::derleme() else {
        return hata_yaz("Bu kurulumda sürüm bilgisi yok; kendiliğinden güncelleme kapalı.".into());
    };
    let Some(ist) = google::derlemedeki_istemci() else {
        return hata_yaz("Bu kurulumda Google bağlantısı yok.".into());
    };
    let Some(klasor) = guncelleme_klasoru(app) else {
        return hata_yaz("İndirme klasörü bulunamadı.".into());
    };
    let bas = g.guncelle(|d| {
        d.kurulu = Some(kendi);
        d.hazir = klasor.hazir(kendi).map(|h| h.derleme);
        d.sonuc = "denetleniyor".into();
        d.neden = None;
    });
    yay(&bas);

    let durum = app.state::<google::Durum>();
    let izin = match durum.izin(&ist, &google::Uclar::default(), None, true, |_| Err(String::new())).await {
        Ok(Some(i)) => i,
        Ok(None) => return hata_yaz("Google Drive'a bağlı değil.".into()),
        Err(e) => return hata_yaz(e),
    };

    let sonuc = guncelleme::denetle_izleyerek(guncelleme::DRIVE, &izin.jeton, &klasor, kendi, |yeni| {
        let o = g.guncelle(|d| {
            d.sonuc = "indiriliyor".into();
            d.neden = Some(format!("Yeni sürüm (derleme {yeni}) indiriliyor…"));
        });
        yay(&o);
    })
    .await;

    let o = match sonuc {
        Ok(Some(h)) => g.guncelle(|d| {
            d.hazir = Some(h.derleme);
            d.son_denetim = Some(guncelleme::simdi_ms());
            d.sonuc = "hazir".into();
            d.neden = None;
        }),
        Ok(None) => g.guncelle(|d| {
            d.hazir = None;
            d.son_denetim = Some(guncelleme::simdi_ms());
            d.sonuc = "guncel".into();
            d.neden = None;
        }),
        Err(e) => g.guncelle(|d| {
            d.hazir = klasor.hazir(kendi).map(|h| h.derleme);
            d.son_denetim = Some(guncelleme::simdi_ms());
            d.sonuc = "hata".into();
            d.neden = Some(e);
        }),
    };
    yay(&o);
    o
}

/// Arka planda Drive'a bakar (K47). İlk denetimden sonra birkaç saatte bir yinelenir; sonuç her zaman saklanır.
fn guncellemeyi_izle<R: tauri::Runtime>(app: tauri::AppHandle<R>) {
    if guncelleme::derleme().is_none() || google::derlemedeki_istemci().is_none() {
        return;
    }
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(guncelleme::ILK_BEKLEME).await;
        loop {
            guncelleme_denetle_ic(&app).await;
            tokio::time::sleep(guncelleme::ARALIK).await;
        }
    });
}

/// Drive bağlantısı kesilince bu oturumdaki yenileme anahtarı Google'da geri alınır.
#[tauri::command]
async fn google_cikis(durum: tauri::State<'_, google::Durum>) -> Result<(), String> {
    durum.cikis(&google::Uclar::default()).await;
    Ok(())
}

/// Pencerenin yeri, boyutu ve ekranı kaplayıp kaplamadığı bu bilgisayarda hatırlanır (K34). Görünürlük ve kenarlık
/// hatırlanmaz: kayıt bozulsa da pencere her zaman görünür açılır.
#[cfg(desktop)]
const PENCERE_HAFIZASI: tauri_plugin_window_state::StateFlags = tauri_plugin_window_state::StateFlags::SIZE
    .union(tauri_plugin_window_state::StateFlags::POSITION)
    .union(tauri_plugin_window_state::StateFlags::MAXIMIZED);

/// Ana pencerenin kaydı var mı? Yoksa (ilk açılış, kayıt silinmiş ya da bozuk) pencere ekranı kaplayarak açılır;
/// varsa eklenti onu son kapandığı yere ve boyuta getirir.
#[cfg(desktop)]
fn pencere_kaydi_var(kayit_klasoru: &std::path::Path) -> bool {
    std::fs::read(kayit_klasoru.join(tauri_plugin_window_state::DEFAULT_FILENAME))
        .ok()
        .and_then(|b| serde_json::from_slice::<serde_json::Value>(&b).ok())
        .is_some_and(|v| v.get("ana").is_some())
}

// Tauri MCP köprüsü yalnız deneme derlemesi içindir; kurulum derlemesine girerse derleme durur.
#[cfg(all(feature = "mcp", not(debug_assertions)))]
compile_error!("mcp özelliği yalnız deneme derlemesinde (tauri dev) açılır; kurulum derlemesinde kullanılamaz.");

/// Kurulu programın yerel adresinin kapısı. Geliştirme sunucusu (5173) ile aynı anda çalışabilsin diye ayrıdır.
#[cfg(all(desktop, not(debug_assertions)))]
const KAPI: u16 = 41730;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let kurucu = tauri::Builder::default();
    #[cfg(desktop)]
    let kurucu = kurucu
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            // İkinci kez açılırsa yeni pencere açılmaz; açık olan öne gelir (aynı veritabanını iki süreç açmasın).
            if let Some(p) = app.get_webview_window("ana") {
                let _ = p.unminimize();
                let _ = p.set_focus();
            }
        }))
        .plugin(tauri_plugin_window_state::Builder::new().with_state_flags(PENCERE_HAFIZASI).build());
    #[cfg(all(desktop, not(debug_assertions)))]
    let kurucu = kurucu.plugin(
        tauri_plugin_localhost::Builder::new(KAPI)
            .on_request(|istek, yanit| {
                // Veritabanı motoru (.wasm) doğru türle gelmezse tarayıcı onu hızlı yoldan yükleyemez.
                if istek.url().split('?').next().is_some_and(|y| y.ends_with(".wasm")) {
                    yanit.add_header("Content-Type", "application/wasm");
                }
            })
            .build(),
    );

    #[cfg(mobile)]
    let kurucu = kurucu.plugin(tauri_plugin_opener::init());

    // Deneme derlemesinde Claude'un programı görüp denetlemesi (`npm run uygulama:mcp`). Kapı yalnız bu
    // bilgisayardan açılır (127.0.0.1); ağdaki başka cihaz bağlanamaz.
    #[cfg(all(feature = "mcp", debug_assertions))]
    let kurucu = kurucu.plugin(tauri_plugin_mcp_bridge::Builder::new().bind_address("127.0.0.1").build());

    kurucu
        .invoke_handler(istekler!())
        .setup(|app| {
            // Google yenileme anahtarı: Windows'ta parola kasası; tablette uygulamanın kendi veri klasörü.
            #[cfg(mobile)]
            app.manage(google::Durum::yeni(Box::new(google::DosyaKasasi(app.path().app_data_dir()?.join("google-yenileme")))));
            #[cfg(desktop)]
            app.manage(google::Durum::default());
            let kurulu = guncelleme::derleme();
            let hazir = kurulu.and_then(|k| guncelleme_klasoru(app.handle())?.hazir(k).map(|h| h.derleme));
            app.manage(guncelleme::Durum::yeni(kurulu, hazir));
            #[cfg(all(feature = "mcp", debug_assertions))]
            app.add_capability(include_str!("../capabilities-mcp.json"))?;
            ana_pencere(app)?;
            guncellemeyi_izle(app.handle().clone());
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Dünya Atlası açılamadı")
        .run(|_app, _olay| {
            // Windows: program kapanınca Drive'dan inmiş yeni sürüm sessiz kurulur (K47).
            #[cfg(windows)]
            if let tauri::RunEvent::Exit = _olay {
                if let Some(k) = guncelleme_klasoru(_app) {
                    guncelleme::kapanista_kur(&k);
                }
            }
        });
}

/// Windows: kurulu programda sayfa sabit yerel adresten gelir; pencere son yerinde ya da ekranı kaplayarak açılır.
#[cfg(desktop)]
fn ana_pencere(app: &mut tauri::App) -> tauri::Result<()> {
    #[cfg(debug_assertions)]
    let adres = WebviewUrl::App("index.html".into());
    #[cfg(not(debug_assertions))]
    let adres = WebviewUrl::External(format!("http://localhost:{KAPI}").parse().expect("yerel adres"));
    let kayitli = app.path().app_config_dir().is_ok_and(|d| pencere_kaydi_var(&d));
    WebviewWindowBuilder::new(app, "ana", adres)
        .title("Dünya Atlası")
        .inner_size(1400.0, 900.0)
        .min_inner_size(900.0, 600.0)
        .maximized(!kayitli)
        // Google'ın izin penceresi açılabilsin; başka yeni pencere açılmaz. Masaüstü istemcisi derlemeye
        // konduysa izin bu pencere yerine bilgisayarın tarayıcısında verilir (google.rs); bu yol yedektir.
        .on_new_window(|adres, _| {
            if adres.host_str() == Some("accounts.google.com") {
                NewWindowResponse::Allow
            } else {
                NewWindowResponse::Deny
            }
        })
        .build()
        .map(|w| kapanisi_beklet(&w))?;
    Ok(())
}

/// Android: sayfa uygulamanın içindeki dosyalardan, güvenli (https) adresten gelir; veritabanı deposu bu adrese bağlıdır,
/// bu yüzden adres de değiştirilmez. Başka pencere açılmaz.
#[cfg(mobile)]
fn ana_pencere(app: &mut tauri::App) -> tauri::Result<()> {
    WebviewWindowBuilder::new(app, "ana", WebviewUrl::App("index.html".into()))
        .use_https_scheme(true)
        .on_new_window(|_, _| NewWindowResponse::Deny)
        .build()?;
    Ok(())
}

#[cfg(test)]
mod sinama {
    use tauri::ipc::{CallbackFn, InvokeResponseBody};
    use tauri::test::{get_ipc_response, mock_builder, MockRuntime, INVOKE_KEY};
    use tauri::webview::InvokeRequest;

    struct KasaYok;
    impl super::google::Kasa for KasaYok {
        fn oku(&self) -> Option<String> { None }
        fn yaz(&self, _: &str) {}
        fn sil(&self) {}
    }

    fn pencere(adres: &str, yedek_yeri: Option<std::path::PathBuf>) -> (tauri::App<MockRuntime>, tauri::WebviewWindow<MockRuntime>) {
        use super::*;
        let mut kurucu = mock_builder()
            .manage(super::google::Durum::yeni(Box::new(KasaYok)))
            .manage(super::guncelleme::Durum::yeni(None, None));
        if let Some(y) = yedek_yeri {
            kurucu = kurucu.manage(SinamaYedekYeri(y));
        }
        let app = kurucu
            .plugin(tauri_plugin_window_state::Builder::new().with_state_flags(PENCERE_HAFIZASI).build())
            .invoke_handler(istekler!())
            .build(tauri::generate_context!())
            .unwrap();
        let url: tauri::Url = adres.parse().unwrap();
        let w = tauri::WebviewWindowBuilder::new(&app, "ana", tauri::WebviewUrl::External(url)).build().unwrap();
        (app, w)
    }

    fn istek(w: &tauri::WebviewWindow<MockRuntime>, komut: &str, body: tauri::ipc::InvokeBody, basliklar: &[(&str, &str)]) -> Result<InvokeResponseBody, String> {
        let mut headers = tauri::http::HeaderMap::new();
        for (a, d) in basliklar {
            headers.insert(tauri::http::HeaderName::from_bytes(a.as_bytes()).unwrap(), d.parse().unwrap());
        }
        get_ipc_response(w, InvokeRequest {
            cmd: komut.into(),
            callback: CallbackFn(0),
            error: CallbackFn(1),
            url: w.url().unwrap(),
            body,
            headers,
            invoke_key: INVOKE_KEY.to_string(),
        })
        .map_err(|e| e.to_string())
    }

    /// Kurulu programın sayfası yerel adresten gelir; istekler izin listesine girmezse
    /// "not allowed by ACL" diye reddedilir (21 Ekim'de kurulu programda görüldü).
    fn cagir(adres: &str, komut: &str) -> Result<(), String> {
        let (_app, w) = pencere(adres, None);
        istek(&w, komut, Default::default(), &[]).map(|_| ())
    }

    #[test]
    fn yerel_adresten_google_istekleri_izinli() {
        cagir("http://localhost:41730", "google_cikis").unwrap();
        let e = cagir("http://localhost:9999", "google_cikis").unwrap_err();
        assert!(e.contains("not allowed"), "{e}");
    }

    #[test]
    fn yerel_adresten_guncelleme_istekleri_izinli() {
        for komut in ["guncelleme_durumu", "guncelleme_denetle"] {
            cagir("http://localhost:41730", komut).unwrap();
            let e = cagir("http://localhost:9999", komut).unwrap_err();
            assert!(e.contains("not allowed"), "{komut}: {e}");
        }
    }

    #[test]
    fn yerel_adresten_yedek_klasoru_istekleri_izinli() {
        // Yalnız izin denetimi: istek çağrılabiliyor ("not allowed" değil). Sınamada Belgeler klasörü olmayabilir.
        for komut in ["yerel_yedek_yeri", "yerel_yedek_listele", "yerel_yedek_oku", "yerel_yedek_yaz", "yerel_yedek_sil", "yerel_yedek_klasoru_ac"] {
            if let Err(e) = cagir("http://localhost:41730", komut) { assert!(!e.contains("not allowed"), "{komut}: {e}"); }
            let e = cagir("http://localhost:9999", komut).unwrap_err();
            assert!(e.contains("not allowed"), "{komut}: {e}");
        }
    }

    /// Kapanışta bekleme (K38): sayfa işini bitirince pencereyi kapatabilir; başka adresten gelen sayfa kapatamaz.
    #[test]
    fn pencereyi_kapat_yalniz_programin_sayfasina_acik() {
        cagir("http://localhost:41730", "pencereyi_kapat").unwrap();
        let e = cagir("http://localhost:9999", "pencereyi_kapat").unwrap_err();
        assert!(e.contains("not allowed"), "{e}");
    }

    /// Tablet uygulamasının indirme isteği Windows'ta çağrılamaz; aynı adda dosyanın üstüne yazılmaz.
    #[test]
    fn indirilenlere_kaydet_windowsta_kapali_ve_ustune_yazmaz() {
        let e = cagir("http://localhost:41730", "indirilenlere_kaydet").unwrap_err();
        assert!(e.contains("not allowed"), "{e}");
        let yer = std::env::temp_dir().join(format!("dunya-atlasi-indir-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&yer);
        assert_eq!(super::indirilenlere_yaz(&yer, "seri-yedek.zip", b"bir").unwrap(), "seri-yedek.zip");
        assert_eq!(super::indirilenlere_yaz(&yer, "seri-yedek.zip", b"iki").unwrap(), "seri-yedek (2).zip");
        assert_eq!(std::fs::read(yer.join("seri-yedek.zip")).unwrap(), b"bir");
        assert_eq!(std::fs::read(yer.join("seri-yedek (2).zip")).unwrap(), b"iki");
        let _ = std::fs::remove_dir_all(&yer);
    }

    /// Pencere hafızası (K34) yalnız kabukta çalışır; sayfa pencerenin kaydını okuyup yazamaz.
    #[test]
    fn pencere_hafizasi_sayfaya_acik_degil() {
        for komut in ["plugin:window-state|save_window_state", "plugin:window-state|restore_state", "plugin:window-state|filename"] {
            let e = cagir("http://localhost:41730", komut).unwrap_err();
            assert!(e.contains("not allowed"), "{komut}: {e}");
        }
    }

    /// İlk açılışta (kayıt yok, silinmiş ya da bozuk) pencere ekranı kaplar; kayıt varsa son hâline döner.
    #[test]
    fn pencere_kaydi_yoksa_ekrani_kaplar() {
        let yer = std::env::temp_dir().join(format!("dunya-atlasi-pencere-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&yer);
        std::fs::create_dir_all(&yer).unwrap();
        let dosya = yer.join(tauri_plugin_window_state::DEFAULT_FILENAME);
        assert!(!super::pencere_kaydi_var(&yer));
        std::fs::write(&dosya, b"{ bozuk").unwrap();
        assert!(!super::pencere_kaydi_var(&yer));
        std::fs::write(&dosya, br#"{"baska":{"width":800}}"#).unwrap();
        assert!(!super::pencere_kaydi_var(&yer));
        std::fs::write(&dosya, br#"{"ana":{"width":1200,"height":800,"x":40,"y":30,"prev_x":0,"prev_y":0,"maximized":false,"visible":true,"decorated":true,"fullscreen":false}}"#).unwrap();
        assert!(super::pencere_kaydi_var(&yer));
        let _ = std::fs::remove_dir_all(&yer);
    }

    /// Program yedeği, sayfadan gelen istekle olduğu gibi yazar ve geri okur: baytlar gövdede, Türkçe harfli ad başlıkta.
    #[test]
    fn yedek_dosyasi_istekle_yazilir_listelenir_okunur_silinir() {
        use serde_json::json;
        let yer = std::env::temp_dir().join(format!("dunya-atlasi-istek-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&yer);
        let (_app, w) = pencere("http://localhost:41730", Some(yer.join("Dünya Atlası yedekleri")));
        let ad = "Sisli Kıyı 2026-10-21.zip";
        let kodlu: String = percent_encoding::utf8_percent_encode(ad, percent_encoding::NON_ALPHANUMERIC).to_string();
        let veri: Vec<u8> = (0..=255u8).cycle().take(70_000).collect();
        istek(&w, "yerel_yedek_yaz", tauri::ipc::InvokeBody::Raw(veri.clone()), &[("alt", ""), ("ad", &kodlu)]).unwrap();
        let liste = istek(&w, "yerel_yedek_listele", json!({ "alt": "" }).into(), &[]).unwrap();
        let InvokeResponseBody::Json(liste) = liste else { panic!("liste") };
        assert_eq!(serde_json::from_str::<serde_json::Value>(&liste).unwrap(), json!([{ "ad": ad, "boy": 70_000 }]));
        let geri = istek(&w, "yerel_yedek_oku", json!({ "alt": "", "ad": ad }).into(), &[]).unwrap();
        let InvokeResponseBody::Raw(geri) = geri else { panic!("baytlar gelmedi") };
        assert_eq!(geri, veri);
        // Yedek yol: baytlar sayı dizisi olarak gelir.
        istek(&w, "yerel_yedek_yaz", json!([1, 2, 255]).into(), &[("alt", "medya"), ("ad", "ab")]).unwrap();
        let InvokeResponseBody::Raw(g) = istek(&w, "yerel_yedek_oku", json!({ "alt": "medya", "ad": "ab" }).into(), &[]).unwrap() else { panic!() };
        assert_eq!(g, vec![1, 2, 255]);
        assert!(istek(&w, "yerel_yedek_yaz", json!([1, 256]).into(), &[("alt", "medya"), ("ad", "ac")]).is_err());
        // Klasörün dışına yazılamaz; ad eksikse yazılmaz.
        let disari = percent_encoding::utf8_percent_encode("../disari.zip", percent_encoding::NON_ALPHANUMERIC).to_string();
        assert!(istek(&w, "yerel_yedek_yaz", tauri::ipc::InvokeBody::Raw(vec![1]), &[("alt", ""), ("ad", &disari)]).is_err());
        assert!(istek(&w, "yerel_yedek_yaz", tauri::ipc::InvokeBody::Raw(vec![1]), &[("alt", "")]).is_err());
        assert!(!yer.join("disari.zip").exists());
        istek(&w, "yerel_yedek_sil", json!({ "alt": "", "ad": ad }).into(), &[]).unwrap();
        let InvokeResponseBody::Json(liste) = istek(&w, "yerel_yedek_listele", json!({ "alt": "" }).into(), &[]).unwrap() else { panic!() };
        assert_eq!(liste, "[]");
        let _ = std::fs::remove_dir_all(&yer);
    }
}
