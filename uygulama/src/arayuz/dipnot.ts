// Dipnot (K46, §5.10): yazar bir kelimeye ya da seçili parçaya not ekler. Not metni işaretin değeridir; metne harf
// eklenmez, kelime sayısına girmez. Numara yalnız görünüştür (sırayla verilir).
import type { EditorState, Transaction } from 'prosemirror-state';
import type { Mark } from 'prosemirror-model';
import { metinSemasi } from '../alan/metin-sema';

const tur = metinSemasi.schema.marks.dipnot;
export interface DipnotAraligi { from: number; to: number; metin: string }

/** İmlecin (ya da seçimin başının) içinde bulunduğu dipnotlu parça. */
export function dipnotAraligi(state: EditorState): DipnotAraligi | null {
  const { $from, empty } = state.selection;
  const bul = (m: readonly Mark[]) => m.find((x) => x.type === tur);
  const m = bul($from.marks()) ?? (empty ? bul($from.nodeBefore?.marks ?? []) : undefined) ?? bul($from.nodeAfter?.marks ?? []);
  if (!m) return null;
  const metin = m.attrs.metin as string;
  const bas = $from.start();
  let suren: DipnotAraligi | null = null, aralik: DipnotAraligi | null = null;
  $from.parent.forEach((n, ofs) => {
    const a = bas + ofs, b = a + n.nodeSize;
    if (n.marks.some((x) => x.type === tur && x.attrs.metin === metin)) suren = suren && suren.to === a ? { ...suren, to: b } : { from: a, to: b, metin };
    else suren = null;
    if (suren && suren.from <= $from.pos && $from.pos <= suren.to) aralik = suren;
  });
  return aralik;
}

/** Notun bağlanacağı yer: seçim varsa seçim, yoksa imlecin hemen önündeki kelime. Boş satırda null. */
export function dipnotYeri(state: EditorState): { from: number; to: number } | null {
  const { from, to, empty, $from } = state.selection;
  if (!empty) return $from.parent.isTextblock && from < to ? { from, to } : null;
  if (!$from.parent.isTextblock) return null;
  const once = $from.parent.textBetween(0, $from.parentOffset, undefined, '￼');
  const k = /[^\s￼]+[\s]*$/u.exec(once);
  if (!k) return null;
  const bas = $from.pos - k[0].length, son = bas + k[0].trimEnd().length;
  return son > bas ? { from: bas, to: son } : null;
}

/** Notu yazar ya da değiştirir; boş metin notu kaldırır. */
export function dipnotYaz(state: EditorState, yer: { from: number; to: number }, metin: string): Transaction {
  const tr = state.tr.removeMark(yer.from, yer.to, tur);
  const t = metin.trim();
  if (t) tr.addMark(yer.from, yer.to, tur.create({ metin: t }));
  return tr;
}

/** Belgedeki dipnotların sırası: `pos` konumundaki notun numarası (1'den). Ardışık aynı notlu parçalar tek nottur. */
export function dipnotNumarasi(doc: import('prosemirror-model').Node, pos: number): number {
  let n = 0, son: string | null = null, sonBitis = -1, bulunan = 0;
  doc.descendants((d, p) => {
    if (!d.isText) return;
    const m = d.marks.find((x) => x.type === tur);
    const metin = m ? (m.attrs.metin as string) : null;
    if (metin !== null && !(metin === son && sonBitis === p)) n++;
    if (metin !== null && p <= pos && pos <= p + d.nodeSize && !bulunan) bulunan = n;
    son = metin; sonBitis = p + d.nodeSize;
  });
  return bulunan;
}
