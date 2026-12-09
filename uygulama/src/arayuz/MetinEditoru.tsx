// Serbest metin editörü (ProseMirror). Metin çalışana parça listesi olarak gider; çalışan bunu Automerge
// belgesine tek değişiklik olarak yazar (TK2). Otomatik kaydetme: yazmaya ara verilince ya da en geç
// birkaç saniyede bir; sekme gizlenince hemen. Kayda geçmemiş yazı ayrıca kurtarma taslağında durur (§10.7).
import { KAPANIS_OLAYI } from '../veri/kabuk';
import { useEffect, useRef, useState } from 'preact/hooks';
import { EditorState, TextSelection, type Command, type Transaction } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { history, undo, redo } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { baseKeymap, toggleMark, setBlockType, wrapIn, lift } from 'prosemirror-commands';
import { Slice, type Node as PmNode } from 'prosemirror-model';
import { pmNodeToSpans } from '@automerge/prosemirror';
import { duzMetindenSpans, metinSemasi, isaretKodlari, isaretKodu, spanlardanBelge } from '../alan/metin-sema';
import { saatYaz } from '../alan/islem-metni';
import { kelimeSay } from '../alan/kelime';
import type { Istemci } from '../veri/istemci';
import type { BaglamParcasi, BaglamParcasiTanimi, IsaretAlani, KisaKayit, KullanimBicimi, MetinKullanimi, Spans } from '../veri/api';
import { BaglantiSecici, type Secim, type SeciciTutamagi } from './BaglantiSecici';
import { katla } from '../alan/turkce';
import { bagAraligi, baglantiEklentisi, bagTuru, type SeciciIstegi } from './baglanti-eklentisi';
import { git } from './Uygulama';
import { useCalisma } from './Calisma';
import { TurSecici } from './ortak';
import { BaglamParcasiFormu, parcaYazisi } from './BaglamParcasi';
import { KullanimSeridi, MetinAlFormu } from './MetinKullanim';
import { BagsizAdlar } from './BagsizAdlar';
import { sozlukAnahtari, sozlukEklentisi } from './sozluk-eklentisi';
import { TerimKarti, useSozlukBilgisi } from './TerimKarti';
import { uzunCizgiEklentisi } from './uzun-cizgi';
import { tirnakEklentisi } from './tirnak';
import { dipnotAraligi, dipnotNumarasi, dipnotYaz, dipnotYeri } from './dipnot';
import { KESILEN_OLAYI, kesilenEklentisi } from './kesilen-eklentisi';
import { daktiloEklentisi } from './daktilo';
import { kalemIsaretle } from './kalem-durumu';
import { useKip } from './kip';
import { AcilirMenu } from './AcilirMenu';
import { okumaSuzgecleri } from './okuma-suzgecleri';
import { acilistaTaslak, kayittanSonraTemel, kurtarmaAnahtari, taslakAnahtari, taslakSil, taslakYaz, type Taslak, type TaslakDeposu } from './taslak';

const sema = metinSemasi.schema;
const ARA = 1200;        // yazmaya bu kadar ara verilince kaydedilir
const EN_GEC = 8000;     // sürekli yazarken bile en geç bu aralıkla kaydedilir
const YENIDEN_DENEME = [5000, 15000, 30000, 60000]; // kaydedilemeyen yazı bu aralıklarla yeniden denenir

/** Taslaklar çalışan üzerinden bu cihazın veritabanına yazılır (ani kapanmada kaybolmaz). */
const taslakDeposu = (istemci: Istemci): TaslakDeposu => ({
  oku: (anahtar) => istemci.iste('taslakOku', { anahtar }),
  yaz: async (anahtar, deger) => { await istemci.iste('taslakYaz', { anahtar, deger }); },
  sil: async (anahtar) => { await istemci.iste('taslakSil', { anahtar }); },
});

export const belgeYap = (spans: Spans): PmNode => spanlardanBelge(spans);
const isaretTuru = sema.marks.isaret;

/** İmlecin bulunduğu yerdeki işaret kodları. */
function imlectekiIsaretler(state: EditorState): string[] {
  const { $from, empty, from, to } = state.selection;
  const kodlar = new Set<string>();
  if (empty) { for (const m of [...$from.marks(), ...($from.nodeAfter?.marks ?? [])]) if (m.type === isaretTuru) isaretKodlari(m.attrs.kodlar).forEach((k) => kodlar.add(k)); }
  else state.doc.nodesBetween(from, to, (n) => { if (n.isText) isaretKodlari(isaretTuru.isInSet(n.marks)?.attrs.kodlar).forEach((k) => kodlar.add(k)); });
  return [...kodlar].sort();
}
type IsaretOzeti = { kod: string; hedef: KisaKayit | null; hedefAlanAdi: string | null; iddia: string; kritik: boolean };
type IsaretFormu = { from: number; to: number; belge: PmNode; hedef: Secim | null; alanlar: IsaretAlani[]; hedefAlan: string; iddia: string; kritik: boolean; hata: string | null;
  /** "Bilgiye dayanıyor" (K38, C3): kişi ve onun bilgi kayıtlarından biri seçilir. */
  bilgi?: boolean };

const KISAYOLLAR: Record<string, Command> = {
  'Mod-z': undo, 'Mod-y': redo, 'Shift-Mod-z': redo,
  'Mod-b': toggleMark(sema.marks.strong), 'Mod-i': toggleMark(sema.marks.em),
};

type Durum = { tur: 'kayitli'; zaman: number | null } | { tur: 'bekliyor' } | { tur: 'kaydediliyor' } | { tur: 'hata'; mesaj: string; taslak?: boolean };

export interface EditorDenetimi {
  kaydet(): Promise<void>;
  /** İmlecin yeri ve kaydedilmiş metnin sürümü (sahneyi bölmek için; önce kaydedilir). */
  imlec(): { konum: number; temel: string[] } | null;
  /** Metni kaydedilmiş hâlinden yeniden okur. */
  yenile(): Promise<void>;
  /** Düz metni imlecin yerine ekler (kesilen parçayı geri koymak için); her satır bir paragraftır. */
  ekle(metin: string): boolean;
  /** "Metin al" penceresini açar (yazma ekranında "Sahne ⋯" menüsünden, §5.11). */
  metinAl(): void;
}

