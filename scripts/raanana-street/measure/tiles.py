from pathlib import Path
CITY=Path(__file__).resolve().parents[3]/'public/raanana/street/city.json'
import math,os,subprocess,json,concurrent.futures as c
P=json.load(open(CITY))
lat0,lon0=32.1836,34.8706;Z=18;n=2**Z
def tl(x,z):
    lat,lon=lat0-z/110900,lon0+x/(111320*math.cos(math.radians(lat0)));return (lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
T=set()
for k,v in P['chunks'].items():
    if not v.get('b'): continue
    i,j=map(int,k.split(','))
    a=tl(i*200,j*200);b=tl(i*200+200,j*200+200)
    for x in range(int(a[0]),int(b[0])+1):
        for y in range(int(a[1]),int(b[1])+1): T.add((x,y))
os.makedirs('sat',exist_ok=True)
def g(t):
    f=f'sat/{t[0]}_{t[1]}.jpg'
    if not os.path.exists(f): subprocess.run(['curl','-sS','-m','25','--retry','2','-o',f,f'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{Z}/{t[1]}/{t[0]}'])
print(len(T),flush=True)
with c.ThreadPoolExecutor(10) as e: list(e.map(g,T))
print('done',len(os.listdir('sat')))
