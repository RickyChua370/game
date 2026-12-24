"""Builds mockups/data/selangor.json: a zoomed-in Selangor map for the design mockups.

Inputs (downloaded into a cache folder on first run):
- State outlines: geoBoundaries MYS ADM1 (OpenStreetMap, ODbL), already in data-src/.
- Districts: geoBoundaries MYS ADM2 (citypopulation.de, CC BY 3.0).
- Terrain: Mapzen/AWS Terrarium elevation tiles (open data, SRTM and others).
- Highways, rail and rivers: OpenStreetMap via the Overpass API (ODbL).

Run: python3 scripts/build-selangor.py [cache_dir]
Needs: numpy, pillow, matplotlib.
"""
import json
import math
import os
import sys
import time
import urllib.parse
import urllib.request

import numpy as np
from matplotlib import path as mpath
from PIL import Image

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.cache')
os.makedirs(CACHE, exist_ok=True)
UA = 'malaysia-2050-mockup/1.0 (educational prototype)'

# View window (lon/lat) and output size in map units.
LON0, LON1, LAT0, LAT1 = 100.70, 102.10, 2.50, 3.92
W = 1000


def merc_y(lat):
    return math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))


SCALE = W / math.radians(LON1 - LON0)
H = round((merc_y(LAT1) - merc_y(LAT0)) * SCALE)


def proj(lon, lat):
    return ((math.radians(lon - LON0)) * SCALE, (merc_y(LAT1) - merc_y(lat)) * SCALE)


def fetch(url, dest, data=None):
    if os.path.exists(dest):
        return dest
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, data=data, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=180) as r, open(dest, 'wb') as f:
                f.write(r.read())
            return dest
        except Exception as e:  # Overpass is often busy; retry politely.
            print('retry', url, e)
            time.sleep(15)
    raise RuntimeError('download failed: ' + url)


def overpass(query, name):
    q = f'[out:json][timeout:90];({query});out geom tags;'
    return json.load(open(fetch('https://overpass-api.de/api/interpreter', os.path.join(CACHE, name),
                                urllib.parse.urlencode({'data': q}).encode())))


def simplify(pts, tol):
    """Douglas-Peucker on a list of (x, y)."""
    if len(pts) < 3:
        return pts
    a = np.array(pts)
    keep = np.zeros(len(a), bool)
    keep[0] = keep[-1] = True
    stack = [(0, len(a) - 1)]
    while stack:
        i, j = stack.pop()
        if j <= i + 1:
            continue
        p, q = a[i], a[j]
        d = q - p
        seg = a[i + 1:j] - p
        n = math.hypot(*d)
        dist = np.abs(d[0] * seg[:, 1] - d[1] * seg[:, 0]) / n if n else np.hypot(seg[:, 0], seg[:, 1])
        k = int(np.argmax(dist))
        if dist[k] > tol:
            keep[i + 1 + k] = True
            stack += [(i, i + 1 + k), (i + 1 + k, j)]
    return [tuple(x) for x in a[keep]]


def ring_d(ring, tol=0.6, close=True):
    pts = simplify([proj(*p[:2]) for p in ring], tol)
    if len(pts) < 2:
        return ''
    return 'M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + ('Z' if close else '')


def geom_d(geom, tol=0.6):
    polys = [geom['coordinates']] if geom['type'] == 'Polygon' else geom['coordinates']
    return ''.join(ring_d(r, tol) for poly in polys for r in poly)


def centroid(geom):
    polys = [geom['coordinates']] if geom['type'] == 'Polygon' else geom['coordinates']
    ring = max((poly[0] for poly in polys), key=len)
    xs, ys = zip(*[proj(*p[:2]) for p in ring])
    return round(sum(xs) / len(xs)), round(sum(ys) / len(ys))


out = {'width': W, 'height': H, 'proj': {'lon0': LON0, 'lat1': LAT1, 'scale': SCALE}}

# --- States -----------------------------------------------------------------
adm1 = json.load(open(os.path.join(ROOT, 'data-src', 'geoBoundaries-MYS-ADM1_simplified.geojson')))
states = {f['properties']['shapeName']: f['geometry'] for f in adm1['features']}
out['selangor'] = geom_d(states['Selangor'], 0.4)
out['neighbours'] = {
    name: geom_d(states[name], 0.8)
    for name in ['Perak', 'Pahang', 'Negeri Sembilan', 'Kuala Lumpur', 'Putrajaya']
}
out['neighbourLabels'] = {
    'Perak': proj(101.05, 3.88), 'Pahang': proj(101.98, 3.55), 'Negeri Sembilan': proj(101.98, 2.62),
}

