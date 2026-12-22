import sys,time
from q import *; from towns import *
kind=sys.argv[1]; c=con(); t=time.time()
th,ty={'segment':('transportation','segment'),'water':('base','water'),'place':('places','place')}[kind]
F=files(th,ty); print(kind,len(F),'files',flush=True)
if kind=='schema': pass
tw=load(); rows=[]
for x in tw:
    if kind=='place': rows.append((x['slug'],)+box(x['t'],6500))
    else: rows+= [('t:'+x['slug'],)+box(x['t'],3300),('b:'+x['place'],)+box(x['b'],3300)]
rows=list(dict((r[0],r) for r in rows).values())
c.execute("create table bx(k varchar,x0 double,y0 double,x1 double,y1 double)"); c.executemany("insert into bx values(?,?,?,?,?)",rows)
w=" or ".join(f"(bbox.xmin<={r[3]} and bbox.xmax>={r[1]} and bbox.ymin<={r[4]} and bbox.ymax>={r[2]})" for r in rows)
sel={'segment':"class, names.primary nm, geometry",'water':"subtype, class, names.primary nm, geometry",'place':"* exclude(geometry)"}[kind]
extra=" and subtype='road'" if kind=='segment' else (" and (list_contains(taxonomy.hierarchy,'place_of_worship') or names.primary ilike '%synagogue%' or names.primary ilike '%congregation %')" if kind=='place' else "")
c.execute(f"create table r as select {sel}{', bbox' if kind!='place' else ''} from read_parquet({F!r}) where ({w}){extra}")
c.execute(f"copy r to '{kind}.parquet'"); print(kind,c.execute("select count(*) from r").fetchone(),round(time.time()-t),'s')
