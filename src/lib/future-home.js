import { setupInspector } from './home-inspector.js';
// Metres. Four adjacent bays and a prayer alcove, with a walkable cross-aisle through the middle.
const rooms = {
  'Home Shul': [-4.47, 0, 0],
  'Entryway': [-2.13, 0, -1],
  'Dining room': [2.6, 0, -1],
  'Kitchen': [2.6, 0, 1],
  'Living room': [-2.6, 0, 1]
};
export function startHouse() {
  const tour = document.querySelector('#tour[data-items]');
  if (!tour || tour.dataset.ready) return;
  tour.dataset.ready = '1';
  const items = JSON.parse(tour.dataset.items);
  const get = s => tour.querySelector(s);
  const help = get('#help'), initial = help.textContent;
  const controls = get('.controls'), launch = get('.launch'), viewport = get('#viewport');
  const events = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type,fn,{signal:events.signal});
  let game, loading;
  const cabinet=setupInspector(items,on,enter);
  const inspect=id=>{game?.stopMoving();cabinet.inspect(id)};
  on(get('#inspect'),'click',()=>inspect(get('#inspect').dataset.id));
  on(get('#room-object'),'change',e=>game?.choose(e.target.value));
  function exit() {
    game?.pause();
    viewport.hidden = controls.hidden = get('#room-display').hidden = true;
    get('#poster').hidden = launch.hidden = false;
    help.textContent = initial;
    tour.querySelectorAll('[data-room]').forEach(b => b.removeAttribute('aria-pressed'));
  }
  async function enter(room, id) {
    if (loading) return;
    loading = true;
    try {
      if (!game) {
        get('#enter').textContent = 'Opening house…';
        const [T,{GLTFLoader}] = await Promise.all([import('three'),import('three/examples/jsm/loaders/GLTFLoader.js')]);
        if (events.signal.aborted) return;
        game = build(T,new GLTFLoader(),viewport,items,on,get,inspect);
      }
      launch.hidden = get('#poster').hidden = true;
      viewport.hidden = controls.hidden = false;
      game.visit(room,id);
      get('.stage').scrollIntoView({block:'start'});
    } catch (e) {
      console.warn('House unavailable', e);
      exit();
      help.textContent = 'The 3D tour needs WebGL. Explore the product shots and original drawings below.';
      if(id)inspect(id);
      else if(room)cabinet.browseRoom(room);
    } finally { loading=false;get('#enter').textContent='Enter the 3D house'; }
  }
  on(get('#enter'),'click',()=>enter(items[0].room));
  on(get('#exit'),'click',exit);
  tour.querySelectorAll('[data-room]').forEach(b=>on(b,'click',()=>enter(b.dataset.room)));
  document.addEventListener('astro:before-swap',()=>{
    events.abort(); cabinet.dispose(); game?.dispose();delete tour.dataset.ready;
  },{once:true});
}

