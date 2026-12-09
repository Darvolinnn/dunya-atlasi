// K46: Alhora'dan alınan özellikler. Örnek adlar ve metinler uydurmadır.
// RESIM=<klasör> verilirse ekran resimleri o klasöre yazılır (taslak onayı için; depoya konmaz).
import { test, expect, type Page } from '@playwright/test';
import { editor, kaydedildi, sahneAc } from './yardimci';

const RESIM = process.env.RESIM;
const resim = async (p: Page, ad: string) => { if (RESIM) await p.screenshot({ path: `${RESIM}/${ad}.png` }); };
// CI'da sayfanın hataları ve uyarıları günlüğe yazılır; yalnız orada görülen hatalar izlenebilsin.
if (process.env.CI) test.beforeEach(({ page }) => {
  page.on('pageerror', (e) => console.log('SAYFA HATASI', e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('KONSOL', m.type(), m.text()); });
});

test('kıvrık tırnak, yapıştırma temizliği, süreli yazma ve ortam sesi', async ({ page: p }) => {
  await p.setViewportSize({ width: 1280, height: 800 });
  await sahneAc(p, 'Liman');
  await editor(p).click();
  await p.keyboard.type('Kapıda durdu. "Gel," dedi.');
  await expect(editor(p)).toContainText('Kapıda durdu. “Gel,” dedi.');
  // Çevirmenin hemen ardından Geri silme düz tırnağı getirir.
  await p.keyboard.press('Enter');
  await p.keyboard.type('"');
  await p.keyboard.press('Backspace');
  await p.keyboard.type('x');
  await expect(editor(p)).toContainText('"x');

  await p.locator('summary[aria-label="Görünüm"]').click();
  await expect(p.getByRole('button', { name: /Kıvrık tırnak/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(p.getByRole('button', { name: /Yapıştırılanı temizle/ })).toBeVisible();
  await expect(p.getByRole('button', { name: '25 dk' })).toBeVisible();
  await p.getByRole('button', { name: 'Yağmur' }).click();
  await expect(p.getByLabel('Ortam sesinin düzeyi')).toBeVisible();
  await resim(p, '1-gorunum-menusu');
  await p.getByRole('button', { name: '25 dk' }).click();
  await expect(p.getByRole('timer')).toContainText(/2[45]:\d\d/);
  await expect(p.locator('details.islem-menusu[open]')).toHaveCount(0);
  await p.waitForTimeout(400);
  await resim(p, '2-sureli-tur');
  await p.getByRole('timer').getByRole('button', { name: 'Durdur' }).click();
  await expect(p.getByRole('timer')).toHaveCount(0);

  // Kapatılınca düz tırnak kalır.
  await p.locator('summary[aria-label="Görünüm"]').click();
  await p.getByRole('button', { name: /Kıvrık tırnak/ }).click();
  await editor(p).click();
  await p.keyboard.press('Control+End');
  await p.keyboard.type(' "y"');
  await expect(editor(p)).toContainText('"y"');
});

test('bölümü buradan böl, önsöz yap', async ({ page: p }) => {
  await p.setViewportSize({ width: 1280, height: 800 });
  await sahneAc(p, 'Liman');
  await p.locator('.yaz-ust').getByRole('link', { name: 'Kuzey Yolu' }).click();
  await p.getByLabel('Yeni bölümün adı').fill('Kuzeye');
  await p.getByRole('button', { name: 'Bölüm ekle' }).click();
  const bolum = p.locator('.yapi-bolum', { hasText: 'Kuzeye' });
  for (const ad of ['Kapı', 'Avlu', 'Kule']) {
    await bolum.getByPlaceholder('Yeni sahnenin adı').fill(ad);
    await bolum.getByRole('button', { name: 'Sahne ekle' }).click();
    await expect(bolum.getByRole('link', { name: ad })).toBeVisible();
  }
  await bolum.getByRole('link', { name: 'Avlu' }).click();
  await p.getByRole('link', { name: 'Yazma ekranında aç' }).click();
  await expect(editor(p)).toBeVisible();
  await p.locator('summary[aria-label="Sahne işlemleri"]').click();
  await p.getByRole('button', { name: 'Bölümü buradan böl…' }).click();
  await p.getByLabel('Yeni bölümün adı').fill('Kalede');
  await p.waitForTimeout(400);
  await resim(p, '3-bolum-bol');
  await p.getByRole('button', { name: 'Bölümü böl' }).click();
  await expect(p.locator('.yaz-ust')).toContainText('2. bölüm: Kalede');
  await p.waitForTimeout(400);
  await resim(p, '4-bolum-bolundu');

  await p.locator('.yaz-ust').getByRole('link', { name: 'Kuzey Yolu' }).click();
  const bolumler = p.locator('.yapi-bolum > div.satir');
  await expect(bolumler.nth(1)).toContainText('2. bölüm: Kalede');
  await expect(p.locator('.yapi-bolum').nth(1).getByRole('link', { name: 'Avlu' })).toBeVisible();
  await expect(p.locator('.yapi-bolum').nth(0).getByRole('link', { name: 'Avlu' })).toHaveCount(0);
  await bolumler.nth(1).getByRole('link', { name: 'Kalede' }).click();
  await p.getByRole('link', { name: 'Yazma ekranında aç' }).click();
  await p.locator('summary[aria-label="Bölüm işlemleri"]').click();
  await p.getByRole('button', { name: 'Ön söz yap' }).click();
  await expect(p.locator('.yaz-ust')).toContainText('Ön söz');
  await p.locator('.yaz-ust').getByRole('link', { name: 'Kuzey Yolu' }).click();
  await expect(bolumler.nth(0)).toContainText('Ön söz: Kalede');
  await expect(bolumler.nth(1)).toContainText('1. bölüm: Kuzeye');
  await p.locator('.toast, [role="status"]').getByRole('button', { name: /Kapat|×/ }).first().click().catch(() => {});
  await bolumler.nth(1).scrollIntoViewIfNeeded();
  await p.mouse.wheel(0, 200);
  await p.waitForTimeout(400);
  await resim(p, '5-onsoz');
});

test('dipnot ekleme, düzenleme, kaldırma', async ({ page: p }) => {
  await p.setViewportSize({ width: 1280, height: 800 });
  await sahneAc(p, 'Liman');
  await editor(p).click();
  await p.keyboard.type('Gemi Tuzlu Koy limanına yanaştı');
  await p.getByRole('button', { name: 'Dipnot', exact: true }).click();
  await expect(p.getByRole('form', { name: 'Dipnot' })).toContainText('“yanaştı”');
  await p.getByLabel('Dipnotun metni').fill('Kuzey kıyısındaki eski balıkçı limanı.');
  await p.waitForTimeout(300);
  await resim(p, '6-dipnot-formu');
  await p.getByRole('button', { name: 'Ekle' }).click();
  await expect(editor(p).locator('.dipnotlu')).toHaveText('yanaştı');
  await p.keyboard.type('. Rüzgâr dinmişti');
  await expect(editor(p).locator('.dipnotlu')).toHaveText('yanaştı');
  await editor(p).locator('.dipnotlu').click();
  await expect(p.getByLabel('Dipnot', { exact: true })).toContainText('Dipnot 1: Kuzey kıyısındaki eski balıkçı limanı.');
  await p.waitForTimeout(300);
  await resim(p, '7-dipnot-seridi');
  await p.getByRole('button', { name: 'Dipnotu kaldır' }).click();
  await expect(editor(p).locator('.dipnotlu')).toHaveCount(0);
  await expect(editor(p)).toContainText('Gemi Tuzlu Koy limanına yanaştı. Rüzgâr dinmişti');

  // Kitap görünümünde notların yeri seçilir.
  const evren = /#\/e\/([^/]+)/.exec(p.url())![1];
  await p.goto(`/#/e/${evren}/yedek`);
  const kg = p.locator('.kitap-gorunumu');
  await expect(kg).toContainText('Kitap görünümü');
  if (!(await kg.evaluate((d) => (d as HTMLDetailsElement).open))) await kg.locator('summary').click();
  await expect(kg.getByRole('button', { name: /sayfanın altında/ })).toHaveAttribute('aria-pressed', 'true');
  await kg.getByRole('button', { name: /kitabın sonunda/ }).click();
  await expect(kg.getByRole('button', { name: /kitabın sonunda/ })).toHaveAttribute('aria-pressed', 'true');
  await kg.getByText('Notlar', { exact: true }).scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  await resim(p, '8-notlarin-yeri');
});

test('bölüm başlığının yeri ve bölümden önce görsel', async ({ page: p }) => {
  await p.setViewportSize({ width: 1280, height: 800 });
  await sahneAc(p, 'Liman');
  await p.locator('.yaz-ust').getByRole('link', { name: 'Kuzey Yolu' }).click();
  await p.getByLabel('Yeni bölümün adı').fill('Tuzlu Koy');
  await p.getByRole('button', { name: 'Bölüm ekle' }).click();
  const bolum = p.locator('.yapi-bolum', { hasText: 'Tuzlu Koy' });
  await bolum.getByPlaceholder('Yeni sahnenin adı').fill('Rıhtım');
  await bolum.getByRole('button', { name: 'Sahne ekle' }).click();
  await bolum.getByRole('link', { name: 'Rıhtım' }).click();
  await p.getByRole('link', { name: 'Yazma ekranında aç' }).click();
  await editor(p).click();
  await p.keyboard.type('Gemi sabaha karşı limana yanaştı; rıhtımda kimse yoktu.');
  await expect(p.locator('.kayit-durumu-yazi.kayitli')).toBeVisible({ timeout: 10000 });
  const evren = /#\/e\/([^/]+)/.exec(p.url())![1];
  await p.goto(`/#/e/${evren}/yedek`);
  const kg = p.locator('.kitap-gorunumu');
  await expect(kg).toContainText('Bölüm başlığının yeri');
  await kg.getByRole('button', { name: /üçte biri aşağıda/ }).click();
  await expect(kg.locator('.kitap-sayfa')).toHaveClass(/baslik-asagi/);
  const satir = kg.locator('.bolum-gorsel-satiri', { hasText: 'Tuzlu Koy' });
  await expect(satir).toBeVisible();
  // Dosyadan: gizli dosya seçicisine küçük bir görsel verilir (uydurma, tek renk).
  const [secici] = await Promise.all([p.waitForEvent('filechooser'), satir.getByRole('button', { name: 'Dosyadan' }).click()]);
  await secici.setFiles({ name: 'koy.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAB4AAAAtCAIAAAA2vEz2AAAAMElEQVR4nO3MMQEAMAgAoLlwJjGJyc3g4QcBiKx+N/7Rq1ar1Wq1Wq1Wq9VqtXpnAJ1NAYab1X6iAAAAAElFTkSuQmCC', 'base64') });
  await expect(satir.getByRole('button', { name: 'Kaldır' })).toBeVisible();
  await kg.getByText('Bölüm başlığının yeri').scrollIntoViewIfNeeded();
  await p.waitForTimeout(400);
  await resim(p, '10-bolum-acilisi');
});

async function ornekEvren(p: Page): Promise<string> {
  await p.goto('/');
  await p.getByRole('button', { name: 'Örnek evreni aç' }).click();
  await expect(p.getByRole('heading', { name: 'Unutulanlar' })).toBeVisible({ timeout: 40_000 });
  for (const ad of ['Bir daha gösterme', 'Gizle']) { const d = p.getByRole('button', { name: ad }); if (await d.count()) await d.first().click(); }
  return /#\/e\/([^/]+)/.exec(p.url())![1];
}

test('gerilim, sahne amacı, mantar pano ve bölüm nabzı', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1400, height: 900 });
  const ev = await ornekEvren(p);
  await p.goto(`/#/e/${ev}/orgu`);
  await p.getByLabel('Eser ya da seri').selectOption({ label: 'Unutulanlar' });
  const tablo = p.locator('.orgu-tablosu');
  await expect(tablo.locator('tr.gerilim-satiri .gerilim-sayi')).toHaveText(['4', '5', '6', '9']);
  await expect(tablo.locator('tr', { hasText: 'Amaç' })).toContainText('Lale ilk kez yasayı çiğner.');
  await tablo.getByRole('button', { name: 'Kaçakçılar' }).click();
  const secili = p.locator('.orgu-secili');
  await expect(secili.getByRole('button', { name: '6', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await secili.getByRole('button', { name: '8', exact: true }).click();
  await expect(tablo.locator('tr.gerilim-satiri .gerilim-sayi')).toHaveText(['4', '5', '8', '9']);
  await resim(p, '12-gerilim-masa');

  await p.getByRole('button', { name: 'Sahne amaçları' }).click();
  const satir = p.locator('.amac-satiri', { hasText: 'Başkâtip' });
  await satir.getByRole('textbox').fill('Orhun\'u ve Divan\'ın sınırını tanıtır.');
  await satir.getByRole('textbox').press('Enter');
  await expect(p.locator('.amac-satiri', { hasText: 'Başkâtip' }).getByRole('textbox')).toHaveValue('Orhun\'u ve Divan\'ın sınırını tanıtır.');
  await resim(p, '13-sahne-amaclari');

  await p.getByRole('button', { name: 'Mantar pano' }).click();
  const kartlar = p.locator('.pano-karti');
  await expect(kartlar).toHaveCount(2);
  await expect(kartlar.first()).toContainText('Vergi Günü');
  await expect(kartlar.first().getByRole('textbox')).toHaveValue('Kayıp kaydı ve Divan\'ın sınırını ortaya koyar.');
  await expect(p.locator('.nabiz-cubuk')).toHaveCount(2);
  await kartlar.nth(1).getByLabel(/çalışma durumu/).selectOption({ label: 'Düzenleniyor' });
  await resim(p, '14-mantar-pano');
  await kartlar.nth(1).getByRole('button', { name: /öne al/ }).click();
  await expect(kartlar.first()).toContainText('Şişe');
  await expect(kartlar.first().getByLabel(/çalışma durumu/)).toHaveValue('duzenleniyor');
  await kartlar.nth(1).getByRole('button', { name: /öne al/ }).click();
  await expect(kartlar.first()).toContainText('Vergi Günü');
});

test('plan belgesi şablondan açılır', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1280, height: 800 });
  const ev = await ornekEvren(p);
  await p.goto(`/#/e/${ev}/kayitlar`);
  await p.getByLabel('Türe göre süz').selectOption({ label: 'Not' });
  await expect(p.getByRole('group', { name: 'Plan belgesi aç' })).toBeVisible();
  await resim(p, '15-plan-belgeleri');
  await p.getByRole('button', { name: '+ Karakter profili' }).click();
  await expect(p).toHaveURL(/\/k\/./);
  await expect(p.getByRole('heading', { name: 'Görünüşü' })).toBeVisible();
  await expect(p.getByRole('heading', { name: 'Hikâye boyunca değişimi' })).toBeVisible();
  await resim(p, '16-plan-belgesi');
});

