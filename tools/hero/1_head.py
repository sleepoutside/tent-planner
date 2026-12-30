import numpy as np, sys
from matplotlib.path import Path
from scipy.special import sph_harm_y
from scipy.spatial import cKDTree
from PIL import Image
d=np.load('/tmp/glb/w.npz'); P,T=d['P'],d['T']
C0=np.array([-.004,.80,.0])
px=lambda L:np.array([(-.2+x/900*.42,1.02-y/900*.42) for x,y in L])
skinpoly=Path(px([(515,350),(610,480),(640,520),(655,600),(655,660),(630,740),(560,800),(430,832),(300,800),(235,740),(205,660),(215,540),(330,470),(390,500),(470,440)]))
neckline=.632
v=P; fr=(v[:,2]>.03)&(v[:,1]>neckline)
xy=v[:,:2]; eye=np.zeros(len(v),bool)
for cx,cy in ((300,578),(562,578)): e=px([(cx,cy)])[0]; eye|=((xy[:,0]-e[0])/.043)**2+((xy[:,1]-e[1])/.046)**2<1
brow=((xy[:,1]>.775)&(xy[:,1]<.822)&(abs(xy[:,0]+.004)>.018))
mouth=((xy[:,1]>.672)&(xy[:,1]<.692)&(abs(xy[:,0]+.004)<.03))
sk=fr&skinpoly.contains_points(xy)&~eye&~brow&~mouth
def dirs(q): w=q-C0; r=np.linalg.norm(w,axis=1); return w/r[:,None],r
D,R=dirs(v[sk]); print('skin pts',sk.sum())
L=6
def basis(D):
    th=np.arccos(np.clip(D[:,1],-1,1)); ph=np.arctan2(D[:,0],D[:,2]); o=[]
    for l in range(L+1):
        for m in range(0,l+1):   # even in x only: a symmetric head
            o.append(sph_harm_y(l,m,th,ph).real*(1 if m==0 else 1.414))
    return np.array(o).T
# anchors behind the hair: a skull ellipsoid a little inside the hair
rng=np.random.RandomState(0); AD=rng.normal(size=(6000,3)); AD/=np.linalg.norm(AD,axis=1)[:,None]
ell=lambda D:1/np.sqrt((D[:,0]/.128)**2+(D[:,1]/np.where(D[:,1]>0,.150,.150))**2+(D[:,2]/.128)**2)
keep=(AD[:,2]<.25)|(AD[:,1]>.45); keep&=~((AD[:,1]<-.75)); AD=AD[keep]; AR=ell(AD)
sub=rng.permutation(len(D))[:20000]; D_,R_=D[sub],R[sub]
DD=np.r_[D_,D_*[-1,1,1],AD]; RR=np.r_[R_,R_,AR]; W=np.r_[np.ones(2*len(D_))*3,np.ones(len(AD))]
X=basis(DD); lam=np.array([ (l*(l+1))**2 for l in range(L+1) for m in range(l+1)])*9e-4*len(DD)/1000
for it in range(8):
    c=np.linalg.solve(X.T@(X*W[:,None])+np.diag(lam),X.T@(W*RR)); e=RR-X@c
    n=2*len(D_); W[:n]=3*np.where(e[:n]>.0035,.03,1)
print('resid',np.abs(e[:n][W[:n]>1]).mean())
# local detail (nose, cheeks) from good points
good=(W[:n]>1)&(np.abs(e[:n])<.03); tr=cKDTree(DD[:n][good]); eg=e[:n][good]
def rad(D):
    b=basis(D)@c; q,i=tr.query(D,k=24); s=.045; w=np.exp(-(q/s)**2); conf=np.clip(w.mean(1)*1.6,0,1); p_=C0+D*b[:,None]; conf=conf*np.exp(-((p_[:,0]-C0[0])/.032)**4-((p_[:,1]-.722)/.04)**4)*(D[:,2]>0); return b+conf*(w*eg[i]).sum(1)/(w.sum(1)+1e-9)
np.savez('/tmp/glb/skin.npz',c=c,g=DD[:n][good],eg=eg)
if __name__=='__main__':
    G=P[T].mean(1); hd=(G[:,1]>neckline)&~((np.hypot(G[:,0]+.004,G[:,2]-.01)<.048)&(G[:,1]<.665))
    Dg,Rg=dirs(G); off=np.zeros(len(G)); off[hd]=Rg[hd]-rad(Dg[hd])
    ear=(np.abs(G[:,0]+.004)>.108)&(G[:,1]>.688)&(G[:,1]<.782)&(G[:,2]>-.05)&(G[:,2]<.035)
    import importlib.util; sys.argv=['x','.985']
    N=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N/=np.linalg.norm(N,axis=1)[:,None]+1e-15
    col=np.full((len(T),3),.6); col[hd]=[.95,.75,.6]; col[hd&(off>.004)]=[.45,.3,.2]; col[hd&(off<-.004)]=[.3,.5,.9]; col[ear]=[.4,.9,.4]
    src=open('/tmp/mk/h1.py').read(); view=src[src.index('def view'):src.index("if __name__")]; A,B,C=P[T[:,0]],P[T[:,1]],P[T[:,2]]; exec(view)
    o=Image.new('RGB',(2700,900))
    for i,a in enumerate((0,-1.2,np.pi)): o.paste(view(col,a),(i*900,0))
    o.save('/tmp/glb/h.png')
