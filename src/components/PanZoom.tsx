import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Glyph } from '../render/Glyph';

const MIN = 1;
const MAX = 4;

/**
 * Drag to pan, scroll or +/- to zoom. Uses a CSS transform on a wrapper,
 * so the heavy SVG inside never re-renders while moving.
 */
/** Opening camera: a point in the SVG's own units to centre on, and a zoom level. */
export type Focus = { at: [number, number]; k: number };

export function PanZoom({ children, resetKey, focus }: { children: ReactNode; resetKey: string; focus?: Focus }) {
  const stage = useRef<HTMLDivElement>(null);
  const view = useRef({ x: 0, y: 0, k: 1 });
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [k, setK] = useState(1);

  const apply = () => {
    const v = view.current;
    if (stage.current) stage.current.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.k})`;
    setK(v.k);
  };

  const zoomAt = (factor: number, cx: number, cy: number) => {
    const v = view.current;
    const nk = Math.min(MAX, Math.max(MIN, v.k * factor));
    const f = nk / v.k;
    view.current = nk === 1 ? { x: 0, y: 0, k: 1 } : { x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f, k: nk };
    apply();
  };

  const centre = () => {
    const r = stage.current!.parentElement!.getBoundingClientRect();
    return [r.width / 2, r.height / 2] as const;
  };

  const home = () => {
    view.current = { x: 0, y: 0, k: 1 };
    apply();
    const svg = stage.current?.querySelector('svg');
    const ctm = svg?.getScreenCTM();
    if (!focus || !ctm) return;
    const r = stage.current!.parentElement!.getBoundingClientRect();
    const pt = new DOMPoint(...focus.at).matrixTransform(ctm);
    const [cx, cy] = centre();
    const k = Math.min(MAX, Math.max(MIN, focus.k));
    view.current = { x: cx - k * (pt.x - r.left), y: cy - k * (pt.y - r.top), k };
    apply();
  };

  useEffect(home, [resetKey]);

  useEffect(() => {
    const el = stage.current!.parentElement!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  return (
    <div
      className="panzoom"
      onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || e.buttons !== 1) return;
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (!d.moved && Math.hypot(dx, dy) < 5) return;
        d.moved = true;
        view.current = { ...view.current, x: view.current.x + dx, y: view.current.y + dy };
        d.x = e.clientX; d.y = e.clientY;
        apply();
      }}
      onPointerUp={() => setTimeout(() => { drag.current = null; }, 0)}
      onClickCapture={(e) => { if (drag.current?.moved) { e.stopPropagation(); e.preventDefault(); } }}
    >
      <div className="stage" ref={stage}>{children}</div>
      <div className="zoom-ctl glass">
        <button onClick={() => zoomAt(1.4, ...centre())} aria-label="Zoom in" disabled={k >= MAX}>+</button>
        <button onClick={() => zoomAt(1 / 1.4, ...centre())} aria-label="Zoom out" disabled={k <= MIN}>−</button>
        <button onClick={home} aria-label="Reset view"><Glyph name="pin" size={14} /></button>
      </div>
    </div>
  );
}
