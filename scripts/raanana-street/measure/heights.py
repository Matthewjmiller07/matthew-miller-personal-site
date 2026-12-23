"""Building heights and wall colours from Mapillary's sparse point clouds, registered to the map footprints."""
import json,os,math,sys,collections,numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor
from ptl import proj
src=json.load(open('in/city.json'));RES=2.0;X0,Z0,X1,Z1=-3700,-2700,3000,3000
W,H=int((X1-X0)*RES),int((Z1-Z0)*RES)
edge=np.ones((H,W),np.uint8);ids=np.zeros((H,W),np.int32);road=np.ones((H,W),np.uint8);B=[b for b in src['renderBuildings'] if b['kind']!='roof']
px=lambda p:np.round((np.array(p,float)[:,:2]-[X0,Z0])*RES).astype(np.int32)
for n,b in enumerate(B): cv2.polylines(edge,[px(b['points'])],True,0,1)
lab=np.zeros((H,W),np.int32)
for n,b in enumerate(B): cv2.fillPoly(lab,[px(b['points'])],n+1)
for r in src['roads']:
    if r['kind'] not in('footway','path','steps','cycleway','pedestrian'): cv2.polylines(road,[px(r['points'])],False,0,1)
De=cv2.distanceTransform(edge,cv2.DIST_L2,5)/RES;Dr=cv2.distanceTransform(road,cv2.DIST_L2,5)/RES
from scipy import ndimage as nd
dl,(iy,ix)=nd.distance_transform_edt(lab==0,return_indices=True);near=lab[iy,ix];dl/=RES
def rot(r):
    t=np.linalg.norm(r);
    if t<1e-9: return np.eye(3)
    k=np.array(r)/t;K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]);return np.eye(3)+math.sin(t)*K+(1-math.cos(t))*K@K
def samp(A,x,z,fill):
    i=((x-X0)*RES).astype(int);j=((z-Z0)*RES).astype(int);ok=(i>=0)&(i<W)&(j>=0)&(j<H);o=np.full(len(x),fill,dtype=float);o[ok]=A[j[ok],i[ok]];return o
def one(f):
    out=[]
    try: D=json.load(open('cl/'+f))
    except Exception: return out
    for R in D:
        if len(R['pts'])<400 or len(R['shots'])<3: continue
        x0,z0=proj(R['ref']['latitude'],R['ref']['longitude']);P=np.array(R['pts'],float);P[:,0]+=x0;P[:,1]=z0-P[:,1]
        C=np.array([-rot(s[0]).T@np.array(s[1]) for s in R['shots']]);C[:,0]+=x0;C[:,1]=z0-C[:,1]
        dd=np.full(len(P),1e9);cz=np.zeros(len(P))
        for c in C[:: max(1,len(C)//120)]: q=np.hypot(P[:,0]-c[0],P[:,1]-c[1]);m=q<dd;dd[m]=q[m];cz[m]=c[2]
        P[:,2]-=cz-1.9;P=P[(dd<45)&(P[:,2]>-1)&(P[:,2]<45)]
        if len(P)<300: continue
        green=(P[:,4]>P[:,3]*1.03)&(P[:,4]>P[:,5]);lum=P[:,3:6].mean(1);w=(P[:,2]>1.5)&~green&(lum>70)
        if w.sum()<80: continue
        Q=P[w];Q=Q[np.random.default_rng(1).permutation(len(Q))[:4000]];best=(-1,0,0);base=0
        for step,rng_,(cx,cy) in ((1.5,9,(0,0)),(.5,1.5,None or (0,0))):
            if step==.5: cx,cy=best[1],best[2]
            for dx in np.arange(cx-rng_,cx+rng_+.01,step):
                for dz in np.arange(cy-rng_,cy+rng_+.01,step):
                    s=np.exp(-(samp(De,Q[:,0]+dx,Q[:,1]+dz,30)/.9)**2).mean()-.012*np.minimum(samp(Dr,C[:,0]+dx,C[:,1]+dz,20),10).mean()-.0006*math.hypot(dx,dz)
                    if s>best[0]: best=(s,dx,dz)
        P[:,0]+=best[1];P[:,1]+=best[2];n=samp(near,P[:,0],P[:,1],0).astype(int);d=samp(dl,P[:,0],P[:,1],99);e=samp(De,P[:,0],P[:,1],99);k=(n>0)&(d<1.6)&(e<2.2)&(P[:,2]>1)&~(((P[:,4]>P[:,3]*1.03)&(P[:,4]>P[:,5]))|(P[:,3:6].mean(1)<45))
        for b in np.unique(n[k]):
            q=P[k&(n==b)]
            if len(q)<18: continue
            br=q[q[:,3:6].mean(1)>115];out.append((int(b)-1,len(q),float(np.percentile(q[:,2],97)),br[:,3:6].mean(0).tolist() if len(br)>12 else None,round(best[0],3)))
    return out
if __name__=='__main__':
    fs=sorted(os.listdir('cl'));r=collections.defaultdict(list)
    with ProcessPoolExecutor(4) as ex:
        for o in ex.map(one,fs,chunksize=8):
            for b,*v in o: r[b].append(v)
    res={}
    for b,v in r.items():
        n=np.array([q[0] for q in v],float);h=np.array([q[1] for q in v]);o=np.argsort(h);cw=np.cumsum(n[o]);hh=float(h[o][np.searchsorted(cw,cw[-1]*.6)])
        cs=[(q[2],q[0]) for q in v if q[2]];wall=np.average([c for c,_ in cs],axis=0,weights=[w for _,w in cs]).tolist() if cs else None
        res[str(B[b]['id'])]=dict(h=round(hh,1),n=int(n.sum()),k=len(v),wall=wall)
    json.dump(res,open('heights.json','w'));print(len(fs),'clusters',len(res),'buildings')
    # check against heights that are mapped
    a=[(res[str(b['id'])]['h'],b['height'],res[str(b['id'])]['n']) for b in B if b['heightSource']!='estimated' and str(b['id']) in res]
    a=np.array(a);print('vs mapped',len(a),'median err',np.median(a[:,0]-a[:,1]) if len(a) else None,'MAE',np.abs(a[:,0]-a[:,1]).mean() if len(a) else None);print(a[:25].tolist())
