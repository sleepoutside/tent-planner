import numpy as np, base64, json
exec(open('/tmp/mk/h2.py').read().split("if __name__=='__main__':")[0])
d=np.load('/tmp/glb/p.npz'); Bv,Bt,reg,Hv,Ht,Ev,Et=[d[k] for k in ('Bv','Bt','reg','Hv','Ht','Ev','Et')]
S=1.7; OFF=np.array([.007,-.012,-.02]); M=lambda p:np.asarray(p,float)*S+OFF
sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
J=dict(hip=.6,hx=.1,kn=.27,an=.22,sx=.153,sy=.948,ex=.07,ey=-.152,ez=.008,hand=[.004,-.197,.07],ch=.67,nk=1.076)
def rotv(a,b): # axis*angle taking a to b
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); c=np.cross(a,b); s=np.linalg.norm(c); return c/(s+1e-12)*np.arctan2(s,a@b)
def rod(v,w): # rotate rows v by rotation vectors w
    t=np.linalg.norm(w,axis=1)[:,None]+1e-12; k=w/t; return v*np.cos(t)+np.cross(k,v)*np.sin(t)+k*(k*v).sum(1)[:,None]*(1-np.cos(t))
def R3(w): return rod(np.eye(3),np.tile(w,(3,1))).T
V=M(Bv); X=V[:,0]; ax=np.abs(X); Y=V[:,1]; po=Bv.copy()
W=np.zeros((len(V),12)); 
arm=(Bv[:,1]>.45)&(ax>.10)
wa=np.where(Bv[:,1]>.46,sm((ax/S-.068)/.055),0); we=np.where(arm,sm((ax/S-.168)/.04),0)
wl=sm((.405-Bv[:,1])/.085)*sm((ax/S+.004)/.03)*(~arm); wk=sm((.24-Bv[:,1])/.06)*(~arm); wf=sm((.092-Bv[:,1])/.02)*(~arm)
up=sm((Bv[:,1]-.39)/.11)
i=(X<0).astype(int); r=np.arange(len(V))
W[:,0]=(1-up)*(1-wl)*(1-wa); W[:,1]=up*(1-wl)*(1-wa)
W[r,2+i]=wl*(1-wk); W[r,4+i]=wl*wk*(1-wf); W[r,6+i]=wl*wk*wf; W[r,8+i]=wa*(1-we); W[r,10+i]=wa*we; W/=W.sum(1)[:,None]
def soft(N_,F): return F
out=V.copy()
for s,k in ((1,0),(-1,1)):
    m=(X>=0) if s>0 else (X<0); fl=np.array([s,1,1.])
    # arms: angles are blended, so the shoulder keeps its volume
    sh0=M([s*.09-.004,.562,.012]); el0=M([s*.188-.004,.553,.004]); wr0=M([s*.283-.004,.545,.008]); sh1=np.array([J['sx'],J['sy'],0])*fl
    u1=np.array([J['ex'],J['ey'],J['ez']])*fl; h1=np.array(J['hand'])*fl
    Rs=rotv(el0-sh0,u1); f0=wr0-el0; f1=R3(Rs).T@h1; Rf=rotv(f0,f1)
    q=out[m]; q=el0+rod(q-el0,Rf*we[m][:,None]); q=sh0+(sh1-sh0)*wa[m][:,None]+rod(q-sh0,Rs*wa[m][:,None]); a=wa[m]>0
    # legs: straight down
    hp0=M([s*.057-.004,.36,.018]); kn0=M([s*.09-.004,.21,.004]); an0=M([s*.124-.004,.075,-.016])
    hp1=np.array([s*J['hx'],J['hip'],0]); kn1=hp1-[0,J['kn'],0]; an1=kn1-[0,J['an'],0]
    def seg(a0,b0,a1,b1):
        ln=np.linalg.norm(b0-a0); D=(b0-a0)/ln; k_=np.linalg.norm(b1-a1)/ln; R=R3(rotv(b0-a0,b1-a1)); A=R@(np.eye(3)+(k_-1)*np.outer(D,D)); return lambda p:(p-a0)@A.T+a1
    th=seg(hp0,kn0,hp1,kn1); sn=seg(kn0,an0,kn1,an1); fo=lambda p:(p-an0)*[1,an1[1]/an0[1],1]+an1
    p=V[m]; w=wl[m][:,None]; kk=wk[m][:,None]; ff=wf[m][:,None]
    leg=th(p)*(1-kk)+(sn(p)*(1-ff)+fo(p)*ff)*kk
    out[m]=np.where(a[:,None],q,p*(1-w)+leg*w)