test('başlık ve alıntı sayfa yeniden açılınca korunur', async ({ page: p }) => {
  await sahneAc(p);
  await editor(p).click();
  await p.keyboard.type('Liman');
  await p.getByRole('button', { name: 'Başlık', exact: true }).click();
  await p.keyboard.press('End'); await p.keyboard.press('Enter'); await p.keyboard.type('Rüzgâr döndü.');
  await p.getByRole('button', { name: 'Alıntı', exact: true }).click();
  await expect(p.locator('.kayit-durumu-yazi.kayitli')).toBeVisible({ timeout: 15_000 });
  await p.waitForTimeout(1500);
  await p.reload();
  await expect(editor(p).locator('h2')).toHaveText('Liman');
  await expect(editor(p).locator('blockquote')).toContainText('Rüzgâr döndü.');
});

test('metin ölçümleri, bulgu inceleme ve yazım kararları', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1400, height: 900 });
  const ev = await ornekEvren(p);
  await p.goto(`/#/e/${ev}/araclar`);
  await p.getByRole('link', { name: 'Metin denetimi' }).click();
  await p.getByRole('button', { name: 'Denetle', exact: true }).click();
  const olcum = p.locator('details.olcumler');
  await expect(olcum.locator('.olcum-kutusu', { hasText: 'Okunabilirlik' })).toBeVisible();
  await expect(olcum.locator('.olcum-tablosu tbody tr')).toHaveCount(4);
  await resim(p, '17-olcumler');

  // Yazım kararı: kaçınılan yazılış bulgu olur.
  await p.locator('summary', { hasText: 'Yazım kararlarınız' }).click();
  await p.getByLabel('Doğru yazılış').fill('şişelik');
  await p.getByLabel('Kaçınılan yazılışlar').fill('şişe odası');
  await p.getByLabel('Kararın notu').fill('Arşivde böyle anılır.');
  await p.getByRole('button', { name: 'Ekle', exact: true }).first().click();
  await expect(p.locator('.karar-listesi')).toContainText('şişelik');
  await p.getByRole('button', { name: 'Denetle', exact: true }).click();
  await p.locator('summary', { hasText: /^Yazım kararları ·/ }).click();
  await expect(p.locator('.denetim-bulgusu', { hasText: 'Yazım kararınız: “şişelik”' })).toHaveCount(1);

  // İnceleme: böyle kalsın, sonra bak, not.
  await p.locator('summary', { hasText: 'Yakın tekrar' }).click();
  await p.locator('summary', { hasText: 'Tekdüze ritim' }).click();
  const ilk = p.locator('.denetim-bulgusu:visible').first();
  const metin = await ilk.locator('mark').textContent();
  await ilk.getByRole('button', { name: 'Böyle kalsın' }).click();
  await expect(p.locator('.denetim-bulgusu mark', { hasText: metin! })).toHaveCount(0);
  await expect(p.locator('.inceleme-ilerleme')).toContainText(/1 \/ \d+ bulguya/);
  const ikinci = p.locator('.denetim-bulgusu:visible').first();
  await ikinci.getByRole('button', { name: 'Not ekle' }).click();
  await ikinci.getByLabel('Bulguya not').fill('İkinci taslakta bakılacak.');
  await ikinci.getByRole('button', { name: 'Kaydet' }).click();
  await p.getByRole('button', { name: /^Sonra bakılacaklar/ }).click();
  await expect(p.locator('.denetim-bulgusu:visible').first()).toContainText('Not: İkinci taslakta bakılacak.');
  await p.getByRole('button', { name: /^Hepsi/ }).click();
  await resim(p, '18-inceleme');
});

