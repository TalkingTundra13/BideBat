"""Convierte las rutas abiertas de Virtual Radar Server (CC0) en rutas.js, comprimido, para buscar vuelos sin conexión extra.
Los .csv.gz salen de https://vrs-standing-data.adsb.lol/routes.csv.gz y airports.csv.gz"""
import base64, collections, csv, gzip
from pathlib import Path
d = Path(__file__).parent; lee = lambda f: csv.DictReader(gzip.open(d / f, "rt", encoding="utf-8-sig"))
ap = {a["ICAO"] or a["Code"]: a for a in lee("airports.csv.gz")}; b36 = lambda n: "" if n < 0 else ("" if n < 36 else b36(n // 36)) + "0123456789abcdefghijklmnopqrstuvwxyz"[n % 36]
vuelos = []; veces = collections.Counter()
for r in lee("routes.csv.gz"):
    t = r["AirportCodes"].split("-")
    if len(t) < 2 or any(q not in ap for q in t) or len(r["Callsign"]) < 4: continue
    vuelos.append((r["Callsign"], tuple(t))); veces.update(t)
orden = [a for a, _ in veces.most_common()]; num = {a: i for i, a in enumerate(orden)}; rutas = collections.Counter(t for _, t in vuelos); ro = [t for t, _ in rutas.most_common()]; rn = {t: i for i, t in enumerate(ro)}
limpia = lambda s: s.replace("|", " ").replace("\n", " ").strip()
A = "\n".join("|".join([c, a["IATA"], limpia(a["Name"].replace(" International Airport", "").replace(" Airport", "")), limpia(a["Location"]), a["CountryISO2"], f'{float(a["Latitude"]):.2f}', f'{float(a["Longitude"]):.2f}']) for c in orden for a in [ap[c]])
R = "\n".join(" ".join(b36(num[q]) for q in t) for t in ro)
g = collections.defaultdict(list)
for v, t in sorted(set(vuelos)): g[v[:3]].append(v[3:] + "," + b36(rn[t]))
V = "\n".join(k + " ".join(x) for k, x in sorted(g.items()))
z = gzip.compress("\f".join([A, R, V]).encode(), 9, mtime=0); (d.parent / "public/rutas.js").write_text("window.__rutas='" + base64.b64encode(z).decode() + "';")
print(len(orden), "aeropuertos,", len(ro), "rutas,", len(vuelos), "vuelos,", len(z) // 1024, "KB")
