// Windows uygulamasında bu bilgisayardaki günlük yedekler (K31): kabuk (Tauri) sayfada sahte bir nesneyle taklit edilir;
// dosyalar sayfanın belleğindeki bir klasörde durur. Veri bölümü kabuğa gerçek programdaki yoldan (istemci üzerinden)
// ulaşır. Örnek adlar uydurmadır.
import { test, expect, type Page } from '@playwright/test';
import { bosEvrenTam } from './yardimci';

async function kabukla(p: Page) {
  await p.addInitScript(() => {
    const dosyalar = new Map<string, Uint8Array>();
    const w = window as unknown as Record<string, unknown>;
    w.__sahteKlasor = dosyalar;
    w.__acilanKlasor = 0;
    const yol = (alt: string, ad: string) => (alt ? `${alt}/${ad}` : ad);
    w.__TAURI_INTERNALS__ = {
      async invoke(komut: string, arg: Record<string, string> | Uint8Array, secenek?: { headers?: Record<string, string> }) {
        const a = arg as Record<string, string>;
        switch (komut) {
          case 'google_izin': return null; // saklı Google bağlantısı yok
          case 'google_cikis': return null;
          case 'yerel_yedek_yeri': return 'C:\\Users\\Yazar\\Documents\\Dünya Atlası yedekleri';
          case 'yerel_yedek_klasoru_ac': w.__acilanKlasor = (w.__acilanKlasor as number) + 1; return null;
          case 'yerel_yedek_listele':
            return [...dosyalar].filter(([y]) => (a.alt ? y.startsWith(`${a.alt}/`) : !y.includes('/')))
              .map(([y, v]) => ({ ad: a.alt ? y.slice(a.alt.length + 1) : y, boy: v.byteLength }));
          case 'yerel_yedek_oku': {
            const v = dosyalar.get(yol(a.alt, a.ad));
            if (!v) throw 'Yedek dosyası okunamadı: dosya bulunamadı.';
            return v.slice().buffer;
          }
          case 'yerel_yedek_yaz': {
            const h = secenek!.headers!;
            dosyalar.set(yol(decodeURIComponent(h.alt), decodeURIComponent(h.ad)), new Uint8Array(arg as Uint8Array));
            return null;
          }
          case 'yerel_yedek_sil': dosyalar.delete(yol(a.alt, a.ad)); return null;
        }
        throw `Command ${komut} not found`;
      },
    };
  });
}

const klasordekiler = (p: Page) => p.evaluate(() => [...(window as unknown as { __sahteKlasor: Map<string, Uint8Array> }).__sahteKlasor.keys()].sort());