# --- Districts --------------------------------------------------------------
adm2 = json.load(open(fetch(
    'https://www.geoboundaries.org/api/current/gbOpen/MYS/ADM2/', os.path.join(CACHE, 'adm2-meta.json'))))
adm2 = json.load(open(fetch(adm2['gjDownloadURL'], os.path.join(CACHE, 'adm2.geojson'))))
NAMES = {
    'Sabak Bernam': 'sabak-bernam', 'Ulu Selangor': 'hulu-selangor', 'Kuala Selangor': 'kuala-selangor',
    'Gombak': 'gombak', 'Petaling': 'petaling', 'Klang': 'klang', 'Ulu Langat': 'hulu-langat',
    'Kuala Langat': 'kuala-langat', 'Sepang': 'sepang',
}
LABEL = {'hulu-selangor': 'Hulu Selangor', 'hulu-langat': 'Hulu Langat'}
out['districts'] = []
for f in adm2['features']:
    n = f['properties']['shapeName']
    if n in NAMES:
        did = NAMES[n]
        cx, cy = centroid(f['geometry'])
        out['districts'].append({'id': did, 'name': LABEL.get(did, n), 'd': geom_d(f['geometry'], 0.5),
                                 'cx': cx, 'cy': cy})

# --- Terrain contours -------------------------------------------------------
Z = 10


def tile_xy(lon, lat):
    n = 2 ** Z
    return ((lon + 180) / 360 * n,
            (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n)


tx0, ty0 = tile_xy(LON0 - 0.05, LAT1 + 0.05)
tx1, ty1 = tile_xy(LON1 + 0.05, LAT0 - 0.05)
xs, ys = range(int(tx0), int(tx1) + 1), range(int(ty0), int(ty1) + 1)
mosaic = np.zeros((len(ys) * 256, len(xs) * 256))
os.makedirs(os.path.join(CACHE, 'tiles'), exist_ok=True)
for i, x in enumerate(xs):
    for j, y in enumerate(ys):
        p = fetch(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',
                  os.path.join(CACHE, 'tiles', f'{x}_{y}.png'))
        a = np.asarray(Image.open(p).convert('RGB')).astype(float)
        mosaic[j * 256:(j + 1) * 256, i * 256:(i + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
mosaic = np.maximum(mosaic, 0)
# Pixel centres -> lon/lat -> map units
n = 2 ** Z
px = (np.arange(mosaic.shape[1]) + 0.5) / 256 + xs[0]
py = (np.arange(mosaic.shape[0]) + 0.5) / 256 + ys[0]
lons = px / n * 360 - 180
lats = np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * py / n))))
gx = np.array([proj(lo, LAT1)[0] for lo in lons])
gy = np.array([proj(LON0, la)[1] for la in lats])
# Light smoothing so contours look hand-drawn rather than pixelated.
k = np.array([1, 4, 6, 4, 1], float); k /= k.sum()
sm = np.apply_along_axis(lambda r: np.convolve(r, k, 'same'), 1, mosaic)
sm = np.apply_along_axis(lambda c: np.convolve(c, k, 'same'), 0, sm)

