package io.github.darvolinnn.dunyaatlasi

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.DocumentsContract
import android.provider.Settings
import android.util.Base64
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.IOException
import java.io.InputStream
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicInteger

class MainActivity : TauriActivity() {
  private var webGorunumu: WebView? = null
  private lateinit var yedekKopru: DunyaYedek
  private lateinit var klasorSecici: ActivityResultLauncher<Uri?>

  override fun onCreate(savedInstanceState: Bundle?) {
    // Sistem çubukları programın koyu zemininde, açık simgelerle (DEVIR §0.21).
    val zemin = Color.parseColor("#14110D")
    enableEdgeToEdge(SystemBarStyle.dark(zemin), SystemBarStyle.dark(zemin))
    super.onCreate(savedInstanceState)
    window.decorView.setBackgroundColor(zemin)
    // Sayfa saat/pil çubuğunun, alttaki gezinme çubuğunun ve ekran klavyesinin altına girmesin: o kadar boşluk bırakılır.
    // Klavye açılınca sayfa küçülür; yazılan satır klavyenin arkasında kalmaz.
    val kok = findViewById<View>(android.R.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(kok) { v, ic ->
      val b = ic.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
      v.setPadding(b.left, b.top, b.right, b.bottom)
      WindowInsetsCompat.CONSUMED
    }

    yedekKopru = DunyaYedek(this) { ilkUri ->
      runOnUiThread { klasorSecici.launch(ilkUri) }
    }
    klasorSecici = registerForActivityResult(ActivityResultContracts.OpenDocumentTree()) { uri ->
      val olay = yedekKopru.secimSonucu(uri)
      val wv = webGorunumu ?: return@registerForActivityResult
      val js = "window.dispatchEvent(new CustomEvent('dunya-yedek-secildi',{detail:${olay}}));"
      runOnUiThread { wv.evaluateJavascript(js, null) }
    }
  }

  // Drive'dan inen yeni sürümün kurulumu (K47) ve SAF günlük yedek köprüsü (Tablet 2. aşama).
  override fun onWebViewCreate(webView: WebView) {
    webGorunumu = webView
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      webView.isAutoHandwritingEnabled = true
    }
    webView.addJavascriptInterface(Guncelleme(this), "DunyaGuncelleme")
    webView.addJavascriptInterface(yedekKopru, "DunyaYedek")
  }
}

/**
 * Yalnız kabuğun indirip parmak izini denetlediği dosyayı (`guncelleme.rs`, önbellekte `guncelleme/Dunya-Atlasi-tablet.apk`)
 * Android'in kurulum sorusuna verir; sayfa başka dosya adı veremez. Android de paketin aynı anahtarla imzalandığını denetler.
 * Dönen değer: "tamam" (soru açıldı), "izin" (önce bu uygulamaya yükleme izni verilmeli; ayar sayfası açıldı), "yok".
 */
class Guncelleme(private val etkinlik: Activity) {
  @JavascriptInterface
  fun kur(): String {
    val dosya = File(etkinlik.cacheDir, "guncelleme/Dunya-Atlasi-tablet.apk")
    if (!dosya.isFile) return "yok"
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !etkinlik.packageManager.canRequestPackageInstalls()) {
      val ayar = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + etkinlik.packageName))
      etkinlik.runOnUiThread { etkinlik.startActivity(ayar) }
      return "izin"
    }
    val adres = FileProvider.getUriForFile(etkinlik, etkinlik.packageName + ".fileprovider", dosya)
    val niyet = Intent(Intent.ACTION_VIEW)
      .setDataAndType(adres, "application/vnd.android.package-archive")
      .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
    etkinlik.runOnUiThread { etkinlik.startActivity(niyet) }
    return "tamam"
  }
}

/**
 * Android SAF (Storage Access Framework) günlük yedek klasörü köprüsü.
 * Yalnız kullanıcının OpenDocumentTree ile seçtiği klasör ve onun "medya" alt klasörü içinde çalışır.
 * Büyük dosyalarda WebView bellek tepe noktasını düşük tutmak için parçalı okuma ve yazma sunar.
 */