test('Windows uygulamasında Yedek sekmesinde bu bilgisayardaki yedekler: yedek alınır, doğrulanır, ayrı evren olarak açılır', async ({ page: p }) => {
  await kabukla(p);
  await p.goto('/');
  await p.getByRole('button', { name: 'Yeni evren', exact: true }).click();
  await p.locator('#yeni-evren-adi').fill('Sisli Kıyı');
  await bosEvrenTam(p);
  await expect(p).toHaveURL(/#\/e\//);
  const evren = /#\/e\/([^/]+)/.exec(p.url())![1];
  await p.goto(`/#/e/${evren}/yedek`);

  const kart = p.locator('.kart', { has: p.getByRole('heading', { name: 'Bu bilgisayardaki yedekler' }) });
  await expect(kart).toBeVisible();
  await expect(kart.getByRole('checkbox', { name: 'Her gün kendiliğinden yedek al' })).toBeChecked();
  await kart.getByRole('button', { name: 'Şimdi yedekle' }).click();
  await expect(kart.getByText('geri okunup doğrulandı')).toBeVisible();
  const dosyalar = await klasordekiler(p);
  expect(dosyalar.filter((d) => d.endsWith('.zip'))).toEqual([expect.stringMatching(/^sisli-kiyi-yedek-\d{4}-\d{2}-\d{2}\.zip$/)]);
  expect(dosyalar).toContain('yedek-listesi.json');

  await kart.getByRole('button', { name: 'Klasörü aç' }).click();
  await expect.poll(() => p.evaluate(() => (window as unknown as { __acilanKlasor: number }).__acilanKlasor)).toBe(1);

  // Günlük yedek kapatılıp açılabilir.
  await kart.getByRole('checkbox').uncheck();
  await expect(kart.getByText('Bu evren için günlük yedek kapalı')).toBeVisible();
  await kart.getByRole('checkbox').check();
  await expect(kart.getByText('Bu evren için günlük yedek kapalı')).toHaveCount(0);

  await kart.getByRole('button', { name: 'Ayrı evren olarak aç' }).click();
  await expect(kart.getByText('Yedek ayrı bir evren olarak açıldı')).toBeVisible();
  await kart.getByRole('button', { name: 'Evreni aç' }).click();
  await p.goto('/');
  await expect(p.locator('button.kart h3')).toHaveCount(2);
  await expect(p.locator('button.kart h3').filter({ hasText: 'yedekten' })).toHaveCount(1);

  // Evrenler sayfasındaki "Yedekten geri yükle" kutusu klasörü söyler.
  await p.getByRole('button', { name: 'Yedekten geri yükle' }).click();
  await expect(p.getByText('Belgeler › Dünya Atlası yedekleri klasöründedir')).toBeVisible();
});

test('tarayıcıda bu bilgisayardaki yedekler kartı görünmez', async ({ page: p }) => {
  await p.goto('/');
  await p.getByRole('button', { name: 'Yeni evren', exact: true }).click();
  await p.locator('#yeni-evren-adi').fill('Sisli Kıyı');
  await bosEvrenTam(p);
  await expect(p).toHaveURL(/#\/e\//);
  const evren = /#\/e\/([^/]+)/.exec(p.url())![1];
  await p.goto(`/#/e/${evren}/yedek`);
  await expect(p.getByRole('heading', { name: 'Dosyaya tam yedek' })).toBeVisible();
  await expect(p.getByRole('heading', { name: 'Bu bilgisayardaki yedekler' })).toHaveCount(0);
  await p.goto('/');
  await p.getByRole('button', { name: 'Yedekten geri yükle' }).click();
  await expect(p.getByText('Belgeler › Dünya Atlası yedekleri klasöründedir')).toHaveCount(0);
});

async function androidSafIle(p: Page) {
  await p.addInitScript(() => {
    const dosyalar = new Map<string, Uint8Array>();
    const okumalar = new Map<number, { veri: Uint8Array; yer: number }>();
    const yazmalar = new Map<number, { alt: string; ad: string; parcalar: Uint8Array[] }>();
    let durum: { durum: 'secilmedi' | 'hazir' | 'izin_yok'; ad?: string; sonAd?: string } = { durum: 'secilmedi' };
    let no = 0;
    const yol = (alt: string, ad: string) => (alt ? `${alt}/${ad}` : ad);
    const b64Kodla = (u: Uint8Array) => {
      let s = '';
      for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, Math.min(i + 0x8000, u.length)));
      return btoa(s);
    };
    const b64Coz = (m: string) => {
      const ikili = atob(m);
      const u = new Uint8Array(ikili.length);
      for (let i = 0; i < ikili.length; i++) u[i] = ikili.charCodeAt(i);
      return u;
    };
    const w = window as unknown as Record<string, unknown>;
    w.__sahteAndroidDurum = (yeni: typeof durum) => { durum = { ...yeni }; };
    w.DunyaYedek = {
      durum: () => JSON.stringify(durum),
      klasorSec() {
        setTimeout(() => {
          durum = { durum: 'hazir', ad: 'Belgeler › Dünya Atlası yedekleri' };
          window.dispatchEvent(new CustomEvent('dunya-yedek-secildi', { detail: { durum: 'hazir', ad: durum.ad } }));
        }, 10);
        return 'acildi';
      },
      listele(alt: string) {
        if (durum.durum !== 'hazir') return JSON.stringify({ ok: false, kod: 'IZIN_YOK', mesaj: 'İzin yok' });
        const liste = [...dosyalar].filter(([y]) => (alt ? y.startsWith(`${alt}/`) : !y.includes('/')))
          .map(([y, v]) => ({ ad: alt ? y.slice(alt.length + 1) : y, boy: v.byteLength }));
        return JSON.stringify({ ok: true, dosyalar: liste });
      },
      okuBasla(alt: string, ad: string) {
        if (durum.durum !== 'hazir') return JSON.stringify({ ok: false, kod: 'IZIN_YOK', mesaj: 'İzin yok' });
        const v = dosyalar.get(yol(alt, ad));
        if (!v) return JSON.stringify({ ok: false, kod: 'YOK', mesaj: 'Dosya bulunamadı.' });
        const islem = ++no;
        okumalar.set(islem, { veri: v, yer: 0 });
        return JSON.stringify({ ok: true, islem });
      },
      okuParca(islem: number, uzunluk: number) {
        const o = okumalar.get(islem);
        if (!o) return JSON.stringify({ ok: false, kod: 'HATA', mesaj: 'Okuma yok' });
        if (o.yer >= o.veri.byteLength) { okumalar.delete(islem); return JSON.stringify({ ok: true, veri: '', bitti: true }); }
        const son = Math.min(o.yer + uzunluk, o.veri.byteLength);
        const dilim = o.veri.subarray(o.yer, son);
        o.yer = son;
        return JSON.stringify({ ok: true, veri: b64Kodla(dilim), bitti: false });
      },
      okuBitir(islem: number) { okumalar.delete(islem); return JSON.stringify({ ok: true }); },
      yazBasla(alt: string, ad: string) {
        if (durum.durum !== 'hazir') return JSON.stringify({ ok: false, kod: 'IZIN_YOK', mesaj: 'İzin yok' });
        const islem = ++no;
        yazmalar.set(islem, { alt, ad, parcalar: [] });
        return JSON.stringify({ ok: true, islem });
      },
      yazParca(islem: number, veriB64: string) {
        const y = yazmalar.get(islem);
        if (!y) return JSON.stringify({ ok: false, kod: 'HATA', mesaj: 'Yazma yok' });
        y.parcalar.push(b64Coz(veriB64));
        return JSON.stringify({ ok: true });
      },
      yazBitir(islem: number) {
        const y = yazmalar.get(islem);
        yazmalar.delete(islem);
        if (!y) return JSON.stringify({ ok: false, kod: 'HATA', mesaj: 'Yazma yok' });
        const toplam = y.parcalar.reduce((t, x) => t + x.byteLength, 0);
        const birlesik = new Uint8Array(toplam);
        let yer = 0;
        for (const x of y.parcalar) { birlesik.set(x, yer); yer += x.byteLength; }
        dosyalar.set(yol(y.alt, y.ad), birlesik);
        return JSON.stringify({ ok: true });
      },
      yazIptal(islem: number) { yazmalar.delete(islem); return JSON.stringify({ ok: true }); },
      sil(alt: string, ad: string) {
        if (durum.durum !== 'hazir') return JSON.stringify({ ok: false, kod: 'IZIN_YOK', mesaj: 'İzin yok' });
        dosyalar.delete(yol(alt, ad));
        return JSON.stringify({ ok: true });
      },
    };
  });
}

