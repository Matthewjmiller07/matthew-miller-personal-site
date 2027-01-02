// One shared turntable, created only when a visitor asks to inspect an object.
export function setupInspector(items, on, visit) {
  const dialog = document.querySelector('#cabinet');
  const el = selector => dialog.querySelector(selector);
  const body = el('.cab-body'), info = el('#info'), detail = el('#detail');
  const input = el('input'), filter = el('select'), results = [...el('.results').children];
  const stage = el('#object-stage'), orbit = el('#orbit'), status = el('#loading');
  let active, viewer, request = 0, savedScroll = 0, modelReady = false;
  function filterList() {
    const query = input.value.toLowerCase().trim();
    let count = 0;
    for (const row of results) {
      const match = (!filter.value || filter.value === row.dataset.bay) && row.dataset.search.includes(query);
      row.hidden = !match;
      if(match)count++;
      const img = row.querySelector('img');
      if (!row.hidden && !img.hasAttribute('src')) img.src = img.dataset.src;
    }
    el('#count').textContent = count ? count + (count === 1 ? ' invention' : ' inventions') : 'No matches. Try another room or search term.';
  }
  function clear() {
    request++;
    modelReady = false;
    viewer?.clear();
    info.replaceChildren();
  }
  function panel(title, showingDetail) {
    el('#cabinet-title').textContent = title;
    el('#back-list').hidden = !showingDetail;
    el('#catalog').hidden = showingDetail;
    detail.hidden = !showingDetail;
    share.hidden = !showingDetail;
    share.textContent = 'Copy link';
    if (!dialog.open) dialog.showModal();
    body.scrollTop = showingDetail ? 0 : savedScroll;
    el('#close-cab').focus({ preventScroll:true });
  }
  const share = el('#share-item');
  function setItem(id) {
    const url = new URL(location.href);
    if (items.some(o=>url.hash === '#'+o.id)) url.hash = '';
    if (id) url.searchParams.set('item',id);
    else url.searchParams.delete('item');
    if (url.href !== location.href) history.replaceState(history.state,'',url);
  }
  on(share,'click',async()=>{
    const url = new URL(location.pathname,location.origin);
    url.searchParams.set('item',active.id);
    try {
      await navigator.clipboard.writeText(url.href);
      share.textContent = 'Copied!';
    } catch {
      window.prompt('Copy this item link',url.href);
    }
  });
  function browse() {
    setItem(null);
    clear();
    filterList();
    panel('Collection', false);
  }
  function photo(index) {
    const image = el('.main-image');
    const buttons = [...el('.thumbs').children];
    const thumb = buttons[index].querySelector('img');
    image.src = thumb.src; image.alt = thumb.alt;
    image.hidden = false;
    stage.hidden = true;
    detail.classList.add('photos');
    el('.spin').hidden = !modelReady;
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    body.scrollTop = 0;
  }
  function spin() {
    stage.hidden = false;
    detail.classList.remove('photos');
    el('.main-image').hidden = el('.spin').hidden = true;
    el('.thumbs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));
    viewer?.resize();
    body.scrollTop = 0;
  }
  function labelControl(turned) {
    const labels = {
      tenua: ['Tilt the frame','Level the frame'],
      perek: ['Set 15 minutes','Return dial to zero'],
      mesila: ['Lift housing','Seat housing'],
      maayan: ['Show reserve at cutoff','Restore full tank'],
      daa: ['Simulate burn-down','Restore full candle'],
      zayit: ['Turn stop cup','Align stop cup'],
      milui: ['Separate chambers','Rejoin chambers'],
      sekhakh: ['Fold roof','Extend roof'],
      nachal: ['Lift cup','Seat cup'],
      siman: ['Separate tab','Return tab'],
      or: ['Slide battery pack','Return battery pack'],
      achiza: ['Lift guide','Lower guide'],
      magen: ['Open case','Close case'],
      yashar: ['Slide strap','Return strap'],
      yad: ['Turn reel','Turn back'],
      amud: ['Tilt book','Raise book'],
      sahar: ['Close shutter','Open shutter'],
      kesher: ['Fold fastener','Unfold fastener'],
      kavua: ['Lift pot','Lower pot'],
      shomer: ['Extend slider','Retract slider'],
      nitzotz: ['Unlock interface','Shield interface'],
      hadar: ['Open lid','Close lid']
    }[active.id];
    el('#lid').hidden=!labels;
    if(labels)el('#lid').textContent=labels[Number(turned)];
  }
  async function inspect(id) {
    const item = items.find(o=>o.id===id);
    if (!item) return;
    if (dialog.open && !el('#catalog').hidden) savedScroll = body.scrollTop;
    clear();
    const token = request;
    active = item;
    setItem(id);
    const template = [...document.querySelectorAll('template[data-study]')].find(t=>t.dataset.study===id);
    info.append(template.content.cloneNode(true));
    panel(item.name,true);
    status.textContent='Loading model…';
    status.hidden=false;
    el('.actions').hidden=true;
    el('#focus-part').hidden=id!=='hadar'&&!item.contextModel;
    el('#focus-part').textContent=item.contextModel?(id==='shomer'?'Focus slider':'Focus mechanism'):'Dock';
    labelControl(false);
    spin();
    try {
      const [T,{GLTFLoader},{OrbitControls}] = await Promise.all([import('three'),import('three/examples/jsm/loaders/GLTFLoader.js'),import('three/examples/jsm/controls/OrbitControls.js')]);
      if(token!==request)return;
      viewer ||= turntable(T,OrbitControls,orbit);
      const {scene} = await new GLTFLoader().loadAsync('/future-home/'+id+'/'+(item.contextModel||'model.glb'));
      if(token!==request){viewer.release(scene);return}
      scene.userData.hadar = id === 'hadar';
      scene.userData.context = Boolean(item.contextModel);
      viewer.mount(scene);
      modelReady = true;
      if(detail.classList.contains('photos')) el('.spin').hidden = false;
      status.hidden=true;
      el('.actions').hidden=false;
    } catch(error) {
      if(token!==request)return;
      modelReady = false;
      console.warn('3D inspection unavailable',error);
      photo(0);
      el('.spin').hidden=true;
    }
  }
  on(input,'input',filterList);
  on(filter,'change',filterList);
  on(el('#back-list'),'click',browse);
  on(el('#close-cab'),'click',()=>dialog.close());
  on(dialog,'close',()=>{
    clear();
    if (dialog.isConnected && !dialog.open) setItem(null);
  });
  document.querySelectorAll('.house [data-browse]').forEach(b=>on(b,'click',()=>{
    input.value=filter.value='';savedScroll=0;browse();
  }));
  document.querySelectorAll('.house [data-open]').forEach(b=>on(b,'click',()=>inspect(b.dataset.open)));
  // Astro's client router can update a same-page hash without emitting hashchange.
  // Keep real hrefs for sharing/opening in a new tab, but open the inspector directly.
  document.querySelectorAll('.house a[data-study-link], .house .launch a[href^="#"]').forEach(a=>on(a,'click',e=>{
    if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const id=a.dataset.studyLink || a.hash.slice(1);
    if(!items.some(o=>o.id===id))return;
    e.preventDefault();
    if(location.hash!=='#'+id)history.pushState(history.state,'','#'+id);
    inspect(id);
  }));
  on(info,'click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.matches('.visit')){dialog.close();visit(active.room,active.id)}
    else if(b.matches('.spin')&&modelReady)spin();
    else if(b.matches('.thumbs button'))photo([...b.parentElement.children].indexOf(b));
  });
  on(el('#reset'),'click',()=>{viewer.reset();labelControl(false)});
  on(el('#lid'),'click',()=>{labelControl(viewer.toggle())});
  on(el('#focus-part'),'click',()=>viewer.dock());
  on(el('#plus'),'click',()=>viewer.zoom(.72));
  on(el('#minus'),'click',()=>viewer.zoom(1.4));
  function readItem() {
    const hash = location.hash.slice(1);
    const id = items.some(o=>o.id===hash) ? hash : new URLSearchParams(location.search).get('item');
    if (id && items.some(o=>o.id===id)) {
      if (!dialog.open || detail.hidden || active?.id !== id) inspect(id);
    } else if (dialog.open) dialog.close();
  }
  on(window,'hashchange',readItem);
  on(window,'popstate',readItem);
  readItem();
  return {inspect,browseRoom(room){input.value='';filter.value=room;savedScroll=0;browse()},dispose(){clear();viewer?.dispose();dialog.close()}};
}

