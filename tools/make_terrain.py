"""Make terrain.js: the height differences of the whole 逸視界 campsite. Needs numpy, shapely, triangle.
Run from the repo root after changing any zone outline, wash house or part position: python3 tools/make_terrain.py"""
import json,re,math; import numpy as np, triangle as tr
from shapely.geometry import Polygon,LineString,Point,MultiPolygon; from shapely import affinity; from shapely.ops import unary_union
def cr(P,n=6): # same smooth loop as the page
    r=[];N=len(P)
    for i in range(N):
        p0,p1,p2,p3=[np.array(P[(i+j-1)%N],float) for j in range(4)]
        for t in np.arange(n)/n: r.append(tuple(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3)))
    return r
s=open('index.html',encoding='utf-8').read(); K=.2925; g=lambda x,y:((x-308)*K,(y-438)*K)
def zone(k): i=s.index('{"id":"yishi-%s","rev"'%k); return json.loads(s[i:s.index('\n',i)].rstrip(','))
al=zone('all'); i=s.index("{id:'yishi-a'"); A=Polygon(cr(json.loads(re.search(r'\n  out:(\[\[.*?\]\])',s[i:],re.S)[1]))).buffer(0)
zi=s[i:s.index('\n {"id"',i)]; num=lambda p:json.loads(re.search(p,zi,re.S)[1])
rect=lambda c,S,r:affinity.translate(affinity.rotate(Polygon([(-S[0]/2,-S[1]/2),(S[0]/2,-S[1]/2),(S[0]/2,S[1]/2),(-S[0]/2,S[1]/2)]),-math.degrees(r),origin=(0,0)),*c)
BASE=910; ALT=dict(a=940.5,b=934.5,c=930,d=917.5,y1=920,y2=916.5,y3=913,yL=922)
top=num(r'top:(\[[^\]]*\])'); w=num(r'w:(\[[^\]]*\])'); P={}
for q in al['parts']:
    k=q['id'][6:]
    if k=='a':
        hill=Polygon([(top[0]-w[0],top[1]-w[2]),(top[2]+w[1],top[1]-w[2]),(top[2]+w[1],top[3]+w[3]),(top[0]-w[0],top[3]+w[3])]).buffer(.1); wc=rect(num(r'wc:(\[[^\]]*\])'),num(r'wcS:(\[[^\]]*\])'),float(re.search(r'wcR:([-\d.]+)',zi)[1])).buffer(1.3)
        U=affinity.translate(affinity.scale(unary_union([A.buffer(.3),hill,wc]),-1,-1,origin=(0,0)),q['x'],q['z'])
    else:
        z=zone(k); L=[Polygon(z['out']).buffer(.05),rect(z['wc'],z['wcS'],z['wcR']).buffer(.9)]
        if 'sh' in z: L.append(rect(z['sh']['c'],z['sh']['s'],z['sh']['r']).buffer(.9))
        U=affinity.translate(unary_union(L),q['x'],q['z'])
    P[k]=U
ks=list(P)
for i,a in enumerate(ks):
    for b in ks[i+1:]:
        d=P[a].distance(P[b])
        if d<2.5: print(a,b,'gap',round(d,2),'overlap',round(P[a].intersection(P[b]).area,1))
for a in ks: # keep them apart: the lower one gives way, never inside a lawn
    for b in ks:
        if a!=b and ALT[a]<ALT[b]: P[a]=P[a].difference(P[b].buffer(.35))
    if P[a].geom_type!='Polygon': P[a]=max(P[a].geoms,key=lambda v:v.area)
# road heights by satellite pixel
RH=[[(0,335,911),(30,300,911.5),(60,258,912),(100,217,912.6),(130,196,913.3),(165,187,915),(200,189,916),(235,190,916.6),(262,203,917.4),(272,222,917.6)],
 [(272,222,917.6),(259,246,917.6),(247,270,917.7),(237,293,918.1),(240,318,919.2),(255,338,920.8),(271,358,922.3),(276,390,924.4),(284,425,926.6),(302,443,928),(335,450,929.6),(375,455,931.6),(412,461,933.4),(445,473,934.4),(481,484,934.6),(506,484,934.6),(511,470,934.5)],
 [(273,350,921.6),(281,338,922.6),(299.1,322.8,924.8),(328.2,296.8,927.8),(357,272.9,929.9),(365.2,269.5,930)],
 [(425,465,934.2),(434,480,936.4),(440,500,939),(441,522,941.7)],
 [(130,196,913.3),(141,176,913),(148,158,913),(157,149,913)],[(262,212,917.5),(285,219,919.6),(312,227,921.6),(326,225,922)],[(227.3,191.5,916.5),(229,185,916.5),(230.8,177.5,916.5)],[(250.5,331.5,920.2),(242.5,338.6,920),(236.5,344,920)]]
print('roads',len(al['roads']),[ (len(r),len(q)) for r,q in zip(al['roads'],RH)])
pr=[(p,h) for r,q in zip(al['roads'],RH) for p,(x,y,h) in zip(r,q)]
print('road pt mismatch',max(math.hypot(p[0]-g(x,y)[0],p[1]-g(x,y)[1]) for r,q in zip(al['roads'],RH) for p,(x,y,h) in zip(r,q)))
def smooth(R): # same centripetal-ish curve as the ribbon: catmull-rom, 8 per span
    r=[(2*R[0][0]-R[1][0],2*R[0][1]-R[1][1])]+R+[(2*R[-1][0]-R[-2][0],2*R[-1][1]-R[-2][1])]; o=[]
    for i in range(1,len(r)-2):
        p=[np.array(v,float) for v in r[i-1:i+3]]
        for t in np.arange(8)/8: o.append(.5*(2*p[1]+(p[2]-p[0])*t+(2*p[0]-5*p[1]+4*p[2]-p[3])*t*t+(3*p[1]-p[0]-3*p[2]+p[3])*t**3))
    return [tuple(v) for v in o]+[tuple(R[-1])]
