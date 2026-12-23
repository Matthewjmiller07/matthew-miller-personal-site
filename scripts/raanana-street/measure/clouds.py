import json,subprocess,zlib,os,time,concurrent.futures as c
C=json.load(open('clusters.json'));os.makedirs('cl',exist_ok=True)
def g(k):
    f=f'cl/{k}.json'
    if os.path.exists(f): return 1
    r=subprocess.run(['curl','-sS','-m','60','--retry','2',C[k][0]],capture_output=True).stdout
    try: d=zlib.decompress(r,47)
    except Exception: d=r
    try: D=json.loads(d)
    except Exception: return 0
    D=D if isinstance(D,list) else [D]
    json.dump([dict(ref=R['reference_lla'],shots=[[s['rotation'],s['translation'],s['camera']] for s in R['shots'].values()],pts=[[round(v,2) for v in p['coordinates']]+[int(v) for v in p['color']] for p in R['points'].values()]) for R in D],open(f,'w'));return 1
o=sorted(C,key=lambda k:(-bool(C[k][2]),-C[k][1]))
o=[k for k in o if C[k][2] or C[k][1]>=6][:1400]
with c.ThreadPoolExecutor(12) as e: print(sum(e.map(g,o)),'of',len(o),flush=True)