export function MetinEditoru({ istemci, evren, kayit, alan = 'govde', denetim, baslangic, saltOkunur = false, baglamParcalari = false, parcaDegisti, kelimeDegisti, bosYardim, metinAlMenude = false }: {
  istemci: Istemci; evren: string; kayit: string; alan?: string; denetim?: { current: EditorDenetimi | null };
  /** Sahne metni: seçili parçaya ayrı bağlam verilebilir (F29). */
  baglamParcalari?: boolean;
  /** İmlecin bulunduğu bağlam parçası değişince. */
  parcaDegisti?: (kod: string | null) => void;
  /** Sabit sürümde metin değiştirilemez. */
  saltOkunur?: boolean;
  /** Kaldığın yere dönülüyorsa imlecin konumu. */
  baslangic?: number | null;
  /** Kelime sayısı değişince (K28 sessiz sayaç). */
  kelimeDegisti?: (n: number) => void;
  /** Metin boşken metin alanında soluk duran, yazınca kaybolan yardım (K28). */
  bosYardim?: preact.ComponentChildren;
  /** Yazma ekranında "Metin al" çubukta değil "Sahne ⋯" menüsündedir (§5.11). */
  metinAlMenude?: boolean;
}) {
  const calisma = useCalisma();
  const calismaRef = useRef(calisma);
  calismaRef.current = calisma;
  const kap = useRef<HTMLDivElement>(null);
  const [durum, setDurum] = useState<Durum>({ tur: 'kayitli', zaman: null });
  const [hazir, setHazir] = useState(false);
  const [kelime, setKelime] = useState<number | null>(null);
  const kelimeZamani = useRef<ReturnType<typeof setTimeout> | null>(null);
  const kelimeSay_ = (doc: PmNode) => {
    if (kelimeZamani.current) clearTimeout(kelimeZamani.current);
    kelimeZamani.current = setTimeout(() => setKelime(kelimeSay(doc.textBetween(0, doc.content.size, ' ', ' '))), 250);
  };
  const kelimeRef = useRef(kelimeDegisti); kelimeRef.current = kelimeDegisti;
  useEffect(() => { if (kelime !== null) kelimeRef.current?.(kelime); }, [kelime]);
  useEffect(() => () => { if (kelimeZamani.current) clearTimeout(kelimeZamani.current); }, []);
  // Bağlantısız ad önerisi (K29) yalnız kaydedilmiş metne bakar; yazarken liste değişmez.
  const [kayitliBelge, setKayitliBelge] = useState<PmNode | null>(null);
  useEffect(() => { if (hazir && durum.tur === 'kayitli' && gorunum.current) setKayitliBelge(gorunum.current.state.doc); }, [hazir, durum]);
  const [aracDurumu, setAracDurumu] = useState(0);
  const yuzenRef = useRef<HTMLDivElement>(null);
  const gorunum = useRef<EditorView | null>(null);
  // Sözlük kelimeleri ve bağlantıların kısa kartı (K37).
  const sozluk = useSozlukBilgisi(istemci, evren, hazir, (adlar) => { const v = gorunum.current; if (v) v.dispatch(v.state.tr.setMeta(sozlukAnahtari, adlar).setMeta('addToHistory', false)); });
  // Birleşik bağlantı kartı (§5.3, K43): sözlük kelimesinde ve bağlantıda aynı kart; bagPos yalnız gerçek bağlantıda
  // vardır ve "Bağlantıyı kaldır" yalnız o zaman görünür.
  const [terimKarti, setTerimKarti] = useState<{ kod: string; yer: DOMRect; bagPos: number | null } | null>(null);
  const kartZamani = useRef<ReturnType<typeof setTimeout> | null>(null);
  const kartAc = (kod: string | null, yer?: DOMRect, el?: HTMLElement) => {
    if (kartZamani.current) clearTimeout(kartZamani.current);
    if (kod && yer) {
      let bagPos: number | null = null;
      if (el?.matches('a.bag') && gorunum.current) try { bagPos = gorunum.current.posAtDOM(el, 0); } catch { /* yok */ }
      setTerimKarti({ kod, yer, bagPos });
    } else kartZamani.current = setTimeout(() => setTerimKarti(null), 250);
  };
  /** Seçimin nasıl yapıldığı: yüzen çubuk yalnız fareyle seçimde açılır (§5.11). */
  const secimKaynagi = useRef<'fare' | 'kalem' | 'dokunma' | 'klavye'>('klavye');
  const yanDugme = useRef(false);
  const kip = useKip(evren);
  type AcikSecici = SeciciIstegi & { konum: { left: number; top: number }; canli?: boolean };
  const [secici, setSeciciDurumu] = useState<AcikSecici | null>(null);
  const seciciRef = useRef<AcikSecici | null>(null);
  const saltRef = useRef(saltOkunur);
  useEffect(() => { saltRef.current = saltOkunur; const v = gorunum.current; if (v) v.updateState(v.state); }, [saltOkunur]);
  const tutamak = useRef<SeciciTutamagi | null>(null);
  const setSecici = (x: AcikSecici | null) => { seciciRef.current = x; setSeciciDurumu(x); };
  /** Bölme (§9.5): seçili parça yeni kayda dönüşür, yerinde ona bağlantı kalır. */
  const [ayirma, setAyirma] = useState<{ from: number; to: number; belge: PmNode; ad: string; tur: string; hata: string | null } | null>(null);
  /** Metin işaretleme (§5.7). */
  const [isaretFormu, setIsaretFormu] = useState<IsaretFormu | null>(null);
  const [isaretOzet, setIsaretOzet] = useState<{ anahtar: string; liste: IsaretOzeti[] }>({ anahtar: '', liste: [] });
  const [hedefSecici, setHedefSecici] = useState<{ left: number; top: number } | null>(null);
  /** Bu metindeki "bilgiye dayanıyor" işaretleri ayrı renkle çizilir. */
  const [bilgiKodlari, setBilgiKodlari] = useState<string[]>([]);
  const [bilgiSurumu, setBilgiSurumu] = useState(0);
  useEffect(() => { let iptal = false; istemci.iste('bilgiIsaretKodlari', { evren, kayit }).then((l) => { if (!iptal) setBilgiKodlari(l); }, () => {}); return () => { iptal = true; }; }, [evren, kayit, bilgiSurumu]);
  /** Sahne içinde bağlam parçaları (F29). */
  const [parcalar, setParcalar] = useState<BaglamParcasi[]>([]);
  const [parcaFormu, setParcaFormu] = useState<{ from: number; to: number; belge: PmNode; onceki: BaglamParcasi | null } | null>(null);
  useEffect(() => {
    if (!baglamParcalari) return;
    let iptal = false;
    const oku = () => istemci.iste('baglamParcalari', { evren, kayit }).then((l) => { if (!iptal) setParcalar(l); }, () => {});
    oku();
    const birak = istemci.dinle((d) => { if (d.evren === evren) oku(); });
    return () => { iptal = true; birak(); };
  }, [baglamParcalari, evren, kayit]);
  /** Metin ile kullanım yeri (F30): bu metne alınmış başka metinler. */
  const [kullanimlar, setKullanimlar] = useState<MetinKullanimi[]>([]);
  const [alFormu, setAlFormu] = useState<{ from: number; to: number; belge: PmNode } | null>(null);
  const [dipnotFormu, setDipnotFormu] = useState<{ from: number; to: number; metin: string; yeni: boolean } | null>(null);
  const metinIslemi = useRef<{ kaydet(): Promise<void>; yeniden(): Promise<void>; kurtar(t: Taslak): Promise<void> } | null>(null);
  /** Önceki oturumdan kalan, kaydedilmemiş yazı (§10.7). */
  const [bulunanTaslak, setBulunanTaslak] = useState<Taslak | null>(null);
  useEffect(() => {
    if (alan !== 'govde') return;
    let iptal = false;
    const oku = () => istemci.iste('metinKullanimlari', { evren, hedef: kayit }).then((l) => { if (!iptal) setKullanimlar(l); }, () => {});
    oku();
    const birak = istemci.dinle((d) => { if (d.evren === evren) oku(); });
    return () => { iptal = true; birak(); };
  }, [evren, kayit, alan]);

  const konumu = (pos: number) => {
    const k = gorunum.current!.coordsAtPos(pos);
    return { left: k.left, top: k.bottom + 6 };
  };
  const seciciAc = (i: SeciciIstegi) => { if (gorunum.current) setSecici({ ...i, konum: konumu(i.from) }); };
  /** "[[" ya da "@" yazıldı: kutu açılır, arama metni editörde yazıldıkça güncellenir. */
  const satirIciBasla = (bas: number, onEk: string) => {
    if (!gorunum.current) return;
    setSecici({ from: bas, to: bas + onEk.length, sorgu: '', gorunen: null, isaretle: false, satirIci: true, canli: true, onEk, konum: konumu(bas) });
  };
  /** Her değişiklikte satır içi kutunun aralığını ve arama metnini günceller; imleç dışarı çıkınca kapatır. */
  const seciciIzle = (tr: Transaction, state: EditorState) => {
    const s = seciciRef.current;
    if (!s || !s.satirIci) return;
    if (!s.canli) { if (tr.docChanged || tr.selectionSet) setSecici(null); return; }
    const bas = tr.mapping.map(s.from, -1);
    const { from, empty } = state.selection;
    const $b = state.doc.resolve(Math.min(bas, state.doc.content.size));
    const onEk = s.onEk ?? '[[';
    if (!empty || from < bas + onEk.length || from > $b.end() || state.doc.textBetween(bas, Math.min(bas + onEk.length, $b.end())) !== onEk) { setSecici(null); return; }
    const sorgu = state.doc.textBetween(bas + onEk.length, from);
    if (/[[\]@]/.test(sorgu) || sorgu.length > 80) { setSecici(null); return; }
    if (sorgu !== s.sorgu || bas !== s.from || from !== s.to) setSecici({ ...s, from: bas, to: from, sorgu });
  };

  const baglantiKur = (i: AcikSecici, s: Secim) => {
    const v = gorunum.current;
    if (!v) return;
    const isaret = bagTuru.create({ hedef: s.kod });
    let tr = v.state.tr;
    if (i.isaretle) tr = tr.addMark(i.from, i.to, isaret);
    else {
      // "[[velk" yazılıp Velkar seçildiyse kaydın adı yazılır; çekimli ya da başka biçimde yazıldıysa yazılan korunur.
      const yazilan = (i.gorunen ?? i.sorgu).trim();
      const kisaltma = !yazilan || (katla(s.ad).startsWith(katla(yazilan)) && katla(s.ad) !== katla(yazilan));
      const gorunen = i.canli && kisaltma ? s.ad : (yazilan || s.ad);
      const once = v.state.doc.resolve(i.from).marks().filter((m) => m.type !== bagTuru);
      tr = tr.replaceWith(i.from, i.to, sema.text(gorunen, [...once, isaret]));
    }
    setSecici(null);
    v.dispatch(tr.removeStoredMark(bagTuru));
    v.focus();
  };

  const seciciKapat = () => {
    setSecici(null);
    gorunum.current?.focus();
  };

  useEffect(() => {
    let iptal = false;
    let temel: string[] = [];
    let kirli = false;
    let ilkKirlilik = 0;
    let zamanlayici: ReturnType<typeof setTimeout> | null = null;
    let suren: Promise<void> | null = null;
    let hataSayisi = 0;
    /** Kayıt sürerken başka cihazdan değişiklik geldi; kayıt bitince editör güncellenir. */
    let uzaktanGeldi = false;
    // Kurtarma taslağı: yazı asıl kayda geçene kadar cihazda ayrıca durur (§10.7).
    const anahtar = taslakAnahtari(evren, kayit, alan);
    const depo = taslakDeposu(istemci);
    let taslakZamanlayici: ReturnType<typeof setTimeout> | null = null;
    let taslakVar = false;
    let acilisBitti = false; // önceki oturumun taslağına bakılmadan yeni taslak yazılmaz
    const taslakKaydet = async () => {
      if (taslakZamanlayici) { clearTimeout(taslakZamanlayici); taslakZamanlayici = null; }
      if (!acilisBitti || !kirli || !gorunum.current || saltRef.current) return;
      taslakVar = await taslakYaz(depo, anahtar, { spans: pmNodeToSpans(metinSemasi, gorunum.current.state.doc) as Spans, temel, zaman: Date.now() });
    };

    /** `son`: editör kapanırken alınan son metin; editör kapandıktan sonra da (önceki kayıt bitince) kaydedilir. */
    let sonHata = '';
    const kaydet = async (son?: Spans): Promise<void> => {
      if (zamanlayici) { clearTimeout(zamanlayici); zamanlayici = null; }
      if (suren) { await suren; if (!kirli) return; }
      if (!kirli || (!gorunum.current && !son)) return;
      kirli = false;
      const spans = son ?? pmNodeToSpans(metinSemasi, gorunum.current!.state.doc) as Spans;
      const istekZamani = Date.now();
      setDurum({ tur: 'kaydediliyor' });
      suren = (async () => {
        try {
          const r = await istemci.iste('metinKaydet', { evren, kayit, alan, spans, temel, taslak: { anahtar, zaman: istekZamani } });
          temel = kayittanSonraTemel(r, kirli);
          // Bu arada başka cihazdan gelen değişiklikle birleşti: editör birleşmiş metni gösterir.
          if (r.birlesti && r.spans && !kirli) icerigiDegistir(r.spans);
          if (!kirli) { void taslakSil(depo, anahtar); taslakVar = false; setDurum({ tur: 'kayitli', zaman: Date.now() }); }
          hataSayisi = 0;
          if (uzaktanGeldi && !kirli) { uzaktanGeldi = false; setTimeout(() => { void metinIslemi.current?.yeniden(); }, 0); }
        } catch (e) {
          kirli = true;
          sonHata = (e as Error).message;
          await taslakKaydet();
          setDurum({ tur: 'hata', mesaj: (e as Error).message, taslak: taslakVar });
          // Kayıt kendiliğinden yeniden denenir (yer açılınca ya da geçici bir sorun geçince yazı kaydolsun);
          // yazar bu arada yazmaya devam ederse olağan kaydetme zaten çalışır.
          if (!iptal && !zamanlayici) {
            const bekle = YENIDEN_DENEME[Math.min(hataSayisi++, YENIDEN_DENEME.length - 1)];
            zamanlayici = setTimeout(() => { zamanlayici = null; void kaydet(); }, bekle);
          }
        } finally { suren = null; }
      })();
      await suren;
    };

    const planla = () => {
      const simdi = Date.now();
      if (!kirli) ilkKirlilik = simdi;
      kirli = true;
      setDurum({ tur: 'bekliyor' });
      if (zamanlayici) clearTimeout(zamanlayici);
      const bekle = Math.min(ARA, Math.max(0, ilkKirlilik + EN_GEC - simdi));
      zamanlayici = setTimeout(() => { void kaydet(); }, bekle);
      taslakZamanlayici ??= setTimeout(() => { void taslakKaydet(); }, 300);
    };

    if (denetim) denetim.current = {
      kaydet,
      imlec: () => (gorunum.current && !kirli && !suren ? { konum: gorunum.current.state.selection.head, temel: [...temel] } : null),
      yenile: async () => { await metinIslemi.current?.yeniden(); },
      ekle: (metin) => {
        const v = gorunum.current;
        if (!v || saltRef.current) return false;
        v.dispatch(v.state.tr.replaceSelection(new Slice(belgeYap(duzMetindenSpans(metin)).content, 1, 1)).scrollIntoView());
        v.focus();
        return true;
      },
      metinAl: () => alFormuAc(),
    };
    metinIslemi.current = {
      kaydet,
      // Kurtarılan taslak kendi temel sürümüyle yazılır: o zamandan beri kaydedilenle birleşir, üzerine yazmaz.
      kurtar: async (t) => {
        await kaydet();
        const v = gorunum.current;
        if (!v || iptal) return;
        const simdiki = temel;
        temel = t.temel;
        v.dispatch(v.state.tr.replaceWith(0, v.state.doc.content.size, belgeYap(t.spans).content));
        sonHata = '';
        await kaydet();
        // Taslağın temel sürümü bu cihazda yoksa (evren yedekten yeniden kurulmuş) taslak şimdiki metnin yerine yazılır.
        // Başka bir hatada (geçici sorun) kayıt kendiliğinden yeniden denenir; birleştirme yerine üzerine yazılmaz.
        if (kirli && !iptal && sonHata.includes('sürümü bulunamadı')) { temel = simdiki; await kaydet(); }
        if (!kirli) await taslakSil(depo, kurtarmaAnahtari(anahtar));
      },
      yeniden: async () => {
        const m = await istemci.iste('metinAc', { evren, kayit, alan });
        if (iptal || kirli || suren) return;
        temel = m.basliklar;
        icerigiDegistir(m.spans);
      },
    };

    /** Editördeki belgeyi kaydedilmiş metinle değiştirir (yazılmamış bir şey yokken). İmleç yaklaşık yerinde kalır. */
    const icerigiDegistir = (spans: Spans) => {
      const v = gorunum.current;
      if (!v) return;
      const yeni = belgeYap(spans);
      if (yeni.eq(v.state.doc)) return;
      const secim = v.state.selection.from;
      const tr = v.state.tr.replaceWith(0, v.state.doc.content.size, yeni.content).setMeta('disaridan', true).setMeta('addToHistory', false);
      try { tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(secim, tr.doc.content.size)))); } catch { /* imleç başta kalır */ }
      v.dispatch(tr);
    };

    // Başka cihazdan bu metne değişiklik gelirse: yazılmamış bir şey yoksa editör hemen güncellenir; varsa
    // bir sonraki kaydetmede iki değişiklik birleştirilir.
    const birakDinle = istemci.dinle((d) => {
      if (!d.uzaktan || d.evren !== evren || !d.kayitlar.includes(kayit)) return;
      if (suren && !kirli) uzaktanGeldi = true; // kayıt bitince yenilenir (yazılmamış yazı varsa sonraki kayıt birleştirir)
      if (kirli || suren || !gorunum.current) return;
      void istemci.iste('metinAc', { evren, kayit, alan }).then((m) => {
        if (iptal || kirli || suren) return;
        temel = m.basliklar;
        icerigiDegistir(m.spans);
      });
    });

    istemci.iste('metinAc', { evren, kayit, alan }).then((m) => {
      if (iptal || !kap.current) return;
      temel = m.basliklar;
      if (saltRef.current) acilisBitti = true;
      else void acilistaTaslak(depo, anahtar, m.spans).then((t) => { acilisBitti = true; if (!iptal) setBulunanTaslak(t); if (kirli) void taslakKaydet(); });
      const state = EditorState.create({
        doc: belgeYap(m.spans),
        plugins: [
          baglantiEklentisi({
            ac: (i) => seciciAc({ ...i, satirIci: true }),
            satirIciBasla: (b, onEk) => satirIciBasla(b, onEk),
            paletAc: () => { calismaRef.current?.paletAc({ bagla }); },
            yeniKayit: async (ad, tur, ozet) => (await istemci.iste('kayitOlustur', { evren, ad, tur, ozet, karar: 'fikir' })).kod,
          }),
          daktiloEklentisi(),
          okumaSuzgecleri(),
          sozlukEklentisi(kartAc),
          uzunCizgiEklentisi(),
          tirnakEklentisi(),
          kesilenEklentisi((metin) => {
            if (!baglamParcalari || saltRef.current) return;
            void istemci.iste('kesilenParcaEkle', { evren, sahne: kayit, metin }).then(() => dispatchEvent(new Event(KESILEN_OLAYI)), () => {});
          }),
          history(), keymap({ ...KISAYOLLAR, 'Mod-k': () => { if (calismaRef.current) calismaRef.current.paletAc({ bagla }); else bagla(); return true; } }), keymap(baseKeymap),
        ],
      });
      gorunum.current = new EditorView(kap.current, {
        state,
        editable: () => !saltRef.current,
        attributes: {
          class: 'metin-editoru', spellcheck: 'true', lang: 'tr', 'aria-label': 'Metin', role: 'textbox', 'aria-multiline': 'true',
          inputmode: 'text', enterkeyhint: 'enter', autocorrect: 'on', autocapitalize: 'sentences',
        },
        handleDOMEvents: {
          pointerdown(_v, e) {
            const p = e as PointerEvent;
            if (p.pointerType === 'pen') {
              kalemIsaretle();
              secimKaynagi.current = 'kalem';
              yanDugme.current = p.button === 2 || (p.buttons & 2) !== 0;
            } else {
              yanDugme.current = false;
              secimKaynagi.current = p.pointerType === 'mouse' ? 'fare' : 'dokunma';
            }
            return false;
          },
          pointerup(v) {
            if (yanDugme.current) {
              yanDugme.current = false;
              if (!v.state.selection.empty && kip !== 'sade' && !saltRef.current) isaretFormuAc();
            }
            return false;
          },
          contextmenu(_v, e) {
            if (yanDugme.current) { e.preventDefault(); return true; }
            return false;
          },
          keydown() { secimKaynagi.current = 'klavye'; return false; },
          focus() { setAracDurumu((n) => n + 1); return false; },
          blur() { setTimeout(() => setAracDurumu((n) => n + 1), 0); return false; },
        },
        handleKeyDown(_v, e) {
          // Satır içi bağlantı kutusu açıkken ok tuşları, Enter ve Esc kutuya gider.
          if (seciciRef.current?.satirIci && tutamak.current) return tutamak.current.tus(e);
          return false;
        },
        handleClick(v, pos, e) {
          // Ctrl (Mac'te Cmd) ile tıklanan bağlantı kaydı açar.
          if (!(e.ctrlKey || e.metaKey)) return false;
          const m = v.state.doc.resolve(pos).marks().find((x) => x.type === bagTuru)
            ?? v.state.doc.resolve(pos).nodeAfter?.marks.find((x) => x.type === bagTuru);
          if (!m) return false;
          git(`/e/${evren}/k/${m.attrs.hedef}`);
          return true;
        },
        dispatchTransaction(tr) {
          const v = gorunum.current!;
          v.updateState(v.state.apply(tr));
          seciciIzle(tr, v.state);
          setAracDurumu((n) => n + 1);
          if (tr.docChanged && !tr.getMeta('disaridan')) planla();
          if (tr.docChanged) kelimeSay_(v.state.doc);
          if ((tr.selectionSet || tr.docChanged) && !tr.getMeta('disaridan') && alan === 'govde') calismaRef.current?.konumBildir(kayit, v.state.selection.head);
        },
      });
      if (baslangic != null) {
        const v = gorunum.current;
        try {
          v.dispatch(v.state.tr.setSelection(TextSelection.near(v.state.doc.resolve(Math.min(baslangic, v.state.doc.content.size)))).scrollIntoView());
          v.focus();
        } catch { /* metin değişmiş: başta kalır */ }
      }
      setKelime(kelimeSay(gorunum.current.state.doc.textBetween(0, gorunum.current.state.doc.content.size, ' ', ' ')));
      setHazir(true);
    }, (e) => setDurum({ tur: 'hata', mesaj: (e as Error).message }));

    // Kapanırken asıl kayıt yetişmeyebilir; taslak ise hemen ve eşzamanlı yazılır.
    const gizlenince = () => { if (document.visibilityState === 'hidden') { void taslakKaydet(); void kaydet(); } };
    const ayrilirken = (e: BeforeUnloadEvent) => { if (kirli || suren) { void taslakKaydet(); void kaydet(); e.preventDefault(); } };
    const sayfaKapaninca = () => { void taslakKaydet(); };
    const kapanirken = () => { void taslakKaydet(); void kaydet(); };
    document.addEventListener('visibilitychange', gizlenince);
    addEventListener(KAPANIS_OLAYI, kapanirken);
    addEventListener('beforeunload', ayrilirken);
    addEventListener('pagehide', sayfaKapaninca);
    return () => {
      iptal = true;
      birakDinle();
      document.removeEventListener('visibilitychange', gizlenince);
      removeEventListener(KAPANIS_OLAYI, kapanirken);
      removeEventListener('beforeunload', ayrilirken);
      removeEventListener('pagehide', sayfaKapaninca);
      void taslakKaydet();
      setBulunanTaslak(null);
      // Önceki kayıt hâlâ sürüyorsa bu kayıt onu bekler; o sırada editör kapanmış olur: son metin şimdi alınır.
      void kaydet(kirli && gorunum.current ? pmNodeToSpans(metinSemasi, gorunum.current.state.doc) as Spans : undefined);
      gorunum.current?.destroy();
      gorunum.current = null;
      if (denetim) denetim.current = null;
      metinIslemi.current = null;
    };
  }, [evren, kayit, alan]);

  /** Bağla düğmesi: seçili metin bağlanır; seçim yoksa seçim kutusundan kaydın adı yazılır. */
  function bagla() {
    const v = gorunum.current;
    if (!v) return;
    const { from, to, empty } = v.state.selection;
    if (empty) seciciAc({ from, to, sorgu: '', gorunen: null, isaretle: false });
    else seciciAc({ from, to, sorgu: v.state.doc.textBetween(from, to, ' '), gorunen: null, isaretle: true });
  }

  function ayirmaAc() {
    const v = gorunum.current;
    if (!v || v.state.selection.empty) return;
    const { from, to } = v.state.selection;
    const ad = v.state.doc.textBetween(from, to, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 5).join(' ').replace(/[.,;:!?]+$/, '');
    setAyirma({ from, to, belge: v.state.doc, ad, tur: 'diger', hata: null });
  }
  async function ayir(e: Event) {
    e.preventDefault();
    const v = gorunum.current;
    if (!v || !ayirma || !ayirma.ad.trim()) return;
    if (v.state.doc !== ayirma.belge) { setAyirma({ ...ayirma, hata: 'Metin bu arada değişti; parçayı yeniden seçin.' }); return; }
    const dilim = v.state.doc.slice(ayirma.from, ayirma.to);
    const ilk = dilim.content.firstChild;
    const belge = ilk && ilk.isBlock ? sema.node('doc', null, dilim.content) : sema.node('doc', null, [sema.node('paragraph', null, dilim.content)]);
    try {
      const ad = ayirma.ad.replace(/\s+/g, ' ').trim();
      const { kod } = await istemci.iste('parcadanKayit', { evren, kaynak: kayit, ad, tur: ayirma.tur, spans: pmNodeToSpans(metinSemasi, belge) as Spans });
      const g = gorunum.current;
      if (g && g.state.doc === ayirma.belge) g.dispatch(g.state.tr.replaceWith(ayirma.from, ayirma.to, sema.text(ad, [bagTuru.create({ hedef: kod })])));
      setAyirma(null);
      g?.focus();
    } catch (x) { setAyirma({ ...ayirma, hata: (x as Error).message }); }
  }

  function isaretFormuAc(bilgi = false) {
    const v = gorunum.current;
    if (!v || v.state.selection.empty) return;
    const { from, to } = v.state.selection;
    setIsaretFormu({ from, to, belge: v.state.doc, hedef: null, alanlar: [], hedefAlan: '', iddia: '', kritik: false, hata: null, bilgi });
  }
  function hedefSec(s: Secim) {
    setHedefSecici(null);
    setIsaretFormu((f) => f && { ...f, hedef: s, alanlar: [], hedefAlan: '' });
    istemci.iste('isaretAlanlari', { evren, hedef: s.kod }).then((alanlar) => setIsaretFormu((f) => f && f.hedef?.kod === s.kod ? { ...f, alanlar } : f), () => {});
  }
  async function isaretle(e: Event) {
    e.preventDefault();
    const v = gorunum.current, f = isaretFormu;
    if (!v || !f) return;
    if (v.state.doc !== f.belge) { setIsaretFormu({ ...f, hata: 'Metin bu arada değişti; cümleyi yeniden seçin.' }); return; }
    if (f.bilgi && !f.hedefAlan.startsWith('bilgi:')) { setIsaretFormu({ ...f, hata: f.hedef ? 'Kişinin bilgi kayıtlarından birini seçin.' : 'Önce kişiyi seçin.' }); return; }
    try {
      const { kod: ik } = await istemci.iste('metinIsaretiOlustur', { evren, kayit, alan, hedef: f.hedef?.kod ?? null, hedefAlan: f.hedefAlan || null, iddia: f.iddia, kritik: f.kritik });
      const g = gorunum.current;
      if (g) g.dispatch(isaretKodu(g.state.tr, f.from, f.to, ik, true));
      setIsaretFormu(null);
      setIsaretOzet({ anahtar: '', liste: [] });
      if (f.bilgi) setBilgiSurumu((n) => n + 1);
      g?.focus();
    } catch (x) { setIsaretFormu({ ...f, hata: (x as Error).message }); }
  }
  function parcaFormuAc(onceki: BaglamParcasi | null) {
    const v = gorunum.current;
    if (!v) return;
    const { from, to } = v.state.selection;
    setParcaFormu({ from, to, belge: v.state.doc, onceki });
  }
  async function parcaKaydet(t: BaglamParcasiTanimi) {
    const f = parcaFormu;
    if (!f) return;
    if (f.onceki) { await istemci.iste('baglamParcasiYaz', { evren, kod: f.onceki.kod, tanim: t }); setParcaFormu(null); return; }
    const v = gorunum.current;
    if (!v || v.state.doc !== f.belge) throw new Error('Metin bu arada değişti; parçayı yeniden seçin.');
    const { kod } = await istemci.iste('baglamParcasiOlustur', { evren, kayit, alan, tanim: t });
    const g = gorunum.current;
    if (g) g.dispatch(isaretKodu(g.state.tr, f.from, f.to, kod, true));
    setParcaFormu(null);
    g?.focus();
  }
  /** Parçanın bağlamını kaldırır; metin olduğu gibi kalır. */
  async function parcaKaldir(kod: string) {
    try { await istemci.iste('baglamParcasiSil', { evren, kod }); } catch { /* yalnızca metinden kaldırılır */ }
    const g = gorunum.current;
    if (g) g.dispatch(isaretKodu(g.state.tr, 0, g.state.doc.content.size, kod, false));
    g?.focus();
  }
  function alFormuAc() {
    const v = gorunum.current;
    if (!v) return;
    const { from, to } = v.state.selection;
    setAlFormu({ from, to, belge: v.state.doc });
  }
  /** Kaynak metni imlecin yerine koyar ve kullanımın koduyla işaretler. */
  async function metniAl(kaynak: string, bicim: KullanimBicimi) {
    const f = alFormu;
    if (!f || gorunum.current?.state.doc !== f.belge) throw new Error('Metin bu arada değişti; imleci yeniden yerleştirin.');
    const { kod, spans } = await istemci.iste('metinKullanimOlustur', { evren, kaynak, hedef: kayit, alan, bicim });
    const g = gorunum.current;
    if (!g) return;
    let tr = g.state.tr.replace(f.from, f.to, new Slice(belgeYap(spans).content, 1, 1));
    tr = isaretKodu(tr, tr.mapping.map(f.from, -1), tr.mapping.map(f.to, 1), kod, true);
    g.dispatch(tr);
    setAlFormu(null);
    g.focus();
  }
  /** Çalışanın metni değiştirdiği işlemler: önce yazılan kaydedilir, sonra metin yeniden okunur. */
  async function kullanimIslemi(f: () => Promise<unknown>) {
    await metinIslemi.current?.kaydet();
    await f();
    await metinIslemi.current?.yeniden();
  }
  async function kullanimKaldir(kod: string) {
    try { await istemci.iste('metinKullanimSil', { evren, kod }); } catch { /* yalnızca metinden kaldırılır */ }
    const g = gorunum.current;
    if (g) g.dispatch(isaretKodu(g.state.tr, 0, g.state.doc.content.size, kod, false));
    g?.focus();
  }
  /** İşareti metinden ve kaydıyla birlikte kaldırır. Bağlı evren bilgisi silinmez. */
  async function isaretKaldir(ik: string) {
    const v = gorunum.current;
    if (!v) return;
    try { await istemci.iste('metinIsaretiSil', { evren, kod: ik }); } catch { /* yalnızca metinden kaldırılır */ }
    const g = gorunum.current;
    if (g) g.dispatch(isaretKodu(g.state.tr, 0, g.state.doc.content.size, ik, false));
    setIsaretOzet({ anahtar: '', liste: [] });
    g?.focus();
  }

  // Dipnot (K46): imleç notlu parçadaysa notu düzenler; değilse imlecin önündeki kelimeye ya da seçime yeni not açar.
  const dipnotAc = () => {
    const g = gorunum.current;
    if (!g || saltOkunur) return;
    const var_ = dipnotAraligi(g.state);
    if (var_) { setDipnotFormu({ ...var_, yeni: false }); return; }
    const yer = dipnotYeri(g.state);
    if (yer) setDipnotFormu({ ...yer, metin: '', yeni: true });
  };
  const dipnotKaydet = (metin: string) => {
    const g = gorunum.current;
    if (!g || !dipnotFormu) return;
    const tr = dipnotYaz(g.state, dipnotFormu, metin);
    g.dispatch(tr.setSelection(TextSelection.create(tr.doc, dipnotFormu.to)));
    setDipnotFormu(null);
    g.focus();
  };

  const uygula = (komut: Command) => {
    const v = gorunum.current;
    if (!v) return;
    komut(v.state, v.dispatch);
    v.focus();
  };
  void aracDurumu; // araç çubuğu seçime göre yeniden çizilsin
  const v = gorunum.current;
  const markAcik = (ad: 'strong' | 'em') => {
    if (!v) return false;
    const { from, $from, to, empty } = v.state.selection;
    const m = sema.marks[ad];
    return empty ? !!m.isInSet(v.state.storedMarks || $from.marks()) : v.state.doc.rangeHasMark(from, to, m);
  };
  const blokTuru = v ? v.state.selection.$from.parent : null;
  const baslikMi = (s: number) => blokTuru?.type === sema.nodes.heading && blokTuru.attrs.level === s;
  const bag = v ? bagAraligi(v.state) : null;
  const imlecIsaretleri = v ? imlectekiIsaretler(v.state) : [];
  const isaretAnahtari = imlecIsaretleri.join(' ');
  useEffect(() => {
    if (!isaretAnahtari) return;
    if (isaretAnahtari === isaretOzet.anahtar) return;
    let iptal = false;
    istemci.iste('isaretOzetleri', { evren, kodlar: isaretAnahtari.split(' ') }).then((liste) => { if (!iptal) setIsaretOzet({ anahtar: isaretAnahtari, liste }); }, () => {});
    return () => { iptal = true; };
  }, [isaretAnahtari, isaretOzet.anahtar]);
  const gorunenIsaretler = isaretAnahtari && isaretOzet.anahtar === isaretAnahtari ? isaretOzet.liste : [];
  // İç içe parçalarda en içteki (en son açılan) geçerlidir.
  const imlecParcasi = [...parcalar].reverse().find((p) => imlecIsaretleri.includes(p.kod)) ?? null;
  const imlecParcaKodu = imlecParcasi?.kod ?? null;
  useEffect(() => { parcaDegisti?.(imlecParcaKodu); }, [imlecParcaKodu]);
  const imlecDipnotu = v && v.state.selection.empty ? dipnotAraligi(v.state) : null;
  const imlecKullanimi = [...kullanimlar].reverse().find((k) => imlecIsaretleri.includes(k.kod)) ?? null;

  // Seçimde ileri işler (§5.11): fareyle seçimde yüzen çubuk, öbür seçimlerde biçim çubuğunun ayrılmış yeri.
  const secili = !!v && !v.state.selection.empty;
  const derinVar = kip !== 'sade' && !saltOkunur;
  const odakta = !!v && (v.hasFocus() || !!yuzenRef.current?.contains(document.activeElement));
  const yuzenGoster = secili && odakta && (secimKaynagi.current === 'fare' || secimKaynagi.current === 'kalem') && !secici && !ayirma && !isaretFormu && !parcaFormu;
  const derinlestir = (
    <AcilirMenu dugme="Derinleştir ▾" etiket="Derinleştir" sinif="arac" sola>
      {alan === 'govde' && <button type="button" class="menu-ogesi" onClick={ayirmaAc}><span>Yeni kayda ayır</span><span class="menu-aciklama">Seçili parça ayrı bir sayfaya taşınır, yerine bağlantı kalır</span></button>}
      <button type="button" class="menu-ogesi" onClick={() => isaretFormuAc()}><span>Ayrıntıyı işaretle</span><span class="menu-aciklama">Cümle bir kaydın özelliğine bağlanır; bilgi değişirse uyarır</span></button>
      {alan === 'govde' && <button type="button" class="menu-ogesi" onClick={() => isaretFormuAc(true)}><span>Karakterin bilgisine dayandır</span><span class="menu-aciklama">Karakter bunu daha önce öğrenmiş mi, program denetler</span></button>}
      {baglamParcalari && <button type="button" class="menu-ogesi" onClick={() => parcaFormuAc(null)}><span>Ayrı zaman ve mekân ver</span><span class="menu-aciklama">Yalnız bu parça geçmişte ya da başka yerde geçiyorsa</span></button>}
    </AcilirMenu>
  );
  let yuzenYer: { left: number; top: number } | null = null;
  if (yuzenGoster && v) {
    const a = v.coordsAtPos(v.state.selection.from), b = v.coordsAtPos(v.state.selection.to);
    yuzenYer = { left: Math.max(8, Math.min((a.left + (a.top === b.top ? b.right : a.left)) / 2 - 90, window.innerWidth - 260)), top: Math.max(8, a.top - 46) };
  }
  // Birleşik kart imleç bağlantının içindeyken de açılır (kenarında değil; yazarken araya girmesin).
  const imlecBag = v && bag && !secili && v.hasFocus() && v.state.selection.from > bag.from && v.state.selection.from < bag.to ? bag : null;
  const kart = terimKarti ?? (imlecBag && v ? (() => {
    const r = v.coordsAtPos(imlecBag.from), r2 = v.coordsAtPos(imlecBag.to);
    return { kod: imlecBag.hedef, yer: new DOMRect(r.left, r.top, Math.max(1, r2.right - r.left), r.bottom - r.top), bagPos: imlecBag.from };
  })() : null);
  const bagKaldir = (pos: number) => {
    const g = gorunum.current;
    if (!g || saltOkunur) return;
    const st = g.state.apply(g.state.tr.setSelection(TextSelection.create(g.state.doc, Math.min(pos + 1, g.state.doc.content.size))));
    const r = bagAraligi(st);
    if (r) g.dispatch(g.state.tr.removeMark(r.from, r.to, bagTuru));
    setTerimKarti(null);
    g.focus();
  };

  return (
    <div class="editor-kabi">
      {yuzenYer && (
        <div ref={yuzenRef} class="yuzen-cubuk" role="toolbar" aria-label="Seçim" style={{ left: `${yuzenYer.left}px`, top: `${yuzenYer.top}px` }} onMouseDown={(e) => { if (!(e.target as HTMLElement).closest('.menu-icerik')) e.preventDefault(); }}>
          <button type="button" class="arac" onClick={bagla}>@ Kayda bağla</button>
          {derinVar && secimKaynagi.current === 'kalem' && <button type="button" class="arac" onClick={() => isaretFormuAc()}>İşaretle</button>}
          {derinVar && derinlestir}
        </div>
      )}
      <div class="arac-cubugu" role="toolbar" aria-label="Biçim">
        <button type="button" class="arac" aria-pressed={markAcik('strong')} title="Kalın (Ctrl+B)" onMouseDown={(e) => e.preventDefault()} onClick={() => uygula(toggleMark(sema.marks.strong))}><b>K</b></button>
        <button type="button" class="arac" aria-pressed={markAcik('em')} title="İtalik (Ctrl+I)" onMouseDown={(e) => e.preventDefault()} onClick={() => uygula(toggleMark(sema.marks.em))}><i>İ</i></button>
        <span class="ayrac" />
        <button type="button" class="arac" aria-pressed={baslikMi(2)} onMouseDown={(e) => e.preventDefault()} onClick={() => uygula(baslikMi(2) ? setBlockType(sema.nodes.paragraph) : setBlockType(sema.nodes.heading, { level: 2 }))}>Başlık</button>
        <button type="button" class="arac" aria-pressed={baslikMi(3)} onMouseDown={(e) => e.preventDefault()} onClick={() => uygula(baslikMi(3) ? setBlockType(sema.nodes.paragraph) : setBlockType(sema.nodes.heading, { level: 3 }))}>Alt başlık</button>
        <button type="button" class="arac" onMouseDown={(e) => e.preventDefault()} onClick={() => uygula((s, d) => wrapIn(sema.nodes.blockquote)(s, d) || lift(s, d))}>Alıntı</button>
        <span class="ayrac" />
        <button type="button" class="arac bagla" title="Bir kayda bağla (Ctrl+K, [[ ya da @)" onMouseDown={(e) => e.preventDefault()} onClick={bagla}>@ Bağla</button>
        {/* Ayrılmış yer (§5.11): dokunmatik ya da klavyeyle seçimde "Derinleştir ▾" burada belirir; çubuk zıplamaz. */}
        {derinVar && <><span class="ayrac" /><span class="ayrilmis-yer">{secili && !yuzenGoster && derinlestir}</span></>}
        {alan === 'govde' && !saltOkunur && <button type="button" class="arac" title="İmlecin önündeki kelimeye ya da seçili parçaya not ekler; okur numarayı kelimenin ardında görür" onMouseDown={(e) => e.preventDefault()} onClick={dipnotAc}>Dipnot</button>}
        {alan === 'govde' && !saltOkunur && !metinAlMenude && <button type="button" class="arac" title="Başka bir kaydın metni (efsane, mektup, şarkı) buraya alınır" onMouseDown={(e) => e.preventDefault()} onClick={alFormuAc}>Metin al</button>}
        <span class="bosluk" />
        <span class="kayit-durumu soluk kucuk" aria-live="polite"><span key={durum.tur} class={`kayit-durumu-yazi ${durum.tur}`}>{durumYazisi(durum)}</span></span>
      </div>
      {gorunenIsaretler.length > 0 && (
        <div class="isaret-seridi kucuk" aria-label="İşaretli cümle">
          {gorunenIsaretler.map((x) => (
            <span key={x.kod} class="satir">
              <span>{x.kritik && <strong>Kritik · </strong>}İşaretli: {x.hedef ? <a href={`#/e/${evren}/k/${x.hedef.kod}`}>{x.hedef.ad}</a> : 'bağlantısız'}{x.hedefAlanAdi && ` · ${x.hedefAlanAdi}`}{x.iddia && ` · “${x.iddia}”`}</span>
              {!saltOkunur && <button type="button" class="dugme sade kucuk" onMouseDown={(e) => e.preventDefault()} onClick={() => isaretKaldir(x.kod)}>İşareti kaldır</button>}
            </span>
          ))}
        </div>
      )}
      {imlecDipnotu && !dipnotFormu && v && (
        <div class="isaret-seridi kucuk" aria-label="Dipnot">
          <span class="satir">
            <span><strong>Dipnot {dipnotNumarasi(v.state.doc, imlecDipnotu.from + 1)}:</strong> {imlecDipnotu.metin}</span>
            {!saltOkunur && <button type="button" class="dugme sade kucuk" onMouseDown={(e) => e.preventDefault()} onClick={() => setDipnotFormu({ ...imlecDipnotu, yeni: false })}>Düzenle</button>}
            {!saltOkunur && <button type="button" class="dugme sade kucuk" onMouseDown={(e) => e.preventDefault()} onClick={() => { const g = gorunum.current; if (g) { g.dispatch(dipnotYaz(g.state, imlecDipnotu, '')); g.focus(); } }}>Dipnotu kaldır</button>}
          </span>
        </div>
      )}
      {dipnotFormu && v && <DipnotFormu yer={v.state.doc.textBetween(dipnotFormu.from, dipnotFormu.to, ' ')} ilk={dipnotFormu.metin} yeni={dipnotFormu.yeni}
        kaydet={dipnotKaydet} vazgec={() => { setDipnotFormu(null); gorunum.current?.focus(); }} />}
      {imlecParcasi && !parcaFormu && (
        <div class="isaret-seridi kucuk" aria-label="Parçanın bağlamı">
          <span class="satir">
            <span>Bu parçanın kendi bağlamı var: {parcaYazisi(imlecParcasi)}</span>
            {!saltOkunur && <button type="button" class="dugme sade kucuk" onMouseDown={(e) => e.preventDefault()} onClick={() => parcaFormuAc(imlecParcasi)}>Düzenle</button>}
            {!saltOkunur && <button type="button" class="dugme sade kucuk" onMouseDown={(e) => e.preventDefault()} onClick={() => parcaKaldir(imlecParcasi.kod)}>Bağlamı kaldır</button>}
          </span>
        </div>
      )}
      {imlecKullanimi && <KullanimSeridi key={imlecKullanimi.kod} istemci={istemci} evren={evren} k={imlecKullanimi} saltOkunur={saltOkunur} islem={kullanimIslemi} kaldir={() => kullanimKaldir(imlecKullanimi.kod)} />}
      {alFormu && <MetinAlFormu istemci={istemci} evren={evren} al={metniAl} vazgec={() => setAlFormu(null)} />}
      {parcaFormu && (
        <BaglamParcasiFormu istemci={istemci} evren={evren} onceki={parcaFormu.onceki}
          metin={parcaFormu.onceki ? parcaFormu.onceki.metin.join(' ') : parcaFormu.belge.textBetween(parcaFormu.from, parcaFormu.to, ' ')}
          kaydet={parcaKaydet} vazgec={() => setParcaFormu(null)} />
      )}
      {isaretFormu?.bilgi && (() => { const bilgiler = isaretFormu.alanlar.filter((a) => a.kod.startsWith('bilgi:')); return (
        <form class="kart ayirma bilgi-dayanagi" onSubmit={isaretle} aria-label="Bilgiye dayanıyor">
          <strong>Bilgiye dayanıyor</strong>
          <p class="kucuk soluk" style="margin:2px 0 6px">“{isaretFormu.belge.textBetween(isaretFormu.from, isaretFormu.to, ' ').slice(0, 120)}” işaretlenecek. Metne bir şey eklenmez.</p>
          <span class="kucuk soluk">Kim?</span>
          <button type="button" class="dugme kucuk bilgi-kim" onClick={(e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); setHedefSecici({ left: r.left, top: r.bottom + 4 }); }}>{isaretFormu.hedef?.ad ?? 'Karakter seç'}</button>
          {isaretFormu.hedef && <>
            <span class="kucuk soluk">Hangi bilgiye? ({isaretFormu.hedef.ad} adlı kaydın bilgi kayıtları)</span>
            {bilgiler.length ? <div class="bilgi-secenekleri" role="radiogroup" aria-label="Bilgi kaydı">
              {bilgiler.map((a) => { const [bas, ...geri] = a.ad.split(' · '); return <button key={a.kod} type="button" role="radio" aria-checked={isaretFormu.hedefAlan === a.kod} class={isaretFormu.hedefAlan === a.kod ? 'secili' : ''}
                onClick={() => setIsaretFormu({ ...isaretFormu, hedefAlan: a.kod, hata: null })}>{bas}{geri.length ? <span class="soluk"> · {geri.join(' · ')}</span> : null}</button>; })}
            </div> : <p class="kucuk soluk">Bu kaydın bilgi kaydı yok. Kayıt sayfasında “Bilinenler” bölümünden ekleyebilirsiniz.</p>}
          </>}
          <div class="satir" style="justify-content:flex-end">
            <button type="button" class="dugme sade kucuk" onClick={() => setIsaretFormu(null)}>Vazgeç</button>
            <button class="dugme ana kucuk" disabled={!isaretFormu.hedefAlan}>İşaretle</button>
          </div>
          {isaretFormu.hata && <p class="hata kucuk">{isaretFormu.hata}</p>}
        </form>); })()}
      {bilgiKodlari.length > 0 && <style>{bilgiKodlari.map((k) => `.metin-editoru [data-isaret~="${k}"]`).join(',')}{'{text-decoration-color:var(--inanc);text-decoration-style:dotted}'}</style>}
      {isaretFormu && !isaretFormu.bilgi && (
        <form class="kart ayirma" onSubmit={isaretle} aria-label="Cümleyi işaretle">
          <p class="kucuk" style="margin:0 0 6px">“{isaretFormu.belge.textBetween(isaretFormu.from, isaretFormu.to, ' ').slice(0, 120)}” işaretlenecek. Metin değişmez, yalnızca bağlantı kurulur.</p>
          <div class="satir">
            <span class="kucuk">Bağlı olduğu kayıt:</span>
            <button type="button" class="dugme kucuk" onClick={(e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); setHedefSecici({ left: r.left, top: r.bottom + 4 }); }}>{isaretFormu.hedef?.ad ?? 'Kayıt seç'}</button>
            {isaretFormu.hedef && (
              <label class="kucuk">Hangi bilgisine{' '}
                <select class="girdi kucuk-secim" value={isaretFormu.hedefAlan} onChange={(e) => setIsaretFormu({ ...isaretFormu, hedefAlan: (e.target as HTMLSelectElement).value })}>
                  <option value="">Belirtilmedi (kaydın tamamı)</option>
                  {[...new Set(isaretFormu.alanlar.map((a) => a.grup))].map((g) => (
                    <optgroup key={g} label={g}>{isaretFormu.alanlar.filter((a) => a.grup === g).map((a) => <option key={a.kod} value={a.kod}>{a.ad}</option>)}</optgroup>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div class="satir">
            <input class="girdi" style="flex:1;min-width:200px" lang="tr" maxLength={300} aria-label="İddia" placeholder="Cümle kısaca ne söylüyor? (isteğe bağlı)" value={isaretFormu.iddia}
              onInput={(e) => setIsaretFormu({ ...isaretFormu, iddia: (e.target as HTMLInputElement).value })} />
            <label class="kucuk" title="Kritik olarak işaretlenen cümle değişince program ne yapılacağını sorar"><input type="checkbox" checked={isaretFormu.kritik} onChange={(e) => setIsaretFormu({ ...isaretFormu, kritik: (e.target as HTMLInputElement).checked })} /> Kritik</label>
            <button class="dugme ana kucuk">İşaretle</button>
            <button type="button" class="dugme sade kucuk" onClick={() => setIsaretFormu(null)}>Vazgeç</button>
          </div>
          {isaretFormu.hata && <p class="hata kucuk">{isaretFormu.hata}</p>}
        </form>
      )}
      {hedefSecici && <BaglantiSecici istemci={istemci} evren={evren} sorgu="" konum={hedefSecici} sec={(s) => hedefSec({ kod: s.kod, ad: s.ad })} kapat={() => setHedefSecici(null)} />}
      {ayirma && (
        <form class="kart ayirma satir" onSubmit={ayir} aria-label="Yeni kayda ayır">
          <span class="kucuk">Seçili parça yeni bir kayda taşınacak; burada onun yerine o kayda bağlantı kalacak.</span>
          <input class="girdi" style="flex:1;min-width:180px" lang="tr" aria-label="Yeni kaydın adı" value={ayirma.ad} autoFocus
            onInput={(e) => setAyirma({ ...ayirma, ad: (e.target as HTMLInputElement).value })} />
          <span style="min-width:180px"><TurSecici deger={ayirma.tur} etiket="Yeni kaydın türü" onDegis={(t) => setAyirma({ ...ayirma, tur: t })} /></span>
          <button class="dugme ana kucuk" disabled={!ayirma.ad.trim()}>Ayır</button>
          <button type="button" class="dugme sade kucuk" onClick={() => setAyirma(null)}>Vazgeç</button>
          {ayirma.hata && <span class="hata kucuk">{ayirma.hata}</span>}
        </form>
      )}
      {bulunanTaslak && (
        <div class="uyari" role="alert" style="margin:8px 0">
          <p class="kucuk"><strong>Bu metinde kaydedilmemiş yazı bulundu</strong> ({new Date(bulunanTaslak.zaman).toLocaleString('tr-TR')}). Program kaydetmeye fırsat bulamadan kapanmış olabilir.</p>
          <details class="kucuk"><summary>Kaydedilmemiş hâlini göster</summary>
            <p style="white-space:pre-wrap">{belgeYap(bulunanTaslak.spans).textBetween(0, belgeYap(bulunanTaslak.spans).content.size, '\n')}</p>
          </details>
          <div class="satir" style="margin-top:6px">
            <button type="button" class="dugme ana kucuk" onClick={async () => { const t = bulunanTaslak; setBulunanTaslak(null); await metinIslemi.current?.kurtar(t); }}>Kurtar</button>
            <button type="button" class="dugme sade kucuk" onClick={() => { void taslakSil(taslakDeposu(istemci), kurtarmaAnahtari(taslakAnahtari(evren, kayit, alan))); setBulunanTaslak(null); }}>Vazgeç, kayıtlı metin kalsın</button>
          </div>
          <p class="soluk kucuk">“Kurtar”a basarsanız o yazı şimdiki metinle birleştirilir; sonradan kaydedilmiş yazı silinmez.</p>
        </div>
      )}
      <p class="soluk" style={{ padding: '0 20px', display: hazir || durum.tur === 'hata' ? 'none' : '' }}>Metin açılıyor…</p>
      <div class="editor-govdesi">
        <div ref={kap} />
        {bosYardim && hazir && kelime === 0 && !saltOkunur && <div class="bos-yardim">{bosYardim}</div>}
      </div>
      {alan === 'govde' && !saltOkunur && hazir && (
        <BagsizAdlar istemci={istemci} evren={evren} kayit={kayit} belge={kayitliBelge} bagla={(from, to, ifade, kod) => {
          const v = gorunum.current;
          if (!v || to > v.state.doc.content.size || v.state.doc.textBetween(from, to, '\ufffc', '\ufffc') !== ifade) return false;
          v.dispatch(v.state.tr.addMark(from, to, bagTuru.create({ hedef: kod })).removeStoredMark(bagTuru));
          return true;
        }} />
      )}
      {kart && sozluk.bilgi(kart.kod) && <TerimKarti evren={evren} bilgi={sozluk.bilgi(kart.kod)!} yer={kart.yer}
        ustunde={(b) => { if (kartZamani.current) clearTimeout(kartZamani.current); if (!b && terimKarti) kartAc(null); }}
        yanPanelde={calisma ? () => { calisma.yanPanelAc(kart.kod); setTerimKarti(null); } : undefined}
        kaldir={kart.bagPos !== null && !saltOkunur ? () => bagKaldir(kart.bagPos!) : undefined} />}
      {secici && <BaglantiSecici key={`${secici.from}-${secici.canli ? '' : secici.sorgu}`} istemci={istemci} evren={evren} sorgu={secici.sorgu} konum={secici.konum}
        satirIci={secici.satirIci} tutamak={tutamak} kendiligindenTek={secici.kendiligindenBagla}
        sec={(s) => baglantiKur(seciciRef.current ?? secici, s)} kapat={seciciKapat} />}
    </div>
  );
}

function durumYazisi(d: Durum): string {
  switch (d.tur) {
    case 'kayitli': return d.zaman ? `Kaydedildi · ${saatYaz(d.zaman)}` : 'Kaydedildi';
    case 'bekliyor': return 'Yazıyorsunuz…';
    case 'kaydediliyor': return 'Kaydediliyor…';
    case 'hata': return `Kaydedilemedi: ${d.mesaj}${d.taslak ? ' Yazdıklarınız bu cihazda taslak olarak korunuyor.' : ''}`;
  }
}

/** Metnin değiştirilemeyen görünümü (eski sürümleri göstermek için). */
export function MetinGorunumu({ spans }: { spans: Spans }) {
  const kap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!kap.current) return;
    const v = new EditorView(kap.current, {
      state: EditorState.create({ doc: belgeYap(spans) }),
      editable: () => false,
      attributes: { class: 'metin-editoru salt-okunur', lang: 'tr' },
    });
    return () => v.destroy();
  }, [spans]);
  return <div ref={kap} />;
}