test('taslakla ölçüm karşılaştırması', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1400, height: 900 });
  const ev = await ornekEvren(p);
  await p.goto(`/#/e/${ev}/araclar`);
  await p.getByRole('link', { name: 'Metin denetimi' }).click();
  await p.getByRole('button', { name: 'Denetle', exact: true }).click();
  const kiyas = p.locator('.olcum-kiyasi');
  await kiyas.getByLabel('Yeni sürümün adı').fill('İlk taslak');
  await kiyas.getByRole('button', { name: 'Bugünkü hâli sakla' }).click();
  await expect(kiyas.locator('tbody tr').first()).toContainText('aynı');
  const sahne = p.locator('.olcum-tablosu').first().locator('tbody tr th a').first();
  await sahne.click();
  const ed = editor(p);
  const son = (await ed.locator('p').last().boundingBox())!;
  await p.mouse.click(son.x + son.width - 2, son.y + son.height - 8);
  await p.keyboard.press('Control+End');
  await p.keyboard.press('Enter');
  await p.keyboard.type('Rüzgâr döndü. Kimse konuşmadı. Liman sustu ve gece uzadı.');
  await expect(p.locator('.kayit-durumu-yazi.kayitli')).toBeVisible({ timeout: 10_000 });
  await p.goto(`/#/e/${ev}/araclar`);
  await p.getByRole('link', { name: 'Metin denetimi' }).click();
  await p.getByRole('button', { name: 'Denetle', exact: true }).click();
  const deger = await kiyas.locator('option', { hasText: 'İlk taslak' }).getAttribute('value');
  await kiyas.locator('select').selectOption(deger!);
  await expect(kiyas.locator('tbody tr', { hasText: 'Cümle' }).first()).toContainText(/\+\d/);
  await kiyas.scrollIntoViewIfNeeded();
  await resim(p, '19-taslak-kiyasi');
});

test('yazar adı ve çıktı öncesi denetim', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1400, height: 900 });
  const ev = await ornekEvren(p);
  await p.goto(`/#/e/${ev}/yedek`);
  const kg = p.locator('.kitap-gorunumu');
  await expect(kg).toContainText('Kitap görünümü');
  if (!(await kg.evaluate((d) => (d as HTMLDetailsElement).open))) await kg.locator('summary').click();
  const den = p.locator('.cikti-denetimi');
  await den.locator('summary').click();
  await expect(den.locator('li', { hasText: 'Yazar adı yok' })).toBeVisible();
  await kg.getByLabel('Yazar adı').fill('Ada Kaya');
  await kg.getByLabel('Yazar adı').press('Tab');
  await den.getByRole('button', { name: 'Yeniden denetle' }).click();
  await expect(den.locator('li', { hasText: 'Yazar adı: Ada Kaya' })).toBeVisible();
  await kg.locator('summary').click();
  await den.scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  await resim(p, '20-cikti-denetimi');
});

test('kenar olguları', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1400, height: 900 });
  const ev = await ornekEvren(p);
  await p.goto(`/#/e/${ev}/kayitlar`);
  await p.getByRole('link', { name: /^Lale Karakter/ }).first().click();
  const ko = p.locator('details.kenar-olgulari');
  await ko.locator('summary').click();
  await ko.getByLabel('Olgunun konusu').fill('göz');
  await ko.getByLabel('Doğrusu').fill('yeşil');
  await ko.getByLabel('Çelişen yazılışlar').fill('mavi, ela, kahverengi');
  await ko.getByRole('button', { name: 'Ekle' }).click();
  await expect(ko.locator('.olgu-listesi')).toContainText('göz: yeşil');
  await ko.scrollIntoViewIfNeeded();
  await resim(p, '21-kenar-olgulari-kayit');

  await p.goto(`/#/e/${ev}/metin-denetimi`);
  await p.getByRole('button', { name: 'Denetle', exact: true }).click();
  const sahne = p.locator('.olcum-tablosu tbody tr th a').first();
  await sahne.click();
  const ed = editor(p);
  const ilk = (await ed.locator('p').first().boundingBox())!;
  await p.mouse.click(ilk.x + 2, ilk.y + 8);
  await p.keyboard.press('Home');
  await p.keyboard.type('Lale’nin mavi gözleri lambanın ışığında parladı.');
  await p.keyboard.press('Enter');
  const kenar = p.locator('.sahne-olgulari');
  await expect(kenar.locator('.olgu-uyarisi')).toContainText('Kenar olgusu: Lale, göz: yeşil.', { timeout: 10_000 });
  await expect(kenar.locator('mark')).toHaveText('mavi');
  await p.waitForTimeout(300);
  await resim(p, '22-kenar-olgulari-yazarken');
});

