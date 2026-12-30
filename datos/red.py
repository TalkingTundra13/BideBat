"""Red para ir a pie y en bici, portales y sitios de interés -> public/rutas.json
Uso: python red.py <carpeta con red.json, port1.json, port2.json, sitios.json> <city.json>"""
import json,sys,math,re,collections,unicodedata
from pathlib import Path
R=Path(sys.argv[1]);C=json.load(open(sys.argv[2]));X=lambda la,lo:((lo-C["lon0"])*C["kx"],-(la-C["lat0"])*C["ky"]);lee=lambda f:json.load(open(R/f))["elements"]
els=lee("red.json");N={e["id"]:X(e["lat"],e["lon"])for e in els if e["type"]=="node"};W=[]
for e in els:
    if e["type"]!="way":continue
    t=e["tags"];h=t["highway"];foot=t.get("foot");bici=t.get("bicycle")
    if t.get("access")in("private","no")and foot not in("yes","designated","permissive")or t.get("area")=="yes"and h!="pedestrian":continue
    pie=h not in("trunk","trunk_link")and foot not in("no","private")and not(h=="cycleway"and foot not in("yes","designated")and t.get("segregated")is None and False)or foot in("yes","designated")
    b=h in("cycleway","residential","living_street","unclassified","tertiary","tertiary_link","secondary","secondary_link","primary","primary_link","service","track","pedestrian")or(h in("footway","path")and bici in("yes","designated","permissive"))
    if bici in("no","dismount")or h=="steps":b=False
    k=1 if h=="steps"else 4 if h=="cycleway"or(h in("path","footway","pedestrian")and bici=="designated")else 3 if h[:4]in("prim","seco","tert","trun")else 0 if h in("footway","pedestrian","path","corridor")else 2
    una=t.get("oneway")in("yes","1","true")or t.get("junction")=="roundabout";al=t.get("oneway:bicycle")=="no"or"opposite"in t.get("cycleway","")
    q=[n for n in e["nodes"]if n in N]
    if len(q)>1 and(pie or b):W.append((q,t.get("name",""),k,(1 if pie else 0)|(2 if b else 0)|(4 if b and not(una and not al)else 0)))
c=collections.Counter()
for q,*_ in W:
    for i,n in enumerate(q):c[n]+=1 if 0<i<len(q)-1 else 2
E=[]
for q,nm,k,f in W:
    a=0
    for i in range(1,len(q)):
        if c[q[i]]>1 or i==len(q)-1:E.append((q[a:i+1],nm,k,f));a=i
# solo lo que está unido: un trozo suelto dejaría rutas imposibles
pa={}
def r(x):
    while pa.setdefault(x,x)!=x:pa[x]=pa[pa[x]];x=pa[x]
    return x
for q,_,_,f in E:pa[r(q[0])]=r(q[-1])
g=collections.Counter(r(q[0])for q,*_ in E).most_common(1)[0][0];E=[e for e in E if r(e[0][0])==g]
def simple(p,tol=1.2):
    if len(p)<3:return p
    (ax,az),(bx,bz)=p[0],p[-1];L=math.hypot(bx-ax,bz-az)or 1;d=[abs((x-ax)*(bz-az)-(z-az)*(bx-ax))/L if L>1 else math.hypot(x-ax,z-az)for x,z in p];i=max(range(1,len(p)-1),key=lambda i:d[i])
    return simple(p[:i+1],tol)[:-1]+simple(p[i:],tol)if d[i]>tol else[p[0],p[-1]]
ids={};P=[];noms={"":0};A=[]
def nodo(n):
    if n not in ids:ids[n]=len(P)//2;P.extend(round(v)for v in N[n])
    return ids[n]
for q,nm,k,f in E:
    g=[N[n]for n in q];L=sum(math.dist(a,b)for a,b in zip(g,g[1:]));m=simple(g)[1:-1];o=[];px,pz=map(round,N[q[0]])
    for x,z in m:o+=[round(x)-px,round(z)-pz];px,pz=round(x),round(z)
    A.append([nodo(q[0]),nodo(q[-1]),round(L),k,f,noms.setdefault(nm.strip(),len(noms))]+o)
# portales, por calle
cal=collections.defaultdict(dict)
for e in lee("port1.json")+lee("port2.json"):
    t=e["tags"];s=re.sub(r"\s+"," ",t["addr:street"]).strip();x,z=X(*[(e.get("center")or e)[k]for k in("lat","lon")])
    for n in re.split(r"[;,]",t["addr:housenumber"]):
        n=n.strip()[:8]
        if n:cal[s].setdefault(n,(round(x),round(z)))
for q,nm,k,f in E:
    if nm:cal[nm.strip()]
cent=collections.defaultdict(list)
for q,nm,k,f in E:
    if nm:cent[nm.strip()].append(N[q[len(q)//2]])
S=[]
for s,d in sorted(cal.items()):
    m=cent.get(s)or list(d.values())
    if not m:continue
    mx,mz=sum(p[0]for p in m)/len(m),sum(p[1]for p in m)/len(m);x,z=min(m,key=lambda p:math.dist(p,(mx,mz)));S.append([s,round(x),round(z)]+[v for n,(a,b)in d.items()for v in(n,a,b)])
CAT={"tourism":"visita","leisure":"parque","natural":"playa","railway":"tren"};T=[];ya=set()
for e in lee("sitios.json"):
    t=e["tags"];n=t["name"].strip();x,z=X(*[(e.get("center")or e)[k]for k in("lat","lon")]);k=next((CAT[c]for c in CAT if c in t),t.get("amenity","otro"));i=(n.lower(),round(x/150),round(z/150))
    if i in ya or t.get("tourism")=="artwork":continue
    ya.add(i);T.append([n,round(x),round(z),k]+([t["name:es"]]if t.get("name:es")and t["name:es"]!=n else[]))
o=Path(__file__).parent.parent/"public"/"rutas.json";json.dump({"n":P,"e":A,"c":list(noms),"p":S,"s":T},open(o,"w"),ensure_ascii=False,separators=(",",":"))
print(len(P)//2,"cruces",len(A),"tramos",len(S),"calles",sum(len(d)for d in cal.values()),"portales",len(T),"sitios",o.stat().st_size//1024,"KB");print([s[0]for s in S[:400:40]],T[:6])
