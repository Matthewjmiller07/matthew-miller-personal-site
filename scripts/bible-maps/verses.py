import json,re,os,urllib.request,urllib.parse,concurrent.futures as cf,glob,unicodedata
from towns import load
R='/home/user/matthew-miller-personal-site/public/data/tanakh-verses-'
HB="Genesis Exodus Leviticus Numbers Deuteronomy Joshua Judges Ruth|1 Samuel|2 Samuel|1 Kings|2 Kings|1 Chronicles|2 Chronicles"
KJ=[b['name'] for b in json.load(open(glob.glob('kjv/x_bible*/package/dist/content/books.json')[0]))]
heb={}
for f in ['torah','neviim','ketuvim']:
    for v in json.load(open(R+f+'.json'))['verses']: heb[(v[0],v[1],v[2])]=v[3]
def strip(s):
    s=re.sub('[\u034f\u200d\u200c\u2060]','',s).replace('־',' '); s=re.sub(r'[\u0591-\u05C7]','',s); s=re.sub(r'\{.\}|\[[^\]]*\]|[^א-ת ]',' ',s); return re.sub(' +',' ',s).strip()
kdir=glob.glob('kjv/x_bible*/package/dist/resources')[0]
ids=sorted(int(x) for x in os.listdir(kdir) if x.isdigit()); print('kjv ids',ids[0],ids[-1],len(KJ))
off=ids[0]
KJ=['Song of Songs' if b in('Song of Solomon','Song of Songs') else b for b in KJ]
def kjv(b,c,v):
    a=json.load(open(f'{kdir}/{KJ.index(b)+off}/{c}.json')); 
    return re.sub(' +',' ',re.sub(r'<[^>]+>','',re.sub(r'<RF>.*?<Rf>','',a[v-1]))).strip() if v<=len(a) else None
STEM={'Bethlehem':'לח[םמ]','Salem':'שלם','Zion':'ציון','Hebron':'חברו[ןנ]','Jericho':'ירי?ח','Damascus':'דו?ר?מ?שק','Shiloh':'שי?ל[הונ]','Bethel':'בית אל','Goshen':'גשן'}
EX={'Philadelphia':[('Revelation',3,7,8),('Revelation',3,10,13)],'Smyrna':[('Revelation',2,8,8),('Revelation',2,10,11)],'Emmaus':[('Luke',24,13,35)],'Berea':[('Acts',17,10,15)],'Athens':[('Acts',17,16,34)],'Corinth':[('Acts',18,1,18)],'Salem':[('Genesis',14,18,20),('Psalms',76,1,12),('Psalms',122,1,9)],'Rome':[('Romans',1,7,17)],'Goshen':[('Genesis',47,1,6)],'Nazareth':[('Luke',1,26,38)]}
HE={'Bethlehem':'בית לחם','Nazareth':'נצרת','Salem':'שלם','Zion':'ציון','Hebron':'חברון','Jericho':'יריחו','Damascus':'דמשק','Athens':'אתונה','Corinth':'קורינתוס','Antioch':'אנטיוכיה','Philadelphia':'פילדלפיה','Smyrna':'סמירנה','Rome':'רומא','Berea':'בראה','Emmaus':'אמאוס','Shiloh':'שילה','Bethel':'בית אל','Goshen':'גשן'}
def jps(b,c):
    u='https://www.sefaria.org/api/v3/texts/'+urllib.parse.quote(f"{re.sub('^1 ','I ',re.sub('^2 ','II ',b))} {c}")+'?version='+urllib.parse.quote('english|The Holy Scriptures: A New Translation (JPS 1917)')
    import time
    for a in range(4):
        try: return _j(u)
        except Exception: time.sleep(1.5*(a+1))
    raise RuntimeError('jps')
def _j(u):
    r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'bible-maps/1.0'}),timeout=25))
    vs=[v for v in r.get('versions',[]) if '1917' in v['versionTitle']]
    if not vs: return None
    return [re.sub(r'<sup.*?</sup>|<i class="footnote">.*?</i>|<[^>]+>','',t).strip() for t in vs[0]['text']]
if __name__=='__main__':
    tw=load(); out={}; need=set()
    for x in tw:
        refs=[tuple(r) for r in x['refs']]
        if x['place']=='Goshen': refs=[r for r in refs if r[0]!='Joshua']
        L=[]
        for b,c,v in refs: L.append((b,c,v,1))
        for b,c,a,z in EX.get(x['place'],[]):
            L+=[(b,c,v,0) for v in range(a,z+1) if (b,c,v) not in refs]
        L.sort(key=lambda r:(KJ.index(r[0]),r[1],r[2]))
        E=[]
        for b,c,v,main in L:
            i=KJ.index(b); nt=i>=39; e=dict(b=b,c=c,v=v,m=main,nt=nt,k=kjv(b,c,v))
            if not nt:
                hk=(i,c,v)
                if main and x['place'] in STEM:
                    cand=[hk,(i,c,v+1),(i,c,v-1),(i,c+1,v),(i,c-1,v),(i,c,v+2)]+([(i,c,v-15)] if (b,c)==('1 Chronicles',6) else [])+([(i,c,v+4)] if (b,c)==('Zechariah',2) else [])+([(i,c,v-4)] if (b,c)==('Exodus',8) else [])
                    hit=next((h for h in cand if h in heb and re.search(STEM[x['place']],strip(heb[h]))),None)
                    if hit is None: print('no heb name',x['place'],b,c,v)
                    elif hit!=hk: 
                        if 0: print('shift',b,c,v,hit)
                        hk=hit
                elif b=='Psalms' and c==76: hk=(i,c,v+1)
                e['h']=strip(heb.get(hk,'')); e['hc'],e['hv']=hk[1],hk[2]; need.add((b,hk[1]))
            E.append(e)
        out[x['place']]=E
    J={}
    with cf.ThreadPoolExecutor(8) as p:
        fu={p.submit(jps,*n):n for n in need}
        for f in cf.as_completed(fu):
            try: J[fu[f]]=f.result()
            except Exception as ex: print('jps fail',fu[f],ex)
    O='/home/user/matthew-miller-personal-site/public/bible-maps/verses'; os.makedirs(O,exist_ok=True)
    for pl,E in out.items():
        for e in E:
            if not e['nt']:
                t=J.get((e['b'],e['hc'])); e['j']=t[e['hv']-1] if t and e['hv']<=len(t) else None
        ALT={'Zion':'Zion|Sion','Bethel':'Beth-?el','Bethlehem':'Beth-?lehem','Shiloh':'Shilo','Antioch':'Antioch','Rome':'Rome|Roman'}
        keep=[]
        for e in E:
            if e['m'] and not re.search(ALT.get(pl,pl),(e['k'] or '')+' '+(e.get('j') or ''),re.I) and not (pl in STEM and re.search(STEM[pl],e.get('h',''))): print('drop',pl,e['b'],e['c'],e['v'])
            else: keep.append(e)
        E=keep
        json.dump(dict(place=pl,he=HE[pl],v=E),open(f'{O}/{pl.lower()}.json','w'),ensure_ascii=False,separators=(',',':'))
        print(pl,len(E),sum(e['m'] for e in E),'nt',sum(e['nt'] for e in E),'missing',sum(1 for e in E if not e['k'] or (not e['nt'] and (not e['j'] or not e['h']))),os.path.getsize(f'{O}/{pl.lower()}.json')//1024,'KB')
    json.dump([dict(slug=x['slug'],town=x['town'],state=x['state'],place=x['place'],pop=x['pop']) for x in tw],open('towns.json','w'))