test('artık yıl kuralı ve takvimde uyduların evreleri', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1400, height: 900 });
  const ev = await ornekEvren(p);
  await p.goto(`/#/e/${ev}/takvim`);
  await p.getByRole('tab', { name: 'Takvim ayarları' }).click();
  await p.getByLabel('Bazı yıllar bir gün uzun').check();
  await p.getByLabel('Artık günün eklendiği ay').selectOption({ label: 'Şubat' });
  await expect(p.getByText('Bir yıl 365 gün; artık yılda 366 gün.')).toBeVisible();
  await p.getByRole('heading', { name: 'Artık yıl' }).scrollIntoViewIfNeeded();
  await resim(p, '23-artik-yil');
  await p.getByRole('button', { name: 'Kaydet' }).first().click();
  const degistir = p.getByRole('button', { name: 'Değiştir' }), tamam = p.getByRole('status').filter({ hasText: /^Kaydedildi\.$/ });
  await expect(degistir.or(tamam).first()).toBeVisible();
  if (await degistir.count()) { await resim(p, '23b-artik-yil-etkisi'); await degistir.click(); }
  await expect(tamam.first()).toBeVisible();

  await p.goto(`/#/e/${ev}/gokyuzu`);
  for (const [i, ad, donem, tarih, evre] of [[0, 'Selen', '29.5', '3 Ocak 412', 'Dolunay'], [1, 'Mira', '17', '10 Ocak 412', 'Yeni ay']] as const) {
    await p.getByRole('button', { name: 'Uydu ekle' }).click();
    const f = p.locator('fieldset fieldset').nth(i);
    await f.getByLabel('Uydunun adı').fill(ad);
    await f.getByLabel('Evre döngüsü (gün)').fill(donem);
    await f.getByLabel('Başlangıç evresinin tarihi').fill(tarih);
    await f.getByLabel(`${i + 1}. uydunun başlangıç evresi`).selectOption({ label: evre });
  }
  await p.getByRole('button', { name: 'Tanımı kaydet' }).click();
  await expect(p.getByRole('button', { name: 'Tanımı kaydet' })).toBeDisabled();

  await p.goto(`/#/e/${ev}/takvim`);
  await p.getByRole('tab', { name: 'Ay görünümü' }).click();
  await p.getByRole('button', { name: 'Yıla git…' }).click();
  await p.getByLabel('Yıl').fill('412');
  await p.getByRole('button', { name: 'Git' }).click();
  // 412 dörde bölünür: Şubat 29 gün.
  const baslik = p.locator('.takvim-ay-adi');
  await expect(baslik).toContainText('412');
  for (let i = 0; i < 12 && !(await baslik.textContent())!.startsWith('Şubat'); i++) {
    const once = await baslik.textContent();
    await p.getByRole('button', { name: 'Sonraki ay' }).click();
    await expect(baslik).not.toHaveText(once!);
  }
  await expect(baslik).toHaveText(/^Şubat .*412/);
  await expect(p.getByRole('gridcell', { name: /^29 Şubat/ })).toHaveCount(1);
  await expect(p.locator('.takvim-uydu-aciklama')).toContainText('Selen');
  await expect(p.locator('.takvim-gun .takvim-uydu').first()).toBeVisible();
  await p.getByRole('gridcell', { name: /^14 Şubat/ }).click();
  await expect(p.locator('.gun-gokyuzu')).toContainText('Selen:');
  await expect(p.locator('.gun-gokyuzu')).toContainText('Mira:');
  await resim(p, '24-uydular-takvimde');
  await p.getByRole('button', { name: 'Sonraki ay' }).click();
  await p.getByRole('button', { name: 'Önceki ay' }).click();
  await p.getByRole('button', { name: 'Yıla git…' }).click();
  await p.getByLabel('Yıl').fill('413');
  await p.getByRole('button', { name: 'Git' }).click();
  await expect(baslik).toHaveText(/^Şubat .*413/);
  await expect(p.getByRole('gridcell', { name: /^29 Şubat/ })).toHaveCount(0);
});

test('dil sözlüğü: kelime türü, birden çok anlam, örnek cümle; üretilen ad sözlüğe alınır', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1400, height: 900 });
  const ev = await ornekEvren(p);
  await p.goto(`/#/e/${ev}/kayitlar`);
  await p.getByLabel('Yeni kaydın adı').fill('Eski Kıyı Dili');
  await p.getByLabel('Yeni kaydın türü').selectOption({ label: 'Dil' });
  await p.getByRole('button', { name: 'Oluştur' }).click();
  await p.locator('summary', { hasText: 'Diğer bölümler' }).click();
  await expect(p.getByRole('heading', { name: 'Ses ve dil tarihi' })).toBeVisible();
  await p.getByLabel('Heceler').fill('ka ven dor mi');
  await p.getByRole('button', { name: 'Hece ekle' }).click();

  await p.getByRole('button', { name: 'Sözcük ekle' }).click();
  const f = p.getByRole('form', { name: 'Yeni sözcük' });
  await f.getByLabel('Sözcük').fill('venda');
  await f.getByLabel('Kelime türü').selectOption({ label: 'ad' });
  await f.getByRole('textbox', { name: '1. anlam' }).fill('liman');
  await f.getByRole('button', { name: 'Başka anlam ekle' }).click();
  await f.getByRole('textbox', { name: '2. anlam' }).fill('sığınak');
  await f.getByLabel('Örnek cümle', { exact: true }).fill('Venda mi dor.');
  await f.getByLabel('Örnek cümlenin çevirisi').fill('Liman bizimdir.');
  await f.getByRole('button', { name: 'Sözlüğe ekle' }).click();
  await f.getByRole('button', { name: 'Kapat' }).click();
  const l = p.locator('.dil-sozlugu > li').first();
  await expect(l).toContainText('venda');
  await expect(l).toContainText('kök, ad');
  await expect(l.locator('.dil-anlamlari li')).toHaveText(['liman', 'sığınak']);
  await expect(l).toContainText('Liman bizimdir.');

  await p.getByRole('button', { name: 'Ad üret' }).click();
  const ilk = p.locator('.uretilen-adlar li').first();
  const ad = (await ilk.locator('strong').textContent())!;
  await ilk.getByRole('button', { name: /sözlüğe al/ }).click();
  await expect(p.getByRole('form', { name: `${ad.toLocaleLowerCase('tr-TR')}: düzenle` })).toBeVisible();
  await expect(ilk).toContainText('sözlükte');
  await p.getByRole('heading', { name: 'Sözlük' }).scrollIntoViewIfNeeded();
  await resim(p, '25-dil-sozlugu');
  await p.getByRole('heading', { name: 'Ad üretici' }).scrollIntoViewIfNeeded();
  await p.mouse.wheel(0, 300);
  await p.waitForTimeout(300);
  await resim(p, '26-uretilen-ad-sozluge');
});

