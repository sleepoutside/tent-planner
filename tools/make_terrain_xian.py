"""Make terrain_xian.js: the ground of 幸福的仙園 (zone id xian). Needs numpy, shapely, triangle.
Run from the repo root after changing the outline, yard, roads, paths or houses of the zone: python3 tools/make_terrain_xian.py
Heights are metres above the pitches (737.5 m). Inside the campsite they come from four elevation profiles measured on Google Maps by the site owner,
at the edge from the elevation data the mountains are made of."""
import json,re,math; import numpy as np, triangle as tr
from shapely.geometry import Polygon,LineString,Point; from shapely import affinity; from shapely.ops import unary_union
s=open('index.html',encoding='utf-8').read(); i=s.index('{"id":"xian"'); z=json.loads(s[i:s.index('\n',i)].rstrip(','))
K=.161; g=lambda x,y:((x-330)*K,(y-270)*K)
rect=lambda c,S,r:affinity.translate(affinity.rotate(Polygon([(-S[0]/2,-S[1]/2),(S[0]/2,-S[1]/2),(S[0]/2,S[1]/2),(-S[0]/2,S[1]/2)]),-math.degrees(r),origin=(0,0)),*c)
def curve(R): # catmull-rom through the points, like the ribbon on the page
    r=[(2*R[0][0]-R[1][0],2*R[0][1]-R[1][1])]+[tuple(p) for p in R]+[(2*R[-1][0]-R[-2][0],2*R[-1][1]-R[-2][1])]; o=[]
    for i in range(1,len(r)-2):
        p=[np.array(v,float) for v in r[i-1:i+3]]
        for t in np.arange(8)/8: o.append(.5*(2*p[1]+(p[2]-p[0])*t+(2*p[0]-5*p[1]+4*p[2]-p[3])*t*t+(3*p[1]-p[0]-3*p[2]+p[3])*t**3))
    return [tuple(v) for v in o]+[tuple(R[-1])]
def loop(P,n=6):
    r=[];N=len(P)
    for i in range(N):
        p0,p1,p2,p3=[np.array(P[(i+j-1)%N],float) for j in range(4)]
        for t in np.arange(n)/n: r.append(tuple(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3)))
    return r
# heights along roads[] and pth[], one per point
RH=[[5,5,4.8,4.3,3.7,3.9,6,8.1,9.2,10.4,12.2,14,15.2],[0,.2,.75,1.4,2,2.2],[10.9,9.6,8.7,8.3],[3.75,3,2.35,2.3]]
PH=[[3.7,2.9,1.7,.5,0],[4.45,5.05,6.1,7.15,8.05,8.2]]
assert [len(r) for r in z['roads']]==[len(r) for r in RH] and [len(r) for r in z['pth']]==[len(r) for r in PH],([len(r) for r in z['roads']],[len(r) for r in z['pth']])
cl=[(LineString(curve(r)),r,h) for r,h in zip(z['roads']+z['pth'],RH+PH)]; cl=[(L,[L.project(Point(p)) for p in r],h) for L,r,h in cl]
def lineh(x,y):
    p=Point(x,y); b=min(L.distance(p) for L,_,_ in cl); W=H=0
    for L,at,h in cl:
        d=L.distance(p)
        if d<b+1: w=1/(d+.05)**2; W+=w; H+=w*np.interp(L.project(p),at,h)
    return H/W
# yard: known spots (picture pixels, height)
YP=[(568,200,4.5),(604,214,4.5),(580,258,3.62),(610,245,4),(600,258,3.62),(545,180,4.4),(500,176,4.2),(452,186,3.5),(414,204,2.9),(400,240,2.3),(372,256,1.8),(432,221,2.4),(430,266,2.1),(480,260,2.7),(520,252,3.1),(560,262,3.6),(520,215,3.8)]
yp=[(g(x,y),h) for x,y,h in YP]
def yardh(x,y): w=[(1/((x-p[0])**2+(y-p[1])**2+.4)**1.6,h) for p,h in yp]; return sum(a*b for a,b in w)/sum(a for a,_ in w)
# elevation data around the site, relative to 742 m, rows north to south (n=80..-60), columns e=-100..60
G=np.array([[751,746,739,733,729,728,730,730,728],[752,747,739,733,731,731,732,731,728],[750,746,741,737,736,737,736,733,730],[748,746,744,743,743,743,741,738,735],[750,749,750,752,752,750,749,746,745],[755,757,758,761,761,759,758,758,759],[761,766,769,771,770,768,767,767,768],[769,774,778,780,779,778,777,777,776]],float)-742
def edgeh(x,y): # scene -> east/north of the map pin; the picture has south on top
    e=-(x+5); n=y+19.8; a=np.clip((e+100)/20,0,7.999); b=np.clip((80-n)/20,0,6.999); i,j=int(b),int(a); fa,fb=a-j,b-i
    return G[i,j]*(1-fa)*(1-fb)+G[i,j+1]*fa*(1-fb)+G[i+1,j]*(1-fa)*fb+G[i+1,j+1]*fa*fb