cl=[]; 
for r,q in zip(al['roads'],RH):
    c=smooth([tuple(p) for p in r]); L=LineString(c); at=[L.project(Point(p)) for p in r]; cl.append((L,at,[v[2] for v in q]))
def roadh(x,y):
    best=min(((L.distance(Point(x,y)),n) for n,(L,_,_) in enumerate(cl))); W=0;H=0
    for L,at,h in cl:
        d=L.distance(Point(x,y))
        if d<best[0]+1.2: wt=1/(d+.05)**2; W+=wt; H+=wt*np.interp(L.project(Point(x,y)),at,h)
    return H/W
plat=unary_union(list(P.values())); road=unary_union([L.buffer(2.3,cap_style=2) for L,_,_ in cl]).buffer(.1).buffer(-.1)
for k in P: print(k,'road gap',round(P[k].distance(road),2),'overlap',round(P[k].intersection(road).area,1))
hqp=unary_union([rect(q[:2],(q[2],q[3]),q[4]).buffer(.5) for q in al['hq']])
road=road.difference(plat.buffer(.3)).difference(hqp); road=unary_union([v for v in getattr(road,'geoms',[road]) if v.area>4]).simplify(.08)
HQH=918; hqp=hqp.difference(plat.buffer(.3))
outer=unary_union([plat,road]).convex_hull.buffer(42).simplify(1.5)
V=[];VI={};S=[]
def vid(p):
    k=(round(p[0],2),round(p[1],2))
    if k not in VI: VI[k]=len(V); V.append(k)
    return VI[k]
def ring(c,step):
    L=LineString(c); n=max(3,int(L.length/step)); q=[]
    pts=list(c)[:-1]; o=[]
    for a,b in zip(pts,pts[1:]+pts[:1]):
        m=max(1,int(math.hypot(b[0]-a[0],b[1]-a[1])/step)); o+=[(a[0]+(b[0]-a[0])*t/m,a[1]+(b[1]-a[1])*t/m) for t in range(m)]
    ids=[vid(p) for p in o]; ids=[a for a,b in zip(ids,ids[1:]+ids[:1]) if a!=b]
    for a,b in zip(ids,ids[1:]+ids[:1]):
        if a!=b: S.append((min(a,b),max(a,b)))
def add(poly,step):
    for v in getattr(poly,'geoms',[poly]):
        ring(v.exterior.coords,step); [ring(r.coords,step) for r in v.interiors]
holes=[]
for k in P: P[k]=P[k].simplify(.06); add(P[k],2.5); q=P[k].representative_point(); holes.append((q.x,q.y))
add(road,2.6); add(hqp.simplify(.05),3); add(outer,12)
t=tr.triangulate(dict(vertices=np.array(V,float),segments=np.array(sorted(set(S))),holes=np.array(holes)),'pq22a26')
v=t['vertices']; T=t['triangles']; print('verts',len(v),'tris',len(T))
H=np.full(len(v),np.nan); pb={k:P[k].boundary for k in P}
for n,(x,y) in enumerate(v):
    p=Point(x,y)
    for k in P:
        if pb[k].distance(p)<.03: H[n]=ALT[k]-BASE
    if np.isnan(H[n]) and outer.boundary.distance(p)<.1: H[n]=-.3
    if np.isnan(H[n]) and road.distance(p)<.03: H[n]=roadh(x,y)-BASE
    if np.isnan(H[n]) and hqp.distance(p)<.03: H[n]=HQH-BASE
free=np.where(np.isnan(H))[0]; nb=[set() for _ in v]
for a,b,c in T: nb[a]|={b,c}; nb[b]|={a,c}; nb[c]|={a,b}
H[free]=5
for it in range(4000):
    m=0
    for n in free:
        N=list(nb[n]); w_=[1/math.hypot(*(v[n]-v[j])) for j in N]; h=sum(a*H[j] for a,j in zip(w_,N))/sum(w_); m=max(m,abs(h-H[n])); H[n]=h
    if m<.002: break
print('iters',it,'range',H.min(),H.max())
kind=[1 if road.contains(Point(*v[t_].mean(0))) else 0 for t_ in T]
D=dict(id='yishi-all',v=[int(round(c*20)) for n in range(len(v)) for c in (v[n][0],v[n][1],H[n])],t=[int(c) for t_ in T for c in t_],r=kind,h={'yishi-'+k:round(ALT[k]-BASE,1) for k in ALT},hq=round(HQH-BASE,1),
  p={'yishi-'+k:[[round(a,2),round(b,2)] for a,b in P[k].exterior.coords[:-1]] for k in P})
open('terrain.js','w').write('/* Terrain of the whole 逸視界 campsite (yishi-all). Made from elevation profiles measured on Google Maps: v = x,z,height *20 (height 0 = 910 m), t = triangles, r = 1 for road, h = height of each zone, p = flat platform of each zone */\n'+'window.YTER='+json.dumps(D,separators=(',',':'))+';\n')
