# Land and coast points for the dot globe: int16 lon,lat pairs (1/180 of a degree), land first. Usage: globe_points.py <dir>/out/globe.webp <out.bin>
import sys, struct, numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, binary_opening, gaussian_filter
im = np.array(Image.open(sys.argv[1]).convert('RGB').resize((2048, 1024))).astype(float)
sea = np.median(im[560:600, 100:300].reshape(-1, 3), 0); land = np.abs(im - sea).sum(-1) > 26
land = binary_opening(land, iterations=1); coast = land & binary_dilation(~land)
rng = np.random.default_rng(1); out = []
for m, n in ((land, 26000), (coast, 22000)):
    y, x = np.nonzero(m); w = np.cos((.5 - (y + .5) / 1024) * np.pi); k = rng.choice(len(y), n, replace=True, p=w / w.sum())
    lon = (x[k] + rng.random(n)) / 2048 * 360 - 180; lat = 90 - (y[k] + rng.random(n)) / 1024 * 180
    out.append(np.stack([lon, lat], 1))
a = np.concatenate(out); (a * 180).round().astype('<i2').tofile(sys.argv[2]); print(len(a), land.mean())
