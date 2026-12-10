// K46 Paket F: 3B harita. Örnek adlar ve resimler uydurmadır.
// RESIM=<klasör> verilirse ekran resimleri o klasöre yazılır (depoya konmaz).
import { test, expect } from '@playwright/test';
import { sahneAc } from './yardimci';

const RESIM = process.env.RESIM;

test('3B dünya: araç çubuğu 800 px yükseklikte sığar; altlık resmi seçilip oturtulur', async ({ page: p }) => {
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 1280, height: 800 });
  const evren = (await sahneAc(p, 'Liman')).match(/#\/e\/([^/]+)/)![1];
  await p.goto(`/#/e/${evren}/haritalar`);
  // Uydurma harita resmi: tarayıcıda çizilen renkli dikdörtgenler.
  const veri = await p.evaluate(() => {
    const t = document.createElement('canvas'); t.width = 800; t.height = 400;
    const c = t.getContext('2d')!;
    c.fillStyle = '#d9c9a0'; c.fillRect(0, 0, 800, 400);
    c.fillStyle = '#a0322d'; c.fillRect(100, 80, 250, 180); c.fillRect(480, 150, 200, 150);
    return t.toDataURL('image/png').split(',')[1]!;
  });
  await p.getByRole('button', { name: 'Harita yükle', exact: true }).click();
  await p.locator('input[type="file"]').setInputFiles({ name: 'eski-harita.png', mimeType: 'image/png', buffer: Buffer.from(veri, 'base64') });
  await p.getByRole('button', { name: 'Yükle', exact: true }).click();
  await expect(p).toHaveURL(/haritalar\/./,{ timeout: 15_000 });
  await p.goto(`/#/e/${evren}/haritalar`);
  await p.getByRole('button', { name: 'Üç boyutlu dünya oluştur' }).click();
  await p.getByRole('button', { name: 'Oluştur', exact: true }).click();

  const cubuk = p.getByRole('toolbar', { name: 'Harita araçları' });
  await expect(cubuk).toBeVisible({ timeout: 30_000 });
  await expect(p.getByText(/Arazi hazırlanıyor/)).toHaveCount(0, { timeout: 30_000 });
  expect(await cubuk.evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
  const k = (await cubuk.boundingBox())!;
  expect(k.y + k.height).toBeLessThanOrEqual(800);
  if (RESIM) await p.screenshot({ path: `${RESIM}/3b-arac-cubugu.png` });

  await p.getByRole('tab', { name: 'Katmanlar' }).click();
  await p.locator('.harita-cekmece select').filter({ hasText: 'eski-harita' }).selectOption({ index: 1 });
  const oturt = p.getByRole('button', { name: 'Resmi oturt…' });
  await expect(oturt).toBeEnabled({ timeout: 15_000 });
  await oturt.click();
  await expect(p.getByAltText('Oturtulacak resim')).toBeVisible();
  await expect(p.getByRole('radio', { name: 'Düz harita' })).toHaveAttribute('aria-checked', 'true');
  if (RESIM) { await p.waitForTimeout(1500); await p.screenshot({ path: `${RESIM}/3b-altlik.png` }); }
});
