"""Run from repo root with numpy, scipy and Pillow, then blender -b -t 8 -P scripts/vayigash/render.py."""
from pathlib import Path
import json, math, urllib.request
from PIL import Image
import numpy as np
from scipy.ndimage import map_coordinates, label

cache = Path('tiles')
cache.mkdir(exist_ok=True)
def tile(x,y):
    path = cache / f'{x}_{y}.png'
    if not path.exists():
        urllib.request.urlretrieve(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/9/{x}/{y}.png',path)
    return np.asarray(Image.open(path).convert('RGB'),float) @ [256,1,1/256] - 32768

dem=np.block([[tile(x,y) for x in range(299,308)] for y in range(205,213)])
def sample(lon,lat):
    x=((lon+180)/360*512-299)*256-.5
    y=((1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)*256-205)*256-.5
    return map_coordinates(dem,[y,x],order=1)

lon,lat=np.meshgrid(np.linspace(30.8,36.2,901),np.linspace(29.8,32.65,529))
h=sample(lon,lat)
sea=label(h<0.1)[0]
water=sea==sea[-1,0]
dead=(h< -395)&(lat>30.93)&(lon>35)
water |= dead
h[water]=0
h[dead]=-400
print(h.min(),h.max(),water.mean())
# Offset the connected coastline from the land palette.
palette=np.array([[.76,.47,.29],[.89,.67,.43],[.96,.82,.56],[.79,.68,.39],[.49,.53,.29],[.28,.40,.26],[.82,.79,.62]])
rgb=np.stack([np.interp(h,[-400,-80,0,280,570,900,1600],c) for c in palette.T],axis=-1)
rgb[water]=[.17,.54,.61]
depth=np.clip(-sample(lon,lat)/800,0,1)
rgb[water & ~dead]-=depth[water & ~dead,None]*[.12,.24,.19]
# Nile delta lowlands
low=(np.clip((32.55-lon)*2,0,1)*np.clip((60-h)/60,0,1)*(~water))[:,:,None]
rgb=rgb*(1-.55*low)+np.array([.54,.62,.33])*.55*low
np.savetxt(cache/'mesh.txt',np.c_[h.ravel(),rgb.reshape(-1,3)],fmt='%.4f')
places={'Cairo':(31.236,30.044),'Hebron':(35.10,31.53),'Jericho':(35.45,31.86),'Temple Mount':(35.235,31.778),'Amman':(35.93,31.95),'Beersheba':(34.79,31.25)}
profiles=[]
for a,b in [('Cairo','Hebron'),('Jericho','Temple Mount'),('Hebron','Temple Mount'),('Amman','Jericho')]:
    x,y=np.linspace(places[a],places[b],301).T
    z=sample(x,y)
    d=math.hypot(np.ptp(x)*111.2*math.cos(math.radians(y.mean())),np.ptp(y)*111.2)
    print(a,b,d,z[0],z[-1],z.min(),z.max())
    profiles.append(dict(a=a,b=b,km=round(d),heights=z.round().astype(int).tolist()))
Path('public/vayigash/profiles.json').write_text(json.dumps(dict(places=places,profiles=profiles)))