def padr(a): return ((abs(math.sin(a))/(z['L']/2+9))**4+(abs(math.cos(a))/(z['W']/2+9))**4)**-.25
outer=Polygon([(math.sin(a)*padr(a),-math.cos(a)*padr(a)) for a in np.arange(96)/96*2*math.pi])
P={'xian':Polygon(z['out']).buffer(.3)}; HH={'xian':0}
for n,(q,h) in enumerate([(b,dict(zip(['營主房','孝親房'],[8.2,4.9])).get(b['n'])) for b in z['bld']]):
    if h is not None: P['b%d'%n]=rect(q['c'],q['s'],q['r']).buffer(.35); HH['b%d'%n]=h
P['wc']=rect(z['wc'],z['wcS'],z['wcR']).buffer(.5); HH['wc']=4.5
# the shelter stands on stilts, level with the yard: its floor (with a strip that reaches the yard) is walked on, the ground runs on below it
DK=next(b for b in z['bld'] if b['n']=='涼亭'); DH=3.62; dx,dz=DK['s'][0]/2-.1,DK['s'][1]/2-.1; deck=Polygon([(DK['c'][0]-dx,DK['c'][1]-dz-1.9),(DK['c'][0]+dx,DK['c'][1]-dz-1.9),(DK['c'][0]+dx,DK['c'][1]+dz),(DK['c'][0]-dx,DK['c'][1]+dz)])
ks=list(P)
for a in ks:
    for b in ks:
        if a!=b and HH[a]<HH[b]: P[a]=P[a].difference(P[b].buffer(.4))
plat=unary_union(list(P.values()))
road=unary_union([L.buffer(1.8 if n<len(z['roads']) else .85,cap_style=2) for n,(L,_,_) in enumerate(cl)]).buffer(.1).buffer(-.1).difference(plat.buffer(.12)).intersection(outer.buffer(-.4))
yard=Polygon(loop(z['yard'])).buffer(0).difference(plat.buffer(.25)).difference(road.buffer(.02)).simplify(.05)
clean=lambda q,m:unary_union([v for v in getattr(q,'geoms',[q]) if v.geom_type=='Polygon' and v.area>m]).simplify(.06)
road=clean(road.difference(Polygon(loop(z['yard'])).buffer(-1.2)),2); yard=clean(Polygon(loop(z['yard'])).buffer(0).difference(plat.buffer(.25)).difference(road),3)
V=[];VI={};S=[]
def vid(p):
    k=(round(p[0],2),round(p[1],2))
    if k not in VI: VI[k]=len(V); V.append(k)
    return VI[k]
def ring(c,step):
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
for k in P: P[k]=P[k].simplify(.05); add(P[k],2.5); q=P[k].representative_point(); holes.append((q.x,q.y))
asph=clean(unary_union([L.buffer(1.8 if n<len(z['roads']) else .85,cap_style=2) for n,(L,_,_) in enumerate(cl) if n!=1]).intersection(road),.5); ramp=clean(road.difference(asph),.5)
add(asph,2.4); add(ramp,2.4); add(yard,2.6); add(outer,4)
# steep grass bank between the pitches and the upper level, seen on the photo of the site owner (2027-01-01): crest and foot as break lines (x,z,height); further east it is a low terrace
BL=[[(-9,7.9,.85),(-5,8.6,1.35),(-1,8.7,1.85),(3,8.6,2.1),(7,8.2,2.15),(10,7.2,2.1)],[(-9.5,11.2,.06),(-5,11.9,.06),(0,11.9,.06),(5,11.6,.06),(10,11.3,.06),(12.6,9.4,.62)],
 [(12.6,9.4,.62),(18,9.6,.6),(25,9.4,.62),(31,9.2,.65),(36,8.9,.75)],[(12,11.3,.06),(18,11,.06),(25,10.8,.06),(31,10.6,.06),(36.5,10.3,.06)]]
