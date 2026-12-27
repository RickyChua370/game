"""Builds src/data/states/<id>.json: the diorama map for each party's home state.

Inputs (downloaded into a cache folder on first run):
- State outlines: geoBoundaries MYS ADM1 (OpenStreetMap, ODbL), already in data-src/.
- Districts: geoBoundaries MYS ADM2 (citypopulation.de, CC BY 3.0).
- Terrain: AWS Terrain Tiles (Terrarium format; SRTM and other open sources).
- Highways, rail and rivers: OpenStreetMap via the Overpass API (ODbL).

Run: python3 scripts/build-states.py [cache_dir] [state_id ...]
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
from PIL import Image

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib import path as mpath  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]
CACHE = args.pop(0) if args and os.sep in args[0] else os.path.join(ROOT, '.cache')
ONLY = set(args)
os.makedirs(CACHE, exist_ok=True)
UA = 'malaysia-2050-game/1.0 (educational prototype)'
W = 1000  # every state is drawn 1000 map units wide

# Towns: (id, name, lon, lat, tier). tier 1 = city, 2 = town, 3 = small town.
# Sites: real landmarks already standing. status 'federal' = run by the Federal Government.
# Slots: where the player's buildings go, per building type, in order.
STATES = {
    'selangor': {
        'adm1': 'Selangor', 'neighbours': ['Perak', 'Pahang', 'Negeri Sembilan', 'Kuala Lumpur', 'Putrajaya'],
        'labels': {'Perak': (101.05, 3.88), 'Pahang': (101.98, 3.55), 'Negeri Sembilan': (101.98, 2.62)},
        'roads': 'motorway', 'rail': True,
        'rivers': '^Sungai (Selangor|Klang|Langat|Bernam)$',
        'towns': [
            ('shah-alam', 'Shah Alam', 101.519, 3.073, 1), ('petaling-jaya', 'Petaling Jaya', 101.606, 3.107, 1),
            ('klang', 'Klang', 101.445, 3.044, 1), ('subang-jaya', 'Subang Jaya', 101.581, 3.050, 3),
            ('port-klang', 'Pelabuhan Klang', 101.392, 3.000, 3), ('kajang', 'Kajang', 101.789, 2.993, 2),
            ('cyberjaya', 'Cyberjaya', 101.654, 2.922, 3), ('rawang', 'Rawang', 101.576, 3.321, 2),
            ('selayang', 'Selayang', 101.652, 3.252, 3), ('ampang', 'Ampang', 101.763, 3.149, 3),
            ('semenyih', 'Semenyih', 101.843, 2.951, 3), ('banting', 'Banting', 101.502, 2.814, 3),
            ('sepang', 'Sepang', 101.746, 2.690, 3), ('kuala-selangor', 'Kuala Selangor', 101.261, 3.341, 3),
            ('tanjung-karang', 'Tanjong Karang', 101.174, 3.424, 3), ('sekinchan', 'Sekinchan', 101.104, 3.505, 3),
            ('sabak-bernam', 'Sabak Bernam', 100.988, 3.770, 3), ('kuala-kubu-bharu', 'Kuala Kubu Bharu', 101.657, 3.566, 3),
            ('puchong', 'Puchong', 101.617, 3.025, 3),
            ('kuala-lumpur', 'Kuala Lumpur', 101.693, 3.148, 0), ('putrajaya', 'Putrajaya', 101.694, 2.926, 0),
        ],
        'sites': [
            ('port', 'Port Klang', 'port', 101.33, 2.99, 'federal'), ('airport', 'KLIA', 'airport', 101.71, 2.745, 'federal'),
            ('paddy', 'Sekinchan Paddy Fields', 'paddy', 101.13, 3.53, 'built'),
            ('datacentre', 'Cyberjaya Data Centres', 'datacentre', 101.64, 2.905, 'built'),
            ('council', 'Shah Alam City Council', 'council', 101.505, 3.085, 'built'),
        ],
        'palms': [(101.40, 2.79), (101.33, 3.23), (101.22, 3.60)],
        'slots': {
            'flood': [(101.545, 3.012), (101.43, 3.02), (101.76, 2.98)],
            'pbt': [(101.45, 3.075), (101.79, 3.02), (101.58, 3.30)],
            'water': [(101.43, 3.40), (101.70, 3.40)],
            'housing': [(101.83, 2.975), (101.60, 3.34), (101.52, 2.83)],
            'industrial': [(101.47, 3.10), (101.40, 2.90), (101.62, 3.37)],
        },
    },
    'johor': {
        'adm1': 'Johor', 'neighbours': ['Malacca', 'Negeri Sembilan', 'Pahang'],
        'labels': {'Pahang': (103.3, 2.85), 'Malacca': (102.30, 2.30), 'Negeri Sembilan': (102.55, 2.78), 'Singapura': (103.83, 1.33)},
        'roads': 'motorway', 'rail': True,
        'rivers': '^Sungai (Johor|Muar|Endau|Batu Pahat|Simpang Kiri|Benut|Sedili Besar|Kahang)$',
        'towns': [
            ('johor-bahru', 'Johor Bahru', 103.761, 1.492, 1), ('iskandar-puteri', 'Iskandar Puteri', 103.66, 1.43, 2),
            ('muar', 'Muar', 102.567, 2.044, 1), ('batu-pahat', 'Batu Pahat', 102.93, 1.85, 1),
            ('kluang', 'Kluang', 103.32, 2.03, 2), ('segamat', 'Segamat', 102.82, 2.51, 2),
            ('kulai', 'Kulai', 103.60, 1.66, 2), ('pasir-gudang', 'Pasir Gudang', 103.90, 1.47, 3),
            ('pontian', 'Pontian', 103.39, 1.49, 3), ('mersing', 'Mersing', 103.84, 2.43, 3),
            ('kota-tinggi', 'Kota Tinggi', 103.90, 1.73, 3), ('tangkak', 'Tangkak', 102.55, 2.27, 3),
            ('labis', 'Labis', 103.02, 2.38, 3), ('yong-peng', 'Yong Peng', 103.06, 2.01, 3),
        ],
        'sites': [
            ('port', 'Port of Tanjung Pelepas', 'port', 103.55, 1.37, 'federal'),
            ('airport', 'Senai Airport', 'airport', 103.67, 1.64, 'federal'),
            ('datacentre', 'Kulai Data Centres', 'datacentre', 103.62, 1.70, 'built'),
            ('industrial', 'Pengerang Petrochemical Hub', 'industrial', 104.12, 1.40, 'federal'),
            ('council', 'Johor Bahru City Council', 'council', 103.74, 1.52, 'built'),
        ],
        'palms': [(103.35, 2.25), (102.95, 2.15), (103.75, 2.05), (103.10, 1.70)],
        'slots': {
            'flood': [(103.80, 1.62), (102.60, 2.06), (102.95, 1.88)],
            'pbt': [(102.59, 2.02), (103.80, 1.50), (103.33, 2.06)],
            'water': [(103.86, 1.75), (102.70, 2.12)],
            'housing': [(103.70, 1.55), (102.92, 1.82), (103.62, 1.62)],
            'industrial': [(103.85, 1.52), (102.62, 2.00), (103.30, 2.00)],
        },
    },
    'kelantan': {
        'adm1': 'Kelantan', 'neighbours': ['Perak', 'Pahang', 'Terengganu'],
        'labels': {'Perak': (101.40, 5.20), 'Pahang': (102.30, 4.62), 'Terengganu': (102.75, 5.25), 'Thailand': (101.75, 6.25)},
        'roads': 'trunk', 'rail': True,
        'rivers': '^Sungai (Kelantan|Galas|Lebir|Nenggiri|Golok|Pergau|Kemubu)$',
        'towns': [
            ('kota-bharu', 'Kota Bharu', 102.238, 6.125, 1), ('pasir-mas', 'Pasir Mas', 102.14, 6.049, 2),
            ('tumpat', 'Tumpat', 102.17, 6.20, 3), ('bachok', 'Bachok', 102.40, 6.07, 3),
            ('pasir-puteh', 'Pasir Puteh', 102.42, 5.83, 3), ('tanah-merah', 'Tanah Merah', 102.15, 5.81, 3),
            ('machang', 'Machang', 102.22, 5.77, 3), ('kuala-krai', 'Kuala Krai', 102.20, 5.53, 2),
            ('gua-musang', 'Gua Musang', 101.97, 4.88, 2), ('jeli', 'Jeli', 101.84, 5.70, 3),
            ('rantau-panjang', 'Rantau Panjang', 101.98, 6.02, 3), ('ketereh', 'Ketereh', 102.32, 5.97, 3),
        ],
        'sites': [
            ('airport', 'Sultan Ismail Petra Airport', 'airport', 102.293, 6.167, 'federal'),
            ('paddy', 'Kemubu Paddy Scheme', 'paddy', 102.10, 5.95, 'built'),
            ('water', 'Pergau Hydro Dam', 'water', 101.73, 5.63, 'federal'),
            ('council', 'Kota Bharu Islamic City Council', 'council', 102.25, 6.10, 'built'),
        ],
        'palms': [(102.00, 5.25), (101.95, 4.95), (102.35, 5.45)],
        'slots': {
            'flood': [(102.22, 6.03), (102.21, 5.55), (102.16, 6.00)],
            'pbt': [(102.15, 6.06), (102.21, 5.52), (101.99, 4.90)],
            'water': [(102.22, 5.62), (102.18, 6.02)],
            'housing': [(102.27, 6.08), (102.16, 5.83), (101.98, 4.92)],
            'industrial': [(102.30, 6.03), (102.14, 6.07), (102.20, 5.80)],
        },
    },
    'sarawak': {
        'adm1': 'Sarawak', 'neighbours': ['Sabah', 'Labuan'],
        'labels': {'Sabah': (115.65, 4.95), 'Kalimantan (Indonesia)': (112.8, 1.05), 'Brunei': (114.7, 4.55)},
        'roads': 'trunk', 'rail': False,
        'rivers': '^(Batang |Sungai )?(Rajang|Lupar|Baram|Limbang|Sarawak|Sadong|Saribas|Kemena|Balui|Oya|Tatau)( River)?$',
        'towns': [
            ('kuching', 'Kuching', 110.344, 1.553, 1), ('miri', 'Miri', 113.99, 4.40, 1), ('sibu', 'Sibu', 111.82, 2.29, 1),
            ('bintulu', 'Bintulu', 113.03, 3.17, 2), ('samarahan', 'Kota Samarahan', 110.49, 1.46, 3),
            ('sri-aman', 'Sri Aman', 111.46, 1.24, 3), ('kapit', 'Kapit', 112.94, 2.02, 3),
            ('limbang', 'Limbang', 115.0, 4.75, 3), ('sarikei', 'Sarikei', 111.52, 2.13, 3),
            ('mukah', 'Mukah', 112.09, 2.90, 3), ('betong', 'Betong', 111.53, 1.41, 3),
            ('lawas', 'Lawas', 115.41, 4.85, 3), ('belaga', 'Belaga', 113.78, 2.70, 3),
        ],
        'sites': [
            ('airport', 'Kuching Airport', 'airport', 110.347, 1.484, 'federal'),
            ('water', 'Bakun Hydro Dam', 'water', 114.06, 2.75, 'built'),
            ('industrial', 'Bintulu LNG Complex', 'industrial', 113.07, 3.26, 'federal'),
            ('port', 'Senari Port', 'port', 110.42, 1.60, 'built'),
            ('council', 'Kuching South City Council', 'council', 110.33, 1.52, 'built'),
        ],
        'palms': [(112.35, 2.75), (113.45, 3.45), (111.85, 2.65), (114.10, 3.95)],
        'slots': {
            'flood': [(110.30, 1.45), (111.84, 2.31), (113.99, 4.38)],
            'pbt': [(113.97, 4.42), (111.80, 2.27), (110.47, 1.47)],
            'water': [(110.30, 1.45), (112.95, 2.05)],
            'housing': [(110.40, 1.50), (113.95, 4.35), (111.85, 2.26)],
            'industrial': [(113.00, 3.15), (110.50, 1.50), (111.78, 2.25)],
        },
    },
    'sabah': {
        'adm1': 'Sabah', 'neighbours': ['Sarawak', 'Labuan'],
        'labels': {'Sarawak': (115.35, 4.55), 'Kalimantan (Indonesia)': (116.9, 4.15)},
        'roads': 'trunk', 'rail': True,
        'rivers': '^(Sungai )?(Kinabatangan|Padas|Segama|Labuk|Sugut|Kalabakan|Papar|Kinabatangan)( River)?$',
        'towns': [
            ('kota-kinabalu', 'Kota Kinabalu', 116.073, 5.98, 1), ('sandakan', 'Sandakan', 118.064, 5.84, 1),
            ('tawau', 'Tawau', 117.89, 4.24, 1), ('lahad-datu', 'Lahad Datu', 118.33, 5.03, 2),
            ('keningau', 'Keningau', 116.16, 5.34, 2), ('kudat', 'Kudat', 116.84, 6.88, 3),
            ('ranau', 'Ranau', 116.66, 5.95, 3), ('semporna', 'Semporna', 118.61, 4.48, 3),
            ('beaufort', 'Beaufort', 115.75, 5.35, 3), ('papar', 'Papar', 116.03, 5.73, 3),
            ('tenom', 'Tenom', 115.94, 5.12, 3), ('kota-belud', 'Kota Belud', 116.43, 6.35, 3),
        ],
        'sites': [
            ('airport', 'Kota Kinabalu Airport', 'airport', 116.05, 5.94, 'federal'),
            ('port', 'Sapangar Bay Port', 'port', 116.10, 6.08, 'federal'),
            ('industrial', 'Lahad Datu Palm Oil Cluster', 'industrial', 118.25, 5.08, 'built'),
            ('council', 'Kota Kinabalu City Hall', 'council', 116.09, 5.96, 'built'),
        ],
        'palms': [(117.60, 5.30), (118.00, 5.15), (117.40, 4.70), (117.95, 4.65)],
        'slots': {
            'flood': [(116.16, 5.88), (117.98, 5.82), (116.18, 5.36)],
            'pbt': [(118.04, 5.86), (117.88, 4.27), (116.12, 6.00)],
            'water': [(116.22, 5.90), (117.95, 5.75)],
            'housing': [(116.14, 5.92), (118.02, 5.82), (117.86, 4.30)],
            'industrial': [(116.12, 6.05), (117.92, 4.32), (118.08, 5.80)],
        },
    },
}


def merc_y(lat):
    return math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))


def fetch(url, dest, data=None):
    if os.path.exists(dest):
        return dest
    for _ in range(6):
        try:
            req = urllib.request.Request(url, data=data, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=180) as r:
                body = r.read()
            if data is not None:
                json.loads(body)  # Overpass returns HTML when busy; retry.
            with open(dest, 'wb') as f:
                f.write(body)
            return dest
        except Exception as e:
            print('  retry', url[:60], str(e)[:80])
            time.sleep(20)
    raise RuntimeError('download failed: ' + url)


def overpass(query, name):
    q = f'[out:json][timeout:120];({query});out geom tags;'
    p = fetch('https://overpass-api.de/api/interpreter', os.path.join(CACHE, name), urllib.parse.urlencode({'data': q}).encode())
    return json.load(open(p))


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
        d = a[j] - a[i]
        seg = a[i + 1:j] - a[i]
        n = math.hypot(*d)
        dist = np.abs(d[0] * seg[:, 1] - d[1] * seg[:, 0]) / n if n else np.hypot(seg[:, 0], seg[:, 1])
        k = int(np.argmax(dist))
        if dist[k] > tol:
            keep[i + 1 + k] = True
            stack += [(i, i + 1 + k), (i + 1 + k, j)]
    return [tuple(x) for x in a[keep]]


def polys_of(geom):
    return [geom['coordinates']] if geom['type'] == 'Polygon' else geom['coordinates']


def bounds(geom):
    pts = [p for poly in polys_of(geom) for ring in poly for p in ring]
    lons, lats = zip(*[(p[0], p[1]) for p in pts])
    return min(lons), min(lats), max(lons), max(lats)


adm1 = json.load(open(os.path.join(ROOT, 'data-src', 'geoBoundaries-MYS-ADM1_simplified.geojson')))
ADM1 = {f['properties']['shapeName']: f['geometry'] for f in adm1['features']}
meta = json.load(open(fetch('https://www.geoboundaries.org/api/current/gbOpen/MYS/ADM2/', os.path.join(CACHE, 'adm2-meta.json'))))
ADM2 = json.load(open(fetch(meta.get('gjDownloadURL', ''), os.path.join(CACHE, 'adm2.geojson'))))


def build(sid, cfg):
    print('==', sid)
    geom = ADM1[cfg['adm1']]
    lon0, lat0, lon1, lat1 = bounds(geom)
    pad = max(lon1 - lon0, lat1 - lat0) * 0.04
    lon0, lat0, lon1, lat1 = lon0 - pad, lat0 - pad, lon1 + pad, lat1 + pad
    scale = W / math.radians(lon1 - lon0)
    H = round((merc_y(lat1) - merc_y(lat0)) * scale)
    span = lon1 - lon0

    def proj(lon, lat):
        return (math.radians(lon - lon0) * scale, (merc_y(lat1) - merc_y(lat)) * scale)

    def ring_d(ring, tol, close=True):
        pts = simplify([proj(*p[:2]) for p in ring], tol)
        if len(pts) < 2:
            return ''
        return 'M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + ('Z' if close else '')

    def geom_d(g, tol):
        return ''.join(ring_d(r, tol) for poly in polys_of(g) for r in poly)

    out = {'id': sid, 'width': W, 'height': H, 'proj': {'lon0': lon0, 'lat1': lat1, 'scale': scale}}
    out['shape'] = geom_d(geom, 0.5)
    out['neighbours'] = {n: geom_d(ADM1[n], 0.9) for n in cfg['neighbours']}
    out['labels'] = {n: [round(v) for v in proj(*ll)] for n, ll in cfg['labels'].items()}

    # Districts: ADM2 units whose centroid lies inside the state outline.
    state_paths = [mpath.Path([proj(*p[:2]) for p in poly[0]]) for poly in polys_of(geom)]
    out['districts'] = []
    for f in ADM2['features']:
        g = f['geometry']
        ring = max((poly[0] for poly in polys_of(g)), key=len)
        xs, ys = zip(*[proj(*p[:2]) for p in ring])
        cx, cy = sum(xs) / len(xs), sum(ys) / len(ys)
        if any(p.contains_point((cx, cy)) for p in state_paths):
            name = f['properties']['shapeName'].replace('Ulu ', 'Hulu ')
            out['districts'].append({'id': name.lower().replace(' ', '-'), 'name': name, 'd': geom_d(g, 0.6),
                                     'cx': round(cx), 'cy': round(cy)})
    print('  districts', len(out['districts']))

    # Terrain from elevation tiles; pick the most detailed zoom that needs <= 60 tiles.
    def tile_xy(z, lon, lat):
        n = 2 ** z
        return ((lon + 180) / 360 * n, (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n)

    for z in range(10, 5, -1):
        ax, ay = tile_xy(z, lon0, lat1)
        bx, by = tile_xy(z, lon1, lat0)
        xs_, ys_ = range(int(ax), int(bx) + 1), range(int(ay), int(by) + 1)
        if len(xs_) * len(ys_) <= 60:
            break
    mosaic = np.zeros((len(ys_) * 256, len(xs_) * 256))
    os.makedirs(os.path.join(CACHE, 'tiles'), exist_ok=True)
    for i, x in enumerate(xs_):
        for j, y in enumerate(ys_):
            name = f'{x}_{y}.png' if z == 10 else f'z{z}_{x}_{y}.png'
            p = fetch(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', os.path.join(CACHE, 'tiles', name))
            a = np.asarray(Image.open(p).convert('RGB')).astype(float)
            mosaic[j * 256:(j + 1) * 256, i * 256:(i + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    mosaic = np.maximum(mosaic, 0)
    n = 2 ** z
    px = (np.arange(mosaic.shape[1]) + 0.5) / 256 + xs_[0]
    py = (np.arange(mosaic.shape[0]) + 0.5) / 256 + ys_[0]
    gx = np.array([proj(lo, lat1)[0] for lo in px / n * 360 - 180])
    gy = np.array([proj(lon0, la)[1] for la in np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * py / n))))])
    k = np.array([1, 4, 6, 4, 1], float)
    k /= k.sum()
    sm = np.apply_along_axis(lambda r: np.convolve(r, k, 'same'), 1, mosaic)
    sm = np.apply_along_axis(lambda c: np.convolve(c, k, 'same'), 0, sm)
    print('  terrain zoom', z, 'tiles', len(xs_) * len(ys_), 'max elev', int(sm.max()))

    def filled(lo, hi, tol, min_pts):
        cf = plt.contourf(gx, gy, sm, levels=[lo, hi])
        parts = []
        for seg in cf.allsegs[0]:
            if len(seg) < min_pts:
                continue
            pts = simplify([tuple(p) for p in seg], tol)
            parts.append('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + 'Z')
        plt.close('all')
        return ''.join(parts)

    levels = [lv for lv in [100, 250, 450, 700, 1000, 1500, 2200, 3000] if lv < sm.max() * 0.9]
    out['terraces'] = [{'elev': lv, 'd': filled(lv, 9000, 1.3, 24)} for lv in levels]
    out['lowland'] = filled(0.5, 10, 1.2, 24)
    # Metres -> map units, so hills look similar on big and small states.
    out['lift'] = round(0.05 * 1.4 / span, 4)

    rng = np.random.default_rng(7)
    trees = []
    for _ in range(30000):
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        ix, iy = np.searchsorted(gx, x), np.searchsorted(gy, y)
        if not (0 <= ix < len(gx) and 0 <= iy < len(gy)):
            continue
        e = sm[iy, ix]
        if e > 110 and rng.random() < min(1, e / 400) and any(p.contains_point((x, y)) for p in state_paths):
            trees.append([round(x), round(y), int(e)])
        if len(trees) >= 650:
            break
    out['trees'] = trees

    # OpenStreetMap lines
    bb = f'{lat0},{lon0},{lat1},{lon1}'

    def lines(data, tol, min_len):
        groups = {}
        for e in data['elements']:
            if 'geometry' not in e:
                continue
            t = e.get('tags', {})
            key = t.get('ref') or t.get('name') or t.get('railway', '?')
            pts = simplify([proj(g['lon'], g['lat']) for g in e['geometry']], tol)
            length = sum(math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1))
            grp = groups.setdefault(key, {'tags': t, 'd': [], 'len': 0})
            grp['d'].append('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts))
            grp['len'] += length
        return [{'ref': k, 'd': ''.join(v['d']), 'kind': v['tags'].get('railway') or v['tags'].get('highway') or 'river'}
                for k, v in groups.items() if v['len'] > min_len]

    name = lambda kind: f'{sid}-{kind}.json' if sid != 'selangor' else f'{kind}.json'
    out['roads'] = lines(overpass(f'way["highway"="{cfg["roads"]}"]({bb});', name('roads')), 0.9, 20)
    time.sleep(3)
    if cfg['rail']:
        q = f'way["railway"="rail"]["usage"="main"]({bb});way["railway"~"rail|construction"]["name"~"East Coast Rail Link|ECRL"]({bb});'
        if sid == 'selangor':
            q = 'way["railway"="rail"]["usage"="main"](2.45,100.7,3.95,102.1);way["railway"~"subway|light_rail"](2.85,101.45,3.3,101.85);'
        rail = overpass(q, name('rail'))
        out['rail'] = [r for r in lines(rail, 0.9, 8) if r['kind'] not in ('subway', 'light_rail')]
        time.sleep(3)
    else:
        out['rail'] = []
    out['rivers'] = lines(overpass(f'way["waterway"="river"]["name"~"{cfg["rivers"]}"]({bb});', name('rivers')), 0.9, 15)

    P = lambda lon, lat: [round(v) for v in proj(lon, lat)]
    out['towns'] = [{'id': i, 'name': nm, 'x': P(lo, la)[0], 'y': P(lo, la)[1], 'tier': t} for i, nm, lo, la, t in cfg['towns']]
    out['sites'] = [{'id': i, 'name': nm, 'kind': kd, 'at': P(lo, la), 'status': st} for i, nm, kd, lo, la, st in cfg['sites']]
    out['palms'] = [P(lo, la) for lo, la in cfg['palms']]
    out['slots'] = {b: [P(lo, la) for lo, la in pts] for b, pts in cfg['slots'].items()}

    dest = os.path.join(ROOT, 'src', 'data', 'states', f'{sid}.json')
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    json.dump(out, open(dest, 'w'), separators=(',', ':'))
    print(f'  wrote {dest} {os.path.getsize(dest)} bytes {W}x{H}; roads {len(out["roads"])}, rail {len(out["rail"])}, rivers {len(out["rivers"])}, trees {len(trees)}')


for sid, cfg in STATES.items():
    if not ONLY or sid in ONLY:
        build(sid, cfg)
