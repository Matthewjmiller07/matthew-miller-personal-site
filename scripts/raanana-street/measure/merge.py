import json,math,os,numpy as np,cv2
src=json.load(open('in/city.json'));d=np.load('sat.npz');ax,ay=d['ax'],d['ay'];M=cv2.imread('mosaic.png').astype(np.float32);H,W=M.shape[:2]
B,G,R=M[...,0],M[...,1],M[...,2];red=(R-B>42)&(R>G*1.13)&(R>95);have=M.sum(2)>0
hs=json.load(open('heights.json')) if os.path.exists('heights.json') else {}
lin=lambda c:((c/255+.055)/1.055)**2.4 if c>10 else c/3300
out={}
for b in src['renderBuildings']:
    q=np.array([(ax[0]*p[0]+ax[1]*p[1]+ax[2],ay[0]*p[0]+ay[1]*p[1]+ay[2]) for p in b['points']]);a=np.floor(q.min(0)).astype(int)-1;e=np.ceil(q.max(0)).astype(int)+2;o={}
    if (a>=0).all() and e[0]<W and e[1]<H:
        m=np.zeros((e[1]-a[1],e[0]-a[0]),np.uint8);cv2.fillPoly(m,[np.round((q-a)*16).astype(np.int32)],1,shift=4);w=(slice(a[1],e[1]),slice(a[0],e[0]));m=(m>0)&have[w]
        if m.sum()>8: t=float(red[w][m].mean());mm=m&red[w] if t>.15 else m;o=dict(tile=round(t,2),rgb=[int(np.median(v[w][mm])) for v in(R,G,B)])
    h=hs.get(str(b['id']))
    if h:
        if h['n']>=45 and (h['k']>1 or h['n']>90): o['h']=h['h']
        if h['wall'] and h['n']>=60:
            c=np.array(h['wall']);c=c/c.max();c=.55*c+.45*np.array([1,.965,.9]);v=min(1,.86+.14*(np.mean(h['wall'])-120)/70);c=c*v;o['wall']=[max(40,min(106,round(100*lin(x*255)))) for x in c]
    out[str(b['id'])]=o
T=np.load('trees.npy');T=T[(T[:,2]>=1.9)|((T[:,4]<4)&(T[:,2]>=1.5))]
json.dump(dict(b=out,t=[[round(float(v),1) for v in r[:4]] for r in T]),open('measured.json','w'));print(len(out),len(T),sum('h' in o for o in out.values()),sum('wall' in o for o in out.values()))
