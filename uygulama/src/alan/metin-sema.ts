// Serbest metnin yapısı: paragraf, başlık, alıntı; vurgu, kalın ve kayda bağlantı (§5.1). İşaret (§5.7)
// sonraki aşamalarda buraya eklenir. Automerge'deki karşılıkları "automerge" anahtarlarıdır.
import { SchemaAdapter, pmDocFromSpans, pmNodeToSpans } from '@automerge/prosemirror';
import { ImmutableString, isImmutableString } from '@automerge/automerge/slim';
import type { Transaction } from 'prosemirror-state';

export const metinSemasi = new SchemaAdapter({
  nodes: {
    doc: { content: 'block+' },
    paragraph: {
      automerge: { block: 'paragraph' },
      content: 'inline*', group: 'block',
      parseDOM: [{ tag: 'p' }], toDOM: () => ['p', 0],
    },
    heading: {
      automerge: {
        block: 'heading',
        attrParsers: {
          fromAutomerge: (b) => ({ level: Number(b.attrs.level) || 2 }),
          fromProsemirror: (n) => ({ level: n.attrs.level }),
        },
      },
      attrs: { level: { default: 2 } },
      content: 'inline*', group: 'block', defining: true,
      parseDOM: [{ tag: 'h2', attrs: { level: 2 } }, { tag: 'h3', attrs: { level: 3 } }],
      toDOM: (n) => ['h' + n.attrs.level, 0],
    },
    blockquote: {
      automerge: { block: 'blockquote' },
      content: 'block+', group: 'block', defining: true,
      parseDOM: [{ tag: 'blockquote' }], toDOM: () => ['blockquote', 0],
    },
    unknownBlock: {
      automerge: { unknownBlock: true },
      group: 'block', content: 'block+',
      parseDOM: [{ tag: 'div', attrs: { 'data-unknown-block': 'true' } }],
      toDOM: () => ['div', { 'data-unknown-block': 'true' }, 0],
    },
    text: { group: 'inline' },
  },
  marks: {
    // Dipnot (K46): değer notun metnidir; işaret notun bağlandığı kelimeyi kapsar, okur numarayı onun ardında görür.
    // Çıktıda eser ayarına göre sayfa altında (dipnot) ya da kitabın sonunda (son not) çıkar (§10.11). En dışta durur ki
    // kalın ya da eğik bir parçayla bölünse de tek numara görünsün.
    dipnot: {
      attrs: { metin: {} },
      inclusive: false,
      automerge: {
        markName: 'dipnot',
        parsers: {
          fromAutomerge: (v) => ({ metin: String(v) }),
          fromProsemirror: (m) => String(m.attrs.metin),
        },
      },
      parseDOM: [{ tag: 'span[data-dipnot]', getAttrs: (d) => ({ metin: (d as HTMLElement).getAttribute('data-dipnot') }) }],
      toDOM: (m) => ['span', { 'data-dipnot': m.attrs.metin, class: 'dipnotlu', title: m.attrs.metin }, 0],
    },
    em: {
      automerge: { markName: 'em' },
      parseDOM: [{ tag: 'i' }, { tag: 'em' }], toDOM: () => ['em', 0],
    },
    strong: {
      automerge: { markName: 'strong' },
      parseDOM: [{ tag: 'b' }, { tag: 'strong' }], toDOM: () => ['strong', 0],
    },
    // Bağlantı: hedef kaydın kodu. Görünen ifade metnin kendisidir (ekler dahil); hedeften ayrı tutulur.
    // Bağlantılı ifade yazım denetiminden muaftır (§5.1, TK yazım denetimi deneyi).
    bag: {
      attrs: { hedef: {} },
      inclusive: false,
      automerge: {
        markName: 'bag',
        parsers: {
          fromAutomerge: (v) => ({ hedef: String(v) }),
          fromProsemirror: (m) => String(m.attrs.hedef),
        },
      },
      parseDOM: [{ tag: 'a[data-kayit]', getAttrs: (d) => ({ hedef: (d as HTMLElement).getAttribute('data-kayit') }) }],
      toDOM: (m) => ['a', { 'data-kayit': m.attrs.hedef, class: 'bag', spellcheck: 'false' }, 0],
    },
    // Metin işareti (§5.7): cümlenin bir iddiaya, evren durumuna ya da olaya bağlandığı yer. Değer, o parçayı kapsayan
    // işaret kodlarıdır (boşlukla ayrılmış, sıralı); böylece işaretler kısmen üst üste gelebilir. İşaretin kendisi
    // (neye bağlı olduğu, kritik olup olmadığı) metinde değil, işlem günlüğündeki kaydındadır.
    isaret: {
      attrs: { kodlar: {} },
      inclusive: false,
      automerge: {
        markName: 'isaret',
        parsers: {
          fromAutomerge: (v) => ({ kodlar: String(v) }),
          fromProsemirror: (m) => String(m.attrs.kodlar),
        },
      },
      parseDOM: [{ tag: 'span[data-isaret]', getAttrs: (d) => ({ kodlar: (d as HTMLElement).getAttribute('data-isaret') }) }],
      toDOM: (m) => ['span', { 'data-isaret': m.attrs.kodlar, class: 'isaretli' }, 0],
    },
  },
});

/**
 * Blok türünü Automerge'ün beklediği biçime getirir. Çalışan ile sayfa arasında giden parçalar kopyalanınca blok türü
 * `{ val: 'heading' }` düz nesnesine döner; Automerge bunu tanımaz ve başlık, liste, alıntı düz paragraf olarak okunur
 * (ya da tür nesne olarak saklanır). Yazmadan önce ve okumadan önce bütün yollarda bu çağrılır.
 */