BV=out; print('body',BV.min(0).round(3),BV.max(0).round(3))
# ---- skull
nl,nt=46,32; lon=np.linspace(-1,1,nl+1)[:-1]; lon=np.pi*(np.sign(lon)*(.72*np.abs(lon)+.28*np.abs(lon)**2.2)); lat=np.linspace(0,np.pi,nt+1)
KD=[[0,1,0]]+[[np.sin(t)*np.sin(l),np.cos(t),np.sin(t)*np.cos(l)] for t in lat[1:-1] for l in lon]+[[0,-1,0]]; KD=np.array(KD); KV0=C0+KD*rad(KD)[:,None]
KT=[]; 
for a in range(nl): b=(a+1)%nl; KT.append((0,1+a,1+b))
for t in range(nt-2):
    for a in range(nl): b=(a+1)%nl; p,q=1+t*nl,1+(t+1)*nl; KT+=[(p+a,q+a,q+b),(p+a,q+b,p+b)]
e=len(KD)-1
for a in range(nl): b=(a+1)%nl; KT.append((e,e-nl+b,e-nl+a))
KT=np.array(KT); print('skull',KV0.min(0).round(3),KV0.max(0).round(3))
u=.5+(KV0[:,0]-C0[0])/.29; back=KD[:,2]<-.02; u=np.where(back,np.where(KD[:,0]>=0,1,0),u); v_=(KV0[:,1]-.64)/.32; KUV=np.clip(np.c_[u,v_],0,1)
def crease(Vt,Tr,deg,groups=None):
    n=np.cross(Vt[Tr[:,1]]-Vt[Tr[:,0]],Vt[Tr[:,2]]-Vt[Tr[:,0]]); un=n/(np.linalg.norm(n,axis=1)[:,None]+1e-15); inc=[[] for _ in Vt]
    for f,t in enumerate(Tr):
        for a in t: inc[a].append(f)
    key={}; src=[]; nor=[]; T2=np.zeros_like(Tr); cs=np.cos(np.radians(deg))
    for f,t in enumerate(Tr):
        for c_,a in enumerate(t):
            g=inc[a]; g=[h for h in g if un[h]@un[f]>cs]; q=n[g].sum(0); q=q/(np.linalg.norm(q)+1e-15); k=(a,groups[f] if groups is not None else 0)+tuple((q*12).round().astype(int))
            if k not in key: key[k]=len(src); src.append(a); nor.append(q)
            T2[f,c_]=key[k]
    return np.array(src),np.array(nor),T2
b64=lambda a:base64.b64encode(a.tobytes()).decode()
q16=lambda a:b64(np.round(a*16000).astype('<i2')); n8=lambda a:b64(np.round(a*127).astype('i1')); ix=lambda t:b64(t.astype('<u2'))
o=np.argsort(reg,kind='stable'); Bt=Bt[o]; reg=reg[o]; s_,n_,t_=crease(BV,Bt,48,reg)
w4=np.argsort(-W,axis=1)[:,:4]; ww=np.take_along_axis(W,w4,1); ww/=ww.sum(1)[:,None]; wb=np.round(ww*255).astype(int); wb[:,0]+=255-wb.sum(1)
D={'b':{'v':q16(BV[s_]),'n':n8(n_),'i':ix(t_),'g':np.bincount(reg,minlength=6).tolist(),'bi':b64(w4[s_].astype('u1')),'bw':b64(wb[s_].astype('u1'))}}
HV=M(Hv); s_,n_,t_=crease(HV,Ht,32); D['h']={'v':q16(HV[s_]),'n':n8(n_),'i':ix(t_)}; print('hair v',len(s_))
EV=M(Ev); s_,n_,t_=crease(EV,Et,70); D['e']={'v':q16(EV[s_]),'n':n8(n_),'i':ix(t_)}
KV=M(KV0); s_,n_,t_=crease(KV,KT,180); 
D['k']={'v':q16(KV[s_]),'n':n8(n_),'i':ix(t_),'uv':b64(np.round(KUV[s_]*65535).astype('<u2'))}
js='/* Q 版人物的身體與頭髮。造型由站主以 Tripo AI 生成，經簡化、分區並加上骨架。v 位置（1/16000）、n 法線、i 三角形、g 各區三角形數（上衣、下袖、手、褲、小腿、鞋）、bi／bw 骨架編號與權重 */\nwindow.YHERO='+json.dumps(D,separators=(',',':'))+';\n'
open('/tmp/tp/hero.js','w').write(js); print('bytes',len(js),'body v',len(D['b']['v'])//8,'eye',M([.0565,.750,0]))