test('dünya tablosu: hücrede düzenleme, hesaplanan sütun, yan yana karşılaştırma, tablo yapıştırma', async ({ page: p }) => {
  test.setTimeout(150_000);
  await p.setViewportSize({ width: 1400, height: 900 });
  const ev = await ornekEvren(p);
  // Mekân şablonuna iki sayı alanı.
  await p.goto(`/#/e/${ev}/sablonlar/mekan`);
  for (const [ad, nicelik, birim] of [['Nüfus', 'Miktar (sayı)', 'kişi'], ['Yüzölçümü', 'Diğer', 'km²']]) {
    await p.getByRole('button', { name: 'Alan ekle' }).click();
    await p.getByLabel('Alanın adı').last().fill(ad);
    await p.getByLabel('Alanın türü').last().selectOption({ label: 'Birimli sayı' });
    await p.getByLabel(`${ad}: ne ölçülüyor`).selectOption({ label: nicelik });
    await p.getByLabel(`${ad}: birim`).fill(birim);
  }
  await p.getByRole('button', { name: 'Şablonu kaydet' }).click();
  await expect(p.getByText('Kaydedildi.', { exact: true })).toBeVisible();

  await p.goto(`/#/e/${ev}/tablo`);
  await p.getByLabel('Hangi kayıtlar').selectOption({ label: 'Mekân' });
  const tablo = p.locator('.dunya-tablosu > .dunya-tablosu-kap table');
  await expect(tablo.locator('tbody tr')).toHaveCount(3);
  const hucre = async (kayit: string, sutun: string, deger: string) => {
    await tablo.getByRole('button', { name: new RegExp(`^${kayit}, ${sutun}:`) }).click();
    const g = tablo.locator('td.duzenleniyor .girdi');
    await g.fill(deger); await g.press('Enter');
    await expect(tablo.locator('td.duzenleniyor')).toHaveCount(0);
  };
  await hucre('Başkent Arşivi', 'Nüfus', '120');
  await hucre('Başkent Arşivi', 'Yüzölçümü', '2');
  await hucre('Kuzey Çarşısı', 'Nüfus', '800–1.000');
  await hucre('Kuzey Çarşısı', 'Yüzölçümü', '4');
  await hucre('Divan Sarayı', 'Kısa özet', 'Başkentte; Divan toplanır, halka kapalı');
  await expect(tablo.getByRole('button', { name: /^Kuzey Çarşısı, Nüfus: 800–1000 kişi/ })).toBeVisible();

  await p.getByRole('button', { name: 'Hesaplanan sütunlar' }).click();
  await p.getByLabel('1. sütunun adı').fill('Yoğunluk');
  await p.getByLabel('1. sütunun formülü').fill('{Nüfus} / {Yüzölçümü}');
  await p.getByRole('region', { name: 'Hesaplanan sütunlar' }).getByRole('button', { name: 'Kaydet' }).click();
  await expect(tablo.locator('td.hesap-sutunu')).toHaveText(['60', '—', '200–250']);
  await expect(tablo.locator('tfoot')).toContainText('920–1.120 kişi · ort. 460–560');
  await expect(tablo.locator('tfoot td.sayi-sutunu').last()).toHaveText('ort. 130–155');
  await tablo.getByRole('button', { name: /Yoğunluk/ }).click();
  await expect(tablo.locator('tbody tr').first()).toContainText('Başkent Arşivi');
  await resim(p, '27-dunya-tablosu');

  await tablo.getByLabel('Başkent Arşivi: seç').check();
  await tablo.getByLabel('Kuzey Çarşısı: seç').check();
  await p.getByRole('button', { name: 'Yan yana karşılaştır (2)' }).click();
  const yan = p.getByRole('region', { name: 'Yan yana karşılaştırma' });
  await expect(yan.locator('tr.farkli')).toHaveCount(4);
  await resim(p, '28-yan-yana');
  await yan.getByRole('button', { name: 'Kapat' }).click();

  await p.getByRole('button', { name: 'Tablo yapıştır' }).click();
  await p.getByLabel('Yapıştırılacak tablo').fill('Ad\tKısa özet\tNüfus\tRenk\nLiman Hanı\tKıyıda eski bir han\t40\tmavi\nBaşkent Arşivi\t\t150\t\nKule\t\tçok\t');
  await p.getByLabel(/Aynı adlı kayıt varsa/).check();
  await p.getByRole('button', { name: 'Önizle' }).click();
  const yap = p.getByRole('region', { name: 'Tablo yapıştır' });
  await expect(yap).toContainText('1 yeni · 1 güncellenecek · 0 atlanacak · 1 alınamaz');
  await expect(yap).toContainText('Renk → alınmaz');
  await resim(p, '29-tablo-yapistir');
  await yap.getByRole('button', { name: '2 kaydı yaz' }).click();
  await expect(yap).toContainText('1 kayıt eklendi, 1 kayıt güncellendi.');
  await expect(tablo.locator('tbody tr')).toHaveCount(4);
  await expect(tablo.getByRole('button', { name: /^Başkent Arşivi, Nüfus: 150 kişi/ })).toBeVisible();
});

test('bağ zinciri: iki kayıt arasındaki yol; ağ resim olarak kaydedilir', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1400, height: 900 });
  const ev = await ornekEvren(p);
  await p.goto(`/#/e/${ev}/kayitlar`);
  await p.getByRole('link', { name: /^Lale Karakter/ }).first().click();
  await p.waitForURL(/\/k\//);
  const lale = /\/k\/([^/?]+)/.exec(p.url())![1];
  await p.goto(`/#/e/${ev}/ag/${lale}`);
  const zincir = p.getByRole('region', { name: 'Bağ zinciri' });
  await expect(zincir).toContainText('Bağ zinciri: Lale ile');
  await zincir.getByRole('button', { name: 'Bir kayıt seç' }).click();
  await p.getByLabel('Bağlanacak kayıt').fill('Orhun');
  await p.getByRole('option', { name: /^Orhun/ }).first().click();
  await expect(zincir).toContainText('2 adımda bağlılar.');
  const yol = zincir.getByRole('button', { name: /kardeşi.*Deniz.*düşmanı.*Orhun/ });
  await expect(yol).toBeVisible();
  await yol.click();
  await expect(yol).toHaveAttribute('aria-pressed', 'true');
  // Seçilen yol çizimde vurgulanır.
  await expect(p.locator('svg.ag.zincir-var')).toBeVisible();
  await expect(p.locator('svg.ag .ag-dugum.zincirde')).toHaveCount(3);
  await expect(p.locator('svg.ag .ag-kenar.zincirde')).toHaveCount(2);
  await resim(p, '30-bag-zinciri');

  const [png] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'PNG', exact: true }).click()]);
  expect(png.suggestedFilename()).toBe('lale-ag.png');
  const boyut = (await import('node:fs')).statSync(await png.path()).size;
  expect(boyut).toBeGreaterThan(5000);
  const [svg] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'SVG', exact: true }).click()]);
  const metin = (await import('node:fs')).readFileSync(await svg.path(), 'utf8');
  expect(metin).toContain('<svg');
  expect(metin).toContain('Orhun');
  expect(metin).toMatch(/stroke:\s*rgb/);
  if (RESIM) {
    // Kaydedilen resmin kendisi de taslak olarak saklanır.
    await p.goto('about:blank');
    await p.setContent(`<body style="margin:0;background:#888"><img src="data:image/png;base64,${(await import('node:fs')).readFileSync(await png.path()).toString('base64')}" style="max-width:100%;max-height:100vh;display:block;margin:auto"></body>`);
    await resim(p, '31-ag-resmi');
  }

  // Başka bir kayıt seçilir.
  if (RESIM) await p.goto(`/#/e/${ev}/ag/${lale}`);
  else await zincir.getByRole('button', { name: 'Kapat' }).click();
  await zincir.getByRole('button', { name: 'Bir kayıt seç' }).click();
  await p.getByLabel('Bağlanacak kayıt').fill('Kâtiplik');
  await p.getByRole('option', { name: /^Kâtiplik/ }).first().click();
  await expect(zincir).toContainText(/adımda bağlılar|bağ bulunamadı/);
});