function turntable(T,OrbitControls,host) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-label','Drag to rotate, pinch to zoom. Arrow keys rotate the object.');
  canvas.tabIndex=0;
  host.replaceChildren(canvas);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.001,100);
  const controls=new OrbitControls(camera,canvas);
  controls.screenSpacePanning=true;
  const key=new T.DirectionalLight(0xfff5e4,2);
  key.position.set(3,5,4);
  scene.add(key,new T.HemisphereLight(0xffffff,0xb6aea5,2.3));
  let model, pivot, center, size, open=false;
  let rockingFrame, candleSupports=[];
  let roofPanels=[], cupLid, manifoldCover, candleParts, reservoirParts;
  const draw=()=>renderer.render(scene,camera);
  controls.addEventListener('change',draw);
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw();
  }
  const observer=new ResizeObserver(resize);observer.observe(host);
  function aim(target,distance,angle){
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(angle.normalize(),distance);
    controls.update();draw();
  }
  function poseRoof(angle){
    if(!roofPanels.length)return;
    const start=roofPanels[0].position;
    const pitch=.34;
    roofPanels.forEach((panel,i)=>{
      panel.position.z=start.z+i*pitch*Math.cos(angle);
      panel.position.y=start.y+(i%2)*pitch*Math.sin(angle);
      panel.rotation.x=(i%2?1:-1)*angle;
    });
  }
  function poseTopUp(separated){
    for(const part of [pivot,cupLid].filter(Boolean)){
      part.position.y=separated ? .036 : 0;
      part.rotation.y=separated ? Math.PI/4 : 0;
    }
  }
  function poseOilManifold(blocked){
    pivot.rotation.y=blocked ? -Math.PI/2 : 0;
    manifoldCover.position.z=blocked ? .086 : 0;
  }
  function poseCandle(burnedDown){
    const [frontJaw,rearJaw,candle,wick]=candleParts;
    const angle=burnedDown ? .263 : 0;
    frontJaw.rotation.x=-angle;
    rearJaw.rotation.x=angle;
    const waxWidth=burnedDown ? .79 : 1;
    candle.scale.set(waxWidth,burnedDown ? .105 : 1,waxWidth);
    wick.position.y=burnedDown ? .1255 : .265;
    wick.scale.y=burnedDown ? 1.48 : 1;
  }
  function poseReservoir(atCutoff){
    const [cover,drawVolume,gate]=reservoirParts;
    cover.visible=!atCutoff;
    drawVolume.scale.y=atCutoff ? .001 : 1;
    gate.rotation.z=atCutoff ? -Math.PI/2 : 0;
  }
  function poseRockingFrame(angle){
    rockingFrame.rotation.z=angle;
    for(const support of candleSupports)support.rotation.z=-angle;
  }
  function reset(){
    if(!model)return;
    open=false;
    poseRoof(0);
    if(rockingFrame)poseRockingFrame(0);
    if(candleParts)poseCandle(false);
    if(reservoirParts)poseReservoir(false);
    if(pivot){
      if(pivot.name==='StopCup')poseOilManifold(false);
      else if(pivot.name==='TopUpCup')poseTopUp(false);
      else if(pivot.name==='Sample')pivot.position.y=0;
      else if(pivot.name==='PotLift')pivot.position.y=.049;
      else if(pivot.name==='Slider')pivot.position.x=.014;
      else if(pivot.name==='InterfaceShield')pivot.position.z=0;
      else if(pivot.name==='ReminderTab')pivot.position.set(0,0,0);
      else if(['BatteryPack','WineCup','SlideHousing'].includes(pivot.name))pivot.position.y=0;
      else if(['Shell','Guide'].includes(pivot.name))pivot.rotation.x=0;
      else if(pivot.name==='BookTilt')pivot.rotation.x=-.32;
      else if(['KesherFlap','Reel'].includes(pivot.name))pivot.rotation.y=0;
      else pivot.rotation.z=0;
    }
    const angle=roofPanels.length ? new T.Vector3(.62,.79,1) : new T.Vector3(.54,.28,1);
    aim(center,size*(roofPanels.length ? 1.55 : 1.85)/Math.min(1,camera.aspect),angle);
  }
  function dock(){
    if(model?.userData.context&&pivot){
      const bounds=new T.Box3().setFromObject(pivot.parent);
      const target=bounds.getCenter(new T.Vector3());
      const distance=Math.max(.16,bounds.getSize(new T.Vector3()).length()*2)/Math.min(1,camera.aspect);
      aim(target,distance,new T.Vector3(.26,.19,1));
      return;
    }
    aim(new T.Vector3(.03,.115,.08),.63/Math.min(1,camera.aspect),new T.Vector3(-.38,.59,1));
  }
  function release(root){
    root.traverse(o=>{
      if(!o.isMesh)return;
      o.geometry.dispose();
      for(const m of [].concat(o.material)){
        for(const v of Object.values(m))if(v?.isTexture)v.dispose();
        m.dispose();
      }
    });
  }
  function clear(){
    if(!model)return;
    scene.remove(model);
    release(model);
    model=pivot=cupLid=manifoldCover=candleParts=reservoirParts=null;
    roofPanels=[];
    rockingFrame=null;
    candleSupports=[];
    draw();
  }
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    const delta=camera.position.clone().sub(controls.target);
    const s=new T.Spherical().setFromVector3(delta);
    s.theta+=e.key==='ArrowLeft'?-.18:e.key==='ArrowRight' ? .18 : 0;
    s.phi+=e.key==='ArrowUp'?-.18:e.key==='ArrowDown' ? .18 : 0;
    s.makeSafe();
    camera.position.copy(controls.target).add(delta.setFromSpherical(s));controls.update();
  };
  return {clear,release,reset,dock,resize,
    mount(root){
      model=root;scene.add(root);
      rockingFrame=root.getObjectByName('RockingFrame');
      if(rockingFrame){
        candleSupports=rockingFrame.children.filter(node=>/^CandleSupport[1-9]$/.test(node.name));
      }
      if(root.getObjectByName('RoofPanel1')){
        roofPanels=Array.from({length:6},(_,index)=>root.getObjectByName('RoofPanel'+(index+1)));
      }
      const bounds=new T.Box3().setFromObject(root);
      center=bounds.getCenter(new T.Vector3());size=bounds.getSize(new T.Vector3()).length();
      controls.minDistance=size*.05;controls.maxDistance=size*8;
      camera.near=size*.001;camera.far=size*30;camera.updateProjectionMatrix();
      pivot=root.getObjectByName('Guide') || root.getObjectByName('Shell') || root.getObjectByName('Sample') || root.getObjectByName('Reel') || root.getObjectByName('BookTilt') || root.getObjectByName('Shutter') || root.getObjectByName('KesherFlap') || root.getObjectByName('PotLift') || root.getObjectByName('Slider') || root.getObjectByName('InterfaceShield') || root.getObjectByName('ReminderTab') || root.getObjectByName('BatteryPack') || root.getObjectByName('WineCup') || root.getObjectByName('TopUpCup') || root.getObjectByName('StopCup') || root.getObjectByName('SlideHousing') || root.getObjectByName('ExtensionDial') || null;
      if(root.getObjectByName('ReservoirCover')){
        reservoirParts=['ReservoirCover','DrawVolume','RefillGate'].map(name=>root.getObjectByName(name));
      }
      if(root.getObjectByName('FrontJaw')){
        candleParts=['FrontJaw','RearJaw','CandleHeight','Wick'].map(name=>root.getObjectByName(name));
      }
      manifoldCover=root.getObjectByName('ManifoldCover');
      cupLid=pivot?.name==='TopUpCup' ? root.getObjectByName('CupLid') : null;
      if(root.userData.hadar && root.getObjectByName('Lid')){
        pivot=new T.Group();pivot.position.set(.088,.095,0);root.add(pivot);
        for(const o of [...root.children])if(o.name.startsWith('Lid'))pivot.attach(o);
      }
      resize();reset();
    },
    toggle(){
      if(rockingFrame){
        open=!open;
        poseRockingFrame(open ? -Math.PI/10 : 0);
        draw();
        return open;
      }
      if(reservoirParts){
        open=!open;
        poseReservoir(open);
        if(open)aim(new T.Vector3(.067,.216,.067),.41/Math.min(1,camera.aspect),new T.Vector3(.16,.17,1));
        else reset();
        return open;
      }
      if(candleParts){
        open=!open;
        poseCandle(open);
        if(open)aim(new T.Vector3(0,.113,0),.19/Math.min(1,camera.aspect),new T.Vector3(.74,.48,1));
        else reset();
        return open;
      }
      if(roofPanels.length){
        open=!open;
        poseRoof(open ? 73*Math.PI/180 : 0);
        draw();
        return open;
      }
      if(!pivot)return false;
      open=!open;
      if(pivot.name==='StopCup'){
        poseOilManifold(open);
        if(open)aim(new T.Vector3(0,.032,0),.22/Math.min(1,camera.aspect),new T.Vector3(.3,.37,1));
        else aim(center,size*1.85/Math.min(1,camera.aspect),new T.Vector3(.54,.28,1));
      } else if(pivot.name==='TopUpCup'){
        poseTopUp(open);
        aim(center.clone().add(new T.Vector3(0,open ? .018 : 0,0)),size*(open ? 2.3 : 1.85)/Math.min(1,camera.aspect),new T.Vector3(.54,.28,1));
      } else if(pivot.name==='Sample'){
        pivot.position.y=open ? .024 : 0;
        draw();
      } else if(pivot.name==='PotLift'){
        pivot.position.y=open ? .18 : .049;
        draw();
      } else if(pivot.name==='Slider'){
        pivot.position.x=open ? .030 : .014;
        if(model.userData.context&&camera.position.distanceTo(controls.target)>size*.4)dock();
        else draw();
      } else if(pivot.name==='InterfaceShield'){
        pivot.position.z=open ? .020 : 0;
        draw();
      } else if(pivot.name==='ReminderTab'){
        pivot.position.set(open ? .012 : 0,0,open ? .058 : 0);
        draw();
      } else if(pivot.name==='WineCup'){
        pivot.position.y=open ? .065 : 0;
        aim(center.clone().add(new T.Vector3(0,open ? .032 : 0,0)),size*(open ? 2.25 : 1.85)/Math.min(1,camera.aspect),new T.Vector3(.54,.52,1));
      } else if(pivot.name==='SlideHousing'){
        pivot.position.y=open ? .056 : 0;
        aim(center.clone().add(new T.Vector3(0,open ? .028 : 0,0)),size*(open ? 2.6 : 1.85)/Math.min(1,camera.aspect),new T.Vector3(.54,open ? -.22 : .28,1));
      } else if(pivot.name==='BatteryPack'){
        pivot.position.y=open ? -.075 : 0;
        draw();
      } else if(['Shell','Guide'].includes(pivot.name)){
        pivot.rotation.x=open ? (pivot.name==='Shell' ? -1.32 : -1.12) : 0;
        draw();
      } else if(pivot.name==='ExtensionDial'){
        pivot.rotation.z=open ? -2*Math.PI/3 : 0;
        draw();
      } else if(pivot.name==='Shutter'){
        pivot.rotation.z=open ? -Math.PI/6 : 0;
        draw();
      } else if(pivot.name==='BookTilt'){
        pivot.rotation.x=open ? -.85 : -.32;
        draw();
      } else if(['KesherFlap','Reel'].includes(pivot.name)){
        pivot.rotation.y=open ? Math.PI : 0;
        draw();
      } else {
        pivot.rotation.z=open ? -104*Math.PI/180 : 0;
        dock();
      }
      return open;
    },
    zoom(factor){camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);controls.update()},
    dispose(){clear();observer.disconnect();controls.dispose();renderer.dispose();canvas.remove()}
  };
}
