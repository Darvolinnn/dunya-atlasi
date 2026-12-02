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
