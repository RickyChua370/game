// Projects the geoBoundaries ADM1 GeoJSON into SVG path strings once,
// so the game ships small precomputed paths instead of raw GeoJSON.
// Source: geoBoundaries (OpenStreetMap contributors), ODbL 1.0.
// Run: node scripts/build-map.mjs
import fs from 'node:fs';
import { geoMercator, geoPath, geoArea, geoCentroid } from 'd3-geo';

const WIDTH = 1400;
const HEIGHT = 600;
// Borneo is moved west (not to scale) so the peninsula gets more screen space,
// as many Malaysian school maps do. The UI shows a 'not to scale' note.
const BORNEO_SHIFT_DEG = -4.2;
const BORNEO = new Set(['MY-12', 'MY-13', 'MY-15']);
const ISO_TO_ID = {
  'MY-01': 'johor', 'MY-02': 'kedah', 'MY-03': 'kelantan', 'MY-04': 'melaka',
  'MY-05': 'negeri-sembilan', 'MY-06': 'pahang', 'MY-07': 'penang', 'MY-08': 'perak',
  'MY-09': 'perlis', 'MY-10': 'selangor', 'MY-11': 'terengganu', 'MY-12': 'sabah',
  'MY-13': 'sarawak', 'MY-14': 'kuala-lumpur', 'MY-15': 'labuan', 'MY-16': 'putrajaya',
};

const geo = JSON.parse(
  fs.readFileSync('data-src/geoBoundaries-MYS-ADM1_simplified.geojson', 'utf8'),
);

for (const f of geo.features) {
  if (!BORNEO.has(f.properties.shapeISO)) continue;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const rings of polys) for (const ring of rings) for (const pt of ring) pt[0] += BORNEO_SHIFT_DEG;
}

// d3-geo expects clockwise exterior rings; reverse any ring set that covers the globe.
for (const f of geo.features) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const rings of polys) {
    if (geoArea({ type: 'Polygon', coordinates: rings }) > 2 * Math.PI) {
      rings.forEach((r) => r.reverse());
    }
  }
}

const projection = geoMercator().fitExtent([[20, 20], [WIDTH - 20, HEIGHT - 20]], geo);
const path = geoPath(projection).digits(1);

const out = {};
for (const f of geo.features) {
  const id = ISO_TO_ID[f.properties.shapeISO];
  if (!id) throw new Error('Unknown ISO ' + f.properties.shapeISO);
  const [cx, cy] = projection(geoCentroid(f));
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  out[id] = {
    d: path(f),
    cx: Math.round(cx),
    cy: Math.round(cy),
    bbox: [x0, y0, x1, y1].map(Math.round),
  };
}

// Town pins for events, raids and construction sites: [lon, lat].
const TOWNS = {
  'kangar': [100.199, 6.441], 'alor-setar': [100.367, 6.121], 'george-town': [100.333, 5.414],
  'ipoh': [101.091, 4.597], 'kota-bharu': [102.238, 6.125], 'kuala-terengganu': [103.137, 5.329],
  'kuantan': [103.326, 3.807], 'shah-alam': [101.532, 3.073], 'klang': [101.445, 3.044],
  'seremban': [101.94, 2.726], 'melaka': [102.25, 2.196], 'johor-bahru': [103.761, 1.492],
  'kuching': [110.344, 1.553], 'miri': [113.99, 4.4], 'kota-kinabalu': [116.073, 5.98],
  'sandakan': [118.064, 5.84], 'kemaman': [103.42, 4.233], 'muar': [102.567, 2.044],
  'pasir-mas': [102.14, 6.049],
};
const towns = {};
for (const [id, [lon, lat]] of Object.entries(TOWNS)) {
  const inBorneo = lon > 109;
  const [x, y] = projection([lon + (inBorneo ? BORNEO_SHIFT_DEG : 0), lat]);
  towns[id] = [Math.round(x), Math.round(y)];
}

fs.writeFileSync(
  'src/data/mapPaths.json',
  JSON.stringify({ width: WIDTH, height: HEIGHT, states: out, towns }),
);
console.log('wrote', Object.keys(out).length, 'states,', fs.statSync('src/data/mapPaths.json').size, 'bytes');
