import numpy as np, sys, json, base64
sys.argv=['x']; exec(open('/tmp/mk/h2.py').read().split("if __name__=='__main__':")[0])
import fast_simplification as fs
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
S=1.7
G=P[T].mean(1); Dg,Rg=dirs(G); xx=G[:,0]+.004; ax=np.abs(xx)
neck=(np.hypot(xx,G[:,2]-.01)<.05)&(G[:,1]<.66)
hd=(G[:,1]>neckline)&~neck; off=np.where(hd,Rg-rad(Dg),0)
ear=hd&((((ax-.13)/.036)**2+((G[:,1]-.716)/.046)**2+((G[:,2]+.008)/.05)**2)<1)&(ax>.104)
e1=np.zeros(len(G),bool)
for cx,cy in ((300,578),(562,578)): e=px([(cx,cy)])[0]; e1|=(((G[:,0]-e[0])/.047)**2+((G[:,1]-e[1])/.05)**2<1)&(G[:,2]>.02)&(off<.03)
br=(G[:,1]>.76)&(G[:,1]<.83)&(off<.0125)&(G[:,2]>.05)
br|=(ax>.018)&(ax<.092)&(G[:,1]>.775)&(G[:,1]<.832)&(off<.021)&(G[:,2]>.06)&(xx>0)
jaw=((G[:,1]<.745)&(G[:,2]>.045)&(ax<.1))|((G[:,1]<.70)&(G[:,2]>.02)&(ax<.115))
hair=hd&(off>.0035)&~ear&~e1&~br&~jaw
def comps(m):
    t=T[m]; n,l=connected_components(coo_matrix((np.ones(2*len(t)),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),shape=(len(P),)*2),directed=False); lab=l[t[:,0]]; c=np.bincount(lab,minlength=n); return lab,c
lab,c=comps(hair); print('hair parts',np.sort(c)[::-1][:8]); idx=np.where(hair)[0]; hair=np.zeros(len(T),bool); hair[idx[c[lab]>1500]]=1
lab,c=comps(ear); idx=np.where(ear)[0]; ear=np.zeros(len(T),bool); ear[idx[c[lab]>600]]=1
body=(G[:,1]<.66)&(~hd)
lab,c=comps(body); idx=np.where(body)[0]; body=np.zeros(len(T),bool); body[idx[lab==c.argmax()]]=1
def compact(t,Q=P): u,i=np.unique(t,return_inverse=True); return Q[u].copy(),i.reshape(-1,3)
def dec(m,n,Q=P):
    q,t=compact(T[m],Q); q2,t2=fs.simplify(q.astype('f4'),t.astype('i4'),target_reduction=1-n/len(t),agg=4); print(len(t),'->',len(t2)); return q2.astype(float),t2
# groin and seat a little smoother on the body before simplifying
Q=P.copy(); q,t=compact(T[body]); u=np.unique(T[body]); r=np.r_[t[:,0],t[:,1],t[:,2]]; s_=np.r_[t[:,1],t[:,2],t[:,0]]; W_=coo_matrix((np.ones(len(r)),(r,s_)),shape=(len(q),)*2).tocsr(); W_=W_.maximum(W_.T); deg=np.asarray(W_.sum(1)).ravel()
k=np.clip(1-((q[:,0]+.002)/.055)**2-((q[:,1]-.355)/.055)**2,0,1)**.5; k=k[:,None]
for _ in range(500): q=q+(W_@q/deg[:,None]-q)*k*.9
Q[u]=q
Bv,Bt=dec(body,4600,Q); Hv,Ht=dec(hair,3000); Ev,Et=dec(ear,260)
# ---- cuts across the body for the colours of the clothes
def cut(V,Tr,f,sel=None):
    V=[tuple(v) for v in V]; d=[f(np.array(v)) for v in V]; new={}; out=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in new:
            w=d[a]/(d[a]-d[b]); p=np.array(V[a])*(1-w)+np.array(V[b])*w; V.append(tuple(p)); d.append(0.); new[k]=len(V)-1
        return new[k]
    for a,b,c in Tr:
        for _ in range(3):
            if (d[a]>0)!=(d[b]>0) and (d[a]>0)!=(d[c]>0): break
            a,b,c=b,c,a
        if (d[a]>0)==(d[b]>0)==(d[c]>0) or ((d[a]>0)==(d[b]>0) and (d[a]>0)==(d[c]>0)) or min(abs(d[a]),1)<1e-5: out.append((a,b,c)); continue
        m,n=mid(a,b),mid(a,c); out+=[(a,m,n),(m,b,c),(m,c,n)]
    return np.array(V),np.array(out)
for f in (lambda p:p[1]-.45 if abs(p[0])<.16 else 1,lambda p:p[1]-.275,lambda p:p[1]-.083,lambda p:abs(p[0]+.002)-.168,lambda p:abs(p[0]+.002)-.283): Bv,Bt=cut(Bv,Bt,f)
g=Bv[Bt].mean(1); a_=np.abs(g[:,0]+.002)
reg=np.where(a_>.283,2,np.where((a_>.168)&(g[:,1]>.45),1,np.where(g[:,1]>.45,0,np.where(g[:,1]>.275,3,np.where(g[:,1]>.083,4,5)))))
print('regions',np.bincount(reg))
# ---- centre lines
def cen(m): p=Bv[m]; return (p.min(0)+p.max(0))/2
for y in (.36,.21,.07): print('leg',y,cen((abs(Bv[:,1]-y)<.02)&(Bv[:,0]>.0)))
for x in (.1,.185,.28,.33): print('arm',x,cen(abs(Bv[:,0]-x)<.015))
np.savez('/tmp/glb/p.npz',Bv=Bv,Bt=Bt,reg=reg,Hv=Hv,Ht=Ht,Ev=Ev,Et=Et)
