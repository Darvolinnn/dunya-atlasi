// K46: Alhora'dan alınan özellikler. Örnek adlar ve metinler uydurmadır.
// RESIM=<klasör> verilirse ekran resimleri o klasöre yazılır (taslak onayı için; depoya konmaz).
import { test, expect, type Page } from '@playwright/test';
import { editor, sahneAc } from './yardimci';

const RESIM = process.env.RESIM;
const resim = async (p: Page, ad: string) => { if (RESIM) await p.screenshot({ path: `${RESIM}/${ad}.png` }); };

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
  await p.getByRole('button', { name: 'Önsöz yap' }).click();
  await expect(p.locator('.yaz-ust')).toContainText('Önsöz');
  await p.locator('.yaz-ust').getByRole('link', { name: 'Kuzey Yolu' }).click();
  await expect(bolumler.nth(0)).toContainText('Önsöz: Kalede');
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
