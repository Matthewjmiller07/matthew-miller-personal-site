# slug, town, state, place name in world.json
T=[("bethlehem-pa","PA","Bethlehem","Bethlehem"),("nazareth-pa","PA","Nazareth","Nazareth"),("salem-ma","MA","Salem","Salem"),("zion-il","IL","Zion","Zion"),
("hebron-ct","CT","Hebron","Hebron"),("jericho-ny","NY","Jericho","Jericho"),("damascus-md","MD","Damascus","Damascus"),("athens-ga","GA","Athens","Athens"),
("corinth-ms","MS","Corinth","Corinth"),("antioch-ca","CA","Antioch","Antioch"),("philadelphia-pa","PA","Philadelphia","Philadelphia"),("smyrna-ga","GA","Smyrna","Smyrna"),
("rome-ny","NY","Rome","Rome"),("berea-ky","KY","Berea","Berea"),("emmaus-pa","PA","Emmaus","Emmaus"),("shiloh-il","IL","Shiloh","Shiloh"),("bethel-ct","CT","Bethel","Bethel"),("goshen-in","IN","Goshen","Goshen")]
import json,math
d=json.load(open('/home/user/matthew-miller-personal-site/public/megamap/world.json'))
def load():
    out=[]
    for slug,st,town,place in T:
        ps=[p for p in d['bible'] if p['name']==place and any(t['cc']=='US' and t.get('a')==st and t['n']==town for t in p['towns'])]
        p=max(ps,key=lambda p:len(p['refs'])); t=max([t for t in p['towns'] if t['cc']=='US' and t.get('a')==st and t['n']==town],key=lambda t:t.get('pop') or 0)
        out.append(dict(slug=slug,state=st,town=town,place=place,t=t['p'],b=p['c'][0],pop=t.get('pop'),refs=p['refs'],tm=p['tm']))
    return out
def box(c,m):
    la=m/111320; lo=la/math.cos(math.radians(c[0])); return c[1]-lo,c[0]-la,c[1]+lo,c[0]+la
