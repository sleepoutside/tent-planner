import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from PIL import Image
d=np.load('/tmp/glb/m.npz'); P,T=d['P'],d['T']
u,inv=np.unique(P.round(5),axis=0,return_inverse=True); T=inv.ravel()[T]; P=u; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
np.savez('/tmp/glb/w.npz',P=P,T=T)
A,B,C=P[T[:,0]],P[T[:,1]],P[T[:,2]]; N=np.cross(B-A,C-A); N/=np.linalg.norm(N,axis=1)[:,None]+1e-15; G=(A+B+C)/3
# face adjacency
E=np.sort(np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]],1); f=np.tile(np.arange(len(T)),3); o=np.lexsort((E[:,1],E[:,0])); E=E[o]; f=f[o]
m=(E[1:]==E[:-1]).all(1); a,b=f[:-1][m],f[1:][m]; ed=E[:-1][m]; el=np.linalg.norm(P[ed[:,0]]-P[ed[:,1]],axis=1)
print('edge len',np.median(el))
# smooth normals over neighbours
Nm=N.copy(); W=coo_matrix((np.ones(len(a)*2),(np.r_[a,b],np.r_[b,a])),shape=(len(T),)*2).tocsr()
for _ in range(2): Nm=Nm+W@Nm; Nm/=np.linalg.norm(Nm,axis=1)[:,None]+1e-15
dot=(Nm[a]*Nm[b]).sum(1); conc=((G[b]-G[a])*Nm[a]).sum(1)>0
hd=G[:,1]>.632
import sys
th=float(sys.argv[1]) if len(sys.argv)>1 else .97
ok=(dot>th)&hd[a]&hd[b]
n,l=connected_components(coo_matrix((np.ones(ok.sum()),(a[ok],b[ok])),shape=(len(T),)*2),directed=False)
c=np.bincount(l[hd],minlength=n); top=np.argsort(-c)[:14]
for t in top: g=G[(l==t)&hd]; print(t,c[t],g.min(0).round(3),g.max(0).round(3))
rng=np.random.RandomState(3); col=rng.uniform(.25,1,(n,3)); 
def view(col,az,S=900,x0=-.2,y0=.6,w=.42):
    c_,s=np.cos(az),np.sin(az); R=lambda q:np.c_[q[:,0]*c_-q[:,2]*s,q[:,1],q[:,0]*s+q[:,2]*c_]
    n_=R(N); z=np.full((S,S),-9.); im=np.ones((S,S,3))
    k0=(G[:,1]>y0-.02)
    for wt in ((1/3,1/3,1/3),(.7,.15,.15),(.15,.7,.15),(.15,.15,.7),(1,0,0),(0,1,0),(0,0,1),(.5,.5,0),(0,.5,.5),(.5,0,.5)):
        g=R(A[k0]*wt[0]+B[k0]*wt[1]+C[k0]*wt[2]); uu=((g[:,0]-x0)/w*S).astype(int); v=((y0+w-g[:,1])/w*S).astype(int); k=(uu>=0)&(uu<S)&(v>=0)&(v<S)&(n_[k0][:,2]>-.05)
        o=np.argsort(g[k,2]); uu,v,zz=uu[k][o],v[k][o],g[k,2][o]; sh=(.35+.65*np.clip(n_[k0][k][o]@np.array([.4,.5,.77]),0,1))[:,None]*col[k0][k][o]
        t=np.full((S,S),-9.); ti=np.zeros((S,S,3)); t[v,uu]=zz; ti[v,uu]=sh; mm=t>z; z[mm]=t[mm]; im[mm]=ti[mm]
    return Image.fromarray((np.clip(im,0,1)*255).astype('uint8'))
if __name__=='__main__':
    o=Image.new('RGB',(1800,900)); o.paste(view(col[l],0),(0,0)); o.paste(view(col[l],-1.0),(900,0)); o.save('/tmp/glb/h.png')
