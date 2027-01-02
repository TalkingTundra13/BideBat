# Relieve del suelo, sin edificios, para la ciudad real de Google (src/google3d.js). Uso: python3 datos/suelo.py mdt.tif puentes.json public/suelo.js
# mdt.tif: MDT05 del IGN (CC BY 4.0 scne.es), WCS https://servicios.idee.es/wcs-inspire/mdt, Elevacion4258_5, Lat 43.244–43.339, Long -2.053–-1.911
# puentes.json: Overpass, way[highway][bridge] con su trazado (OpenStreetMap), porque el relieve oficial no lleva los tableros
import sys, json, base64, zlib
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
T = np.array(Image.open(sys.argv[1])).astype(float); T[T < 0] = 0
k = np.pad(T, 1, 'edge'); T = sum(k[1 + i:k.shape[0] - 1 + i, 1 + j:k.shape[1] - 1 + j] for i in (-1, 0, 1) for j in (-1, 0, 1)) / 9 # viene en metros enteros
LA, LO, DA, DO = 43.339, -2.053, 4.50507614e-05, 4.5045045e-05
KX, KY, LAT, LON = 80999.67188360359, 110950, 43.312, -1.974
X0, Z0, X1, Z1, P = -6155.98, -2773.75, 4859.98, 7322.7, 14
def alto(x, z):
    f = (LA - (LAT - z / KY)) / DA - .5; c = (LON + x / KX - LO) / DO - .5; f = np.clip(f, 0, T.shape[0] - 1.001); c = np.clip(c, 0, T.shape[1] - 1.001); i = f.astype(int); j = c.astype(int); a = f - i; b = c - j
    return (T[i, j] * (1 - b) + T[i, j + 1] * b) * (1 - a) + (T[i + 1, j] * (1 - b) + T[i + 1, j + 1] * b) * a
W = int((X1 - X0) / P) + 2; H = int((Z1 - Z0) / P) + 2; gx, gz = np.meshgrid(X0 + np.arange(W) * P, Z0 + np.arange(H) * P); G = alto(gx, gz)
for w in json.load(open(sys.argv[2]))['elements']:
    if w['tags'].get('layer', '1').startswith('-'): continue
    q = [((p['lon'] - LON) * KX, (LAT - p['lat']) * KY) for p in w['geometry']]; L = [0]
    for a, b in zip(q, q[1:]): L.append(L[-1] + np.hypot(b[0] - a[0], b[1] - a[1]))
    if L[-1] < 8 or L[-1] > 900: continue
    h0, h1 = (float(alto(np.array([p[0]]), np.array([p[1]]))[0]) for p in (q[0], q[-1]))
    for d in np.arange(0, L[-1], 4):
        n = int(np.searchsorted(L, d, 'right')) - 1; n = min(n, len(q) - 2); u = (d - L[n]) / max(L[n + 1] - L[n], .01); x = q[n][0] + (q[n + 1][0] - q[n][0]) * u; z = q[n][1] + (q[n + 1][1] - q[n][1]) * u; h = h0 + (h1 - h0) * d / L[-1]
        i, j = int((z - Z0) / P), int((x - X0) / P)
        for a in (i, i + 1):
            for b in (j, j + 1):
                if 0 <= a < H and 0 <= b < W: G[a, b] = max(G[a, b], h)
D = np.round(G * 10).astype(int); E = np.diff(D, axis=1, prepend=0); E[1:, 0] = np.diff(D[:, 0]); E = np.where(E >= 0, E * 2, -E * 2 - 1).ravel(); o = bytearray()
for v in E:
    v = int(v)
    while v > 127: o.append(v & 127 | 128); v >>= 7
    o.append(v)
open(sys.argv[3], 'w').write('window.BideBatMDT=' + json.dumps({'x0': X0, 'z0': Z0, 'p': P, 'w': W, 'h': H, 'd': base64.b64encode(bytes(o)).decode()}, separators=(',', ':')))
print(W, H, len(o)); np.save('/tmp/claude-0/s/683961521850/scratchpad/g3/G.npy', G) if len(sys.argv) > 4 else 0