test('elle çizilen alfabe: harf çizilir, sözcük alfabeyle görünür, yazı tipi indirilir', async ({ page: p }) => {
  test.setTimeout(150_000);
  await p.setViewportSize({ width: 1400, height: 900 });
  const ev = await ornekEvren(p);
  await p.goto(`/#/e/${ev}/kayitlar`);
  await p.getByLabel('Yeni kaydın adı').fill('Eski Kıyı Dili');
  await p.getByLabel('Yeni kaydın türü').selectOption({ label: 'Dil' });
  await p.getByRole('button', { name: 'Oluştur' }).click();
  await p.locator('summary', { hasText: 'Diğer bölümler' }).click();
  await p.getByRole('button', { name: 'Sözcük ekle' }).click();
  const f = p.getByRole('form', { name: 'Yeni sözcük' });
  await f.getByLabel('Sözcük').fill('Venda');
  await f.getByRole('textbox', { name: '1. anlam' }).fill('liman');
  await f.getByRole('button', { name: 'Sözlüğe ekle' }).click();
  await f.getByRole('button', { name: 'Kapat' }).click();

  const alfabe = p.getByRole('region', { name: 'Alfabe' });
  // Çizimler 0–1000'lik karede; taban 800.
  const ciz = async (harf: string, cizgiler: [number, number][][]) => {
    await alfabe.getByRole('group', { name: 'Harfler' }).getByRole('button', { name: new RegExp(`^${harf}, `) }).click();
    const kare = alfabe.getByRole('img', { name: `“${harf}” işaretinin çizim alanı` });
    await kare.scrollIntoViewIfNeeded();
    const k = (await kare.boundingBox())!;
    for (const c of cizgiler) {
      await p.mouse.move(k.x + (c[0][0] / 1000) * k.width, k.y + (c[0][1] / 1000) * k.height);
      await p.mouse.down();
      for (const [x, y] of c.slice(1)) await p.mouse.move(k.x + (x / 1000) * k.width, k.y + (y / 1000) * k.height, { steps: 6 });
      await p.mouse.up();
    }
    await expect(alfabe).toContainText(`${cizgiler.length} çizgi.`);
    await alfabe.getByRole('button', { name: 'Kaydet' }).click();
    await expect(alfabe.getByRole('button', { name: `${harf}, çizildi` })).toBeVisible();
  };
  await ciz('v', [[[250, 350], [500, 800], [750, 350]]]);
  await ciz('e', [[[300, 600], [700, 600], [650, 400], [450, 380], [320, 560], [400, 780], [700, 760]]]);
  await ciz('n', [[[300, 800], [300, 380]], [[300, 480], [500, 380], [680, 480], [680, 800]]]);
  await ciz('d', [[[650, 100], [650, 800]], [[650, 450], [400, 400], [300, 600], [420, 790], [650, 700]]]);
  await ciz('a', [[[680, 400], [680, 800]], [[680, 450], [420, 400], [320, 600], [440, 790], [680, 700]], [[300, 900], [700, 900]]]);
  // Sonradan eklenen işaret ve geri alma.
  await alfabe.getByLabel('Eklenecek işaret').fill('?');
  await alfabe.getByRole('button', { name: 'Başka işaret' }).click();
  await expect(alfabe.getByRole('region', { name: '“?” işaretini çiz' })).toBeVisible();
  await alfabe.getByRole('button', { name: 'Vazgeç' }).click();

  await expect(p.getByRole('img', { name: 'venda, dilin alfabesiyle' })).toBeVisible();
  await alfabe.getByRole('textbox', { name: 'Deneme yazısı' }).fill('Venda dev');
  await expect(alfabe).toContainText('5 işaret çizildi');
  await alfabe.getByRole('heading', { name: 'Alfabe' }).scrollIntoViewIfNeeded();
  await resim(p, '32-alfabe');
  await alfabe.getByRole('group', { name: 'Harfler' }).getByRole('button', { name: /^a, / }).click();
  await p.waitForTimeout(200);
  await resim(p, '33-alfabe-cizim');
  await alfabe.getByRole('button', { name: 'Vazgeç' }).click();

  const [indirilen] = await Promise.all([p.waitForEvent('download'), alfabe.getByRole('button', { name: 'Yazı tipini indir (.ttf)' }).click()]);
  expect(indirilen.suggestedFilename()).toBe('eski-kiyi-dili.ttf');
  const fs = await import('node:fs');
  const veri = fs.readFileSync(await indirilen.path());
  expect([...veri.subarray(0, 4)]).toEqual([0, 1, 0, 0]);
  // Tarayıcının yazı tipi denetçisi dosyayı kabul eder ve harfleri çizer.
  const sonuc = await p.evaluate(async (b64) => {
    const b = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const yt = new FontFace('Deneme Alfabe', b);
    await yt.load(); document.fonts.add(yt);
    const c = document.createElement('canvas'); c.width = 400; c.height = 120;
    const g = c.getContext('2d')!; g.font = '80px "Deneme Alfabe"'; g.fillText('Venda', 10, 90);
    const d = g.getImageData(0, 0, 400, 120).data; let dolu = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) dolu++;
    return { durum: yt.status, en: g.measureText('venda').width, dolu };
  }, veri.toString('base64'));
  expect(sonuc.durum).toBe('loaded');
  expect(sonuc.dolu).toBeGreaterThan(500);
  if (RESIM) {
    await p.setContent(`<style>@font-face{font-family:A;src:url(data:font/ttf;base64,${veri.toString('base64')})}</style><body style="margin:40px;font:96px A;background:#fff">Venda dev ve ede<br><span style="font:24px sans-serif">(indirilen yazı tipiyle yazılmış düz metin)</span></body>`);
    await p.waitForTimeout(300);
    await resim(p, '34-yazi-tipi');
  }
});

test('sahne amacı: kutu açılır açılmaz yazılan metin, ekran geç boyansa da silinmez', async ({ page: p }) => {
  // GitHub'daki ekransız tarayıcıda ekran boyaması geç gelir; açılıştaki işler yazılandan sonra çalışabilir.
  await p.addInitScript(() => { window.requestAnimationFrame = (f) => window.setTimeout(() => f(performance.now()), 400); });
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1400, height: 900 });
  const ev = await ornekEvren(p);
  await p.goto(`/#/e/${ev}/orgu`);
  await p.getByLabel('Eser ya da seri').selectOption({ label: 'Unutulanlar' });
  await p.getByRole('button', { name: 'Sahne amaçları' }).click();
  const kutu = p.getByLabel('Başkâtip: sahnenin amacı');
  await kutu.fill('Hemen yazılan amaç.');
  await p.waitForTimeout(900);
  await expect(kutu).toHaveValue('Hemen yazılan amaç.');
  await kutu.press('Enter');
  await expect(p.locator('.orgu-tablosu, .sahne-amaclari').first()).toBeVisible();
  await p.getByRole('button', { name: 'Masa' }).click();
  await expect(p.locator('.orgu-tablosu tr', { hasText: 'Amaç' })).toContainText('Hemen yazılan amaç.');
});

test('yazma istatistiği: bugün yazılan ve silinen kelime, gün serisi, 12 haftalık ısı haritası', async ({ page: p }) => {
  await p.setViewportSize({ width: 1280, height: 800 });
  const adres = await sahneAc(p, 'Liman');
  const ev = /#\/e\/([^/]+)/.exec(adres)![1];
  await editor(p).click();
  await p.keyboard.press('Control+End');
  await p.keyboard.type(' Uydurma rüzgâr kuleyi sardı ve kapı açıldı.');
  await kaydedildi(p);
  for (let i = 0; i < 'açıldı.'.length + 1; i++) await p.keyboard.press('Backspace');
  await p.keyboard.type(' kapandı.');
  await kaydedildi(p);
  await p.goto(`/#/e/${ev}/istatistik`);
  await expect(p.getByRole('heading', { name: /Yazma istatistiği/ })).toBeVisible();
  const bugun = p.locator('.istatistik-karti').first();
  await expect(bugun).toContainText('Bugün');
  await expect(bugun).toContainText('8 kelime yazıldı');
  await expect(bugun).toContainText('1 silindi');
  await expect(p.locator('.istatistik-seri')).toContainText('1 gündür');
  await expect(p.locator('.isi-izgara .isi-sutun')).toHaveCount(12);
  await expect(p.locator('button.isi-hucre.secili')).toHaveCount(1);
  await expect(p.locator('.istatistik-sahneler')).toContainText('Liman');
  await resim(p, '35-yazma-istatistigi-ilk-gun');
  if (RESIM && process.env.ORNEK_YEDEK) {
    // Taslak: birkaç haftalık uydurma yazma geçmişi olan bir yedek.
    await p.goto('/');
    await p.getByRole('button', { name: 'Yedekten geri yükle' }).click();
    await p.locator('input[type=file][accept*=zip]').setInputFiles(process.env.ORNEK_YEDEK);
    await p.getByRole('button', { name: 'Geri yükle', exact: true }).click();
    await p.getByRole('button', { name: 'Evreni aç' }).click();
    const ev2 = /#\/e\/([^/]+)/.exec(p.url())![1];
    await p.goto(`/#/e/${ev2}/istatistik`);
    await expect(p.locator('.istatistik-karti')).toHaveCount(4);
    await resim(p, '36-yazma-istatistigi-haftalar');
    const hucre = p.locator('button.isi-hucre.k4').first();
    await hucre.click();
    await resim(p, '37-yazma-istatistigi-gun');
  }
});

