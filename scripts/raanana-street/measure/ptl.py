import json,math,numpy as np
LAT0,LON0=32.1836,34.8706
MX=111320*math.cos(math.radians(LAT0))  # approx; refine with ecef
def ecef(lat,lon,h=0):
    a,e2=6378137.0,6.69437999014e-3;la,lo=np.radians(lat),np.radians(lon);n=a/np.sqrt(1-e2*np.sin(la)**2)
    return np.array([n*np.cos(la)*np.cos(lo),n*np.cos(la)*np.sin(lo),n*(1-e2)*np.sin(la)])
O=ecef(LAT0,LON0)
def proj(lat,lon):
    d=ecef(lat,lon)-O;la,lo=math.radians(LAT0),math.radians(LON0)
    return (-math.sin(lo)*d[0]+math.cos(lo)*d[1]),(math.sin(la)*math.cos(lo)*d[0]+math.sin(la)*math.sin(lo)*d[1]-math.cos(la)*d[2])
def load(i):
    """points as x,z,height above road,r,g,b plus camera positions"""
    D=json.load(open(f'c_{i}.json'));D=D if isinstance(D,list) else [D];out=[];cams=[]
    for R in D:
        x0,z0=proj(R['reference_lla']['latitude'],R['reference_lla']['longitude'])
        for k,s in R['shots'].items():
            r=np.array(s['rotation']);t=np.array(s['translation']);th=np.linalg.norm(r);k_=r/th;K=np.array([[0,-k_[2],k_[1]],[k_[2],0,-k_[0]],[-k_[1],k_[0],0]]);M=np.eye(3)+math.sin(th)*K+(1-math.cos(th))*K@K;c=-M.T@t;cams.append([x0+c[0],z0-c[1],c[2]])
        for p in R['points'].values(): c=p['coordinates'];out.append([x0+c[0],z0-c[1],c[2],*p['color']])
    return np.array(out),np.array(cams)
