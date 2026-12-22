import duckdb,re,json
from towns import load
c=duckdb.connect(); tw=load()
rows=c.execute("""select names.primary,confidence,emails,phones,websites,addresses[1].freeform,addresses[1].locality,addresses[1].postcode,addresses[1].region,taxonomy."primary",operating_status,id,(bbox.xmin),(bbox.ymin) from 'place.parquet'""").fetchall()
TR={'jewish':'Jewish','roman_catholic':'Catholic','baptist':'Baptist','anglican_or_episcopal':'Episcopal','pentecostal':'Pentecostal','methodist':'Methodist','lutheran':'Lutheran','eastern_orthodox':'Orthodox Christian','protestant':'Protestant','christian':'Christian'}
KW=[(r'synagogue|temple (beth|israel|emanu|shalom|sinai|b.nai)|chabad|cong(regation)?\.? (beth|b.?nai|brith|kesher|keneseth|or |shaar|anshe|children of israel|mikveh|rodeph|shivtei|chevra|kol|am )|jewish|hillel','Jewish'),(r'lutheran','Lutheran'),(r'method|\bumc\b','Methodist'),(r'presby','Presbyterian'),(r'moravian','Moravian'),(r'episcopal','Episcopal'),(r'baptist','Baptist'),(r'catholic','Catholic'),(r'united church of christ|\bucc\b|congregational','UCC / Congregational'),(r'pentecost|assembly of god|assemblies','Pentecostal'),(r'mennonite|brethren','Mennonite / Brethren'),(r'orthodox','Orthodox Christian'),(r'nazarene','Nazarene'),(r'reformed','Reformed')]
BAD=re.compile(r"jehovah|kingdom hall|latter.day|day ?care|preschool|pre-school|nursery|cemetery|thrift|school|academy|book ?store|ministry center rental|funeral|apartments|parking|museum|food pantry|islam|masjid|buddh|hindu|scientolog|atheis|observatory|psychic|cafe|coffee|yoga|temple university|masonic|wedding|society of friends burial|sisterhood",re.I)
out=[];seen={}
for n,cf,em,ph,web,ad,loc,pc,reg,tax,st,i,x,y in sorted(rows,key=lambda r:-(r[1] or 0)):
    if st=='permanently_closed' or not n or (cf or 0)<.7 or BAD.search(n) or not loc: continue
    t=(tax or '').replace('_place_of_worship','')
    if t in('muslim','buddhist','hindu','sikh','jehovahs_witness'): continue
    m=[z for z in tw if z['town'].lower()==loc.strip().lower() and (reg or '').upper().replace('US-','') in ('',z['state'])]
    if not m: continue
    z=m[0]; trad=next((v for k,v in KW if re.search(k,n,re.I)),TR.get(t,'Christian'))
    if t=='jewish' and not re.search('messianic|church|christ',n,re.I): trad='Jewish'
    if re.search('messianic|yeshua',n,re.I): trad='Christian'
    if t=='place_of_worship' and trad=='Christian' and not re.search('church|chapel|cathedral|minist|parish|fellowship',n,re.I): continue
    w=(web or [None])[0]; p=(ph or [None])[0]; e=(em or [None])[0]
    host=re.sub(r'^https?://(www\.)?','',w or '').rstrip('/').lower()
    keys=[k for k in (z['slug']+re.sub(r'[^a-z]','',n.lower()), p, host if host and not re.match('facebook|instagram|jw.org|lds.org|google|sites',host) and '/' not in host else None) if k]
    if any(k in seen for k in keys): continue
    for k in keys: seen[k]=1
    if e and re.search(r'wix|sentry|example|godaddy|domain|@2x|jpg|png',e): e=None
    out.append(dict(town_slug=z['slug'],name=n.strip()[:200],tradition=trad,address=ad,city=z['town'],state=z['state'],postcode=pc,phone=p,email=e and e.lower(),website=w,confidence=round(cf,2),source='Overture Maps 2026-12-16',source_id=i))
json.dump(out,open('leads.json','w'))
import collections
print(len(out),'email',sum(bool(o['email']) for o in out)); print(collections.Counter(o['tradition'] for o in out)); 
cc=collections.defaultdict(lambda:[0,0,0])
for o in out: cc[o['town_slug']][0]+=1; cc[o['town_slug']][1]+=o['tradition']=='Jewish'; cc[o['town_slug']][2]+=bool(o['email'])
print(dict(cc)); print([o['name']+'/'+o['town_slug'] for o in out if o['tradition']=='Jewish'])
