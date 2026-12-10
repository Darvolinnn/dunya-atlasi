// Araziyi arka planda kurar (§8.8: hesap program donmadan, arka planda yürür). Kendiliğinden üretim satır satır
// birkaç yardımcı çalışana bölünür; sonuç bölünmeden bağımsızdır (her hücre yalnız kendi yerinden hesaplanır).
import { araziKur, bosArazi, uretimBitir, type Arazi, type AraziIslemi, type UretimAyari } from '../../alan/dunya3b/arazi';
import { bolgeGeneli, bolgeKurParcali, type Bolge } from '../../alan/dunya3b/bolge';
import { izgaraBoyutu, type Sekil } from '../../alan/dunya3b/sekil';
import { AraziOnbellegi, bolgeAlVeyaKur } from './arazi-onbellegi';
import { YARDIMCI, yardimciyaVer } from './yardimci-havuzu';

export interface AraziIstegi {
  no: number;
  dunyaId?: string;
  islemKodlari?: string[];
  sekil: Sekil;
  uretim: UretimAyari | null;
  islemler: AraziIslemi[];
}

/**
 * Ayrıntılı bölge isteği. Yanıtlar genel arazininkilerle karışmasın diye `bolgeNo` taşır:
 * {bolgeNo, oran} ilerleme, {bolgeNo, bolge} ızgara, {bolgeNo, hata}. Yeni istek öncekini bıraktırır.
 */
export interface BolgeIstegi extends AraziIstegi { bolge: Bolge; bolgeKodu: string }

const gonder = (m: unknown, t?: Transferable[]) => (self as unknown as Worker).postMessage(m, t ?? []);
const onbellek = new AraziOnbellegi();
type Uretim = { e: Float32Array; d: Float32Array };
let sonUretim: { anahtar: string; soz: Promise<Uretim> } | null = null;

/** Üretimin ham değerleri; aynı ayar için (sürmekte olan dahil) bir kez hesaplanır. */
function uret(sekil: Sekil, ayar: UretimAyari, ilerleme: (oran: number) => void): Promise<Uretim> {
  const anahtar = JSON.stringify([sekil, ayar]);
  if (sonUretim?.anahtar === anahtar) return sonUretim.soz;
  const { en, boy } = izgaraBoyutu(sekil);
  const e = new Float32Array(en * boy), d = new Float32Array(en * boy);
  const PARCA = 32; // satır öbeği
  const toplam = Math.ceil(boy / PARCA);
  let sira = 0, biten = 0;
  const kol = async () => {
    while (sira < toplam) {
      const j0 = sira++ * PARCA, j1 = Math.min(boy, j0 + PARCA);
      const r = await yardimciyaVer<Uretim>({ tur: 'uretim', sekil, ayar, en, boy, j0, j1 });
      e.set(r.e, j0 * en); d.set(r.d, j0 * en);
      ilerleme(++biten / toplam);
    }
  };
  const soz = Promise.all(Array.from({ length: YARDIMCI }, kol)).then(() => ({ e, d }));
  sonUretim = { anahtar, soz };
  soz.catch(() => { if (sonUretim?.soz === soz) sonUretim = null; });
  return soz;
}

let sonTaban: { anahtar: string; arazi: Arazi } | null = null;

/** Yalnız üretimi yapılmış genel arazi (bölge bunun üstüne kurulur). */
async function tabanAl(sekil: Sekil, ayar: UretimAyari | null, ilerleme: (oran: number) => void): Promise<Arazi> {
  const anahtar = JSON.stringify([sekil, ayar]);
  if (sonTaban?.anahtar === anahtar) return sonTaban.arazi;
  let arazi;
  if (ayar) {
    const { e, d } = await uret(sekil, ayar, ilerleme);
    arazi = uretimBitir(sekil, ayar, e, d);
  } else arazi = bosArazi(sekil);
  sonTaban = { anahtar, arazi };
  return arazi;
}

let sonBolgeNo = 0;
async function bolgeIstegi({ no, dunyaId, sekil, uretim, islemler, bolge, bolgeKodu }: BolgeIstegi): Promise<void> {
  sonBolgeNo = no;
  const iptal = () => no !== sonBolgeNo;
  const oran = (o: number) => { if (!iptal()) gonder({ bolgeNo: no, oran: o }); };
  try {
    const taban = await tabanAl(sekil, uretim, (o) => oran(0.3 * o));
    if (iptal()) return;
    const genel = bolgeGeneli(taban, islemler);
    const { arazi: a } = await bolgeAlVeyaKur(onbellek, { dunyaId: dunyaId ?? '', bolgeKodu, sekil, uretim, bolge, genel }, () =>
      bolgeKurParcali(taban, genel, bolge, uretim?.tohum ?? 0, {
        parca: 64, esZamanli: YARDIMCI, yap: yardimciyaVer, iptal, ilerleme: (o) => oran(0.3 + 0.7 * o),
      }));
    if (!a || iptal()) return;
    gonder({ bolgeNo: no, bolge: a }, [a.h.buffer, a.su.buffer, a.suSeviyesi.buffer]);
  } catch (h) {
    console.error(h);
    if (!iptal()) gonder({ bolgeNo: no, hata: 'Ayrıntılı bölge hazırlanamadı.' });
  }
}

let sonNo = 0;
self.onmessage = async (m: MessageEvent<AraziIstegi | BolgeIstegi>) => {
  if ('bolge' in m.data) return bolgeIstegi(m.data);
  const { no, dunyaId, islemKodlari, sekil, uretim, islemler } = m.data;
  sonNo = no;
  const girdi = dunyaId ? { dunyaId, sekil, uretim, islemler, islemKodlari } : null;
  if (girdi) {
    const hazir = await onbellek.al(girdi);
    if (no !== sonNo) return;
    if (hazir) {
      gonder({ no, arazi: hazir }, [hazir.h.buffer, hazir.su.buffer, hazir.suSeviyesi.buffer]);
      return;
    }
  }
  let hazir;
  if (uretim) {
    const { e, d } = await uret(sekil, uretim, (o) => { if (no === sonNo) gonder({ no, oran: 0.85 * o }); });
    if (no !== sonNo) return;
    hazir = uretimBitir(sekil, uretim, e, d);
  }
  const a = araziKur(sekil, uretim, islemler, (oran) => gonder({ no, oran: 0.85 + 0.15 * oran }), hazir);
  if (no !== sonNo) return;
  const sonuc = { sekil: a.sekil, en: a.en, boy: a.boy, h: a.h, su: a.su, suSeviyesi: a.suSeviyesi, nehirler: a.nehirler };
  if (girdi) await onbellek.kaydet(girdi, sonuc);
  if (no !== sonNo) return;
  gonder({ no, arazi: sonuc }, [sonuc.h.buffer, sonuc.su.buffer, sonuc.suSeviyesi.buffer]);
};
