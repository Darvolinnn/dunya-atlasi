// Dokunma dostu bağlam menüsü (Tablet 4. aşama, Taslak 4): ≥48 px satırlar, Esc ve dışa dokunuşla kapanır.
import { useEffect, useRef } from 'preact/hooks';

export interface BaglamMenuOgesi {
  ad: string;
  aciklama?: string;
  tehlikeli?: boolean;
  yap: () => void;
}

export function BaglamMenusu({ baslik, konum, ogeler, kapat }: {
  baslik?: string;
  konum: { x: number; y: number };
  ogeler: BaglamMenuOgesi[];
  kapat: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const disari = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) kapat();
    };
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') kapat(); };
    document.addEventListener('pointerdown', disari, true);
    addEventListener('keydown', tus);
    return () => { document.removeEventListener('pointerdown', disari, true); removeEventListener('keydown', tus); };
  }, [kapat]);

  const w = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const h = typeof window !== 'undefined' ? window.innerHeight : 800;
  const left = Math.max(12, Math.min(konum.x, w - 300));
  const top = Math.max(12, Math.min(konum.y, h - Math.max(180, ogeler.length * 52 + 64)));

  return (
    <div ref={ref} class="baglam-menusu" role="menu" aria-label={baslik ?? 'İşlemler'} style={{ left: `${left}px`, top: `${top}px` }}>
      {baslik && <div class="baglam-menu-basi">{baslik}</div>}
      {ogeler.map((o) => (
        <button key={o.ad} type="button" role="menuitem" class={`baglam-menu-ogesi${o.tehlikeli ? ' tehlikeli' : ''}`}
          onClick={() => { kapat(); o.yap(); }}>
          <span>{o.ad}</span>
          {o.aciklama && <span class="soluk kucuk">{o.aciklama}</span>}
        </button>
      ))}
    </div>
  );
}
