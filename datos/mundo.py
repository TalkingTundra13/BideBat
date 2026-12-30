"""Alrededores de la ciudad: relieve, costa, cascos urbanos, agua y carreteras hasta Bilbao y Vitoria -> datos/mundo.json
Uso: python mundo.py <carpeta con e_*.png y los json de OpenStreetMap> <city.json>"""
import json,sys,math
from pathlib import Path
import numpy as np
from PIL import Image
from shapely.geometry import box,Polygon,LineString
from shapely.ops import unary_union,linemerge
from shapely import make_valid
R=Path(sys.argv[1]);C=json.load(open(sys.argv[2]));KX,KY,LA,LO=C["kx"],C["ky"],C["lat0"],C["lon0"];X0,Z0,X1,Z1=C["x0"],C["z0"],C["x1"],C["z1"];n=2048
tx=range(1005,1017);ty=range(745,755)
def rd(p):a=np.asarray(Image.open(p).convert("RGB")).astype(float);return a[...,0]*256+a[...,1]+a[...,2]/256-32768
D=np.vstack([np.hstack([rd(R/f"e_{x}_{y}.png")for x in tx])for y in ty])
def dem(x,z):
    x,z=np.asarray(x,float),np.asarray(z,float);la=LA-z/KY;lo=LO+x/KX;fx=((lo+180)/360*n-tx[0])*256;fy=((1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*n-ty[0])*256
    return D[np.clip(fy.astype(int),0,D.shape[0]-1),np.clip(fx.astype(int),0,D.shape[1]-1)]
S=dict(o=97000,e=45000,n=45000,s=58000)
def lado(S):
    o=[];s=170.0;v=0.0
    while v<S:v+=s;s=min(720,s*1.055);o.append(v)
    return o
def eje(a,b,s0,s1):k=round((b-a)/150);return[round(a-q)for q in lado(s0)[::-1]]+[a+(b-a)*i/k for i in range(k+1)]+[round(b+q)for q in lado(s1)]
ax,az=eje(X0,X1,S["o"],S["e"]),eje(Z0,Z1,S["n"],S["s"]);gx,gz=np.meshgrid(ax,az);H=dem(gx,gz)
def blur(a):p=np.pad(a,1,mode="edge");return(p[1:-1,1:-1]*2+p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:])/6
H=blur(H);f=lambda d:np.clip(d/12000,0,1)
t=np.minimum.reduce([f(gx-ax[0]),f(ax[-1]-gx),f(gz-az[0]),f(az[-1]-gz)]);H=np.where(H>.5,np.maximum(H,2.2)*t+2.2*(1-t),.4)
P=70;w=int((ax[-1]-ax[0])/P);h=int((az[-1]-az[0])/P);cx,cz=np.meshgrid(ax[0]+(np.arange(w)+.5)*P,az[0]+(np.arange(h)+.5)*P);G=blur(dem(cx,cz))>.5
F=[]
for j in range(h):
    d=np.diff(np.concatenate([[0],G[j].astype(int),[0]]))
    for a,b in zip(np.where(d==1)[0],np.where(d==-1)[0]):F.append(box(ax[0]+a*P,az[0]+j*P,ax[0]+b*P,az[0]+(j+1)*P+.5))
tierra=unary_union(F).buffer(40).buffer(-40)
def polys(g):return[g]if g.geom_type=="Polygon"else[p for q in getattr(g,"geoms",[])for p in polys(q)]
def enc(c,s=10):
    o=[];px=pz=0
    for x,z in c:
        a,b=round(x/s),round(z/s)
        if o and a==px and b==pz:continue
        o+=[a-px,b-pz];px,pz=a,b
    return o
def area(g,tol,mn,hueco):return[[enc(list(q.coords)[:-1])for q in[p.exterior]+[i for i in p.interiors if Polygon(i).area>hueco]]for p in polys(g.simplify(tol))if p.area>mn]
lee=lambda f:json.load(open(R/f))["elements"];pt=lambda g:[((p["lon"]-LO)*KX,-(p["lat"]-LA)*KY)for p in g if p]
B=box(ax[0],az[0],ax[-1],az[-1]);ciudad=box(X0,Z0,X1,Z1)
def cierra(e):
    p=pt(e.get("geometry",[]));return make_valid(Polygon(p))if len(p)>3 and p[0]==p[-1]else None
urb=[g for e in lee("urb.json")for g in[cierra(e)]if g is not None]
for e in lee("rel.json"):
    for m in e["members"]:
        if m.get("role")=="outer":
            g=cierra(m)
            if g is not None:urb.append(g)
# los centros antiguos no vienen como zona urbana: se sacan de sus calles
cal=[LineString(pt(e["geometry"]))for f in("cal1.json","cal2.json")if(R/f).exists()for e in lee(f)if len(e["geometry"])>1]
calles=unary_union([l.simplify(15).buffer(75,quad_segs=2)for l in cal]).buffer(-45)
urb=unary_union([g.buffer(35)for g in urb]+[calles]).buffer(-25).intersection(B).difference(ciudad)
agua=unary_union([g for e in lee("ria.json")if e["tags"].get("natural")=="water"for g in[cierra(e)]if g is not None and g.area>4e4]).intersection(B).difference(ciudad)
vias=[]
for k,tol in(("motorway",35),("trunk",35),("primary",45)):
    l=[LineString(pt(e["geometry"]))for e in lee("vias.json")if e["tags"]["highway"]==k and len(e["geometry"])>1]
    m=linemerge(unary_union(l)).intersection(B).difference(ciudad)
    for q in(m.geoms if hasattr(m,"geoms")else[m]):
        if q.geom_type=="LineString"and q.length>400:vias.append([{"motorway":3,"trunk":2,"primary":1}[k]]+enc(q.simplify(tol).coords))
out=Path(__file__).with_name("mundo.json");r=lambda v:round(v,1)if v%1 else int(v)
json.dump({"ax":[r(float(v))for v in ax],"az":[r(float(v))for v in az],"h":[int(round(v))for v in H.flatten()],"near":area(tierra,45,4e4,3e5),"urb":area(urb,30,3e4,6e4),"agua":area(agua,25,4e4,4e4),"vias":vias},open(out,"w"),separators=(",",":"))
d=json.load(open(out));print(len(ax),len(az),{k:len(d[k])for k in d},out.stat().st_size//1024,"KB; Bilbao x",round((-2.935-LO)*KX),"borde",ax[0],"filas fuera",ty[-1])
