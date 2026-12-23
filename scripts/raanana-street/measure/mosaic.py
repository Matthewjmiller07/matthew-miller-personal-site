from pathlib import Path
CITY=Path(__file__).resolve().parents[3]/'public/raanana/street/city.json'
import json,math,os,numpy as np,cv2
from ptl import proj
city=json.load(open(CITY))
Z=18;n=2**Z;fs=[tuple(map(int,f[:-4].split('_'))) for f in os.listdir('sat') if f.endswith('.jpg')]
x0=min(f[0] for f in fs);x1=max(f[0] for f in fs)+1;y0=min(f[1] for f in fs);y1=max(f[1] for f in fs)+1
M=np.zeros(((y1-y0)*256,(x1-x0)*256,3),np.uint8);bad=0
for x,y in fs:
    t=cv2.imread(f'sat/{x}_{y}.jpg')
    if t is None: bad+=1;continue
    M[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=t
# affine local metres -> mosaic pixels
def px(lat,lon): return ((lon+180)/360*n-x0)*256,((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n-y0)*256
A=[];Bx=[];By=[]
for la in np.linspace(32.165,32.205,6):
    for lo in np.linspace(34.835,34.895,6): X,Zz=proj(la,lo);u,v=px(la,lo);A.append([X,Zz,1]);Bx.append(u);By.append(v)
ax=np.linalg.lstsq(np.array(A),np.array(Bx),rcond=None)[0];ay=np.linalg.lstsq(np.array(A),np.array(By),rcond=None)[0]
to=lambda x,z:(ax[0]*x+ax[1]*z+ax[2],ay[0]*x+ay[1]*z+ay[2])
np.savez('sat.npz',ax=ax,ay=ay);cv2.imwrite('mosaic.png',M);print(M.shape,'bad',bad,'px/m',math.hypot(ax[0],ay[0]))
