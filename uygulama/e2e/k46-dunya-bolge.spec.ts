// K46: 3B haritada ayrıntılı bölge (§8.8). Örnek adlar uydurmadır.
// RESIM=<klasör> verilirse ekran resmi o klasöre yazılır (depoya konmaz).
import { test, expect, type Page } from '@playwright/test';
import { sahneAc } from './yardimci';

const RESIM = process.env.RESIM;

test('3B dünya: ayrıntılı bölge açılır, listede durur, yenileyince kalır, kaldırılır ve Geri al ile döner', async ({ page: p }) => {
  test.setTimeout(240_000);
  await p.setViewportSize({ width: 1280, height: 800 });
  const evren = (await sahneAc(p, 'Liman')).match(/#\/e\/([^/]+)/)![1];
  await p.goto(`/#/e/${evren}/haritalar`);
  await p.getByRole('button', { name: 'Üç boyutlu dünya oluştur' }).click();
  await p.getByRole('button', { name: 'Oluştur', exact: true }).click();
  const cubuk = p.getByRole('toolbar', { name: 'Harita araçları' });
  await expect(cubuk).toBeVisible({ timeout: 30_000 });
  const hazir = () => expect(p.getByText(/hazırlanıyor/)).toHaveCount(0, { timeout: 90_000 });
  await hazir();

  await cubuk.getByRole('button', { name: 'Ayrıntılı bölge' }).click();
  expect(await cubuk.evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
  // İki köşe; Esc ilkinden vazgeçirir.
  const t = (await p.locator('.dunya3b canvas').first().boundingBox())!;
  const orta = { x: t.x + t.width / 2, y: t.y + t.height / 2 };
  await p.mouse.click(orta.x - 20, orta.y - 20);
  await expect(p.getByText('Şimdi karşı köşeyi tıklayın.')).toBeVisible();
  await p.keyboard.press('Escape');
  await expect(p.getByText('Şimdi karşı köşeyi tıklayın.')).toHaveCount(0);
  await p.mouse.click(orta.x - 60, orta.y - 60);
  await p.mouse.click(orta.x + 60, orta.y + 60);
  await expect(p.getByLabel('Ayrıntı', { exact: true })).toHaveValue('1000');
  await p.getByLabel('Ayrıntı', { exact: true }).selectOption('100');
  await expect(p.getByText(/Bu yer seçilen ayrıntı için çok büyük/)).toBeVisible();
  await expect(p.getByRole('button', { name: 'Bölgeyi aç' })).toBeDisabled();
  await p.getByRole('button', { name: 'Vazgeç' }).click();
  // Merkez ve kenarla küçük bir yer.
  await p.getByLabel(/^Kenar/).fill('60');
  await p.getByRole('button', { name: 'Görünümün ortasına kur' }).click();
  await p.getByLabel('Ad', { exact: true }).fill('Gümüş Koyu');
  await expect(p.getByLabel('Ayrıntı', { exact: true })).toHaveValue('100');
  await p.getByRole('button', { name: 'Bölgeyi aç' }).click();
  await expect(p.locator('polyline[data-bolge]').first()).toBeAttached({ timeout: 15_000 });
  await hazir();

  await p.getByRole('tab', { name: 'Katmanlar' }).click();
  const liste = p.getByRole('list', { name: 'Ayrıntılı bölgeler' });
  await expect(liste.getByLabel('Bölgenin adı')).toHaveValue('Gümüş Koyu');
  await p.getByLabel('Bölge sınırları').uncheck();
  await expect(p.locator('polyline[data-bolge]')).toHaveCount(0);
  await p.getByLabel('Bölge sınırları').check();

  await p.reload();
  await expect(cubuk).toBeVisible({ timeout: 30_000 });
  await hazir();
  await p.getByRole('tab', { name: 'Katmanlar' }).click();
  await expect(liste.getByLabel('Bölgenin adı')).toHaveValue('Gümüş Koyu');
  await liste.getByRole('button', { name: 'Git' }).click();
  await hazir();
  // Bölgede fırça: yarıçap 1 km'ye kadar iner.
  await cubuk.getByRole('button', { name: 'Yükselt' }).click();
  await p.getByRole('tab', { name: 'Arazi' }).click();
  await expect(p.locator('input[type="range"][min="1"]')).toBeVisible({ timeout: 30_000 });
  await p.locator('input[type="range"][min="1"]').fill('8');
  const c = (await p.locator('.dunya3b canvas').first().boundingBox())!;
  await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await p.mouse.down();
  await p.mouse.move(c.x + c.width / 2 + 40, c.y + c.height / 2, { steps: 8 });
  await p.mouse.up();
  const geriAl = p.getByRole('button', { name: /Geri al/ }).first();
  await expect(geriAl).toBeEnabled();
  await hazir();
  await p.waitForTimeout(1500);
  if (RESIM) await p.screenshot({ path: `${RESIM}/bolge-ekran.png` });

  await p.getByRole('tab', { name: 'Katmanlar' }).click();
  p.once('dialog', (d) => void d.accept());
  await liste.getByRole('button', { name: 'Kaldır' }).click();
  await expect(liste).toHaveCount(0);
  await geriAl.click();
  await expect(liste.getByLabel('Bölgenin adı')).toHaveValue('Gümüş Koyu');
});

/** Küçük bir disk dünya: iki köşeyle yüzeyin yarısından geniş yer seçilebilir. */
async function diskAc(p: Page) {
  await p.setViewportSize({ width: 1280, height: 800 });
  const evren = (await sahneAc(p, 'Liman')).match(/#\/e\/([^/]+)/)![1];
  await p.goto(`/#/e/${evren}/haritalar`);
  await p.getByRole('button', { name: 'Üç boyutlu dünya oluştur' }).click();
  await p.locator('.sekil-karti', { hasText: 'Düz dünya' }).click();
  await p.getByLabel('Diskin yarıçapı (km)').fill('50');
  await p.getByRole('button', { name: 'Oluştur', exact: true }).click();
  const cubuk = p.getByRole('toolbar', { name: 'Harita araçları' });
  await expect(cubuk).toBeVisible({ timeout: 30_000 });
  const hazir = () => expect(p.getByText(/hazırlanıyor/)).toHaveCount(0, { timeout: 90_000 });
  await hazir();
  await cubuk.getByRole('button', { name: 'Ayrıntılı bölge' }).click();
  return { cubuk, hazir };
}

test('3B bölge: yeniden hesap sürerken Geri al bölgeyi yeniden istetir', async ({ page: p }) => {
  test.setTimeout(240_000);
  // Bölge istekleri sayılır; `bolgeTut` açıkken çalışana gönderilmez (yeni bölge "henüz gelmedi" durumu).
  await p.addInitScript(() => {
    const w = window as unknown as { bolgeTut: boolean; bolgeIstegi: number };
    w.bolgeTut = false; w.bolgeIstegi = 0;
    const asil = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker, m: unknown, ...x: unknown[]) {
      if ((m as { bolgeKodu?: string })?.bolgeKodu) { w.bolgeIstegi++; if (w.bolgeTut) return; }
      return (asil as (...a: unknown[]) => void).call(this, m, ...x);
    } as typeof Worker.prototype.postMessage;
  });
  const sayi = () => p.evaluate(() => (window as unknown as { bolgeIstegi: number }).bolgeIstegi);
  const tut = (x: boolean) => p.evaluate((x) => { (window as unknown as { bolgeTut: boolean }).bolgeTut = x; }, x);
  const { cubuk, hazir } = await diskAc(p);
  await p.getByRole('spinbutton', { name: 'Kenar km' }).fill('20');
  await p.getByRole('button', { name: 'Görünümün ortasına kur' }).click();
  await p.getByRole('button', { name: 'Bölgeyi aç' }).click();
  await expect.poll(sayi).toBeGreaterThan(0);
  await p.waitForTimeout(500);
  await hazir();
  await cubuk.getByRole('button', { name: 'Yükselt' }).click();
  await expect(p.locator('input[type="range"][min="1"]')).toBeVisible({ timeout: 30_000 });
  await p.locator('input[type="range"][min="1"]').fill('3');
  await tut(true);
  const once = await sayi();
  const c = (await p.locator('.dunya3b canvas').first().boundingBox())!;
  await p.mouse.click(c.x + c.width / 2, c.y + c.height / 2);
  await expect.poll(sayi).toBe(once + 1);
  await tut(false);
  await p.keyboard.press('Control+z');
  await expect.poll(sayi, { timeout: 10_000 }).toBe(once + 2);
});

test('3B bölge: yüzeyin yarısından geniş seçim uyarır ve açılmaz', async ({ page: p }) => {
  test.setTimeout(240_000);
  await diskAc(p);
  const t = (await p.locator('.dunya3b canvas').first().boundingBox())!;
  const x = t.x + t.width / 2, y = t.y + t.height / 2, a = t.height * 0.38;
  await p.mouse.click(x - 150, y - a);
  await p.mouse.click(x + 50, y + a);
  await expect(p.getByText(/Yaklaşık .* km/)).toBeVisible();
  await expect(p.getByText(/yarısından geniş/)).toBeVisible();
  await expect(p.getByRole('button', { name: 'Bölgeyi aç' })).toBeDisabled();
});