class DunyaYedek(
  private val etkinlik: Activity,
  private val seciciAc: (Uri?) -> Unit,
) {
  private val tercihler get() = etkinlik.getSharedPreferences("dunya_yedek", Context.MODE_PRIVATE)
  private val sayac = AtomicInteger(0)
  private val okumalar = ConcurrentHashMap<Int, InputStream>()
  private val yazmalar = ConcurrentHashMap<Int, YazmaIsi>()

  private data class YazmaIsi(
    val alt: String,
    val ad: String,
    val gecici: File,
    val akis: FileOutputStream,
  )

  private companion object {
    const val ANAHTAR_URI = "tree_uri"
    const val ANAHTAR_AD = "klasor_adi"
    const val EN_COK_PARCA = 512 * 1024
    const val EN_COK_AD = 180
  }

  private fun okJson(extra: JSONObject.() -> Unit = {}): String =
    JSONObject().apply { put("ok", true); extra() }.toString()

  private fun hataJson(kod: String, mesaj: String): String =
    JSONObject().apply { put("ok", false); put("kod", kod); put("mesaj", mesaj) }.toString()

  private fun altGecerli(alt: String): Boolean = alt == "" || alt == "medya"

  private fun adGecerli(ad: String): Boolean {
    if (ad.isEmpty() || ad.length > EN_COK_AD) return false
    if (ad == "." || ad == ".." || ad.contains("..")) return false
    if (ad.endsWith('.') || ad.endsWith(' ') || ad.contains(".yaziliyor")) return false
    for (ch in ad) {
      if (ch < ' ' || ch == '/' || ch == '\\' || ch == ':' || ch == '*' || ch == '?' || ch == '"' || ch == '<' || ch == '>' || ch == '|') {
        return false
      }
    }
    return true
  }

  private fun okunabilirAd(treeUri: Uri): String {
    val treeId = try { DocumentsContract.getTreeDocumentId(treeUri) } catch (_: Exception) { null }
    if (!treeId.isNullOrBlank()) {
      val parcalar = treeId.split(':', limit = 2)
      val yol = if (parcalar.size == 2) parcalar[1] else parcalar[0]
      if (yol.isNotBlank()) {
        val bolumler = yol.split('/').filter { it.isNotBlank() }.map {
          when {
            it.equals("Documents", ignoreCase = true) -> "Belgeler"
            it.equals("Download", ignoreCase = true) || it.equals("Downloads", ignoreCase = true) -> "İndirilenler"
            else -> it
          }
        }
        if (bolumler.isNotEmpty()) return bolumler.joinToString(" › ")
      }
    }
    return kokAdiOku(treeUri) ?: "Seçili klasör"
  }

  private fun belgeAdiOku(docUri: Uri): String? {
    return try {
      etkinlik.contentResolver.query(
        docUri,
        arrayOf(DocumentsContract.Document.COLUMN_DISPLAY_NAME),
        null,
        null,
        null,
      )?.use { c ->
        if (c.moveToFirst()) c.getString(0) else null
      }
    } catch (_: Exception) {
      null
    }
  }

  private fun kokAdiOku(treeUri: Uri): String? {
    return try {
      val docId = DocumentsContract.getTreeDocumentId(treeUri)
      val docUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, docId)
      belgeAdiOku(docUri)
    } catch (_: Exception) {
      null
    }
  }

  private fun izinGecerliMi(treeUri: Uri): Boolean {
    val izinler = etkinlik.contentResolver.persistedUriPermissions
    val var_ = izinler.any { it.uri == treeUri && it.isReadPermission && it.isWritePermission }
    if (!var_) return false
    return kokAdiOku(treeUri) != null
  }

  private fun gecerliTreeUri(): Uri? {
    val ham = tercihler.getString(ANAHTAR_URI, null) ?: return null
    val uri = Uri.parse(ham)
    return if (izinGecerliMi(uri)) uri else null
  }

  private fun cocukBul(treeUri: Uri, ustDocId: String, hedefAd: String, klasorMu: Boolean?): Pair<String, Uri>? {
    val cocukUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, ustDocId)
    val sutunlar = arrayOf(
      DocumentsContract.Document.COLUMN_DOCUMENT_ID,
      DocumentsContract.Document.COLUMN_DISPLAY_NAME,
      DocumentsContract.Document.COLUMN_MIME_TYPE,
    )
    etkinlik.contentResolver.query(cocukUri, sutunlar, null, null, null)?.use { c ->
      while (c.moveToNext()) {
        val docId = c.getString(0) ?: continue
        val ad = c.getString(1) ?: continue
        val mime = c.getString(2) ?: ""
        val buKlasor = mime == DocumentsContract.Document.MIME_TYPE_DIR
        if (ad == hedefAd && (klasorMu == null || klasorMu == buKlasor)) {
          return docId to DocumentsContract.buildDocumentUriUsingTree(treeUri, docId)
        }
      }
    }
    return null
  }

  private fun hedefKlasorId(treeUri: Uri, alt: String, olustur: Boolean): String? {
    val kokId = DocumentsContract.getTreeDocumentId(treeUri)
    if (alt.isEmpty()) return kokId
    val mevcut = cocukBul(treeUri, kokId, alt, true)
    if (mevcut != null) return mevcut.first
    if (!olustur) return null
    val kokUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, kokId)
    val yeniUri = DocumentsContract.createDocument(
      etkinlik.contentResolver,
      kokUri,
      DocumentsContract.Document.MIME_TYPE_DIR,
      alt,
    ) ?: return null
    return DocumentsContract.getDocumentId(yeniUri)
  }

  private fun mimeTuru(ad: String): String = when {
    ad.endsWith(".zip", ignoreCase = true) -> "application/zip"
    ad.endsWith(".json", ignoreCase = true) -> "application/json"
    else -> "application/octet-stream"
  }

  private fun ioHataMesaji(e: Exception): String {
    val m = e.message ?: ""
    return if (m.contains("ENOSPC", ignoreCase = true) || m.contains("No space", ignoreCase = true)) {
      "Cihazda yeterli boş alan yok."
    } else {
      "Yedek klasörüne yazılamadı."
    }
  }

  /** Seçici kapandığında MainActivity tarafından çağrılır; JS CustomEvent detail JSON'u döner. */
  fun secimSonucu(uri: Uri?): String {
    if (uri == null) return JSONObject().apply { put("iptal", true) }.toString()
    return try {
      val bayraklar = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
      val eskiHam = tercihler.getString(ANAHTAR_URI, null)
      etkinlik.contentResolver.takePersistableUriPermission(uri, bayraklar)
      val ad = okunabilirAd(uri)
      tercihler.edit().putString(ANAHTAR_URI, uri.toString()).putString(ANAHTAR_AD, ad).apply()
      if (!eskiHam.isNullOrBlank() && eskiHam != uri.toString()) {
        runCatching { etkinlik.contentResolver.releasePersistableUriPermission(Uri.parse(eskiHam), bayraklar) }
      }
      JSONObject().apply {
        put("durum", "hazir")
        put("ad", ad)
      }.toString()
    } catch (e: Exception) {
      JSONObject().apply {
        put("hata", "Klasör izni alınamadı: ${e.message ?: "bilinmeyen hata"}")
      }.toString()
    }
  }

  @JavascriptInterface
  fun durum(): String {
    val ham = tercihler.getString(ANAHTAR_URI, null)
    val sonAd = tercihler.getString(ANAHTAR_AD, null)
    if (ham.isNullOrBlank()) {
      return JSONObject().apply { put("durum", "secilmedi") }.toString()
    }
    val uri = Uri.parse(ham)
    return if (izinGecerliMi(uri)) {
      val ad = okunabilirAd(uri)
      if (ad != sonAd) tercihler.edit().putString(ANAHTAR_AD, ad).apply()
      JSONObject().apply {
        put("durum", "hazir")
        put("ad", ad)
      }.toString()
    } else {
      JSONObject().apply {
        put("durum", "izin_yok")
        if (!sonAd.isNullOrBlank()) put("sonAd", sonAd)
      }.toString()
    }
  }

  @JavascriptInterface
  fun klasorSec(): String {
    val ilk = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Uri.parse("content://com.android.externalstorage.documents/document/primary%3ADocuments")
    } else {
      null
    }
    seciciAc(ilk)
    return "acildi"
  }

  @JavascriptInterface
  fun listele(alt: String): String {
    if (!altGecerli(alt)) return hataJson("GECERSIZ", "Geçersiz alt klasör.")
    val treeUri = gecerliTreeUri() ?: return hataJson("IZIN_YOK", "Yedek klasörüne erişim yok.")
    return try {
      val dirId = hedefKlasorId(treeUri, alt, false)
      val dizi = JSONArray()
      if (dirId != null) {
        val cocukUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, dirId)
        val sutunlar = arrayOf(
          DocumentsContract.Document.COLUMN_DOCUMENT_ID,
          DocumentsContract.Document.COLUMN_DISPLAY_NAME,
          DocumentsContract.Document.COLUMN_SIZE,
          DocumentsContract.Document.COLUMN_MIME_TYPE,
          DocumentsContract.Document.COLUMN_LAST_MODIFIED,
        )
        val esik = System.currentTimeMillis() - 86_400_000L
        val silinecekler = mutableListOf<Uri>()
        etkinlik.contentResolver.query(cocukUri, sutunlar, null, null, null)?.use { c ->
          while (c.moveToNext()) {
            val docId = c.getString(0) ?: continue
            val ad = c.getString(1) ?: continue
            val boy = if (c.isNull(2)) 0L else c.getLong(2)
            val mime = c.getString(3) ?: ""
            val degisim = if (c.isNull(4)) 0L else c.getLong(4)
            if (mime == DocumentsContract.Document.MIME_TYPE_DIR) continue
            if (ad.contains(".yaziliyor")) {
              if (degisim in 1 until esik) silinecekler.add(DocumentsContract.buildDocumentUriUsingTree(treeUri, docId))
              continue
            }
            dizi.put(JSONObject().apply { put("ad", ad); put("boy", boy) })
          }
        }
        for (artik in silinecekler) {
          runCatching { DocumentsContract.deleteDocument(etkinlik.contentResolver, artik) }
        }
      }
      okJson { put("dosyalar", dizi) }
    } catch (e: SecurityException) {
      hataJson("IZIN_YOK", "Yedek klasörüne erişim yok.")
    } catch (e: Exception) {
      hataJson("HATA", "Yedek klasörü listelenemedi.")
    }
  }

  @JavascriptInterface
  fun okuBasla(alt: String, ad: String): String {
    if (!altGecerli(alt) || !adGecerli(ad)) return hataJson("GECERSIZ", "Geçersiz dosya adı.")
    val treeUri = gecerliTreeUri() ?: return hataJson("IZIN_YOK", "Yedek klasörüne erişim yok.")
    return try {
      val dirId = hedefKlasorId(treeUri, alt, false) ?: return hataJson("YOK", "Dosya bulunamadı.")
      val bulunan = cocukBul(treeUri, dirId, ad, false) ?: return hataJson("YOK", "Dosya bulunamadı.")
      val akis = etkinlik.contentResolver.openInputStream(bulunan.second)
        ?: return hataJson("HATA", "Dosya açılamadı.")
      val islem = sayac.incrementAndGet()
      okumalar[islem] = akis
      okJson { put("islem", islem) }
    } catch (e: SecurityException) {
      hataJson("IZIN_YOK", "Yedek klasörüne erişim yok.")
    } catch (e: Exception) {
      hataJson("HATA", "Yedek dosyası okunamadı.")
    }
  }

  @JavascriptInterface
  fun okuParca(islem: Int, uzunluk: Int): String {
    val akis = okumalar[islem] ?: return hataJson("HATA", "Okuma işlemi bulunamadı.")
    val sinir = uzunluk.coerceIn(1024, EN_COK_PARCA)
    return try {
      val tampon = ByteArray(sinir)
      val n = akis.read(tampon)
      if (n <= 0) {
        okumalar.remove(islem)?.close()
        okJson { put("veri", ""); put("bitti", true) }
      } else {
        val veri = Base64.encodeToString(tampon, 0, n, Base64.NO_WRAP)
        okJson { put("veri", veri); put("bitti", false) }
      }
    } catch (e: Exception) {
      okumalar.remove(islem)?.runCatching { close() }
      hataJson("HATA", "Yedek dosyası okunamadı.")
    }
  }

  @JavascriptInterface
  fun okuBitir(islem: Int): String {
    okumalar.remove(islem)?.runCatching { close() }
    return okJson()
  }

  @JavascriptInterface
  fun yazBasla(alt: String, ad: String): String {
    if (!altGecerli(alt) || !adGecerli(ad)) return hataJson("GECERSIZ", "Geçersiz dosya adı.")
    if (gecerliTreeUri() == null) return hataJson("IZIN_YOK", "Yedek klasörüne erişim yok.")
    return try {
      val kok = File(etkinlik.cacheDir, "yedek-gecici").apply { mkdirs() }
      val gecici = File(kok, "${UUID.randomUUID()}.yaziliyor")
      val akis = FileOutputStream(gecici)
      val islem = sayac.incrementAndGet()
      yazmalar[islem] = YazmaIsi(alt, ad, gecici, akis)
      okJson { put("islem", islem) }
    } catch (e: IOException) {
      hataJson("HATA", ioHataMesaji(e))
    } catch (e: Exception) {
      hataJson("HATA", "Yedek dosyası başlatılamadı.")
    }
  }

  @JavascriptInterface
  fun yazParca(islem: Int, veriB64: String): String {
    val is_ = yazmalar[islem] ?: return hataJson("HATA", "Yazma işlemi bulunamadı.")
    return try {
      if (veriB64.isNotEmpty()) {
        val bayt = Base64.decode(veriB64, Base64.DEFAULT)
        is_.akis.write(bayt)
      }
      okJson()
    } catch (e: IOException) {
      yazIptal(islem)
      hataJson("HATA", ioHataMesaji(e))
    } catch (e: Exception) {
      yazIptal(islem)
      hataJson("HATA", "Yedek dosyasına yazılamadı.")
    }
  }

  private fun dosyadanUriyeKopyala(kaynak: File, hedefUri: Uri): Boolean {
    val pfd = etkinlik.contentResolver.openFileDescriptor(hedefUri, "wt") ?: return false
    pfd.use {
      FileOutputStream(it.fileDescriptor).use { cikis ->
        FileInputStream(kaynak).use { giris ->
          val tampon = ByteArray(64 * 1024)
          while (true) {
            val n = giris.read(tampon)
            if (n <= 0) break
            cikis.write(tampon, 0, n)
          }
        }
        cikis.flush()
        it.fileDescriptor.sync()
      }
    }
    return true
  }

  @JavascriptInterface
  fun yazBitir(islem: Int): String {
    val is_ = yazmalar.remove(islem) ?: return hataJson("HATA", "Yazma işlemi bulunamadı.")
    var safGeciciUri: Uri? = null
    try {
      is_.akis.flush()
      is_.akis.fd.sync()
      is_.akis.close()
      val treeUri = gecerliTreeUri() ?: return hataJson("IZIN_YOK", "Yedek klasörüne erişim yok.")
      val dirId = hedefKlasorId(treeUri, is_.alt, true)
        ?: return hataJson("HATA", "Hedef klasör oluşturulamadı.")
      val dirUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, dirId)
      val geciciAd = "${is_.ad}.yaziliyor"

      // Önceki yarım kalmış .yaziliyor varsa temizle.
      cocukBul(treeUri, dirId, geciciAd, false)?.let {
        runCatching { DocumentsContract.deleteDocument(etkinlik.contentResolver, it.second) }
      }

      // Atomik yazma: önce <ad>.yaziliyor belgesine (application/octet-stream ile, uzantı eklenmemesi için) yaz+sync,
      // sonra eski <ad>'ı silip renameDocument ile yerine koy.
      val geciciDocUri = DocumentsContract.createDocument(
        etkinlik.contentResolver,
        dirUri,
        "application/octet-stream",
        geciciAd,
      )?.let { uri ->
        val gercekAd = belgeAdiOku(uri)
        if (gercekAd != null && gercekAd.endsWith(".yaziliyor")) {
          uri
        } else {
          runCatching { DocumentsContract.deleteDocument(etkinlik.contentResolver, uri) }
          null
        }
      }
      if (geciciDocUri != null) {
        safGeciciUri = geciciDocUri
        if (!dosyadanUriyeKopyala(is_.gecici, geciciDocUri)) {
          return hataJson("HATA", "Yedek dosyasına yazılamadı.")
        }
        val mevcut = cocukBul(treeUri, dirId, is_.ad, false)
        if (mevcut != null) {
          DocumentsContract.deleteDocument(etkinlik.contentResolver, mevcut.second)
        }
        // Eski <ad> silindikten sonra geçici belge artık tek sağlam kopyadır; ancak hedef başarıyla yazılınca silinir.
        safGeciciUri = null
        val yeniden = try {
          DocumentsContract.renameDocument(etkinlik.contentResolver, geciciDocUri, is_.ad)
        } catch (_: Exception) {
          null
        }
        if (yeniden != null) {
          return okJson()
        }
        // Sağlayıcı renameDocument desteklemiyorsa veya hata verirse doğrudan <ad> belgesine yazma yedek yoluna düş.
        val yedekHedef = cocukBul(treeUri, dirId, is_.ad, false)?.second ?: DocumentsContract.createDocument(
          etkinlik.contentResolver,
          dirUri,
          mimeTuru(is_.ad),
          is_.ad,
        ) ?: return hataJson("HATA", "Yedek dosyası oluşturulamadı.")
        if (!dosyadanUriyeKopyala(is_.gecici, yedekHedef)) {
          return hataJson("HATA", "Yedek dosyasına yazılamadı.")
        }
        runCatching { DocumentsContract.deleteDocument(etkinlik.contentResolver, geciciDocUri) }
        return okJson()
      }

      val hedefUri = cocukBul(treeUri, dirId, is_.ad, false)?.second ?: DocumentsContract.createDocument(
        etkinlik.contentResolver,
        dirUri,
        mimeTuru(is_.ad),
        is_.ad,
      ) ?: return hataJson("HATA", "Yedek dosyası oluşturulamadı.")
      if (!dosyadanUriyeKopyala(is_.gecici, hedefUri)) {
        return hataJson("HATA", "Yedek dosyasına yazılamadı.")
      }
      return okJson()
    } catch (e: SecurityException) {
      return hataJson("IZIN_YOK", "Yedek klasörüne erişim yok.")
    } catch (e: IOException) {
      return hataJson("HATA", ioHataMesaji(e))
    } catch (e: Exception) {
      return hataJson("HATA", "Yedek dosyası tamamlanamadı.")
    } finally {
      safGeciciUri?.let { runCatching { DocumentsContract.deleteDocument(etkinlik.contentResolver, it) } }
      is_.akis.runCatching { close() }
      is_.gecici.runCatching { delete() }
    }
  }

  @JavascriptInterface
  fun yazIptal(islem: Int): String {
    val is_ = yazmalar.remove(islem)
    if (is_ != null) {
      is_.akis.runCatching { close() }
      is_.gecici.runCatching { delete() }
    }
    return okJson()
  }

  @JavascriptInterface
  fun sil(alt: String, ad: String): String {
    if (!altGecerli(alt) || !adGecerli(ad)) return hataJson("GECERSIZ", "Geçersiz dosya adı.")
    val treeUri = gecerliTreeUri() ?: return hataJson("IZIN_YOK", "Yedek klasörüne erişim yok.")
    return try {
      val dirId = hedefKlasorId(treeUri, alt, false) ?: return okJson()
      val bulunan = cocukBul(treeUri, dirId, ad, false) ?: return okJson()
      DocumentsContract.deleteDocument(etkinlik.contentResolver, bulunan.second)
      okJson()
    } catch (e: SecurityException) {
      hataJson("IZIN_YOK", "Yedek klasörüne erişim yok.")
    } catch (e: Exception) {
      hataJson("HATA", "Yedek dosyası silinemedi.")
    }
  }
}
