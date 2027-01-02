# Relieve para Mapbox (public/relieve/z/x/y.png, codificación terrain-rgb). Dentro de Donostia, exactamente el mismo suelo que usa el mapa (datos/suelo.js); alrededor, el MDT25 del IGN (CC BY 4.0 scne.es)
# Uso: python3 datos/relieve.py mdt25.tif datos/suelo.js public/relieve   (WCS de servicios.idee.es, Elevacion4258_25, Lat 43.05–43.50, Long -2.50–-1.65)
import sys, os, json, base64
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
i = Image.open(sys.argv[1]); T = np.array(i).astype(float); T[(T < 0) | (T > 3000)] = 0; do, da = i.tag_v2[33550][:2]; LO, LA = i.tag_v2[33922][3:5]
m = json.loads(open(sys.argv[2]).read().split('=', 1)[1]); b = base64.b64decode(m['d']); G = np.zeros((m['h'], m['w'])); k = v = fila = 0
def sig():
    global k; n = s = 0
    while True:
        c = b[k]; k += 1; n |= (c & 127) << s; s += 7
        if c < 128: return -(n + 1 >> 1) if n & 1 else n >> 1
for y in range(m['h']):
    fila += sig(); v = fila; G[y, 0] = v / 10
    for x in range(1, m['w']): v += sig(); G[y, x] = v / 10
def lee(A, f, c):
    f = np.clip(f, 0, A.shape[0] - 1.001); c = np.clip(c, 0, A.shape[1] - 1.001); i = f.astype(int); j = c.astype(int); a = f - i; d = c - j
    return (A[i, j] * (1 - d) + A[i, j + 1] * d) * (1 - a) + (A[i + 1, j] * (1 - d) + A[i + 1, j + 1] * d) * a
def alto(lon, lat):
    f, c = (LA - lat) / da - .5, (lon - LO) / do - .5; L = np.where((f < 0) | (c < 0) | (f > T.shape[0] - 1) | (c > T.shape[1] - 1), 0, lee(T, f, c))
    X, Z = (lon + 1.974) * 80999.67188360359, (43.312 - lat) * 110950; x1 = m['x0'] + (m['w'] - 1) * m['p']; z1 = m['z0'] + (m['h'] - 1) * m['p']
    borde = np.minimum(np.minimum(X - m['x0'], x1 - X), np.minimum(Z - m['z0'], z1 - Z)); u = np.clip(borde / 250, 0, 1); return L * (1 - u) + lee(G, (Z - m['z0']) / m['p'], (X - m['x0']) / m['p']) * u
N = 512; tot = n = 0
for z, (o0, a0, o1, a1) in {8: (-2.5, 43.05, -1.65, 43.5), 10: (-2.5, 43.05, -1.65, 43.5), 9: (-2.5, 43.05, -1.65, 43.5), 11: (-2.3, 43.1, -1.75, 43.42), 12: (-2.1, 43.22, -1.87, 43.36), 13: (-2.052, 43.245, -1.913, 43.338)}.items():
    tx = lambda o: (o + 180) / 360 * 2 ** z; ty = lambda a: (1 - np.arcsinh(np.tan(np.radians(a))) / np.pi) / 2 * 2 ** z
    for x in range(int(tx(o0)), int(tx(o1)) + 1):
        for y in range(int(ty(a1)), int(ty(a0)) + 1):
            g = (np.arange(N) + .5) / N; lon, t = np.meshgrid((x + g) / 2 ** z * 360 - 180, (y + g) / 2 ** z); lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * t)))); q = np.round((alto(lon, lat) + 10000) * 10).astype(int)
            d = f'{sys.argv[3]}/{z}/{x}'; os.makedirs(d, exist_ok=True); Image.fromarray(np.dstack([q >> 16, q >> 8 & 255, q & 255]).astype('uint8')).save(f'{d}/{y}.png', optimize=True); tot += os.path.getsize(f'{d}/{y}.png'); n += 1
print(n, 'teselas', round(tot / 1e6, 1), 'MB')
