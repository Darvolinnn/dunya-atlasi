// K46 Paket F (PR #112): 3B haritada yolculuk → varış günü → Rota kaydı ve altlık resmi oturtma akışları.
// Örnek adlar ve resimler uydurmadır.
import { test, expect, type Page } from '@playwright/test';
import { sahneAc } from './yardimci';

async function ornekEvren(p: Page): Promise<string> {
  await p.goto('/');
  await p.getByRole('button', { name: 'Örnek evreni aç' }).click();
  await expect(p.getByRole('heading', { name: 'Unutulanlar' })).toBeVisible({ timeout: 40_000 });
  for (const ad of ['Bir daha gösterme', 'Gizle']) {
    const d = p.getByRole('button', { name: ad });
    if (await d.count()) await d.first().click();
  }
  return /#\/e\/([^/]+)/.exec(p.url())![1];
}

async function kucukDunyaOlustur(p: Page, evren: string, ad: string) {
  await p.goto(`/#/e/${evren}/haritalar`);
  await p.getByRole('button', { name: 'Üç boyutlu dünya oluştur' }).click();
  await p.getByLabel('Adı').fill(ad);
  await p.getByLabel(/Yarıçap \(km\)/).fill('200');
  await p.getByLabel(/Boş okyanusla başla/).check();
  await p.getByRole('button', { name: 'Oluştur', exact: true }).click();
  await expect(p.getByRole('toolbar', { name: 'Harita araçları' })).toBeVisible({ timeout: 30_000 });
  await expect(p.getByText(/Arazi hazırlanıyor/)).toHaveCount(0, { timeout: 30_000 });
}

async function uydurmaHaritaResmi(p: Page): Promise<Buffer> {
  const veri = await p.evaluate(() => {
    const t = document.createElement('canvas');
    t.width = 400;
    t.height = 200;
    const c = t.getContext('2d')!;
    c.fillStyle = '#d9c9a0';
    c.fillRect(0, 0, 400, 200);
    c.fillStyle = '#a0322d';
    c.fillRect(50, 40, 120, 90);
    c.fillRect(240, 75, 100, 75);
    return t.toDataURL('image/png').split(',')[1]!;
  });
  return Buffer.from(veri, 'base64');
}

async function kayitSec(p: Page, dugme: ReturnType<Page['locator']>, ad: string) {
  await dugme.click();
  const secici = p.getByRole('dialog', { name: 'Bağlantı' });
  await expect(secici).toBeVisible();
  await secici.getByRole('combobox', { name: 'Bağlanacak kayıt' }).fill(ad);
  const secenek = secici.getByRole('option').filter({ hasText: ad }).first();
  await expect(secenek).toBeVisible();
  await secenek.click();
}

test('3B dünya: yolculukta varış günü hesaplanır ve Rota olarak kaydedilir', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1280, height: 800 });
  const evren = await ornekEvren(p);
  await kucukDunyaOlustur(p, evren, 'Kısa Yol Dünyası');

  // Düz haritaya geçip ortaya bir kıta koy: tıklanacak iki nokta kesinlikle karada olur.
  await p.getByRole('radio', { name: 'Düz harita' }).click();
  await p.getByRole('button', { name: 'Kıta', exact: true }).click();
  const tuval = p.locator('canvas[aria-label="Üç boyutlu harita"]');
  const k = (await tuval.boundingBox())!;
  await p.mouse.click(k.x + k.width * 0.5, k.y + k.height * 0.5);
  await expect(p.getByRole('button', { name: 'Geri al' })).toBeEnabled({ timeout: 15_000 });

  // Yolculuk aracıyla karada iki nokta tıkla.
  await p.getByRole('button', { name: 'Yolculuk', exact: true }).click();
  await expect(p.getByText('Haritada çıkış yerini tıklayın.')).toBeVisible();
  await p.mouse.click(k.x + k.width * 0.42, k.y + k.height * 0.5);
  await expect(p.getByText('Şimdi varış yerini tıklayın.')).toBeVisible();
  await p.mouse.click(k.x + k.width * 0.58, k.y + k.height * 0.5);

  const cekmece = p.locator('.harita-cekmece');
  await expect(cekmece.getByRole('heading', { name: 'Yolculuk: yürüyerek' })).toBeVisible({ timeout: 15_000 });

  // Başlangıç tarihini gir ve varış satırının göründüğünü doğrula.
  await cekmece.getByLabel('Çıkış günü').fill('4 Ocak 412');
  const ozet = cekmece.locator('.yolculuk-ozeti');
  await expect(ozet.locator('dt', { hasText: 'Varış' })).toBeVisible();
  await expect(ozet).toContainText(/saat \d{2}\.\d{2} dolayı/);

  // İki ucu seçip Rota olarak kaydet.
  await kayitSec(p, cekmece.locator('.satir', { hasText: 'Çıkış' }).getByRole('button'), 'Başkent');
  await kayitSec(p, cekmece.locator('.satir', { hasText: 'Varış' }).getByRole('button'), 'Kuzey Çarşısı');
  await cekmece.getByRole('button', { name: 'Rota olarak kaydet' }).click();

  const rotaAdi = 'Başkent – Kuzey Çarşısı yolu';
  const rotaBag = cekmece.getByRole('link', { name: rotaAdi });
  await expect(rotaBag).toBeVisible({ timeout: 15_000 });

  // Kayıt sayfasına gidip adının ve türünün Rota olduğunu doğrula.
  await rotaBag.click();
  await expect(p).toHaveURL(/#\/e\/[^/]+\/k\/./);
  await expect(p.getByRole('textbox', { name: 'Ad', exact: true })).toHaveValue(rotaAdi, { timeout: 15_000 });
  const rotaBolumu = p.getByRole('region', { name: 'Rota' });
  await expect(rotaBolumu).toBeVisible();
  await expect(rotaBolumu.getByRole('link', { name: 'Başkent' })).toBeVisible();
  await expect(rotaBolumu.getByRole('link', { name: 'Kuzey Çarşısı' })).toBeVisible();
});

