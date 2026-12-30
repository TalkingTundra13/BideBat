"""Une los datos de OpenStreetMap con los edificios del mapa. Deja public/ciudad.js (alturas, colores y tejados) y public/tiendas.json"""
import json,math,re,sys,collections
C=json.load(open('/home/user/talkingtundra13/dbizi/app/src/city.json')); X=lambda la,lo:((lo-C['lon0'])*C['kx'],-(la-C['lat0'])*C['ky'])
B=[]
for b in C['b']:
    x=y=0;q=[]
    for i in range(2,len(b),2): x+=b[i];y+=b[i+1];q.append((x/2+C['x0'],y/2+C['z0']))
    B.append(q)
G=collections.defaultdict(list)
for n,q in enumerate(B):
    xs=[p[0] for p in q];zs=[p[1] for p in q]
    for i in range(int(min(xs)//40),int(max(xs)//40)+1):
        for j in range(int(min(zs)//40),int(max(zs)//40)+1): G[i,j].append(n)
def dentro(q,x,z):
    c=False;j=len(q)-1
    for i in range(len(q)):
        if (q[i][1]>z)!=(q[j][1]>z) and x<(q[j][0]-q[i][0])*(z-q[i][1])/(q[j][1]-q[i][1])+q[i][0]: c=not c
        j=i
    return c
def pos(e): c=e.get('center',e); return X(c['lat'],c['lon'])
lee=lambda f: json.load(open(f))['elements']
NOM={'white':'#e8e4da','grey':'#a9a9a5','gray':'#a9a9a5','red':'#9c4a3a','brown':'#7d5a42','yellow':'#d9c07c','beige':'#d8c8a6','black':'#3a3a3c','green':'#7c9175','blue':'#7f97ab','orange':'#c07a4a','pink':'#d3a9a0'};MAT={'brick':'#a9674e','stone':'#cdb893','sandstone':'#d2bb90','glass':'#a9c0c8','concrete':'#bdb9b1','wood':'#8f6b4c'}
col=lambda s:(s.lower() if re.fullmatch(r'#[0-9a-fA-F]{6}',s or '') else NOM.get((s or '').lower()))
E={}
for e in [x for f in('e1.json','e2.json') for x in lee(f)]:
    t=e['tags'];x,z=pos(e);n=next((n for n in G[int(x//40),int(z//40)] if dentro(B[n],x,z)),None)
    if n is None: continue
    h=0
    try: h=float(t['height'].replace('m',''))
    except Exception:
        try: h=round(float(t['building:levels'])*3.05+1.6,1)
        except Exception: pass
    r=[h if 2<h<110 else 0,col(t.get('building:colour')) or MAT.get(t.get('building:material')) or 0,t.get('roof:shape',0),col(t.get('roof:colour')) or 0]
    a=E.get(n,[0,0,0,0]); E[n]=[r[i] or a[i] for i in range(4)]
E={k:v for k,v in E.items() if any(v)}
def tipo(t):
    s,a,u=t.get('shop',''),t.get('amenity',''),t.get('tourism','')
    if a=='pharmacy' or s in('chemist','herbalist'):return'f'
    if s in('supermarket','convenience','greengrocer','grocery'):return's'
    if a in('restaurant','fast_food'):return'r'
    if a in('cafe','bar','pub','ice_cream'):return'c'
    if a=='bank' or s in('insurance','estate_agent'):return'k'
    if s in('clothes','shoes','fashion','jewelry','bag','boutique','sports','leather','department_store','mall'):return'm'
    if s in('beauty','hairdresser','perfumery','cosmetics','florist'):return'd'
    if s in('bakery','pastry','butcher','seafood','deli','wine','confectionery','chocolate','cheese'):return'p'
    if u:return'h'
    if a in('theatre','cinema','library'):return'u'
    return'o'
VALE={'restaurant','cafe','bar','pub','fast_food','pharmacy','bank','cinema','theatre','ice_cream','library','post_office','clinic','dentist','doctors','veterinary','driving_school','language_school','car_rental','nightclub'}
S=[];vistos=set();lej=0
for e in [x for f in('t1.json','t2.json','t3.json') for x in lee(f)]:
    t=e['tags']
    if not('shop' in t or t.get('amenity') in VALE or t.get('tourism') in('hotel','hostel','museum','gallery','guest_house')) or t.get('shop')=='vacant' or (e['type'],e['id']) in vistos: continue
    vistos.add((e['type'],e['id']));x,z=pos(e);b=None
    for i in(-1,0,1):
        for j in(-1,0,1):
            for n in G[int(x//40)+i,int(z//40)+j]:
                q=B[n]
                for k in range(len(q)):
                    (ax,az),(cx,cz)=q[k],q[(k+1)%len(q)];L=math.hypot(cx-ax,cz-az)
                    if L<3: continue
                    f=min(1,max(0,((x-ax)*(cx-ax)+(z-az)*(cz-az))/L/L));px,pz=ax+(cx-ax)*f,az+(cz-az)*f;d=math.hypot(px-x,pz-z)
                    # una fachada que da a otro edificio no es fachada
                    mx,mz=(ax+cx)/2,(az+cz)/2;nx,nz=(cz-az)/L,-(cx-ax)/L
                    if dentro(q,px+nx*.4,pz+nz*.4) or dentro(q,mx+nx*.4,mz+nz*.4): nx,nz=-nx,-nz
                    if (b is None or d<b[0]) and not any(m!=n and dentro(B[m],px+nx*2.2,pz+nz*2.2) for m in G[int(px//40),int(pz//40)]): b=(d,n,k,f*L,L,ax,az,(cx-ax)/L,(cz-az)/L,nx,nz)
    if b is None or b[0]>24: lej+=1;continue
    if any(q[1].lower()==t['name'].strip()[:34].lower() and math.hypot(q[3]-x,q[4]-z)<40 for q in S): continue
    S.append([b,t['name'].strip()[:34],tipo(t),x,z])
M=collections.defaultdict(list)
for s in S: M[s[0][1],s[0][2]].append(s)
R=[]
for (n,k),l in M.items():
    l.sort(key=lambda s:s[0][3]);L=l[0][0][4];w=min(5.6,(L-.4)/len(l))
    if w<2.2: l=l[:max(1,int((L-.4)/2.2))];w=min(5.6,(L-.4)/len(l))
    c=[max(w/2+.2,min(L-w/2-.2,s[0][3])) for s in l]
    for _ in range(30):
        for i in range(1,len(c)):
            d=w+.15-(c[i]-c[i-1])
            if d>0:c[i-1]-=d/2;c[i]+=d/2
        c=[max(w/2+.1,min(L-w/2-.1,v)) for v in c]
    for s,v in zip(l,c):
        _,_,_,_,_,ax,az,ux,uz,nx,nz=s[0];R.append([round(ax+ux*v,1),round(az+uz*v,1),round(math.atan2(nz,nx),3),round(w,1),n,s[2],s[1]])
json.dump(R,open('/home/user/BideBat/public/tiendas.json','w'),ensure_ascii=False,separators=(',',':'));open('/home/user/BideBat/public/ciudad.js','w').write('window.BideBatDatos={e:'+json.dumps(E,separators=(',',':'))+'};')
print(len(E),'edificios con datos,',len(R),'tiendas colocadas,',lej,'sin edificio cerca');print([r[6] for r in R[:12]])
