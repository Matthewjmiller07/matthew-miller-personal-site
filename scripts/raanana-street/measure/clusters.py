from pathlib import Path
CITY=Path(__file__).resolve().parents[3]/'public/raanana/street/city.json'
import json,subprocess,concurrent.futures as c,collections,time
from ptl import *
city=json.load(open(CITY))
cells=[]
kx=1/(111320*math.cos(math.radians(LAT0)));kz=1/110900
for k,v in city['chunks'].items():
    if not v.get('r') or not v.get('b'): continue
    i,j=map(int,k.split(','))
    for a in (0,1):
        for b in (0,1):
            x,z=i*200+a*100,j*200+b*100;cells.append((LON0+x*kx,LAT0-(z+100)*kz,LON0+(x+100)*kx,LAT0-z*kz))
C={};n=0;t0=time.time()
def q(b):
    for tr in range(2):
        s=subprocess.run(['curl','-sS','-m','20',f"https://graph.mapillary.com/images?fields=id,is_pano,computed_geometry,computed_compass_angle,camera_type,sequence,sfm_cluster&bbox={','.join('%.6f'%v for v in b)}&limit=40"],capture_output=True,text=True).stdout
        try:
            d=json.loads(s)
            if 'data' in d: return d['data']
        except Exception: pass
    return None
fail=0;ims={}
with c.ThreadPoolExecutor(24) as e:
    for N,r in enumerate(e.map(q,cells)):
        if N%100==0: print(N,len(C),round(time.time()-t0),flush=True)
        if r is None: fail+=1;continue
        for i in r:
            ims[i['id']]={k:i.get(k) for k in('is_pano','computed_geometry','computed_compass_angle','sequence')}
            s=i.get('sfm_cluster')
            if s and 'url' in s: C.setdefault(s['id'],[s['url'],0,i['is_pano']]);C[s['id']][1]+=1
json.dump(C,open('clusters.json','w'));json.dump(ims,open('ims.json','w'));print(len(cells),'cells fail',fail,'images',len(ims),'pano',sum(bool(i['is_pano']) for i in ims.values()),'clusters',len(C),'pano clusters',sum(bool(v[2]) for v in C.values()),round(time.time()-t0))