LEVELS = [150, 300, 500, 750, 1000, 1250]
cs = plt.contour(gx, gy, sm, levels=LEVELS)
out['contours'] = []
for level, segs in zip(LEVELS, cs.allsegs):
    parts = []
    for seg in segs:
        if len(seg) < 25:
            continue
        pts = simplify([tuple(p) for p in seg], 1.1)
        parts.append('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts))
    out['contours'].append({'elev': level, 'd': ''.join(parts)})
plt.close('all')


def filled(lo, hi, tol, min_pts):
    """Closed polygons where lo <= elevation < hi (use evenodd fill)."""
    cf = plt.contourf(gx, gy, sm, levels=[lo, hi])
    parts = []
    for seg in cf.allsegs[0]:
        if len(seg) < min_pts:
            continue
        pts = simplify([tuple(p) for p in seg], tol)
        parts.append('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + 'Z')
    plt.close('all')
    return ''.join(parts)


# Terraces for the diorama: land at or above each level.
out['terraces'] = [{'elev': lv, 'd': filled(lv, 5000, 1.3, 30)} for lv in [100, 250, 450, 700, 1000]]
# Low-lying land (under 10 m) as a simple flood-risk proxy.
out['lowland'] = filled(0.5, 10, 1.2, 30)

# Trees: sample hilly land inside Selangor, for the diorama style.
sel_polys = [states['Selangor']['coordinates']] if states['Selangor']['type'] == 'Polygon' else states['Selangor']['coordinates']
sel_paths = [mpath.Path([proj(*p[:2]) for p in poly[0]]) for poly in sel_polys]
rng = np.random.default_rng(7)
trees = []
for _ in range(9000):
    x, y = rng.uniform(0, W), rng.uniform(0, H)
    ix, iy = np.searchsorted(gx, x), np.searchsorted(gy, y)
    if not (0 <= ix < len(gx) and 0 <= iy < len(gy)):
        continue
    e = sm[iy, ix]
    if e > 110 and rng.random() < min(1, e / 400) and any(p.contains_point((x, y)) for p in sel_paths):
        trees.append([round(x), round(y), int(e)])
out['trees'] = trees[:700]

# --- Highways, rail, rivers -------------------------------------------------
def lines(data, tol, min_len):
    groups = {}
    for e in data['elements']:
        if 'geometry' not in e:
            continue
        t = e.get('tags', {})
        key = t.get('ref') or t.get('name') or t.get('railway', '?')
        pts = simplify([proj(g['lon'], g['lat']) for g in e['geometry']], tol)
        length = sum(math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1))
        groups.setdefault(key, {'tags': t, 'd': [], 'len': 0})
        groups[key]['d'].append('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts))
        groups[key]['len'] += length
    return [{'ref': k, 'd': ''.join(v['d']), 'kind': v['tags'].get('railway') or v['tags'].get('highway') or 'river'}
            for k, v in groups.items() if v['len'] > min_len]


roads = overpass('way["highway"="motorway"](2.45,100.7,3.95,102.1);', 'roads.json')
rail = overpass('way["railway"="rail"]["usage"="main"](2.45,100.7,3.95,102.1);'
                'way["railway"~"subway|light_rail"](2.85,101.45,3.3,101.85);', 'rail.json')
rivers = overpass('way["waterway"="river"]["name"~"^Sungai (Selangor|Klang|Langat|Bernam)$"](2.45,100.7,3.95,102.1);',
                  'rivers.json')
out['roads'] = lines(roads, 0.8, 25)
out['rail'] = lines(rail, 0.8, 8)
out['rivers'] = lines(rivers, 0.8, 20)

# --- Towns ------------------------------------------------------------------
# tier 1 = city, 2 = town, 3 = small town
TOWNS = [
    ('shah-alam', 'Shah Alam', 101.519, 3.073, 1), ('petaling-jaya', 'Petaling Jaya', 101.606, 3.107, 1),
    ('klang', 'Klang', 101.445, 3.044, 1), ('subang-jaya', 'Subang Jaya', 101.581, 3.050, 2),
    ('port-klang', 'Pelabuhan Klang', 101.392, 3.000, 2), ('kajang', 'Kajang', 101.789, 2.993, 2),
    ('cyberjaya', 'Cyberjaya', 101.654, 2.922, 2), ('klia', 'KLIA', 101.709, 2.745, 2),
    ('rawang', 'Rawang', 101.576, 3.321, 2), ('selayang', 'Selayang', 101.652, 3.252, 3),
    ('batu-caves', 'Batu Caves', 101.684, 3.237, 3), ('ampang', 'Ampang', 101.763, 3.149, 3),
    ('semenyih', 'Semenyih', 101.843, 2.951, 3), ('banting', 'Banting', 101.502, 2.814, 3),
    ('sepang', 'Sepang', 101.746, 2.690, 3), ('kuala-selangor', 'Kuala Selangor', 101.261, 3.341, 3),
    ('tanjung-karang', 'Tanjong Karang', 101.174, 3.424, 3), ('sekinchan', 'Sekinchan', 101.104, 3.505, 3),
    ('sabak-bernam', 'Sabak Bernam', 100.988, 3.770, 3), ('kuala-kubu-bharu', 'Kuala Kubu Bharu', 101.657, 3.566, 3),
    ('jenjarom', 'Jenjarom', 101.506, 2.876, 3), ('puchong', 'Puchong', 101.617, 3.025, 3),
    ('kuala-lumpur', 'Kuala Lumpur', 101.693, 3.148, 0), ('putrajaya', 'Putrajaya', 101.694, 2.926, 0),
]
out['towns'] = [{'id': i, 'name': n, 'x': round(proj(lo, la)[0]), 'y': round(proj(lo, la)[1]), 'tier': t}
                for i, n, lo, la, t in TOWNS]

dest = os.path.join(ROOT, 'mockups', 'data', 'selangor.json')
os.makedirs(os.path.dirname(dest), exist_ok=True)
json.dump(out, open(dest, 'w'), separators=(',', ':'))
print('wrote', dest, os.path.getsize(dest), 'bytes', f'{W}x{H}',
      len(out['districts']), 'districts', len(out['roads']), 'roads', len(out['rail']), 'rail',
      len(out['rivers']), 'rivers', len(out['trees']), 'trees')
print('roads:', sorted(r['ref'] for r in out['roads']))
print('rail:', sorted(r['ref'] for r in out['rail']))