function build(T,loader,viewport,items,on,get,inspect) {
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(1.75,devicePixelRatio));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const canvas=renderer.domElement;
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','House walkthrough. Use WASD to move and turn, drag to look, Escape to exit.');
  viewport.replaceChildren(canvas);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.03,40);
  scene.background=new T.Color(0xb9dbec);
  const material = color=>new T.MeshStandardMaterial({color,roughness:.75});
  const cube=new T.BoxGeometry(), solids=[];
  const oak=0x996444, dark=0x523727, cream=0xffeed5, pine=0x28584d, brass=0xe7b862;
  function add(geo,c,x,y,z){
    const o=new T.Mesh(geo,material(c));o.position.set(x,y,z);scene.add(o);
    o.castShadow=o.receiveShadow=true;return o;
  }
  function box(x,y,z,w,h,d,c,block=false){
    const o=add(cube,c,x,y,z);o.scale.set(w,h,d);
    if(block)solids.push([x,z,w/2+.19,d/2+.19]);
    return o;
  }
  function cylinder(x,y,z,r,h,c){return add(new T.CylinderGeometry(r,r,h,28),c,x,y,z)}
  function table(x,z,w,d,h){
    box(x,h-.04,z,w,.08,d,oak,true);
    for(const a of [-1,1])for(const b of [-1,1])box(x+a*(w/2-.09),(h-.08)/2,z+b*(d/2-.09),.065,h-.08,.065,dark);
  }
  // Oak floor, plaster walls, mullioned windows and two timber portals.
  for(let i=0;i<40;i++)box(i*.25-4.875,-.05,0,.249,.1,9,[0xc49971,0xd0a77e,0xc69d75][i%3]);
  for(const sign of [-1,1]){
    box(0,1.65,sign*4.5,10,3.3,.12,cream);
    box(sign*5,.42,0,.12,.84,9,cream);
    box(sign*5,3,0,.12,.6,9,cream);
    for(let z=-4.5;z<=4.5;z+=1.5)box(sign*5,1.75,z,.12,1.9,.07,dark);
    box(sign*5,1.75,0,.1,.055,9,dark);
    box(0,1.65,sign*3,.15,3.3,3,cream,true);
    box(0,1.55,sign*1.5,.2,3.1,.2,oak,true);
    box(sign*2.5,3.06,0,5,.26,.2,oak);
    box(sign*2.5,.009,sign*2,3.5,.015,2.5,sign>0?0xb66143:pine);
  }
  box(0,3.36,0,10,.1,9,cream).castShadow=false;
  box(0,3.08,0,.2,.22,9,oak);
  // Front door and mezuzah.
  box(-4,1.28,-4.39,1.35,2.56,.1,pine);
  for(let i=0;i<8;i++)box(-4.57+i*.16,1.27,-4.33,.015,2.43,.02,0x42746a);
  box(-3.51,1.06,-4.26,.05,.45,.07,brass);
  box(-3.22,1.83,-4.36,.05,.21,.05,brass).rotation.z=.21;
  // Dining chairs and pendant.
  table(2.65,-2.05,1.85,.94,.76);
  for(const s of [-1,1])for(const x of [2.13,3.17]){
    table(x,-2.05+s*.76,.44,.44,.46);
    box(x,.72,-2.05+s*.95,.44,.56,.07,pine);
    cylinder(x,.81,-2.05+s*.27,.18,.02,cream);
  }
  cylinder(2.65,2.75,-2.05,.016,1.1,dark);
  add(new T.CylinderGeometry(.12,.46,.3,32),brass,2.65,2.1,-2.05);
  // Lounge, books, kitchen cabinets.
  box(-2.6,.34,2.48,2.7,.55,.84,pine,true);
  box(-2.6,.8,2.82,2.7,.69,.2,pine);
  for(const x of [-3.4,-2.6,-1.8])box(x,.74,2.6,.63,.4,.16,x===-2.6?brass:cream).rotation.x=.18;
  table(-2.6,1.4,1.38,.59,.39);
  for(let i=0;i<4;i++)box(-2.7,.46+i*.07,1.4,.43,.064,.28,[dark,cream,pine,oak][i]).rotation.y=i*.22;
  for(let i=2;i<6;i++){
    const x=.78+i*.68;
    box(x,.49,4.1,.67,.98,.65,pine,true);
    box(x,.87,3.75,.22,.03,.04,brass);
    box(x,2.28,4.18,.67,1,.52,oak);
  }
  box(3.17,1.01,4.1,2.79,.06,.76,cream);
  // Keep the first two kitchen bays free for the full refrigerator.
  const slots = {};
  for(const [name,[x,,dir]] of Object.entries(rooms)){
    if(name==='Home Shul'){
      const z=-1.22;
      slots[name]={x,y:.82,z,dir};
      table(x,z,.54,1.84,.82);
      box(-4.87,1.85,z,.08,2.08,2.14,pine);
      for(const side of [-1,1]){
        box(-4.81,1.85,z+side*.98,.06,2.08,.025,brass);
        for(let row=0;row<3;row++){
          const y=1.2+row*.43;
          box(-4.71,y,z+side*.78,.26,.035,.36,oak);
          for(let i=0;i<5;i++){
            const h=.24+.026*(i%3),at=z+side*(.65+i*.065);
            box(-4.71,y+h/2+.02,at,.2,h,.058,i%2?dark:oak);
            box(-4.605,y+.08,at,.01,.014,.058,brass);
          }
        }
      }
      continue;
    }
    const z=dir*(name==='Living room'?3.67:3.38);
    const y=name==='Kitchen'?1.04:name==='Living room'?1.26:.82;
    if(name!=='Kitchen')table(x,z,1.88,.53,y);
    slots[name]={x,y,z:name==='Kitchen'?4.05:z,dir};
    if(name!=='Kitchen'){
      box(x,1.98,dir*4.39,1.69,1.7,.04,dark);
      box(x,1.98,dir*4.35,1.59,1.6,.05,0xefdcb6);
      const disk=cylinder(x,2.1,dir*4.30,.52,.018,0xbc693f);disk.rotation.x=Math.PI/2;
      box(x,1.68,dir*4.26,1.58,.48,.02,pine);
    }
  }
  scene.add(new T.HemisphereLight(0xfff9ef,0xdac5b2,2.1));
  const sun=new T.DirectionalLight(0xffedd0,1.75);sun.position.set(7,6,3);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:24});
  sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.008;scene.add(sun);
  const keys=new Set(),loaded=new Map(),selection=new Map();
  let yaw=0,pitch=0,live=false,dead=false,frame=0,last=0,current='',drag;
  const release=root=>root.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of [].concat(o.material)){m.map?.dispose();m.dispose()}}});
  // Every item owns a stable plinth. A focus change only moves the camera.
  const mounts=new Map(), picks=[], failed=new Set();
  const roomItems=room=>items.filter(i=>i.room===room);
  for(const [room,slot] of Object.entries(slots)){
    const group=roomItems(room);
    if(group.length)selection.set(room,group[0].id);
    const shul=room==='Home Shul', kitchen=room==='Kitchen';
    const fridge=kitchen && group.find(i=>i.id==='shomer');
    const shelf=group.filter(i=>i!==fridge);
    const width=shul?1.76:kitchen?2.62:1.78;
    const cols=Math.min(shul?3:2,Math.max(1,shelf.length));
    const rows=Math.ceil(shelf.length/cols);
    const step=Math.min(.73,1.95/Math.max(1,rows));
    function mount(item,offset,y,w,h,d){
      const base=new T.Group();
      base.rotation.y=shul?Math.PI/2:slot.dir===1?Math.PI:0;
      base.position.set(kitchen?3.16:slot.x,y,slot.z);
      base.translateX(offset);
      scene.add(base);
      const sign=document.createElement('canvas');
      sign.width=384;sign.height=96;
      const ctx=sign.getContext('2d');
      ctx.fillStyle='#102834';ctx.fillRect(0,0,384,96);
      ctx.strokeStyle='#e7b862';ctx.lineWidth=5;ctx.strokeRect(3,3,378,90);
      ctx.fillStyle='#fff3cf';ctx.font='bold 55px sans-serif';ctx.textAlign='center';ctx.fillText(item.name,192,68,354);
      const map=new T.CanvasTexture(sign);map.colorSpace=T.SRGBColorSpace;
      const wide=Math.min(.41,w*.84);
      const tag=new T.Mesh(new T.PlaneGeometry(wide,wide/4),new T.MeshBasicMaterial({map}));
      tag.position.set(0,item===fridge ? .26:-.036,d/2+.055);
      base.add(tag);
      mounts.set(item.id,{base,w,h,d});
      picks.push(base);
      base.userData.itemId=item.id;
    }
    if(fridge){
      mount(fridge,2.09,.01,1.24,2.46,.91);
      solids.push([1.07,4.05,.81,.65]);
    }
    shelf.forEach((item,i)=>{
      const row=Math.floor(i/cols),n=Math.min(cols,shelf.length-row*cols);
      const offset=(i%cols-(n-1)/2)*width/cols;
      const y=slot.y+row*step;
      if(row && i%cols===0){
        if(shul)box(slot.x,y-.038,slot.z,.55,.076,width,oak);
        else box(kitchen?3.16:slot.x,y-.038,slot.z,width,.076,kitchen ? .71:.54,oak);
      }
      mount(item,offset,y,width/cols*.9,rows>1||kitchen?step-.12:1.18,kitchen ? .66:.48);
    });
  }
  function report(){
    const count=picks.filter(o=>o.userData.ready).length;
    get('#model-count').textContent=count+' / '+items.length+' models loaded';
  }
  function show(item){
    const {id}=item,slot=mounts.get(id);
    if(!slot||loaded.has(id))return;
    loaded.set(id,slot.base);
    loader.load('/future-home/'+id+'/'+(item.contextModel||'model.glb'),g=>{
      const model=g.scene;
      if(dead){release(model);return}
      const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3());
      const scale=Math.min(slot.w/size.x,slot.h/size.y,slot.d/size.z);
      const center=bounds.getCenter(new T.Vector3());
      model.scale.multiplyScalar(scale);
      model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
      model.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
      slot.base.add(model);slot.base.userData.ready=true;if(failed.delete(id)&&!failed.size)get('#help').textContent='Tap a model or nameplate to inspect it.';report();render();
    },undefined,()=>{
      if(dead)return;
      loaded.delete(id);failed.add(id);
      get('#help').textContent='Model unavailable: '+[...failed].join(', ')+'. Tap its nameplate for the gallery or revisit the room to retry.';
    });
  }
  function aim(room,id){
    const slot=slots[room],target=mounts.get(id);
    const shul=room==='Home Shul',kitchen=room==='Kitchen',living=room==='Living room';
    const center=target?.base.position;
    const x=center?.x??slot.x,z=center?.z??slot.z;
    const height=center?center.y+target.h*.4:shul?1.42:living?1.57:kitchen?1.12:1.22;
    const distance=target?(id==='shomer'?2.45:1.38):kitchen?3.46:living?3.12:2.3;
    camera.position.set(x,1.55,z-slot.dir*distance);
    if(shul)camera.position.set(x+distance,1.55,z);
    if(living)camera.position.set(x,1.63,.55);
    if(room==='Dining room')camera.position.set(.88,1.53,-1.99);
    yaw=Math.atan2(camera.position.x-x,camera.position.z-z);
    pitch=Math.atan2(height-camera.position.y,Math.hypot(camera.position.x-x,camera.position.z-z));
  }
  function render(){
    if(!live)return;
    camera.rotation.set(pitch,yaw,0,'YXZ');
    renderer.render(scene,camera);
  }
  function resize(){
    if(!live)return;
    const w=viewport.clientWidth,h=viewport.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=Math.max(62,2*Math.atan(.68/camera.aspect)*180/Math.PI);camera.updateProjectionMatrix();render();
  }
  function label(room,focused=false){
    current=room;
    get('#place').textContent=room;
    const id=selection.get(room),item=items.find(i=>i.id===id);
    get('#inspect').hidden=!item;
    if(item){get('#inspect').dataset.id=id;get('#inspect').textContent='Inspect '+item.name}
    const choices=items.filter(i=>i.room===room);
    const selector=get('#room-object');
    get('#room-display').hidden=!choices.length;
    get('#display-room').textContent=room+' ('+choices.length+')';
    selector.replaceChildren(new Option('View all in this room',''),...choices.map(i=>{
      const option=document.createElement('option');
      option.value=i.id;option.textContent=i.name+' — '+i.title;
      return option;
    }));
    selector.value=focused?id:'';
    document.querySelectorAll('#tour [data-room]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.room===room)));
  }
  function tick(now){
    frame=0;if(!live||!keys.size)return;
    const dt=Math.min(.05,(now-last)/1000);last=now;
    yaw+=(Number(keys.has('a'))-Number(keys.has('d')))*dt*1.85;
    const move=(Number(keys.has('w'))-Number(keys.has('s')))*dt*2.35;
    const pos=camera.position;
    const clear=(x,z)=>Math.abs(x)<4.73&&Math.abs(z)<4.17&&!solids.some(([a,b,w,h])=>Math.abs(x-a)<w&&Math.abs(z-b)<h);
    if(clear(pos.x-Math.sin(yaw)*move,pos.z))pos.x-=Math.sin(yaw)*move;
    if(clear(pos.x,pos.z-Math.cos(yaw)*move))pos.z-=Math.cos(yaw)*move;
    const room=pos.x < -2 && Math.abs(pos.z+1.22)<1.3 && (pos.x < -3.1 || Math.sin(yaw)>.62) ? 'Home Shul' : pos.x<0?(pos.z<0?'Entryway':'Living room'):(pos.z<0?'Dining room':'Kitchen');
    if(room!==current)label(room);
    render();frame=requestAnimationFrame(tick);
  }
  function down(k){keys.add(k);if(!frame){last=performance.now()-16;tick(performance.now())}}
  function pause(){live=false;keys.clear();cancelAnimationFrame(frame);frame=0;drag=null}
  const key=e=>({ArrowUp:'w',ArrowLeft:'a',ArrowDown:'s',ArrowRight:'d'}[e.key]||e.key.toLowerCase());
  on(canvas,'keydown',e=>{if(e.key==='Escape')get('#exit').click();else if(['w','a','s','d'].includes(key(e))&&!e.metaKey&&!e.ctrlKey){e.preventDefault();down(key(e))}});
  on(window,'keyup',e=>keys.delete(key(e)));on(window,'blur',()=>keys.clear());on(canvas,'blur',()=>keys.clear());
  document.querySelectorAll('#tour [data-key]').forEach(btn=>{
    on(btn,'pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);down(btn.dataset.key)});
    on(btn,'lostpointercapture',()=>keys.delete(btn.dataset.key));
    on(btn,'click',e=>{if(!e.detail){down(btn.dataset.key);setTimeout(()=>keys.delete(btn.dataset.key),180)}});
  });
  on(canvas,'pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch}});
  on(canvas,'pointermove',e=>{if(!drag)return;yaw=drag.yaw-(e.clientX-drag.x)*.006;pitch=T.MathUtils.clamp(drag.pitch-(e.clientY-drag.y)*.006,-1.3,1.3);render()});
  on(canvas,'pointerup',e=>{
    if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6){
      const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();
      ray.setFromCamera(new T.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height),camera);
      const hit=ray.intersectObjects(scene.children,true)[0];
      if(hit)for(const root of picks)if(root.getObjectById(hit.object.id)){inspect(root.userData.itemId);break}
    }drag=null;
  });
  on(canvas,'lostpointercapture',()=>drag=null);
  const observer=new ResizeObserver(resize);observer.observe(viewport);
  return {
    visit(room,id){
      live=true;keys.clear();
      if(roomItems(room).some(i=>i.id===id))selection.set(room,id);
      for(const item of [...roomItems(room),...items])show(item);
      report();aim(room,id);
      label(room,!!id);resize();canvas.focus({preventScroll:true});
    },
    choose(id){
      if(live&&!id){aim(current);label(current);render();return}
      if(!live||!items.some(i=>i.id===id&&i.room===current))return;
      selection.set(current,id);aim(current,id);label(current,true);render();
    },
    stopMoving(){keys.clear();drag=null},
    pause,
    dispose(){dead=true;pause();observer.disconnect();release(scene);renderer.dispose();canvas.remove()}
  };
}
