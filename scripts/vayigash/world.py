"""Run at repo root with Python, NumPy, Shapely 2, Pillow (JPEG2000) and curl.
GMT tiles are signed 16-bit at 0.5 m per count. Pillow biases them by 32768.
Natural Earth admin-0 boundaries are modern comparison units only.
"""
import json
import subprocess
from pathlib import Path
import numpy as np
import shapely
from shapely.geometry import shape
from PIL import Image

cache=Path('tiles/world')
cache.mkdir(parents=True,exist_ok=True)
out=Path('public/vayigash')
gmt='https://oceania.generic-mapping-tools.org/server/earth/earth_relief/earth_relief_02m_p/'
ne='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'

def fetch(base,name):
    p=cache/name
    if not p.exists():
        tmp=p.with_suffix('.download')
        subprocess.run(['curl','-fsSL','--retry','3',base+name,'-o',tmp],check=True)
        tmp.replace(p)
    return p

def load(y,x):
    im=Image.open(fetch(gmt,y+x+'.earth_relief_02m_p.jp2'))
    assert im.size==(1800,1800)
    return np.asarray(im).astype('int16') ^ np.int16(-32768)

z=np.block([[load(y,x) for x in ['W180','W120','W060','E000','E060','E120']]
            for y in ['N30','S30','S90']])
assert 1400<z[1860,7950]<24000
lat=90-(np.arange(5400)+.5)/30
lon=-180+(np.arange(10800)+.5)/30
rows=[]
features=json.loads(fetch(ne,'ne_50m_admin_0_countries.geojson').read_text())['features']
for f in features:
    p=f['properties']
    if p['ADM0_A3']=='ATA': continue
    parts=[]
    for poly in shapely.get_parts(shape(f['geometry'])):
        west,south,east,north=poly.bounds
        ix=np.flatnonzero((lon>=west)&(lon<=east))
        iy=np.flatnonzero((lat>=south)&(lat<=north))
        if not ix.size or not iy.size: continue
        j,i=np.nonzero(shapely.contains_xy(poly,lon[ix],lat[iy,None]))
        if i.size: parts.append((iy[j],ix[i]))
    if not parts: continue
    y,x=map(np.concatenate,zip(*parts))
    if len(x)<500: continue
    h=z[y,x]*.5
    w=np.cos(np.radians(lat[y]))
    order=h.argsort()
    cdf=np.cumsum(w[order])
    quantiles=h[order[np.searchsorted(cdf,cdf[-1]*np.array([.5,.9]))]]
    rows.append([p['ADM0_A3'],p['ADMIN'],int(round(np.average(h,weights=w))),*quantiles.round().astype(int).tolist(),len(h)])
rows.sort(key=lambda r:r[1])
(out/'world.json').write_text(json.dumps(rows,ensure_ascii=False))
print(len(rows),[r for r in rows if r[0] in ['ISR','LBN','JOR','EGY','SYR','NPL','BTN','PSX']])
for i in [2,3,4]:
    a=sorted(rows,key=lambda r:-r[i])
    print(a[:3],next(j+1 for j,r in enumerate(a) if r[0]=='ISR'))
# Shaded hypsometric texture for the orthographic globe.
h=z.reshape(1350,4,2700,4).mean(axis=(1,3))*.5
palette=[[5,13,30],[8,32,57],[11,68,96],[57,157,144],[46,119,105],[148,153,94],[191,136,77],[230,211,172],[252,252,255]]
rgb=np.stack([np.interp(h,[-6000,-1500,-1,0,250,750,1500,3000,4900],c)
              for c in np.array(palette).T],axis=-1)
dy,dx=np.gradient(h)
shade=1+np.clip((dy+dx)/1200,-.38,.32)*np.where(h<0,.25,1)
Image.fromarray(np.clip(rgb*shade[:,:,None],0,255).astype('uint8')).save(out/'earth.webp',quality=88)
