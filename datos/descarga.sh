g(){ for n in 1 2 3 4 5 6 7 8; do for u in https://overpass-api.de/api/interpreter https://overpass.kumi.systems/api/interpreter; do curl -sS -m 75 -A "map-bake/1.0" --data-urlencode "data=[out:json][timeout:60];($2);out center tags;" -o $1.tmp $u 2>/dev/null; if python3 -c "import json;d=json.load(open('$1.tmp'));assert d['elements'] and not d.get('remark')" 2>/dev/null; then mv $1.tmp $1; echo "$1 ok $(wc -c <$1)"; return; fi; sleep 6; done; done; echo "$1 FALLO"; }
B="43.244,-2.056,43.338,-1.912"
g t1.json "node[shop][name]($B);way[shop][name]($B);"
g t2.json "node[amenity][name]($B);way[amenity][name]($B);"
g t3.json "node[tourism][name]($B);way[tourism][name]($B);"
g e1.json "way[building]['building:levels']($B);"
g e2.json "way[building]['roof:shape']($B);way[building]['building:colour']($B);way[building]['height']($B);way[building]['building:material']($B);way[building][name]($B);"
echo FIN
