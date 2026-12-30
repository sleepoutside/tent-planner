import json,struct,numpy as np
from PIL import Image
b=open("/mnt/user-data/uploads/cfee3f51-___3D___.glb",'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]
def acc(i,t,c):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); return np.frombuffer(B,t,a['count']*c,o).reshape(-1,c)
P=acc(0,'<f4',3).astype(float); T=acc(2,'<u4',1).reshape(-1,3); np.savez('/tmp/glb/m.npz',P=P,T=T)
def view(az,S=700):
    c,s=np.cos(az),np.sin(az); Q=np.c_[P[:,0]*c+P[:,2]*s,P[:,1],-P[:,0]*s+P[:,2]*c]
    A,Bq,C=Q[T[:,0]],Q[T[:,1]],Q[T[:,2]]; N=np.cross(Bq-A,C-A); N/=np.linalg.norm(N,axis=1)[:,None]+1e-12
    z=np.full((S,S),-9.); im=np.full((S,S),1.); 
    for w in ((1/3,1/3,1/3),(.7,.15,.15),(.15,.7,.15),(.15,.15,.7),(1,0,0),(0,1,0),(0,0,1)):
        G=A*w[0]+Bq*w[1]+C*w[2]; u=((G[:,0]+.55)/1.1*S).astype(int); v=((1.05-G[:,1])/1.1*S).astype(int); k=(u>=0)&(u<S)&(v>=0)&(v<S)
        o=np.argsort(G[k,2]); uu,vv,zz=u[k][o],v[k][o],G[k,2][o]; sh=(.35+.65*np.clip(N[k][o]@np.array([.4,.5,.77]),0,1))
        t=np.full((S,S),-9.); ti=np.zeros((S,S)); t[vv,uu]=zz; ti[vv,uu]=sh; m=t>z; z[m]=t[m]; im[m]=ti[m]
    return Image.fromarray((im*255).astype('uint8'))
o=Image.new('L',(2100,700))
for i,a in enumerate((0,np.pi/2,np.pi)): o.paste(view(a),(i*700,0))
o.save('/tmp/glb/v.png')
