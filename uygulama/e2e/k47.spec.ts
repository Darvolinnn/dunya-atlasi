// K47: tablette Drive'dan inen yeni sürümün "Güncelle" şeridi ve ayarlarda Güncelleme kartı. Kabuk ve Android köprüsü sahtedir.
import { test, expect } from '@playwright/test';

test('tablette yeni sürüm şeridi: Güncelle, ilk seferde izin, Sonra', async ({ page: p }) => {
  await p.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    const cagrilar: string[] = [];
    w.cagrilar = cagrilar;
    let izinVar = false;
    w.DunyaGuncelleme = { kur: () => { cagrilar.push('kur'); if (!izinVar) { izinVar = true; return 'izin'; } return 'tamam'; } };
    w.__TAURI_INTERNALS__ = { invoke: async (k: string) => {
      if (k === 'guncelleme_durumu') return { kurulu: 569, hazir: 600, sonDenetim: Date.now(), sonuc: 'hazir', neden: null };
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

test('köprü yoksa (Windows, tarayıcı) tablet şeridi çıkmaz', async ({ page: p }) => {
  await p.addInitScript(() => {
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = { invoke: async (k: string) => {
      if (k === 'guncelleme_durumu') return { kurulu: 569, hazir: 600, sonDenetim: Date.now(), sonuc: 'hazir', neden: null };
      if (k === 'google_izin') return null;
      throw new Error('not found');
    } };
  });
  await p.goto('/');
  await expect(p.getByRole('heading', { name: 'Evrenler' })).toBeVisible();
  await expect(p.getByText('Programın yeni sürümü indirildi')).toHaveCount(0);
});

test('indirme bitince kabuk olayıyla şerit hemen görünür', async ({ page: p }) => {
  await p.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    const dinleyiciler = new Map<number, (e: unknown) => void>();
    const olaylar = new Map<string, number[]>();
    let sonraki = 1;
    w.DunyaGuncelleme = { kur: () => 'tamam' };
    w.__TAURI_INTERNALS__ = {
      transformCallback: (cb: (e: unknown) => void) => { const id = sonraki++; dinleyiciler.set(id, cb); return id; },
      unregisterCallback: (id: number) => { dinleyiciler.delete(id); },
      invoke: async (k: string, arg?: Record<string, unknown>) => {
        if (k === 'guncelleme_durumu') return { kurulu: 569, hazir: null, sonDenetim: null, sonuc: 'bekleniyor', neden: null };
        if (k === 'plugin:event|listen') {
          const ad = String(arg?.event ?? '');
          const cb = Number(arg?.handler ?? 0);
          olaylar.set(ad, [...(olaylar.get(ad) ?? []), cb]);
          return cb;
        }
        if (k === 'plugin:event|unlisten') return null;
        if (k === 'google_izin') return null;
        throw new Error('not found');
      },
    };
    w.olayYay = (ad: string, payload: unknown) => {
      for (const id of olaylar.get(ad) ?? []) dinleyiciler.get(id)?.({ event: ad, id, payload });
    };
  });
  await p.goto('/');
  await expect(p.getByRole('heading', { name: 'Evrenler' })).toBeVisible();
  const serit = p.getByRole('status').filter({ hasText: 'Programın yeni sürümü indirildi' });
  await expect(serit).toHaveCount(0);
  await p.evaluate(() => {
    (window as unknown as { olayYay(ad: string, payload: unknown): void }).olayYay('guncelleme-durumu', {
      kurulu: 569, hazir: 577, sonDenetim: Date.now(), sonuc: 'hazir', neden: null,
    });
  });
  await expect(serit).toBeVisible();
});

test('ayarlarda Güncelleme kartı: kurulu derleme, hata nedeni ve Şimdi denetle', async ({ page: p }) => {
  await p.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    let durum: { kurulu: number; hazir: number | null; sonDenetim: number; sonuc: string; neden: string | null } = {
      kurulu: 569, hazir: null, sonDenetim: Date.now() - 60_000,
      sonuc: 'hata', neden: "Drive'da güncelleme dosyası bulunamadı.",
    };
    w.__TAURI_INTERNALS__ = {
      invoke: async (k: string) => {
        if (k === 'guncelleme_durumu') return durum;
        if (k === 'guncelleme_denetle') {
          durum = { kurulu: 569, hazir: null, sonDenetim: Date.now(), sonuc: 'guncel', neden: null };
          return durum;
        }
        if (k === 'google_izin') return null;
        throw new Error('not found');
      },
    };
  });
  await p.goto('/#/esitleme');
  const kart = p.locator('.kart').filter({ has: p.getByRole('heading', { name: 'Güncelleme' }) });
  await expect(kart).toBeVisible();
  await expect(kart).toContainText('derleme 569');
  await expect(kart).toContainText("Drive'da güncelleme dosyası bulunamadı.");
  await kart.getByRole('button', { name: 'Şimdi denetle' }).click();
  await expect(kart).toContainText('Program güncel.');
});

