import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Glyph } from '../render/Glyph';

const MIN = 1;
const MAX = 4;

/**
 * Drag to pan, scroll or +/- to zoom. Uses a CSS transform on a wrapper,
 * so the heavy SVG inside never re-renders while moving.
 */
/** Screen pixels per map unit at the current zoom. */
const ZoomContext = createContext(1);

/** Scale factor that keeps a map marker the same size on screen at any zoom. */
export const useMarkerScale = () => Math.min(3, Math.max(0.25, 1 / useContext(ZoomContext)));

/** Opening camera: a point in the SVG's own units to centre on, and a zoom level. */
/** k is a zoom factor; z instead asks for a fixed number of screen pixels per map unit. */
export type Focus = { at: [number, number]; k: number; z?: number };

export function PanZoom({ children, resetKey, focus }: { children: ReactNode; resetKey: string; focus?: Focus }) {
  const stage = useRef<HTMLDivElement>(null);
  const view = useRef({ x: 0, y: 0, k: 1 });
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [k, setK] = useState(1);
  const [z, setZ] = useState(1);
  const settle = useRef<number | undefined>(undefined);

  const apply = () => {
    const v = view.current;
    const el = stage.current;
    if (!el) return;
    // will-change keeps panning smooth, but the browser then draws the map once and stretches
    // that bitmap when zooming, which blurs it. Keep it only while moving, then let the map redraw sharp.
    el.style.willChange = 'transform';
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => { el.style.willChange = 'auto'; }, 200);
    el.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.k})`;
    const vb = el.querySelector('svg')?.viewBox.baseVal;
    const r = el.parentElement!.getBoundingClientRect();
    const base = vb && vb.width ? Math.min(r.width / vb.width, r.height / vb.height) : 1;
    setZ(Math.round(base * v.k * 1000) / 1000);
    setK(v.k);
  };

  const zoomAt = (factor: number, cx: number, cy: number) => {
    const v = view.current;
    const nk = Math.min(Math.max(MAX, v.k), Math.max(MIN, v.k * factor));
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
    const vb = svg!.viewBox.baseVal;
    const base = vb.width ? Math.min(r.width / vb.width, r.height / vb.height) : 1;
    const k = Math.min(MAX * 1.5, Math.max(MIN, focus.z ? focus.z / base : focus.k));
    view.current = { x: cx - k * (pt.x - r.left), y: cy - k * (pt.y - r.top), k };
    apply();
  };

  useEffect(home, [resetKey]);

  useEffect(() => {
    const ro = new ResizeObserver(() => apply());
    ro.observe(stage.current!.parentElement!);
    return () => { ro.disconnect(); window.clearTimeout(settle.current); };
  }, []);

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
      <div className="stage" ref={stage}><ZoomContext.Provider value={z}>{children}</ZoomContext.Provider></div>
      <div className="zoom-ctl glass">
        <button onClick={() => zoomAt(1.4, ...centre())} aria-label="Zoom in" disabled={k >= MAX}>+</button>
        <button onClick={() => zoomAt(1 / 1.4, ...centre())} aria-label="Zoom out" disabled={k <= MIN}>−</button>
        <button onClick={home} aria-label="Reset view"><Glyph name="pin" size={14} /></button>
      </div>
    </div>
  );
}
