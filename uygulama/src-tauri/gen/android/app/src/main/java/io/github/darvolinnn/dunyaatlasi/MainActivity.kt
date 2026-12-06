package io.github.darvolinnn.dunyaatlasi

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.content.FileProvider
import java.io.File
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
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
  }

  // Drive'dan inen yeni sürümün kurulumu (K47): sayfa "Güncelle"ye dokununca `DunyaGuncelleme.kur()` çağrılır.
  override fun onWebViewCreate(webView: WebView) {
    webView.addJavascriptInterface(Guncelleme(this), "DunyaGuncelleme")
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
