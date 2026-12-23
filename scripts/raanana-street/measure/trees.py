from pathlib import Path
CITY=Path(__file__).resolve().parents[3]/'public/raanana/street/city.json'
import json,math,numpy as np,cv2,sys
from scipy import ndimage as nd
city=json.load(open(CITY))
d=np.load('sat.npz');ax,ay=d['ax'],d['ay'];M=cv2.imread('mosaic.png').astype(np.float32);H,W=M.shape[:2]
to=lambda x,z:(ax[0]*x+ax[1]*z+ax[2],ay[0]*x+ay[1]*z+ay[2]);S=math.hypot(ax[0],ay[0]);inv=np.linalg.inv(np.array([[ax[0],ax[1]],[ay[0],ay[1]]]))
B,G,R=M[...,0],M[...,1],M[...,2];L=(R+G+B)/3
have=L>0
red=(R-B>42)&(R>G*1.13)&(R>95)
def poly(r): return np.array([to(r[i]/10,r[i+1]/10) for i in range(0,len(r),2)])
bm=np.zeros((H,W),np.uint8);rm=np.zeros((H,W),np.uint8);roofs={}
for k,c in city['chunks'].items():
    for n,b in enumerate(c.get('b',[])):
        q=poly(b['p'][0]);cv2.fillPoly(bm,[np.round(q*16).astype(np.int32)],1,shift=4)
        a=np.floor(q.min(0)).astype(int)-1;e=np.ceil(q.max(0)).astype(int)+2
        if (a<0).any() or e[0]>=W or e[1]>=H: continue
        m=np.zeros((e[1]-a[1],e[0]-a[0]),np.uint8);cv2.fillPoly(m,[np.round((q-a)*16).astype(np.int32)],1,shift=4);m=m>0
        w=(slice(a[1],e[1]),slice(a[0],e[0]));mm=m&have[w]
        if mm.sum()<8: continue
        green=((G[w]>R[w]*1.02)&(L[w]<85))[mm].mean();t=red[w][mm].mean();col=[float(np.median(v[w][mm&red[w]])) if t>.15 else float(np.median(v[w][mm])) for v in(R,G,B)]
        roofs[f"{round(np.mean(b['p'][0][::2]))},{round(np.mean(b['p'][0][1::2]))}"]=[round(float(t),2),round(float(green),2),*map(round,col)]
    for p in c.get('a',[]):
        cv2.fillPoly(rm,[np.round(poly(p[0])*16).astype(np.int32)],1,shift=4)
for k,c in city['chunks'].items():
    for i in c.get('i',[]): cv2.fillPoly(rm,[np.round(poly(i[1][0])*16).astype(np.int32)],0,shift=4)
rough=cv2.GaussianBlur((L-cv2.GaussianBlur(L,(0,0),2.2))**2,(0,0),2.5)**.5
veg=have&(G>R*1.0)&(G>B*1.02)&(L<92)&((rough>5.5)|(L<42))
bd=cv2.erode(bm,np.ones((3,3),np.uint8));veg&=bd==0
veg=nd.binary_opening(nd.binary_closing(veg,iterations=1),iterations=1)
near=nd.distance_transform_edt(np.array([k for k in [0]]*1) if 0 else ~(rm>0))/S   # metres to asphalt
trees=[];dt=cv2.distanceTransform(veg.astype(np.uint8),cv2.DIST_L2,5)
# greedy packing: biggest circle first, tile by tile via sorted local maxima, three passes
v=veg.copy()
for ps,(lo,hi) in enumerate([(3.0,9),(2.0,3.4),(1.2,2.3)]):
    dt=cv2.distanceTransform(v.astype(np.uint8),cv2.DIST_L2,5);pk=(dt==cv2.dilate(dt,np.ones((5,5))))&(dt>lo*S*.8)
    ys,xs=np.nonzero(pk);o=np.argsort(-dt[ys,xs]);taken=np.zeros((H,W),bool)
    for i in o:
        y,x=ys[i],xs[i]
        if taken[y,x]: continue
        r=min(dt[y,x]/S,5.2);rr=int(math.ceil(r*S*1.15));y0,y1,x0,x1=max(0,y-rr),y+rr+1,max(0,x-rr),x+rr+1
        yy,xx=np.ogrid[y0:min(H,y1),x0:min(W,x1)];cm=(yy-y)**2+(xx-x)**2<=rr*rr;taken[y0:y1,x0:x1]|=cm;v[y0:y1,x0:x1]&=~cm
        u=inv@np.array([x-ax[2],y-ay[2]]);trees.append([float(u[0]),float(u[1]),float(r),float(L[max(0,y-2):y+3,max(0,x-2):x+3].mean()),float(near[y,x])])
T=np.array(trees);np.save('trees.npy',T);json.dump(roofs,open('roofs.json','w'))
t=np.array([r[0] for r in roofs.values()]);print(len(T),'trees',np.percentile(T[:,2],[10,50,90]),'roofs',len(t),'tiled',(t>.3).mean(),'have',have.mean())
