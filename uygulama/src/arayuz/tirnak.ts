// Yazarken düzeltme (K46): düz çift tırnak yazılınca kıvrık tırnağa çevrilir (açılış “, kapanış ”) ve yapıştırılan
// metindeki görünmez ve bölünmez boşluklar temizlenir. Yalnız harflere bakılır, anlam çıkarılmaz (K1). Tek tırnak
// (kesme işareti) çevrilmez: özel adların ekleri (Kael'e) kesmeyle yazılır ve metin denetimi onu arar (§5.12).
// Çevirmeden hemen sonra Geri silme tuşu düz tırnağı geri getirir. Tercihler cihazda saklanır, varsayılan açıktır.
import { Plugin, PluginKey } from 'prosemirror-state';
import { Fragment, Slice, type Node } from 'prosemirror-model';

export const KIVRIK_TIRNAK_ANAHTARI = 'dunya-atlasi:kivrik-tirnak';
export const YAPISTIRMA_ANAHTARI = 'dunya-atlasi:yapistirma-temizle';
const oku = (a: string) => { try { return localStorage.getItem(a); } catch { return null; } };
/** Tercih açık mı (kaydedilmemişse açık). */
export const tercihAcik = (a: string) => oku(a) !== '0';

interface Son { yer: number }
const anahtar = new PluginKey<Son | null>('tirnak');

/** Bu karakterden sonra gelen tırnak açılış tırnağıdır: satır başı, boşluk, açılan ayraçlar ve çizgiler. */
const ACILIS_ONCESI = /[\s([{—–“‘«<-]$/;
export function tirnakSec(once: string): '“' | '”' {
  return once === '' || ACILIS_ONCESI.test(once) ? '“' : '”';
}

/** Yapıştırılan düz metni temizler: bölünmez boşluk boşluk olur; sıfır genişlikli karakterler ve yumuşak tire
 *  silinir; art arda boşluklar teke iner. Satır sonlarına dokunulmaz. */
export function yapistirmaTemizle(s: string): string {
  return s.replace(/[   ]/g, ' ').replace(/[​‌‍⁠﻿­]/g, '').replace(/ {2,}/g, ' ');
}

function parcaTemizle(f: Fragment): Fragment {
  const l: Node[] = [];
  f.forEach((n) => {
    if (n.isText) { const t = yapistirmaTemizle(n.text!); if (t) l.push(n.type.schema.text(t, n.marks)); }
    else l.push(n.copy(parcaTemizle(n.content)));
  });
  return Fragment.fromArray(l);
}

export function tirnakEklentisi(): Plugin<Son | null> {
  return new Plugin<Son | null>({
    key: anahtar,
    state: {
      init: () => null,
      apply: (tr, onceki) => (tr.getMeta(anahtar) !== undefined ? tr.getMeta(anahtar) : tr.docChanged || tr.selectionSet ? null : onceki),
    },
    props: {
      handleTextInput(view, from, to, text) {
        if (text !== '"' || !tercihAcik(KIVRIK_TIRNAK_ANAHTARI)) return false;
        const $p = view.state.doc.resolve(from);
        if (!$p.parent.isTextblock) return false;
        const once = $p.parent.textBetween(Math.max(0, $p.parentOffset - 1), $p.parentOffset, undefined, ' ');
        const tr = view.state.tr.insertText(tirnakSec(once), from, to);
        tr.setMeta(anahtar, { yer: from + 1 });
        view.dispatch(tr);
        return true;
      },
      handleKeyDown(view, e) {
        if (e.key !== 'Backspace' || e.ctrlKey || e.metaKey || e.altKey) return false;
        const s = anahtar.getState(view.state);
        const { from, empty } = view.state.selection;
        if (!s || !empty || from !== s.yer) return false;
        const tr = view.state.tr.insertText('"', s.yer - 1, s.yer);
        tr.setMeta(anahtar, null);
        view.dispatch(tr);
        return true;
      },
      transformPasted(slice) {
        if (!tercihAcik(YAPISTIRMA_ANAHTARI)) return slice;
        return new Slice(parcaTemizle(slice.content), slice.openStart, slice.openEnd);
      },
    },
  });
}