/** Dipnot formu (K46): notun bağlandığı kelime ve not metni. Ctrl+Enter kaydeder, Esc vazgeçer. */
function DipnotFormu({ yer, ilk, yeni, kaydet, vazgec }: { yer: string; ilk: string; yeni: boolean; kaydet: (m: string) => void; vazgec: () => void }) {
  const [metin, setMetin] = useState(ilk);
  return (
    <form class="kart ayirma dipnot-formu" aria-label="Dipnot" onSubmit={(e) => { e.preventDefault(); kaydet(metin); }}>
      <strong>{yeni ? 'Dipnot ekle' : 'Dipnotu düzenle'}</strong>
      <p class="kucuk soluk" style="margin:2px 0 6px">Not “{yer.length > 60 ? yer.slice(0, 60) + '…' : yer}” sözüne bağlanır; numara onun ardında görünür.</p>
      <textarea class="girdi" lang="tr" rows={3} autoFocus aria-label="Dipnotun metni" placeholder="Notun metni" value={metin}
        onInput={(e) => setMetin((e.target as HTMLTextAreaElement).value)}
        onKeyDown={(e) => { if (e.key === 'Escape') vazgec(); if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); kaydet(metin); } }} />
      <div class="satir" style="justify-content:flex-end">
        <button type="button" class="dugme sade kucuk" onClick={vazgec}>Vazgeç</button>
        <button class="dugme ana kucuk" disabled={!metin.trim() && yeni}>{yeni ? 'Ekle' : metin.trim() ? 'Kaydet' : 'Dipnotu kaldır'}</button>
      </div>
    </form>
  );
}
