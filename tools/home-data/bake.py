# bake.py <dir> <out>: makes the three data files of the home page from public-domain sources, so the page needs no credits.
#   <dir>/sf.geojson  San Francisco Building Footprints, PDDL: data.sf.gov/resource/ynuv-fyni.geojson?$select=shape,hgt_median_m,hgt_maxcm,gnd_min_m&$limit=200000
#   <dir>/dem.tif     USGS 3DEP elevation, longitude -123.0 to -121.3, latitude 36.85625 to 38.29375, 1360 x 1150, F32
#   <dir>/sfdem.tif   USGS 3DEP elevation, longitude -122.56 to -122.35, latitude 37.70 to 37.86, 1050 x 800, F32
import sys, json, math, struct, numpy as np
from PIL import Image
from scipy.ndimage import median_filter, gaussian_filter, zoom, label
G, O = sys.argv[1:3]; LA, LO = 37.8197, -122.4786; KX, KY = 111.32 * math.cos(math.radians(LA)), 111.13   # km from the middle of the bridge
def dem(f):
    a = np.array(Image.open(f)).astype(np.float64); a = np.where(np.isfinite(a) & (np.abs(a) < 3000), a, 0); a = median_filter(a, 3); return a
def land(a, lim, small):  # keep real land, drop specks
    m = a > lim; l, n = label(m); c = np.bincount(l.ravel()); ok = c > small; ok[0] = False; return ok[l]
b = dem(G + '/dem.tif'); m = land(b, 1.2, 400); W, H = 340, 288   # Bay Area grid, metres, -1 = water
z = lambda a: np.asarray(Image.fromarray(a.astype(np.float32)).resize((W, H), Image.BOX)); g = z(np.maximum(b, 0)); w = z(m.astype(float)); np.where(w > .5, np.maximum(g, 2), -1).round().astype('<i2').tofile(O + '/bay.bin')
s = dem(G + '/sfdem.tif'); m = land(s, 1.0, 300); W, H = 350, 267; g = z(np.maximum(s, 0)); w = z(m.astype(float)); np.where(w > .5, np.maximum(g, 1), -1).round().astype('<i2').tofile(O + '/sf.bin')
B = []; cx, cy = (-122.4005 - LO) * KX, (37.7915 - LA) * KY
def simp(p, e):
    if len(p) < 3: return p
    a, c = np.array(p[0]), np.array(p[-1]); d = c - a; L = np.hypot(*d); q = np.array(p) - a; t = np.abs(q[:, 0] * d[1] - q[:, 1] * d[0]) / L if L > 1e-9 else np.hypot(q[:, 0], q[:, 1]); i = int(t.argmax())
    return simp(p[:i + 1], e)[:-1] + simp(p[i:], e) if t[i] > e else [p[0], p[-1]]
for f in json.load(open(G + '/sf.geojson'))['features']:
    q = f['properties']; h = max(float(q.get('hgt_median_m') or 0), float(q.get('hgt_maxcm') or 0) / 100 * .82)
    if not f['geometry']: continue
    for poly in f['geometry']['coordinates']:
        r = [((x - LO) * KX, (y - LA) * KY) for x, y in poly[0]]
        if math.hypot(r[0][0] - cx, r[0][1] - cy) > (2.3 if h > 45 else 1.75): continue
        k = len(r) // 2; p = simp(r[:k + 1], .002)[:-1] + simp(r[k:], .002)[:-1]
        if len(p) < 3: continue
        A = abs(sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))) / 2 * 1e6
        if A < 90 or h < 4 or (h < 12 and A < 220): continue
        B.append((p, min(h, 300), float(q.get('gnd_min_m') or 0)))
def circle(la, lo, r, n=8): x, y = (lo - LO) * KX, (la - LA) * KY; return [(x + r * math.cos(i / n * 2 * math.pi + .4), y + r * math.sin(i / n * 2 * math.pi + .4)) for i in range(n)]
B.append((circle(37.78975, -122.39695, .026), 326, 3))   # Salesforce Tower, newer than the survey
buf = bytearray(struct.pack('<I', len(B)))
for p, h, gr in B:
    buf += struct.pack('<HHh', len(p), int(h * 10), int(gr))
    for x, y in p: buf += struct.pack('<hh', round(x * 2000), round(y * 2000))   # half a metre
open(O + '/downtown.bin', 'wb').write(buf); print(len(B), len(buf) // 1024, 'KB', max(h for _, h, _ in B), round(cx, 2), round(cy, 2))
