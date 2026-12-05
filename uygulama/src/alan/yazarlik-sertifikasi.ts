// Yazarlık sertifikası (K46, §10.11): kanıt dosyasının okunur özeti, A4 tek sayfa PDF. Zincirin son halkası ve
// bugünkü metnin özeti yazılır; doğrulamanın nasıl yapılacağı ve kanıtın sınırı da.
import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { kanitOzeti, ozetGruplari, type KanitDosyasi } from './yazarlik-kaniti';
import type { YaziTipleri } from './pdf';

const MM = 72 / 25.4, GEN = 210 * MM, YUK = 297 * MM, YAN = 22 * MM;
const KOYU = rgb(0.12, 0.12, 0.12), SOLUK = rgb(0.4, 0.4, 0.4), ALTIN = rgb(0.62, 0.48, 0.18);
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const tarih = (t: number) => { const d = new Date(t); return `${d.getDate()} ${AYLAR[d.getMonth()]} ${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const sayi = (n: number) => n.toLocaleString('tr-TR');

function satirlar(metin: string, yt: PDFFont, boy: number, gen: number): string[] {
  const l: string[] = [];
  let s = '';
  for (const k of metin.split(/\s+/).filter(Boolean)) {
    const d = s ? `${s} ${k}` : k;
    if (s && yt.widthOfTextAtSize(d, boy) > gen) { l.push(s); s = k; } else s = d;
  }
  if (s) l.push(s);
  return l;
}

export async function yazarlikSertifikasi(d: KanitDosyasi, yt: Pick<YaziTipleri, 'duz' | 'kalin' | 'egik'>): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const [duz, kalin, egik] = await Promise.all([yt.duz, yt.kalin, yt.egik].map((x) => pdf.embedFont(x, { subset: true })));
  pdf.setTitle(`${d.eser.ad}: yazarlık kanıtı`); pdf.setLanguage('tr-TR'); pdf.setCreator('Dünya Atlası'); pdf.setProducer('Dünya Atlası');
  if (d.yazar) pdf.setAuthor(d.yazar);
  const s: PDFPage = pdf.addPage([GEN, YUK]);
  const o = kanitOzeti(d);
  const ortala = (m: string, f: PDFFont, b: number, y: number, c = KOYU) => s.drawText(m, { x: (GEN - f.widthOfTextAtSize(m, b)) / 2, y, size: b, font: f, color: c });
  let y = YUK - 30 * MM;
  s.drawRectangle({ x: 12 * MM, y: 12 * MM, width: GEN - 24 * MM, height: YUK - 24 * MM, borderColor: ALTIN, borderWidth: 0.8 });
  ortala('YAZARLIK KANITI', kalin, 11, y, ALTIN); y -= 14 * MM;
  for (const st of satirlar(d.eser.ad, kalin, 22, GEN - 2 * YAN)) { ortala(st, kalin, 22, y); y -= 28; }
  if (d.yazar) { ortala(d.yazar, egik, 13, y); y -= 10 * MM; } else y -= 4 * MM;

  const satir = (ad: string, deger: string) => {
    s.drawText(ad, { x: YAN, y, size: 10, font: duz, color: SOLUK });
    s.drawText(deger, { x: YAN + 52 * MM, y, size: 10, font: duz, color: KOYU });
    y -= 6.5 * MM;
  };
  satir('İlk kayıt', o.ilk ? tarih(o.ilk) : '—');
  satir('Son kayıt', o.son ? tarih(o.son) : '—');
  satir('Kayıt sayısı', `${sayi(o.kayit)} (${sayi(o.yazma)} tanesi yazarken)`);
  satir('Yazılan gün', sayi(o.gun));
  satir('Sahne', sayi(o.sahne));
  satir('Cihaz', sayi(o.cihaz));
  satir('Bugünkü metin', `${sayi(d.bugun.kelime)} kelime`);
  satir('Kanıtın oluşturulması', tarih(Date.parse(d.olusturma)));
  y -= 3 * MM;

  const ozet = (ad: string, h: string) => {
    s.drawText(ad, { x: YAN, y, size: 10, font: kalin, color: KOYU }); y -= 5.5 * MM;
    s.drawText(ozetGruplari(h.slice(0, 32)), { x: YAN, y, size: 10, font: duz, color: KOYU }); y -= 5 * MM;
    s.drawText(ozetGruplari(h.slice(32)), { x: YAN, y, size: 10, font: duz, color: KOYU }); y -= 8 * MM;
  };
  ozet('Zincirin son halkası', d.son);
  ozet('Bugünkü metnin özeti', d.bugun.metin);

  if (o.aylar.length) {
    s.drawText('Aylara göre', { x: YAN, y, size: 10, font: kalin, color: KOYU }); y -= 6 * MM;
    const goster = o.aylar.length > 14 ? [...o.aylar.slice(0, 6), null, ...o.aylar.slice(-7)] : o.aylar;
    for (const a of goster) {
      if (!a) { s.drawText('…', { x: YAN, y, size: 9, font: duz, color: SOLUK }); y -= 4.8 * MM; continue; }
      const [yil, ay] = a.ay.split('-').map(Number);
      s.drawText(`${AYLAR[ay - 1]} ${yil}`, { x: YAN, y, size: 9, font: duz, color: KOYU });
      s.drawText(`${sayi(a.kayit)} kayıt · ${sayi(a.gun)} gün`, { x: YAN + 52 * MM, y, size: 9, font: duz, color: KOYU });
      y -= 4.8 * MM;
    }
  }

  const aciklama = 'Eserin sahne metinlerinin her kaydı, zamanı ve o andaki metnin SHA-256 özetiyle bir zincirin halkasıdır; her halka bir öncekinin özetini taşır, bu yüzden araya kayıt sokulamaz, sıra ve zaman sonradan değiştirilemez. Kanıt dosyası metni içermez. Doğrulamak için Dünya Atlası’nda Araçlar › Yazarlık kanıtı › “Kanıtı doğrula”ya kanıt dosyasını verin: zincir ve her kayıt, eserin kendi kayıt geçmişiyle karşılaştırılır. Bu belge programın kendi kaydıdır; noter onayı ya da resmî zaman damgası yerine geçmez.';
  let ay = 30 * MM;
  const l = satirlar(aciklama, egik, 8.5, GEN - 2 * YAN);
  ay += (l.length - 1) * 12;
  for (const st of l) { s.drawText(st, { x: YAN, y: ay, size: 8.5, font: egik, color: SOLUK }); ay -= 12; }
  return pdf.save();
}
