import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const objects=JSON.parse(readFileSync('src/data/future-home.json','utf8'));
const ids=new Set(), families=new Set();
// Compare against the actual merge base rather than a hard-coded list that grows stale.
const baselineIndex=process.argv.indexOf('--baseline');
if(baselineIndex!==-1){
  const ref=process.argv[baselineIndex+1];
  assert(ref&&!ref.startsWith('-'),'--baseline requires a git ref');
  const before=JSON.parse(execFileSync('git',['show',ref+':src/data/future-home.json'],{encoding:'utf8'}));
  for(const old of before){
    const current=objects.find(o=>o.id===old.id);
    assert(current,'Previously featured object removed: '+old.id);
    assert.equal(current.room,old.room,'Previously featured object moved: '+old.id);
    for(const [file] of old.images)assert(current.images.some(([name])=>name===file),'Previously featured image removed: '+old.id+'/'+file);
    if(old.contextModel)assert.equal(current.contextModel,old.contextModel,'Previously featured context model removed: '+old.id);
    for(const field of ['url','showcase','nationalRecord','relatedPublication','internationalPublication','interview'])if(old[field])assert(current[field],'Previously featured source/link removed: '+old.id+' '+field);
  }
  console.log('Preserved all '+before.length+' previously featured inventions against '+ref);
}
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
  for(const url of [o.url,o.showcase,o.interview,o.nationalRecord,o.relatedPublication,o.internationalPublication].filter(Boolean))assert.equal(new URL(url).protocol,'https:');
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
  const movingPart={perek:'ExtensionDial',mesila:'SlideHousing',zayit:'StopCup',milui:'TopUpCup',nachal:'WineCup',or:'BatteryPack',siman:'ReminderTab',achiza:'Guide',magen:'Shell',yashar:'Sample',yad:'Reel',amud:'BookTilt',kesher:'KesherFlap',sahar:'Shutter',kavua:'PotLift',shomer:'Slider',nitzotz:'InterfaceShield',hadar:'Lid'}[o.id];
  if(movingPart)assert(json.nodes.some(n=>n.name===movingPart),o.id+' missing '+movingPart);
  if(o.id==='maayan')for(const part of ['ReservoirCover','DrawVolume','RefillGate']){
    assert(json.nodes.some(node=>node.name===part),'Missing '+part);
  }
  if(o.id==='tenua'){
    const frame=json.nodes.find(node=>node.name==='RockingFrame');
    assert(frame,'Missing rocking frame');
    for(let index=1;index<=9;index++){
      assert(frame.children.some(child=>json.nodes[child].name==='CandleSupport'+index),'Missing candle support '+index);
    }
  }
  if(o.id==='daa')for(const part of ['FrontJaw','RearJaw','CandleHeight','Wick']){
    assert(json.nodes.some(node=>node.name===part),'Missing '+part);
  }
  if(o.id==='zayit')assert(json.nodes.some(node=>node.name==='ManifoldCover'),'Missing ManifoldCover');
  if(o.id==='milui')for(const part of ['TopUpBase','CupLid']){
    assert(json.nodes.some(node=>node.name===part),'Missing '+part);
  }
  if(o.id==='sekhakh')for(let index=1;index<=6;index++){
    assert(json.nodes.some(node=>node.name==='RoofPanel'+index),'Missing roof panel '+index);
  }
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