test('Windows: inen sürüm için kapatılabilir bilgi şeridi, tablet şeridi çıkmaz', async ({ page: p }) => {
  await p.addInitScript(() => {
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = { invoke: async (k: string) => {
      if (k === 'guncelleme_durumu') return { kurulu: 569, hazir: 600, sonDenetim: Date.now(), sonuc: 'hazir', neden: null };
      if (k === 'google_izin') return null;
      throw new Error('not found');
    } };
  });
  await p.goto('/');
  const serit = p.getByRole('status').filter({ hasText: 'Yeni sürüm (derleme 600) indi. Programı kapattığınızda kurulacak.' });
  await expect(serit).toBeVisible();
  await expect(p.getByText('Programın yeni sürümü indirildi')).toHaveCount(0);
  await serit.getByRole('button', { name: 'Tamam' }).click();
  await expect(serit).toHaveCount(0);
  await p.reload();
  await expect(p.getByRole('heading', { name: 'Evrenler' })).toBeVisible();
  await expect(p.getByText('Programı kapattığınızda kurulacak')).toHaveCount(0);
});

test('Windows: kurulumdan sonraki ilk açılışta bir kez "güncellendi" denir', async ({ page: p }) => {
  await p.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    if (!sessionStorage.getItem('sinama.kurulu')) sessionStorage.setItem('sinama.kurulu', '569');
    w.__TAURI_INTERNALS__ = { invoke: async (k: string) => {
      if (k === 'guncelleme_durumu') return { kurulu: Number(sessionStorage.getItem('sinama.kurulu')), hazir: null, sonDenetim: null, sonuc: 'bekleniyor', neden: null };
      if (k === 'google_izin') return null;
      throw new Error('not found');
    } };
  });
  await p.goto('/');
  await expect(p.getByRole('heading', { name: 'Evrenler' })).toBeVisible();
  await expect.poll(() => p.evaluate(() => localStorage.getItem('dunya.guncelleme.oncekiKurulu'))).toBe('569');
  await expect(p.getByText('Program güncellendi')).toHaveCount(0);
  await p.evaluate(() => sessionStorage.setItem('sinama.kurulu', '577'));
  await p.reload();
  const serit = p.getByRole('status').filter({ hasText: 'Program güncellendi: derleme 577.' });
  await expect(serit).toBeVisible();
  await serit.getByRole('button', { name: 'Tamam' }).click();
  await expect(serit).toHaveCount(0);
  await p.reload();
  await expect(p.getByRole('heading', { name: 'Evrenler' })).toBeVisible();
  await expect(p.getByText('Program güncellendi')).toHaveCount(0);
});

test('tarayıcıda (kabuk yok) Windows güncelleme şeridi çıkmaz', async ({ page: p }) => {
  await p.goto('/');
  await expect(p.getByRole('heading', { name: 'Evrenler' })).toBeVisible();
  await expect(p.getByText('Programı kapattığınızda kurulacak')).toHaveCount(0);
  await expect(p.getByText('Program güncellendi')).toHaveCount(0);
});
