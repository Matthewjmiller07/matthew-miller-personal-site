import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const objects=JSON.parse(readFileSync('src/data/future-home.json','utf8'));
const ids=new Set(), families=new Set();
assert(objects.length);
for(const o of objects){
  for(const key of ['id','name','title','room','date','original','design','test',...(o.concept?[]:['source','inventor','url'])])assert(o[key]?.trim(),key);
  assert(/^[a-z][a-z0-9-]*$/.test(o.id)&&!ids.has(o.id),o.id);
  ids.add(o.id);
  if(!o.concept && !o.report){
    assert(o.family?.trim());
    const family=o.family.replace(/[^a-z0-9]/gi,'').toUpperCase();
    assert(family&&!families.has(family),family);
    families.add(family);
  }
  assert(['Home Shul','Entryway','Kitchen','Living room','Dining room'].includes(o.room));
  for(const url of [o.url,o.showcase,o.interview,o.nationalRecord].filter(Boolean))assert.equal(new URL(url).protocol,'https:');
  const dir='public/future-home/'+o.id+'/';
  assert(o.images.length>=2);
  for(const [file,alt] of o.images){
    assert(/^[\w-]+\.webp$/.test(file)&&alt.trim());
    assert.equal(readFileSync(dir+file).toString('ascii',8,12),'WEBP');
  }
  const glb=readFileSync(dir+'model.glb');
  assert.equal(glb.toString('ascii',0,4),'glTF');
  assert.equal(glb.readUInt32LE(4),2);
  assert.equal(glb.readUInt32LE(8),glb.length);
  const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  const movingPart={or:'BatteryPack',siman:'ReminderTab',achiza:'Guide',magen:'Shell',yashar:'Sample',yad:'Reel',amud:'BookTilt',kesher:'KesherFlap',sahar:'Shutter',kavua:'PotLift',shomer:'Slider',nitzotz:'InterfaceShield',hadar:'Lid'}[o.id];
  if(movingPart)assert(json.nodes.some(n=>n.name===movingPart),o.id+' missing '+movingPart);
  assert(json.meshes.length&&json.scenes.length);
  assert(![...json.buffers,...(json.images||[])].some(i=>i.uri));
  if(o.contextModel){
    assert(/^[\w-]+\.glb$/.test(o.contextModel)&&o.contextModel!=='model.glb');
    const context=readFileSync(dir+o.contextModel);
    assert.equal(context.toString('ascii',0,4),'glTF');
    assert.equal(context.readUInt32LE(4),2);
    assert.equal(context.readUInt32LE(8),context.length);
    const contextJson=JSON.parse(context.toString('utf8',20,20+context.readUInt32LE(12)));
    assert(contextJson.meshes.length&&contextJson.scenes.length);
    assert(![...contextJson.buffers,...(contextJson.images||[])].some(i=>i.uri));
    if(movingPart)assert(contextJson.nodes.some(n=>n.name===movingPart),o.id+' context missing '+movingPart);
  }
  console.log(o.id, json.meshes.length, 'meshes',o.images.length,'images');
}
