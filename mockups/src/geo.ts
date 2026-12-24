import raw from '../data/selangor.json';

export interface MapData {
  width: number;
  height: number;
  proj: { lon0: number; lat1: number; scale: number };
  selangor: string;
  neighbours: Record<string, string>;
  neighbourLabels: Record<string, [number, number]>;
  districts: { id: string; name: string; d: string; cx: number; cy: number }[];
  contours: { elev: number; d: string }[];
  terraces: { elev: number; d: string }[];
  lowland: string;
  trees: [number, number, number][];
  roads: { ref: string; d: string; kind: string }[];
  rail: { ref: string; d: string; kind: string }[];
  rivers: { ref: string; d: string }[];
  towns: { id: string; name: string; x: number; y: number; tier: number }[];
}

export const MAP = raw as unknown as MapData;

const rad = (deg: number) => (deg * Math.PI) / 180;
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2));

/** lon/lat -> map units (same Mercator projection as scripts/build-selangor.py). */
export function P(lon: number, lat: number): [number, number] {
  const { lon0, lat1, scale } = MAP.proj;
  return [rad(lon - lon0) * scale, (mercY(lat1) - mercY(lat)) * scale];
}

export const town = (id: string) => MAP.towns.find((t) => t.id === id)!;
export const district = (id: string) => MAP.districts.find((d) => d.id === id)!;

/** Selangor's bounding box in map units, with some padding. */
export const SELANGOR_VIEW = { x: 60, y: 20, w: 870, h: 945 };
export const viewBox = (v = SELANGOR_VIEW) => `${v.x} ${v.y} ${v.w} ${v.h}`;

export const isFuture = (ref: string) => ref === 'East Coast Rail Link';
export const isUrbanRail = (kind: string) => kind === 'subway' || kind === 'light_rail';