BH={}
for B in BL:
    last=None
    for a,b in zip(B,B[1:]):
        m=max(1,int(math.hypot(b[0]-a[0],b[1]-a[1])/1.8))
        for k in range(m+(b is B[-1])):
            u=k/m; n=vid((a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u)); BH[n]=a[2]+(b[2]-a[2])*u
            if last is not None and last!=n: S.append((min(last,n),max(last,n)))
            last=n
# 4th profile (170 degrees, 26 m, across the lower road, the driveway and up the slope): its points become corners of the ground
S4=[(250,275,1),(246,250,2.05),(239,207,4.8),(236,189,6.15),(231,159,8.6),(228,140,9.8)]
for x,y,h in S4:
    if road.distance(Point(g(x,y)))>.3: vid(g(x,y))
t=tr.triangulate(dict(vertices=np.array(V,float),segments=np.array(sorted(set(S))),holes=np.array(holes)),'pq20a14')
v=t['vertices']; T=t['triangles']; print('verts',len(v),'tris',len(T))
H=np.full(len(v),np.nan); pb={k:P[k].boundary for k in P}
# measured spots on the open ground: north-south profile and the slope between pitches and yard
SP=[(482,478,-5),(470,420,-2.6),(464,396,-1),(446,290,1.2),(419,142,5.8),(410,60,11),(398,20,14.6),(545,310,.9),(330,300,1.75),(361,300,2.05)]
sp=[(g(x,y),h) for x,y,h in S4+SP if road.distance(Point(g(x,y)))>.3]
for n,(x,y) in enumerate(v):
    p=Point(x,y)
    if n in BH: H[n]=BH[n]; continue
    for k in P:
        if pb[k].distance(p)<.03: H[n]=HH[k]
    if np.isnan(H[n]) and outer.boundary.distance(p)<.05: u=min(1,max(0,road.distance(p)-.5)/16) if x<0 else float(road.distance(p)>2); H[n]=edgeh(x,y)*u+(lineh(x,y) if x<0 else min(edgeh(x,y),lineh(x,y)))*(1-u)  # the west end of the road lies 5 m above the pitches, whatever the coarse data say
    if np.isnan(H[n]) and road.distance(p)<.03: H[n]=lineh(x,y)
    if np.isnan(H[n]) and yard.distance(p)<.03: u=min(1,road.distance(p)/3.5); H[n]=lineh(x,y)*(1-u)+yardh(x,y)*u
free=[n for n in range(len(v)) if np.isnan(H[n])]
for q,h in sp:
    d=[(math.hypot(v[n][0]-q[0],v[n][1]-q[1]),n) for n in free]; d=min(d)
    if d[0]<4: H[d[1]]=h; free.remove(d[1])
nb=[set() for _ in v]
for a,b,c in T: nb[a]|={b,c}; nb[b]|={a,c}; nb[c]|={a,b}
H[free]=2
for it in range(3000):
    m=0
    for n in free:
        N=list(nb[n]); w=[1/math.hypot(*(v[n]-v[j])) for j in N]; h=sum(a*H[j] for a,j in zip(w,N))/sum(w); m=max(m,abs(h-H[n])); H[n]=h
    if m<.002: break
for n in range(len(v)):
    x,y=v[n]; e=deck.bounds
    if e[0]-.3<x<e[2]+.3 and e[1]-3.2<y<e[1]+.5: u=min(1,max(0,(e[1]-.9-y)/2.3)); H[n]=(DH-.01)*(1-u)+H[n]*u  # the yard runs level into the open side of the deck
    elif deck.buffer(.05).contains(Point(x,y)): H[n]=min(H[n],DH-.22)
print('iters',it,'range',H.min(),H.max())
kind=[]
for t_ in T: c=Point(*v[t_].mean(0)); kind.append(1 if asph.contains(c) else 3 if road.contains(c) else 2 if yard.contains(c) else 0)
P['deck']=deck; HH['deck']=DH
D=dict(id='xian',v=[int(round(c*20)) for n in range(len(v)) for c in (v[n][0],v[n][1],H[n])],t=[int(c) for t_ in T for c in t_],r=kind,h=HH,p={k:[[round(a,2),round(b,2)] for a,b in P[k].exterior.coords[:-1]] for k in P})
open('terrain_xian.js','w').write('/* Terrain of 幸福的仙園, made by tools/make_terrain_xian.py: like terrain.js, r = 1 road or path, 2 yard, 3 mown grass ramp (roads[1]); height 0 = the pitches (737.5 m) */\n(window.YTERS=window.YTERS||{}).xian='+json.dumps(D,separators=(',',':'))+';\n')
