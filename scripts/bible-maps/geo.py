import duckdb,json,math,os
from shapely import wkb
from shapely.geometry import Point,LineString,MultiLineString,Polygon
from shapely.ops import linemerge,unary_union,transform
from towns import load,box
FIX={'Goshen':[30.7290,31.7960]}  # Goshen of Genesis: the eastern Delta, near Faqus (not Goshen in Judah)
OUT='/home/user/matthew-miller-personal-site/public/bible-maps/maps'; os.makedirs(OUT,exist_ok=True)
c=duckdb.connect(); tw=load(); R=2200
jobs={}
for x in tw:
    jobs[x['slug']]=x['t']; jobs['biblical-'+x['place'].lower()]=FIX.get(x['place'],x['b'])
C1={'motorway','trunk','primary'};C2={'secondary','tertiary'};C3={'residential','unclassified','living_street','pedestrian'};C4={'service','track','unknown'};C5={'path','footway','steps'}
for k,cen in jobs.items():
    b=box(cen,R*1.1); la,lo=cen; kx=111320*math.cos(math.radians(la)); f=lambda x,y,z=None:((x-lo)*kx,-(y-la)*111320)
    w=f"bbox.xmin<={b[2]} and bbox.xmax>={b[0]} and bbox.ymin<={b[3]} and bbox.ymax>={b[1]}"
    disc=Point(0,0).buffer(R,64)
    by={1:[],2:[],3:[],4:[],5:[]}
    for cl,g in c.execute(f"select class,st_aswkb(geometry) from 'segment.parquet' where {w}").fetchall():
        n=1 if cl in C1 else 2 if cl in C2 else 3 if cl in C3 else 4 if cl in C4 else 5 if cl in C5 else 0
        if n: 
            g=transform(f,wkb.loads(bytes(g))).intersection(disc)
            for q in getattr(g,'geoms',[g]):
                if q.geom_type=='LineString' and not q.is_empty: by[n].append(q)
    L=lambda n:sum(q.length for q in by[n])/1000
    use=[1,2,3]; tot=L(1)+L(2)+L(3)
    if tot<75: use.append(4); tot+=L(4)
    if tot<75: use.append(5); tot+=L(5)
    roads=[]
    for n in use:
        if not by[n]: continue
        m=linemerge(MultiLineString(by[n])) if len(by[n])>1 else by[n][0]
        for q in sorted(getattr(m,'geoms',[m]),key=lambda q:-q.length):
            q=q.simplify(2.5)
            if q.length>=(25 if n<4 else 60): roads.append([min(n,4),[round(v) for p in q.coords for v in p]])
    polys=[];rivers=[]
    for st,cl,g in c.execute(f"select subtype,class,st_aswkb(geometry) from 'water.parquet' where {w} and subtype not in ('human_made','spring') and class not in ('ditch','drain','basin','wastewater','cape','bay','shoal')").fetchall():
        g=transform(f,wkb.loads(bytes(g)))
        if g.geom_type in('Polygon','MultiPolygon'): polys.append(g.buffer(0).intersection(disc))
        elif 'Line' in g.geom_type: rivers.append(g.intersection(disc))
    P=unary_union(polys) if polys else Polygon()
    ws=[]
    for q in getattr(P,'geoms',[P]):
        if q.geom_type=='Polygon' and q.area>2500:
            q=q.simplify(4); ws.append([[round(v) for p in r.coords for v in p] for r in [q.exterior,*q.interiors]])
    rv=[]
    for g in rivers:
        g=g.difference(P)
        for q in getattr(g,'geoms',[g]):
            if q.geom_type=='LineString' and not q.is_empty and q.length>80: rv.append(q)
    if rv:
        m=linemerge(MultiLineString(rv)) if len(rv)>1 else rv[0]; rv=[[round(v) for p in q.simplify(4).coords for v in p] for q in getattr(m,'geoms',[m])]
    json.dump(dict(r=R,c=cen,roads=roads,water=ws,rivers=rv),open(f'{OUT}/{k}.json','w'),separators=(',',':'))
    print(k,use,round(tot),'km',len(roads),'water',len(ws),round(P.area/disc.area*100),'% rivers',len(rv),os.path.getsize(f'{OUT}/{k}.json')//1024,'KB')
