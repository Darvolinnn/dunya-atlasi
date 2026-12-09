// Basılı kitap modeli (K46, §10.11): kitabın üç boyutlu görünüşü; ölçü, sırt kalınlığı, kapak, arka kapak ve özel
// baskı seçenekleri (sert cilt, yaldız, kurdele ayraç, kutu). Sürükleyerek ya da ok tuşlarıyla döner.
import { useRef, useState } from 'preact/hooks';
import type { KitapGorunumu } from '../alan/kitap';
import { isbn13 } from '../alan/kitap';
import { ean13 } from '../alan/kapak-acilimi';

/** Ekranda 1 mm. */
const P = 1.55;
const ENI = 135, BOYU = 210, MUKAVVA = 2, TASAN = 3;

function acikMi(h: string) {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.35;
}
const koyult = (h: string, o: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * o).toString(16).padStart(2, '0')).join('');

function Barkod({ isbn }: { isbn: string }) {
  const r = isbn13(isbn);
  if (!r) return null;
  const c = ean13(r);
  return (
    <svg class="model-barkod" viewBox="-6 -4 107 52" aria-hidden="true">
      <rect x="-6" y="-4" width="107" height="52" fill="#fff" />
      {[...c].map((x, i) => x === '1' ? <rect key={i} x={i} y="0" width="1" height={i < 3 || (i >= 45 && i < 50) || i >= 92 ? 40 : 36} fill="#000" /> : null)}
      <text x="47.5" y="47" font-size="7" text-anchor="middle" fill="#000">{r}</text>
    </svg>
  );
}

