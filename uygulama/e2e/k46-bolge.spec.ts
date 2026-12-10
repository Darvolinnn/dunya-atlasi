// K46: 3B ayrıntılı bölge ekranı (#122) temel akışları. Örnek adlar uydurmadır.
import { test, expect, type Page } from '@playwright/test';
import { sahneAc } from './yardimci';

async function kucukDunyaAc(p: Page) {
  await p.setViewportSize({ width: 1280, height: 800 });
  const evren = (await sahneAc(p, 'Kuzey')).match(/#\/e\/([^/]+)/)![1];
  await p.goto(`/#/e/${evren}/haritalar`);
  await p.getByRole('button', { name: 'Üç boyutlu dünya oluştur' }).click();
  await p.getByRole('button', { name: 'Ay kadar' }).click();
  await p.getByRole('button', { name: 'Oluştur', exact: true }).click();
  await expect(p.getByRole('toolbar', { name: 'Harita araçları' })).toBeVisible({ timeout: 30_000 });
  await expect(p.getByText(/Arazi hazırlanıyor/)).toHaveCount(0, { timeout: 30_000 });
}

async function bolgeOlustur(p: Page, ad: string) {
  await p.getByRole('toolbar', { name: 'Harita araçları' }).getByRole('button', { name: 'Ayrıntılı bölge' }).click();
  await expect(p.getByRole('heading', { name: 'Yeni ayrıntılı bölge' })).toBeVisible();

  const tuval = p.getByLabel('Üç boyutlu harita');
  const kutu = (await tuval.boundingBox())!;
  const cx = kutu.x + kutu.width / 2;
  const cy = kutu.y + kutu.height / 2;
  await p.mouse.click(cx - 20, cy - 16);
  await p.mouse.click(cx + 20, cy + 16);

  const acDugme = p.getByRole('button', { name: 'Bölgeyi aç' });
  await expect(acDugme).toBeEnabled({ timeout: 10_000 });
  await p.locator('.bolge-formu').getByLabel('Ad').fill(ad);
  await acDugme.click();

  await expect(p.getByText(/Ayrıntılı bölge hazırlanıyor/)).toHaveCount(0, { timeout: 30_000 });
  await expect(p.locator('svg.dunya3b-bolgeler polyline[data-bolge]').first()).toBeVisible({ timeout: 10_000 });
}

test('A) Küçük dünyada iki köşe ile bölge oluşturulur, listede ve sınır çizgisinde görünür', async ({ page: p }) => {
  test.setTimeout(60_000);
  await kucukDunyaAc(p);
  await bolgeOlustur(p, 'Gümüş Koyu');

  await expect(p.locator('svg.dunya3b-bolgeler polyline[data-bolge]').first()).toBeVisible({ timeout: 10_000 });
  await expect(p.getByText(/Ayrıntılı bölge hazırlanıyor/)).toHaveCount(0);

  await p.getByRole('tab', { name: 'Katmanlar' }).click();
  const liste = p.getByRole('list', { name: 'Ayrıntılı bölgeler' });
  await expect(liste).toBeVisible();
  await expect(liste.getByLabel('Bölgenin adı').first()).toHaveValue('Gümüş Koyu');
});

test('B) Bölge yeniden adlandırılır ve sayfa yenilenince yeni ad korunur', async ({ page: p }) => {
  test.setTimeout(60_000);
  await kucukDunyaAc(p);
  await bolgeOlustur(p, 'İlk Bölge');

  await p.getByRole('tab', { name: 'Katmanlar' }).click();
  const adGirdi = p.getByRole('list', { name: 'Ayrıntılı bölgeler' }).getByLabel('Bölgenin adı').first();
  await expect(adGirdi).toHaveValue('İlk Bölge');
  await adGirdi.fill('Yıldız Kıyısı');
  await adGirdi.blur();
  await expect(adGirdi).toHaveValue('Yıldız Kıyısı');

  // İşlemin kalıcı depoya yazılması için kısa bekleme, ardından yenileme.
  await p.waitForTimeout(300);
  await p.reload();
  await expect(p.getByRole('toolbar', { name: 'Harita araçları' })).toBeVisible({ timeout: 30_000 });
  await expect(p.getByText(/Arazi hazırlanıyor/)).toHaveCount(0, { timeout: 30_000 });

  await p.getByRole('tab', { name: 'Katmanlar' }).click();
  const yenilenen = p.getByRole('list', { name: 'Ayrıntılı bölgeler' }).getByLabel('Bölgenin adı').first();
  await expect(yenilenen).toHaveValue('Yıldız Kıyısı');
});

test('C) Bölgede fırça ile değişiklik yapılır; hata olmaz ve bölge görünür kalır', async ({ page: p }) => {
  test.setTimeout(60_000);
  const hatalar: string[] = [];
  p.on('pageerror', (err) => hatalar.push(`pageerror: ${err.message}`));
  p.on('console', (msg) => { if (msg.type() === 'error') hatalar.push(`console.error: ${msg.text()}`); });

  await kucukDunyaAc(p);
  await bolgeOlustur(p, 'Fırça Bölgesi');

  await p.getByRole('toolbar', { name: 'Harita araçları' }).getByRole('button', { name: 'Yükselt' }).click();
  const tuval = p.getByLabel('Üç boyutlu harita');
  const kutu = (await tuval.boundingBox())!;
  const cx = kutu.x + kutu.width / 2;
  const cy = kutu.y + kutu.height / 2;

  await p.mouse.move(cx - 10, cy);
  await p.mouse.down();
  await p.mouse.move(cx + 10, cy + 5, { steps: 5 });
  await p.mouse.up();

  await expect(p.getByText(/Arazi hazırlanıyor/)).toHaveCount(0, { timeout: 20_000 });
  await expect(p.getByText(/Ayrıntılı bölge hazırlanıyor/)).toHaveCount(0, { timeout: 20_000 });
  await expect(p.locator('svg.dunya3b-bolgeler polyline[data-bolge]').first()).toBeVisible();

  await p.getByRole('tab', { name: 'Katmanlar' }).click();
  await expect(p.getByRole('list', { name: 'Ayrıntılı bölgeler' }).getByLabel('Bölgenin adı').first()).toHaveValue('Fırça Bölgesi');
  expect(hatalar).toEqual([]);
});
