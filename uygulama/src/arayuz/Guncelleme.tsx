// Tablet uygulamasında programın yeni sürümü (K47): kabuk yeni sürümü Drive'dan kendiliğinden indirir
// (`src-tauri/src/guncelleme.rs`). Android sessiz kuruluma izin vermediği için indirilince üstte bir şerit çıkar;
// "Güncelle"ye dokununca Android'in "Yükle" sorusu gelir. Windows'ta şerit yoktur: orada program kapanınca kendiliğinden kurulur.
import { useEffect, useState } from 'preact/hooks';
import { kabuk } from '../veri/kabuk';

/** Android etkinliğinin sayfaya verdiği kurulum köprüsü (`MainActivity.kt`). */
type Kopru = { kur(): string };
const kopru = () => (globalThis as { DunyaGuncelleme?: Kopru }).DunyaGuncelleme;

/** Yeni sürüm bu süreyle bir yeniden sorulur (kabuk birkaç saatte bir Drive'a bakar). */
const SORMA_ARALIGI = 10 * 60_000;

export function GuncellemeSeridi() {
  const [hazir, setHazir] = useState(false);
  const [sonra, setSonra] = useState(false);
  const [not, setNot] = useState<string | null>(null);

  useEffect(() => {
    const k = kabuk();
    if (!k || !kopru()) return;
    let bitti = false;
    const sor = () => void k.invoke<{ derleme: number } | null>('guncelleme_durumu')
      .then((d) => { if (!bitti) setHazir(!!d); })
      .catch(() => {});
    sor();
    const z = setInterval(sor, SORMA_ARALIGI);
    const gorunur = () => { if (document.visibilityState === 'visible') sor(); };
    document.addEventListener('visibilitychange', gorunur);
    return () => { bitti = true; clearInterval(z); document.removeEventListener('visibilitychange', gorunur); };
  }, []);

  if (!hazir || sonra) return null;
  const guncelle = () => {
    const s = kopru()?.kur();
    if (s === 'izin') setNot('Açılan sayfada "Bu kaynaktan izin ver"i açıp geri dönün, sonra yeniden "Güncelle"ye dokunun. Bu yalnız ilk seferde sorulur.');
    else if (s === 'yok') { setHazir(false); setNot(null); }
    else setNot(null);
  };
  return (
    <div class="esitleme-seridi" role="status">
      <span>Programın yeni sürümü indirildi. Evrenleriniz olduğu gibi kalır.</span>
      <button class="dugme ana" onClick={guncelle}>Güncelle</button>
      <button class="dugme" onClick={() => setSonra(true)}>Sonra</button>
      {not && <span>{not}</span>}
    </div>
  );
}
