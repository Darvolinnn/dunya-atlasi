// GitHub derlemesinin son adımı (K47, DEVIR §0.35): `main`'in kurulum dosyasını kullanıcının Drive'ındaki programa ait
// gizli klasöre (drive.appdata) koyar; program oradan kendiliğinden güncellenir (`src-tauri/src/guncelleme.rs`).
// Kullanım: node betikler/drive-guncelleme-yukle.mjs <dosya> <Drive'daki ad> <derleme numarası>
// Gizli değerler (GitHub): GOOGLE_MASAUSTU_ISTEMCI, GOOGLE_MASAUSTU_GIZLI (programın Google istemcisi; aynı istemci
// olmalı, yoksa program dosyayı göremez) ve GOOGLE_GUNCELLEME_ANAHTARI (kullanıcının yenileme anahtarı).
// Dosya aynı adla varsa içeriği değiştirilir; derleme numarası ve SHA-256 parmak izi dosyanın Drive bilgilerine
// (`appProperties`) yazılır. Bilgiler içerikle birlikte, yükleme tamamlanınca değişir: program yarım dosya görmez.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const [dosya, ad, derleme] = process.argv.slice(2);
const { GOOGLE_MASAUSTU_ISTEMCI: istemci, GOOGLE_MASAUSTU_GIZLI: gizli, GOOGLE_GUNCELLEME_ANAHTARI: anahtar } = process.env;
if (!dosya || !/^[a-z0-9.-]+$/.test(ad ?? '') || !/^\d+$/.test(derleme ?? '')) {
  console.error('Kullanım: drive-guncelleme-yukle.mjs <dosya> <ad> <derleme>');
  process.exit(2);
}
if (!istemci || !gizli || !anahtar) {
  console.log('::warning::GOOGLE_GUNCELLEME_ANAHTARI ya da Google istemcisi yok; Drive\'a güncelleme konmadı.');
  process.exit(0);
}

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
async function dene(is, kez = 4) {
  for (let i = 1; ; i++) {
    try { return await is(); } catch (e) {
      if (i >= kez) throw e;
      console.log(`Yeniden deneniyor (${i}): ${e.message}`);
      await bekle(5000 * i);
    }
  }
}
async function json(r, ne) {
  if (!r.ok) throw new Error(`${ne}: ${r.status} ${await r.text()}`);
  return r.json();
}

const icerik = readFileSync(dosya);
const sha256 = createHash('sha256').update(icerik).digest('hex');

const jeton = (await dene(async () => json(await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  body: new URLSearchParams({ client_id: istemci, client_secret: gizli, refresh_token: anahtar, grant_type: 'refresh_token' }),
}), 'Google jetonu'))).access_token;
const yetki = { Authorization: `Bearer ${jeton}` };

const q = new URLSearchParams({ spaces: 'appDataFolder', q: `name = '${ad}' and trashed = false`, fields: 'files(id,appProperties)' });
const { files } = await dene(async () => json(await fetch(`https://www.googleapis.com/drive/v3/files?${q}`, { headers: yetki }), 'Drive listesi'));
const var_ = files[0];
// Fazlası varsa (eski bir yarışmadan) silinir; program zaten en yüksek derlemeyi seçer.
for (const f of files.slice(1)) await fetch(`https://www.googleapis.com/drive/v3/files/${f.id}`, { method: 'DELETE', headers: yetki });

const bilgi = { appProperties: { derleme, sha256 } };
await dene(async () => {
  const oturum = await fetch(
    var_ ? `https://www.googleapis.com/upload/drive/v3/files/${var_.id}?uploadType=resumable`
      : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable',
    {
      method: var_ ? 'PATCH' : 'POST',
      headers: { ...yetki, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'application/octet-stream', 'X-Upload-Content-Length': String(icerik.length) },
      body: JSON.stringify(var_ ? bilgi : { ...bilgi, name: ad, parents: ['appDataFolder'] }),
    });
  if (!oturum.ok) throw new Error(`Yükleme oturumu: ${oturum.status} ${await oturum.text()}`);
  const yer = oturum.headers.get('location');
  const sonuc = await json(await fetch(yer, { method: 'PUT', headers: { 'Content-Length': String(icerik.length) }, body: icerik }), 'Yükleme');
  console.log(`Drive'a kondu: ${ad} (${sonuc.id}), derleme ${derleme}, ${icerik.length} bayt, sha256 ${sha256}`);
});