test('cihaz önizlemesi: e-kitap okuyucu, telefon, tablet, karşılıklı iki sayfa, baskı provası', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1280, height: 800 });
  const adres = await sahneAc(p);
  const ev = /#\/e\/([^/]+)/.exec(adres)![1];
  await editor(p).click();
  const cumleler = ['Rüzgâr kuzeyden esiyordu ve kervan sabaha kadar yol aldı.', 'Taş köprünün başında yaşlı bir bekçi feneriyle bekliyordu.', 'Kimse konuşmadı; atların soluğu buhar olup karanlığa karıştı.', '“Geçiş ücreti iki gümüş,” dedi bekçi, gözlerini kaldırmadan.', 'Kervanbaşı keseyi açtı, paraları avucunda tarttı ve uzattı.'];
  for (let i = 0; i < 24; i++) { await p.keyboard.insertText(Array.from({ length: 6 }, (_, j) => cumleler[(i + j) % cumleler.length]).join(' ')); await p.keyboard.press('Enter'); }
  await kaydedildi(p);
  await p.goto(`/#/e/${ev}/yedek`);
  const kart = p.locator('.kart').filter({ has: p.getByRole('heading', { name: 'Eseri dışa aktar (PDF, Word, EPUB)' }) });
  await kart.getByRole('button', { name: 'Cihazda önizle' }).click();
  const o = p.getByRole('dialog', { name: 'Cihazda önizleme' });
  await o.getByRole('button', { name: 'E-kitap okuyucu' }).click();
  const cerceve = o.frameLocator('iframe[title="Cihaz ekranı"]');
  await expect(cerceve.locator('h1')).toBeVisible();
  await expect(o.locator('.cihaz-alt')).toContainText(/Sayfa 1 \/ \d+/);
  await p.waitForTimeout(300);
  await resim(p, '38-onizleme-okuyucu');
  await o.getByRole('button', { name: 'Sonraki sayfa' }).click();
  await expect(o.locator('.cihaz-alt')).toContainText(/Sayfa 2 \//);
  await o.getByRole('button', { name: 'Telefon' }).click();
  await expect(o.locator('.cihaz-alt')).toContainText(/Sayfa 1 \/ \d+/);
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowRight');
  await expect(o.locator('.cihaz-alt')).toContainText(/Sayfa 3 \//);
  await p.waitForTimeout(500);
  await resim(p, '39-onizleme-telefon');
  await o.getByRole('button', { name: 'Tablet' }).click();
  await expect(o.locator('.cihaz-alt')).toContainText(/Sayfa 1 \/ \d+/);
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowRight');
  await expect(o.locator('.cihaz-alt')).toContainText(/Sayfa 3 \//);
  await p.waitForTimeout(300);
  await resim(p, '40-onizleme-tablet');
  await o.getByRole('button', { name: 'Karşılıklı iki sayfa' }).click();
  await expect(o.getByRole('img', { name: 'Baskı sayfası 1' })).toBeVisible({ timeout: 20_000 });
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowRight');
  await expect(o.getByRole('img', { name: 'Baskı sayfası 4' })).toBeVisible();
  await expect(o.getByRole('img', { name: 'Baskı sayfası 5' })).toBeVisible();
  await expect(o.locator('.cihaz-alt')).toContainText(/Sayfa 4–5 \/ \d+ · 13,5 × 21 cm/);
  await p.waitForTimeout(300);
  await resim(p, '41-onizleme-iki-sayfa');
  await o.getByRole('button', { name: 'Baskı provası' }).click();
  await o.getByLabel('Kenar boşluklarını göster').check();
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowRight');
  await expect(o.getByRole('img', { name: 'Baskı sayfası 4' })).toBeVisible();
  await p.waitForTimeout(300);
  await resim(p, '42-onizleme-baski-provasi');
  await p.keyboard.press('Escape');
  await expect(o).toHaveCount(0);
});

test('künye, yazar hakkında ve basılı kitap kapağı: sırt hesabı, kapak açılımı PDF, denetim uyarıları', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1280, height: 800 });
  const adres = await sahneAc(p);
  const ev = /#\/e\/([^/]+)/.exec(adres)![1];
  await editor(p).click();
  for (let i = 0; i < 12; i++) { await p.keyboard.insertText('Kervan sabaha kadar yol aldı; taş köprünün başında yaşlı bir bekçi feneriyle bekliyordu. '.repeat(6)); await p.keyboard.press('Enter'); }
  await kaydedildi(p);
  await p.goto(`/#/e/${ev}/yedek`);
  const kart = p.locator('.kart').filter({ has: p.getByRole('heading', { name: 'Eseri dışa aktar (PDF, Word, EPUB)' }) });
  await kart.getByText('Çıktıdan önce denetle').click();
  await expect(kart.getByText('Künye yok')).toBeVisible();
  await expect(kart.getByText('“Yazar hakkında” sayfası yok')).toBeVisible();
  const doldur = async (l: ReturnType<Page['locator']>, v: string) => { await l.fill(v); await l.blur(); };
  await doldur(kart.getByLabel('Yazar adı'), 'Ayşe Uydurma');
  await doldur(kart.getByLabel('Yayınevi'), 'Uydurma Yayınları');
  await doldur(kart.getByLabel('ISBN'), '978-0-306-40615-8');
  await expect(kart.locator('#isbn-durumu')).toContainText('son rakamı tutmuyor');
  await doldur(kart.getByLabel('ISBN'), '978-0-306-40615-7');
  await expect(kart.locator('#isbn-durumu')).toContainText('ISBN doğru');
  await doldur(kart.getByLabel('Baskı', { exact: true }), '1. baskı, Aralık 2026');
  await doldur(kart.getByLabel('Telif'), '© 2026 Ayşe Uydurma');
  await doldur(kart.getByLabel('Yazar hakkında'), 'Ayşe Uydurma kıyı kasabalarında geçen öyküler yazar. Bu, ilk romanıdır.');
  await doldur(kart.getByLabel('Arka kapak yazısı'), 'Çölün ortasında kaybolan bir kervan, yüz yıl sonra bir haritanın kenarında yeniden belirir. Genç bir haritacı iz sürdükçe kendi ailesinin unutulmuş sırlarına yaklaşır.');
  await kart.getByRole('button', { name: 'Sayfa sayısını ve sırtı hesapla' }).click();
  const olcu = kart.locator('.basili-kapak-olcu');
  await expect(olcu).toContainText(/\d+ sayfa.* · sırt [\d,]+ mm · açılım [\d,]+ × 21,6 cm/);
  const once = await olcu.textContent();
  await kart.getByLabel('Kâğıt').selectOption('kuse-90');
  await expect(olcu).not.toHaveText(once!);
  await kart.getByRole('button', { name: 'Yeniden denetle' }).click();
  await expect(kart.getByText('Künye: ISBN 978-0-306-40615-7')).toBeVisible();
  await expect(kart.getByText('Künye yok')).toHaveCount(0);
  await expect(kart.getByText('“Yazar hakkında” sayfası yok')).toHaveCount(0);
  await kart.getByLabel('Yayınevi').evaluate((e) => e.scrollIntoView({ block: 'start' }));
  await p.mouse.wheel(0, -60);
  await p.waitForTimeout(300);
  await resim(p, '43-kunye-ve-yazar-hakkinda');
  await kart.locator('.basili-kapak').evaluate((e) => e.scrollIntoView({ block: 'start' }));
  await p.waitForTimeout(300);
  await resim(p, '44-basili-kapak-ayarlari');
  const [dosya] = await Promise.all([p.waitForEvent('download'), kart.getByRole('button', { name: 'Kapak açılımını indir (PDF)' }).click()]);
  expect(dosya.suggestedFilename()).toMatch(/-kapak\.pdf$/);
  if (RESIM) await dosya.saveAs(`${RESIM}/45-kapak-acilimi.pdf`);
  const [kitap] = await Promise.all([p.waitForEvent('download'), kart.getByRole('button', { name: 'PDF indir' }).click()]);
  if (RESIM) await kitap.saveAs(`${RESIM}/46-kitap.pdf`);
});

