(() => { // datos/suelo.py: diferencias entre vecinos, en decímetros
  const m = window.BideBatMDT, b = Uint8Array.from(atob(m.d), c => c.charCodeAt(0)), { w, h, p, x0, z0 } = m, G = new Float32Array(w * h); let i = 0, v = 0, fila = 0; const sig = () => { let n = 0, s = 0, c; do { c = b[i++]; n |= (c & 127) << s; s += 7; } while (c > 127); return n & 1 ? -(n + 1 >> 1) : n >> 1; };
  for (let y = 0; y < h; y++) { v = fila += sig(); G[y * w] = v / 10; for (let x = 1; x < w; x++) { v += sig(); G[y * w + x] = v / 10; } } m.d = null;
  m.alto = (x, z) => { const c = Math.min(Math.max((x - x0) / p, 0), w - 1.001), f = Math.min(Math.max((z - z0) / p, 0), h - 1.001), j = c | 0, k = f | 0, a = c - j, d = f - k, o = k * w + j; return Math.max(.6, (G[o] * (1 - a) + G[o + 1] * a) * (1 - d) + (G[o + w] * (1 - a) + G[o + w + 1] * a) * d); };
})();
