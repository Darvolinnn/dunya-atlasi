// K47: tablette Drive'dan inen yeni sürümün "Güncelle" şeridi. Kabuk ve Android köprüsü sahtedir.
import { test, expect } from '@playwright/test';

test('tablette yeni sürüm şeridi: Güncelle, ilk seferde izin, Sonra', async ({ page: p }) => {
  await p.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    const cagrilar: string[] = [];
    w.cagrilar = cagrilar;
    let izinVar = false;
    w.DunyaGuncelleme = { kur: () => { cagrilar.push('kur'); if (!izinVar) { izinVar = true; return 'izin'; } return 'tamam'; } };
    w.__TAURI_INTERNALS__ = { invoke: async (k: string) => {
      if (k === 'guncelleme_durumu') return { derleme: 600 };
      if (k === 'google_izin') return null;
      throw new Error('not found');
    } };
  });
  await p.goto('/');
  const serit = p.getByRole('status').filter({ hasText: 'Programın yeni sürümü indirildi' });
  await expect(serit).toBeVisible();
  await serit.getByRole('button', { name: 'Güncelle' }).click();
  await expect(serit).toContainText('Bu kaynaktan izin ver');
  await serit.getByRole('button', { name: 'Güncelle' }).click();
  await expect(serit).not.toContainText('Bu kaynaktan izin ver');
  expect(await p.evaluate(() => (window as unknown as { cagrilar: string[] }).cagrilar)).toEqual(['kur', 'kur']);
  await serit.getByRole('button', { name: 'Sonra' }).click();
  await expect(serit).toHaveCount(0);
});

test('köprü yoksa (Windows, tarayıcı) şerit çıkmaz', async ({ page: p }) => {
  await p.addInitScript(() => {
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = { invoke: async (k: string) => {
      if (k === 'guncelleme_durumu') return { derleme: 600 };
      if (k === 'google_izin') return null;
      throw new Error('not found');
    } };
  });
  await p.goto('/');
  await expect(p.getByRole('heading', { name: 'Evrenler' })).toBeVisible();
  await expect(p.getByText('Programın yeni sürümü indirildi')).toHaveCount(0);
});