test('3B dünya: altlık resmi seçilir, saydamlık değişir ve iki nokta çiftiyle oturtulup kaydedilir', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1280, height: 800 });
  const evren = (await sahneAc(p, 'Liman')).match(/#\/e\/([^/]+)/)![1];

  // Evrene küçük bir harita resmi yükle (Türkçe yolda setInputFiles sorunu için içerikle ver).
  await p.goto(`/#/e/${evren}/haritalar`);
  const resimTamponu = await uydurmaHaritaResmi(p);
  await p.getByRole('button', { name: 'Harita yükle', exact: true }).click();
  await p.locator('input[type="file"]').setInputFiles({
    name: 'eski-harita.png',
    mimeType: 'image/png',
    buffer: resimTamponu,
  });
  await p.getByRole('button', { name: 'Yükle', exact: true }).click();
  await expect(p).toHaveURL(/haritalar\/./, { timeout: 15_000 });

  await kucukDunyaOlustur(p, evren, 'Altlık Dünyası');

  // Katmanlar › Altlık resmi'nden seç.
  await p.getByRole('tab', { name: 'Katmanlar' }).click();
  const cekmece = p.locator('.harita-cekmece');
  const resimSec = cekmece.locator('select').filter({ hasText: 'eski-harita' });
  await resimSec.selectOption({ label: 'eski-harita' });
  const oturt = cekmece.getByRole('button', { name: 'Resmi oturt…' });
  await expect(oturt).toBeEnabled({ timeout: 15_000 });

  // Saydamlığı değiştir.
  const saydamlik = cekmece.locator('label', { hasText: 'Saydamlık:' }).locator('input[type="range"]');
  await saydamlik.fill('0.35');
  await expect(cekmece.getByText('Saydamlık: %35')).toBeVisible();

  // İki nokta çiftiyle oturt.
  await oturt.click();
  const onizleme = cekmece.getByAltText('Oturtulacak resim');
  await expect(onizleme).toBeVisible();
  await expect(p.getByRole('radio', { name: 'Düz harita' })).toHaveAttribute('aria-checked', 'true');
  const kaydet = cekmece.getByRole('button', { name: 'Kaydet', exact: true });
  await expect(kaydet).toBeDisabled();

  const tuval = p.locator('canvas[aria-label="Üç boyutlu harita"]');
  await onizleme.scrollIntoViewIfNeeded();
  const rb = (await onizleme.boundingBox())!;
  const tb = (await tuval.boundingBox())!;

  // 1. çift
  await onizleme.click({ position: { x: Math.round(rb.width * 0.25), y: Math.round(rb.height * 0.3) } });
  await expect(cekmece.getByText(/Şimdi aynı yeri haritada tıklayın\./)).toBeVisible();
  await p.mouse.click(tb.x + tb.width * 0.35, tb.y + tb.height * 0.4);
  await expect(cekmece.getByText(/1 nokta eşleşti/)).toBeVisible();
  await expect(kaydet).toBeDisabled();

  // 2. çift
  await onizleme.click({ position: { x: Math.round(rb.width * 0.75), y: Math.round(rb.height * 0.7) } });
  await expect(cekmece.getByText(/Şimdi aynı yeri haritada tıklayın\./)).toBeVisible();
  await p.mouse.click(tb.x + tb.width * 0.65, tb.y + tb.height * 0.6);
  await expect(cekmece.getByText(/2 nokta eşleşti/)).toBeVisible();
  await expect(kaydet).toBeEnabled();

  await kaydet.click();
  await expect(onizleme).toBeHidden();
  await expect(oturt).toBeEnabled();

  // Sayfa yenilenince altlık seçiminin ve saydamlığın durduğunu doğrula.
  await p.reload();
  await expect(p.getByRole('toolbar', { name: 'Harita araçları' })).toBeVisible({ timeout: 30_000 });
  await expect(p.getByText(/Arazi hazırlanıyor/)).toHaveCount(0, { timeout: 30_000 });
  await p.getByRole('tab', { name: 'Katmanlar' }).click();
  const yenilenenSec = p.locator('.harita-cekmece select').filter({ hasText: 'eski-harita' });
  await expect(yenilenenSec).not.toHaveValue('');
  await expect(yenilenenSec.locator('option:checked')).toHaveText('eski-harita');
  await expect(p.locator('.harita-cekmece').getByText('Saydamlık: %35')).toBeVisible();
  await expect(p.locator('.harita-cekmece').getByRole('button', { name: 'Resmi oturt…' })).toBeEnabled({ timeout: 15_000 });
});