test('Android SAF yedek klasörü 3 durumlu kartı: seçilmemiş → seçili → izin kaybı → yeniden seç', async ({ page: p }) => {
  await androidSafIle(p);
  await p.goto('/');
  await p.getByRole('button', { name: 'Yeni evren', exact: true }).click();
  await p.locator('#yeni-evren-adi').fill('Kuzey Diyarı');
  await bosEvrenTam(p);
  await expect(p).toHaveURL(/#\/e\//);
  const evren = /#\/e\/([^/]+)/.exec(p.url())![1];
  await p.goto(`/#/e/${evren}/yedek`);

  // Durum 1: Klasör seçilmemiş
  const kart = p.locator('.kart', { has: p.getByRole('heading', { name: 'Bu cihazdaki yedekler' }) });
  await expect(kart).toBeVisible();
  await expect(kart.getByText('Günlük yedeklerin kaydedileceği klasör henüz seçilmedi')).toBeVisible();
  await kart.getByRole('button', { name: 'Yedek klasörü seç' }).click();

  // Durum 2: Klasör seçili (otomatik yedek varsayılan açık)
  await expect(kart.getByText('Belgeler › Dünya Atlası yedekleri')).toBeVisible();
  await expect(kart.getByRole('checkbox', { name: 'Her gün kendiliğinden yedek al' })).toBeChecked();
  await expect(kart.getByRole('button', { name: 'Klasörü değiştir' })).toBeVisible();
  await expect(kart.getByRole('button', { name: 'Klasörü aç' })).toHaveCount(0);

  await kart.getByRole('button', { name: 'Şimdi yedekle' }).click();
  await expect(kart.getByText('geri okunup doğrulandı')).toBeVisible();
  await expect(kart.getByRole('button', { name: 'Ayrı evren olarak aç' })).toBeVisible();

  // Durum 3: İzin kaybolmuş
  await p.evaluate(() => {
    (window as unknown as { __sahteAndroidDurum: (d: unknown) => void }).__sahteAndroidDurum({
      durum: 'izin_yok', sonAd: 'Belgeler › Dünya Atlası yedekleri',
    });
  });
  await kart.getByRole('button', { name: 'Şimdi yedekle' }).click();
  await expect(kart.getByText('Yedek klasörüne erişim yok — yeniden seçin.')).toBeVisible();
  await expect(kart.getByRole('button', { name: 'Şimdi yedekle' })).toBeDisabled();

  // Yeniden seçince eski yedek geri görünür
  await kart.getByRole('button', { name: 'Yedek klasörünü yeniden seç' }).click();
  await expect(kart.getByText('Belgeler › Dünya Atlası yedekleri')).toBeVisible();
  await expect(kart.getByRole('button', { name: 'Ayrı evren olarak aç' })).toBeVisible();
});