test('basılı kitap modeli: üç boyutlu kitap, sert cilt, yaldız, kurdele, kutu; son sayfada QR kod', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1280, height: 800 });
  const adres = await sahneAc(p);
  const ev = /#\/e\/([^/]+)/.exec(adres)![1];
  await editor(p).click();
  // Kalın bir kitap: sırtta yazı çıksın (6 mm'den kalın).
  for (let i = 0; i < 240; i++) { await p.keyboard.insertText('Kervan sabaha kadar yol aldı; taş köprünün başında yaşlı bir bekçi feneriyle bekliyordu. '.repeat(8)); await p.keyboard.press('Enter'); }
  await kaydedildi(p);
  await p.goto(`/#/e/${ev}/yedek`);
  const kart = p.locator('.kart').filter({ has: p.getByRole('heading', { name: 'Eseri dışa aktar (PDF, Word, EPUB)' }) });
  const doldur = async (l: ReturnType<Page['locator']>, v: string) => { await l.fill(v); await l.blur(); };
  await doldur(kart.getByLabel('Yazar adı'), 'Ayşe Uydurma');
  await doldur(kart.getByLabel('ISBN'), '978-0-306-40615-7');
  await doldur(kart.getByLabel('Arka kapak yazısı'), 'Çölün ortasında kaybolan bir kervan, yüz yıl sonra bir haritanın kenarında yeniden belirir. Genç bir haritacı iz sürdükçe kendi ailesinin unutulmuş sırlarına yaklaşır.');
  await kart.getByLabel('Kapak rengi').evaluate((e: HTMLInputElement) => { e.value = '#5a2a2e'; e.dispatchEvent(new Event('change', { bubbles: true })); });
  await kart.getByRole('button', { name: 'Kitabı üç boyutlu gör' }).click();
  const model = kart.getByRole('img', { name: /Kitabın üç boyutlu görünüşü/ });
  await expect(model).toHaveAttribute('aria-label', /karton kapak, sırt [\d,]+ mm/);
  await model.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(400);
  await resim(p, '48-kitap-modeli-onden');
  await kart.getByLabel('Sert cilt').check();
  await kart.getByLabel('Yaldız').check();
  await kart.getByLabel('Kurdele ayraç').check();
  await expect(model).toHaveAttribute('aria-label', /sert cilt.*yaldızlı, kurdele ayraçlı/);
  await kart.getByRole('button', { name: 'Sırttan' }).click();
  await p.waitForTimeout(500);
  await resim(p, '49-kitap-modeli-sert-cilt-sirttan');
  await kart.getByRole('button', { name: 'Arkadan' }).click();
  await p.waitForTimeout(500);
  await resim(p, '50-kitap-modeli-arkadan');
  await kart.getByLabel('Kutu').check();
  await kart.getByRole('button', { name: 'Önden' }).click();
  await model.focus();
  await p.keyboard.press('ArrowLeft');
  await expect(model).toHaveAttribute('aria-label', /kutulu/);
  await p.waitForTimeout(500);
  await resim(p, '51-kitap-modeli-kutu');
  await doldur(kart.getByLabel('QR kodun adresi'), 'https://ornek.com/kuzey-yolu');
  await doldur(kart.getByLabel('QR kodun üstündeki yazı'), 'Haritalar ve kişiler için');
  await expect(kart.locator('.qr-onizleme svg')).toBeVisible();
  await kart.getByLabel('QR kodun adresi').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(300);
  await resim(p, '52-qr-ayari');
  const [kitap] = await Promise.all([p.waitForEvent('download'), kart.getByRole('button', { name: 'PDF indir' }).click()]);
  if (RESIM) await kitap.saveAs(`${RESIM}/53-kitap-qr.pdf`);
  const [kapak] = await Promise.all([p.waitForEvent('download'), kart.getByRole('button', { name: 'Kapak açılımını indir (PDF)' }).click()]);
  if (RESIM) await kapak.saveAs(`${RESIM}/54-kapak-acilimi-ozel-baski.pdf`);
});

test('yazarlık kanıtı: zincir, sertifika, metinsiz kanıt dosyası, doğrulama', async ({ page: p }, bilgi) => {
  test.setTimeout(90_000);
  await p.setViewportSize({ width: 1280, height: 800 });
  const adres = await sahneAc(p, 'Liman');
  const ev = /#\/e\/([^/]+)/.exec(adres)![1];
  await editor(p).click();
  await p.keyboard.type('Uydurma gizli rüzgâr kuleyi sardı.');
  await kaydedildi(p);
  await p.keyboard.type(' Kapı açıldı.');
  await kaydedildi(p);
  await p.goto(`/#/e/${ev}/kanit`);
  await expect(p.getByRole('heading', { name: /Yazarlık kanıtı/ })).toBeVisible();
  await p.getByRole('button', { name: 'Kanıtı hazırla' }).click();
  const kart = p.getByRole('region', { name: 'Yazarlık kanıtı' });
  await expect(kart.locator('.kanit-bilgileri')).toContainText('Bugünkü metin7 kelime');
  await expect(kart.locator('.kanit-ozeti')).toHaveText(/^([0-9a-f]{4} ){15}[0-9a-f]{4}$/);
  const [sertifika] = await Promise.all([p.waitForEvent('download'), kart.getByRole('button', { name: 'Sertifikayı indir (PDF)' }).click()]);
  expect(sertifika.suggestedFilename()).toBe('kuzey-yolu-yazarlik-sertifikasi.pdf');
  if (RESIM) await sertifika.saveAs(`${RESIM}/56-yazarlik-sertifikasi.pdf`);
  const [dosya] = await Promise.all([p.waitForEvent('download'), kart.getByRole('button', { name: 'Kanıt dosyasını indir' }).click()]);
  const yol = bilgi.outputPath('kanit.json');
  await dosya.saveAs(yol);
  const { readFileSync, writeFileSync } = await import('node:fs');
  const icerik = readFileSync(yol, 'utf8');
  expect(icerik).not.toContain('gizli');
  await p.waitForTimeout(300);
  await resim(p, '55-yazarlik-kaniti');
  const dogrula = p.getByRole('region', { name: 'Kanıtı doğrula' });
  const sec = async (f: string) => dogrula.locator('input[type=file]').setInputFiles({ name: 'kanit.json', mimeType: 'application/json', buffer: readFileSync(f) });
  await sec(yol);
  await expect(dogrula.getByRole('status')).toContainText('Zincir sağlam; bütün kayıtlar bu evrendeki metinle uyuşuyor.');
  await p.waitForTimeout(300);
  await resim(p, '57-kanit-dogrulandi');
  const d = JSON.parse(icerik); d.halkalar[0].zaman += 1000;
  const bozuk = bilgi.outputPath('bozuk.json');
  writeFileSync(bozuk, JSON.stringify(d));
  await sec(bozuk);
  await expect(dogrula.getByRole('status')).toContainText('1. kayıtta bozuk');
  await p.waitForTimeout(300);
  await resim(p, '58-kanit-bozuk');
});