const yaziyaCevir = (v: unknown): unknown => {
  if (isImmutableString(v)) return v;
  if (typeof v === 'string') return new ImmutableString(v);
  if (v && typeof v === 'object' && typeof (v as { val?: unknown }).val === 'string') return new ImmutableString((v as { val: string }).val);
  return v;
};
export function bloklariOnar<T>(spans: T): T {
  if (!Array.isArray(spans)) return spans;
  return spans.map((x) => {
    if (!x || x.type !== 'block' || !x.value || typeof x.value !== 'object') return x;
    const v = x.value as { type?: unknown; parents?: unknown };
    return { ...x, value: { ...v, type: yaziyaCevir(v.type), parents: Array.isArray(v.parents) ? v.parents.map(yaziyaCevir) : [] } };
  }) as T;
}
/** Parçalardan ProseMirror belgesi (blok türleri onarılarak). */
export const spanlardanBelge = (spans: unknown) => pmDocFromSpans(metinSemasi, bloklariOnar(spans) as never);

/** Worker'da updateSpans için işaret genişleme kuralları (şemadan türetilir). */
export const spanAyari = () => metinSemasi.updateSpansConfig();

type Span = { type: 'text'; value: string; marks?: Record<string, unknown> } | { type: 'block'; value: unknown };

/** Arama ve önizleme için düz metin: bloklar satır sonuyla ayrılır. */
export function duzMetin(spans: readonly Span[]): string {
  let s = '';
  for (const sp of spans) {
    if (sp.type === 'block') { if (s) s += '\n'; }
    else s += sp.value;
  }
  return s;
}

/** Metindeki bağlantılar, sırayla: hedef kod ve görünen ifade. Ardışık parçalar aynı hedefteyse tek bağlantıdır. */
export function baglantilar(spans: readonly Span[]): { hedef: string; metin: string; parcalar: number[] }[] {
  const sonuc: { hedef: string; metin: string; parcalar: number[] }[] = [];
  let son: (typeof sonuc)[number] | null = null;
  spans.forEach((sp, i) => {
    const hedef = sp.type === 'text' ? sp.marks?.bag : undefined;
    if (typeof hedef === 'string' && hedef) {
      if (son && son.hedef === hedef && son.parcalar[son.parcalar.length - 1] === i - 1) { son.metin += (sp as { value: string }).value; son.parcalar.push(i); }
      else { son = { hedef, metin: (sp as { value: string }).value, parcalar: [i] }; sonuc.push(son); }
    } else son = null;
  });
  return sonuc;
}

/** Bir işaret değerindeki kodlar. */
export const isaretKodlari = (v: unknown): string[] => (typeof v === 'string' ? v.split(' ').filter(Boolean) : []);

/** Metindeki işaretli parçalar, sırayla. Aynı işaret metinde birbirinden ayrı iki yerde görünüyorsa (kopyala–yapıştır)
 *  iki ayrı yer olarak döner; hangisinin asıl olduğu program tarafından seçilmez (§5.7). Paragraf sınırı yeri bölmez. */
export function isaretYerleri(spans: readonly Span[]): { isaret: string; metin: string }[] {
  const sonuc: { isaret: string; metin: string }[] = [];
  const acik = new Map<string, { yer: { isaret: string; metin: string }; son: number }>();
  let n = -1, araBlok = false;
  for (const sp of spans) {
    if (sp.type === 'block') { araBlok = true; continue; }
    n++;
    for (const kod of isaretKodlari(sp.marks?.isaret)) {
      const a = acik.get(kod);
      if (a && a.son === n - 1) { a.yer.metin += (araBlok ? ' ' : '') + sp.value; a.son = n; }
      else { const yer = { isaret: kod, metin: sp.value }; sonuc.push(yer); acik.set(kod, { yer, son: n }); }
    }
    araBlok = false;
  }
  return sonuc;
}

/** Düz metinden parçalar: her satır bir paragraf (hızlı not ve içe aktarma için). */
export function duzMetindenSpans(metin: string): unknown[] {
  const s = metinSemasi.schema;
  const satirlar = metin.replace(/\r\n?/g, '\n').split('\n');
  const doc = s.node('doc', null, satirlar.map((p) => s.node('paragraph', null, p ? [s.text(p)] : [])));
  return pmNodeToSpans(metinSemasi, doc);
}

/** Aralıktaki metne bir işaret kodu ekler ya da çıkarır; parçadaki öteki işaretler korunur (üst üste gelebilirler). */
export function isaretKodu(tr: Transaction, from: number, to: number, kod: string, ekle: boolean): Transaction {
  const tur = metinSemasi.schema.marks.isaret;
  const parcalar: [number, number, string][] = [];
  tr.doc.nodesBetween(from, to, (n, pos) => {
    if (!n.isText) return;
    const k = new Set(isaretKodlari(tur.isInSet(n.marks)?.attrs.kodlar));
    if (ekle) k.add(kod); else if (!k.delete(kod)) return;
    parcalar.push([Math.max(from, pos), Math.min(to, pos + n.nodeSize), [...k].sort().join(' ')]);
  });
  for (const [a, b, k] of parcalar) tr = k ? tr.addMark(a, b, tur.create({ kodlar: k })) : tr.removeMark(a, b, tur);
  return tr;
}