export function KitapModeli({ g, ad, sirt, kapakAdresi }: { g: KitapGorunumu; ad: string; sirt: number; kapakAdresi: string | null }) {
  const [aci, setAci] = useState({ y: -32, x: -14 });
  const surukle = useRef<{ x: number; y: number; a: { y: number; x: number } } | null>(null);
  const ob = g.ozelBaski, sert = ob.cilt === 'sert';
  // Sert ciltte mukavva sayfalardan taşar; sırt kalınlığı mukavvayı da içerir.
  const W = (ENI + (sert ? TASAN : 0)) * P, H = (BOYU + (sert ? 2 * TASAN : 0)) * P, D = Math.max(2, sirt) * P;
  const zemin = g.kapakRengi, yazi = acikMi(zemin) ? '#1a1a1a' : '#f7f5ee';
  const yazili = ob.yaldiz ? 'model-yaldiz' : '';
  const kapakKalinligi = (sert ? MUKAVVA : 0.3) * P;

  const yuz = (sinif: string, stil: Record<string, string | number>, ic?: preact.ComponentChildren) => <div class={`model-yuz ${sinif}`} style={stil}>{ic}</div>;
  // Sayfa kenarı: ince çizgiler; sert ciltte iki yanda mukavvanın kesiti.
  const kenar = (yon: '90deg' | '180deg') => ({ background: `linear-gradient(${yon}, ${zemin} 0 ${kapakKalinligi}px, transparent ${kapakKalinligi}px calc(100% - ${kapakKalinligi}px), ${zemin} calc(100% - ${kapakKalinligi}px)), repeating-linear-gradient(${yon}, #f4efe3 0 1px, #ddd5c4 1px 2px)` });
  const don = (y: number, x = -14) => setAci({ y, x });

  return (
    <div class="kitap-modeli">
      <div class="model-sahne" tabIndex={0} role="img"
        aria-label={`Kitabın üç boyutlu görünüşü: ${ad}, ${sert ? 'sert cilt' : 'karton kapak'}, sırt ${sirt.toLocaleString('tr-TR')} mm${ob.yaldiz ? ', yaldızlı' : ''}${ob.kurdele ? ', kurdele ayraçlı' : ''}${ob.kutu ? ', kutulu' : ''}. Ok tuşlarıyla döndürülür.`}
        onPointerDown={(e) => { surukle.current = { x: e.clientX, y: e.clientY, a: aci }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const s = surukle.current; if (s) setAci({ y: s.a.y + (e.clientX - s.x) * 0.6, x: Math.max(-40, Math.min(40, s.a.x - (e.clientY - s.y) * 0.4)) }); }}
        onPointerUp={() => { surukle.current = null; }}
        onPointerCancel={() => { surukle.current = null; }}
        onKeyDown={(e) => {
          const d: Record<string, [number, number]> = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] };
          const x = d[e.key]; if (!x) return;
          e.preventDefault(); setAci((a) => ({ y: a.y + x[0], x: Math.max(-40, Math.min(40, a.x + x[1])) }));
        }}>
        <div class="model-dunya" style={{ transform: `rotateX(${aci.x}deg) rotateY(${aci.y}deg)` }}>
          <div class="model-kitap" style={{ transform: ob.kutu ? `translateX(${-W * 0.38}px)` : undefined }}>
            {yuz('model-on', { width: `${W}px`, height: `${H}px`, transform: `translate(-50%, -50%) translateZ(${D / 2}px)`, background: zemin, color: yazi },
              kapakAdresi ? <img src={kapakAdresi} alt="" draggable={false} /> : <div class="model-kapak-yazisi"><strong class={yazili}>{ad}</strong>{g.yazar && <span class={yazili}>{g.yazar}</span>}</div>)}
            {yuz('model-arka', { width: `${W}px`, height: `${H}px`, transform: `translate(-50%, -50%) rotateY(180deg) translateZ(${D / 2}px)`, background: zemin, color: yazi },
              <><p>{g.arkaKapak}</p>{g.yazar && g.arkaKapak && <em>{g.yazar}</em>}<Barkod isbn={g.kunye.isbn} /></>)}
            {yuz('model-sirt', { width: `${D}px`, height: `${H}px`, transform: `translate(-50%, -50%) rotateY(-90deg) translateZ(${W / 2}px)`, background: `linear-gradient(90deg, ${koyult(zemin, 0.82)}, ${zemin} 30%, ${zemin} 70%, ${koyult(zemin, 0.82)})`, color: yazi },
              sirt >= 6 ? <span class={`model-sirt-yazisi ${yazili}`} style={{ fontSize: `${Math.min(11, D * 0.5)}px` }}>{ad}{g.yazar ? `  ·  ${g.yazar}` : ''}</span> : null)}
            {yuz('model-kenar', { ...kenar('90deg'), width: `${D}px`, height: `${H}px`, transform: `translate(-50%, -50%) rotateY(90deg) translateZ(${W / 2}px)` })}
            {yuz('model-kenar', { ...kenar('180deg'), width: `${W}px`, height: `${D}px`, transform: `translate(-50%, -50%) rotateX(90deg) translateZ(${H / 2}px)` })}
            {yuz('model-kenar', { ...kenar('180deg'), width: `${W}px`, height: `${D}px`, transform: `translate(-50%, -50%) rotateX(-90deg) translateZ(${H / 2}px)` })}
            {ob.kurdele && <div class="model-kurdele" style={{ transform: `translate(-50%, 0) translate3d(${-W * 0.1}px, ${H / 2 - 2}px, 0) rotateZ(4deg)` }} />}
          </div>
          {ob.kutu && (() => {
            const KW = W + 3 * P, KH = H + 4 * P, KD = D + 4 * P, kz = koyult(zemin, 0.7), ky = acikMi(kz) ? '#1a1a1a' : '#f7f5ee';
            return <div class="model-kutu">
              {yuz('model-kutu-yuz', { width: `${KW}px`, height: `${KH}px`, transform: `translate(-50%, -50%) translateZ(${KD / 2}px)`, background: kz, color: ky }, <span class={yazili}>{ad}</span>)}
              {yuz('model-kutu-yuz', { width: `${KW}px`, height: `${KH}px`, transform: `translate(-50%, -50%) rotateY(180deg) translateZ(${KD / 2}px)`, background: kz })}
              {yuz('model-kutu-yuz', { width: `${KD}px`, height: `${KH}px`, transform: `translate(-50%, -50%) rotateY(90deg) translateZ(${KW / 2}px)`, background: koyult(zemin, 0.6) })}
              {yuz('model-kutu-yuz', { width: `${KW}px`, height: `${KD}px`, transform: `translate(-50%, -50%) rotateX(90deg) translateZ(${KH / 2}px)`, background: koyult(zemin, 0.6) })}
              {yuz('model-kutu-yuz', { width: `${KW}px`, height: `${KD}px`, transform: `translate(-50%, -50%) rotateX(-90deg) translateZ(${KH / 2}px)`, background: koyult(zemin, 0.55) })}
            </div>;
          })()}
        </div>
      </div>
      <div class="satir kucuk model-dugmeleri">
        <button type="button" class="dugme sade kucuk" onClick={() => don(-32)}>Önden</button>
        <button type="button" class="dugme sade kucuk" onClick={() => don(68)}>Sırttan</button>
        <button type="button" class="dugme sade kucuk" onClick={() => don(180)}>Arkadan</button>
        <span class="soluk">Sürükleyerek ya da ok tuşlarıyla döndürün.</span>
      </div>
    </div>
  );
}
