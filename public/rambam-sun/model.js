// Generate seamless, stylized surface maps once, then sample them on rotating spheres.
function textures(random) {
  const map = document.createElement('canvas')
  map.width = 1024
  map.height = 512
  const ctx = map.getContext('2d', {willReadFrequently:true})
  const tile = document.createElement('canvas')
  const noise = new Float32Array(1024*512)
  for(let size=8; size<=1024; size*=2){
    tile.width=size+2
    tile.height=size/2
    const t=tile.getContext('2d')
    for(let y=0;y<tile.height;y++){
      for(let x=1;x<=size;x++){
        const v=Math.floor(random()*256)
        t.fillStyle='rgb('+v+','+v+','+v+')'
        t.fillRect(x,y,1,1)
      }
    }
    t.drawImage(tile,size,0,1,tile.height,0,0,1,tile.height)
    t.drawImage(tile,1,0,1,tile.height,size+1,0,1,tile.height)
    const step=1024/size
    ctx.drawImage(tile,-step,0,1024+2*step,512)
    const data=ctx.getImageData(0,0,1024,512).data
    for(let i=0;i<noise.length;i++) noise[i]+=(data[i*4]-128)/330
  }
  // Simplified coastlines in longitude / latitude.
  ctx.clearRect(0,0,1024,512)
  ctx.scale(1024/360,-512/180)
  ctx.translate(180,-90)
  ctx.fillStyle='white'
  for(const outline of [
    [-17,15,-10,30,10,37,33,31,44,12,51,11,42,-3,39,-17,22,-35,14,-24,10,0,-8,5],
    [-10,36,-8,44,3,46,-5,49,10,55,20,71,40,65,94,76,175,66,135,43,120,26,105,7,90,23,78,8,66,25,50,26,45,13,32,35,25,40,20,36,12,45],
    [-82,10,-62,11,-49,0,-35,-6,-48,-26,-65,-55,-73,-41,-70,-19,-81,-5],
    [-168,65,-115,73,-60,54,-81,31,-80,25,-91,29,-96,18,-78,8,-92,12,-115,29,-126,50,-152,60],
    [112,-24,133,-12,140,-17,144,-11,154,-27,146,-39,126,-33,115,-35],
    [-73,78,-23,82,-43,60],[-9,51,-4,59,1,51],[44,-24,50,-13,49,-24]
  ]){
    ctx.beginPath()
    for(let j=0;j<outline.length;j+=2)ctx.lineTo(outline[j],outline[j+1])
    ctx.fill()
  }
  const mask=ctx.getImageData(0,0,1024,512).data
  return [0,1,2].map(body=>{
    const pixels=new Uint8ClampedArray(noise.length*3)
    for(let i=0;i<noise.length;i++){
      const n=noise[i], y=i>>10
      let r,g,b
      if(body===0){
        r=285+n*50; g=147+n*93; b=32+n*65
      }else if(body===1){
        const land=mask[4*Math.max(0,Math.min(noise.length-1,i+Math.round(5*n)*1024+Math.round(7*n)))+3]
        const sand=Math.max(0,1-Math.abs(y-194)/42)
        r=land?90+110*sand+30*n:10
        g=land?138+30*sand+25*n:84+16*n
        b=land?86+10*n:166+22*n
        const clouds=Math.min(1,Math.max(0,(noise[(i+142335+Math.round(18*n))%noise.length]-.23)*1.35,(Math.abs(y-256)-202)/14))
        r+=(255-r)*clouds; g+=(255-g)*clouds; b+=(255-b)*clouds
      }else{
        r=g=b=178+58*n
      }
      pixels[i*3]=r; pixels[i*3+1]=g; pixels[i*3+2]=b
    }
    return pixels
  })
}

export function start(root){
  if(!root || root.dataset.running)return
  root.dataset.running='true'
  const one=s=>root.querySelector(s)
  const canvas=one('canvas'), ctx=canvas.getContext('2d')
  const tabs=root.querySelectorAll('.tabs button'), tags=root.querySelectorAll('.tag')
  const pair=one('select'), zoom=one('.controls input'), ruler=one('#measure')
  const names=['Sun','Earth','Moon']
  const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:n>1000?0:2})
  let seed=170
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const maps=textures(random)
  const stars=Array.from({length:500},()=>[random(),random(),random()])
  let mode=0, angle=0, ratio, first, second, frame=0
  function sphere(body,cx,cy,r){
    const w=canvas.width,h=canvas.height
    const left=Math.max(0,Math.floor(cx-r)), top=Math.max(0,Math.floor(cy-r))
    const width=Math.min(w,Math.ceil(cx+r))-left, height=Math.min(h,Math.ceil(cy+r))-top
    if(width<=0 || height<=0)return
    const glow=ctx.createRadialGradient(cx,cy,r*.91,cx,cy,r*1.46)
    glow.addColorStop(0,body===0?'#ffbc45':body===1?'#66cfff':'#ccddee')
    glow.addColorStop(.24,body===0?'#ff64152c':'#508fff15')
    glow.addColorStop(1,'transparent')
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)
    const img=ctx.getImageData(left,top,width,height), data=img.data
    const map=maps[body]
    for(let j=0;j<height;j++){
      const y=(top+j+.5-cy)/r
      if(Math.abs(y)>1)continue
      const row=Math.min(511,Math.floor(256+Math.asin(y)*512/Math.PI))*1024
      for(let i=0;i<width;i++){
        const x=(left+i+.5-cx)/r, z2=1-x*x-y*y
        if(z2<0)continue
        const z=Math.sqrt(z2)
        const index=3*(row+((512+angle+Math.atan2(x,z)*512/Math.PI)&1023))
        const light=body===0 ? .66+.42*z:.09+Math.max(0,.82*z-.5*x-.23*y)
        const rim=body===1?95*(1-z)**3:0
        const p=4*(j*width+i)
        data[p]=map[index]*light+rim*.4
        data[p+1]=map[index+1]*light+rim
        data[p+2]=map[index+2]*light+rim*1.8
      }
    }
    ctx.putImageData(img,left,top)
  }
  function draw(){
    frame=0
    const w=canvas.width,h=canvas.height,d=w/canvas.clientWidth
    if(!w || !h)return
    ctx.fillStyle='#030712';ctx.fillRect(0,0,w,h)
    for(const [x,y,t] of stars){
      ctx.fillStyle='rgba(208,227,255,'+t*.66+')'
      ctx.fillRect(x*w,y*h,d*t*1.8,d*t*1.8)
    }
    const base=Math.min(h*.34,w*.30)
    const scale=Math.pow(ratio,zoom.value/100)
    const big=base*scale, small=big/ratio
    const cy=h*.51, gap=w*.405*scale
    const right=w*(.78-.28*zoom.value/100), left=right-gap
    sphere(first,left,cy,big)
    sphere(second,right,cy,small)
    if(small<12*d){
      if(small<d){ctx.fillStyle="#bdefff";ctx.fillRect(right-d/2,cy-d/2,d,d)}
      ctx.strokeStyle='#92e8ff99';ctx.beginPath();ctx.arc(right,cy,14*d,0,2*Math.PI);ctx.stroke()
    }
    for(const [i,x,r] of [[0,left,big],[1,right,small]]){
      const tag=tags[i]
      tag.hidden=x<35*d
      tag.textContent=names[i?second:first]
      tag.style.left=x/d+'px'
      tag.style.top=(cy+Math.max(19*d,r)+6*d)/d+'px'
    }
    if(ruler.getAttribute('aria-pressed')==='true'){
      const step=2*small
      const unit=Math.max(1,Math.ceil(8*d/step))
      ctx.fillStyle='#020617bc';ctx.fillRect(left-big,cy-12*d,2*big,24*d)
      ctx.fillStyle='white'
      ctx.fillRect(left-big,cy,2*big,d)
      for(let k=0;k<=ratio;k+=unit)ctx.fillRect(left-big+k*step,cy-7*d,d,14*d)
      ctx.font='bold '+12*d+'px monospace'
      ctx.fillText('Tick spacing = '+unit+' × '+names[second]+' diameter',12*d,h-10*d)
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
  function update(){
    const i=pair.selectedIndex
    ;[first,second]=[[0,1],[1,2],[0,2]][i]
    const value=[170,40,6800][i]
    const radii=[696000,6371,1737.4]
    ratio=mode===0?Math.cbrt(value):mode===1?value:radii[first]/radii[second]
    const outputs=root.querySelectorAll('strong')
    outputs[0].textContent=format(ratio)+'×'
    outputs[1].textContent=format(ratio**3)+'×'
    one('.readout p').textContent=[
      'Take the cube root of '+format(value)+'. About '+format(ratio)+' '+names[second]+' diameters span the '+names[first]+'.',
      'Cube the width ratio. This reading gives '+format(ratio**3)+' '+names[second]+' volumes.',
      'Using NASA’s mean radii, the '+names[first]+' spans about '+format(ratio)+' '+names[second]+' diameters.'
    ][mode]
    tabs.forEach((t,j)=>t.setAttribute('aria-pressed',String(j===mode)))
    zoom.value='0'; schedule()
  }
  tabs.forEach((t,i)=>t.onclick=()=>{mode=i;update()})
  pair.onchange=update
  zoom.oninput=()=>{ruler.setAttribute('aria-pressed','false');schedule()}
  ruler.onclick=()=>{ruler.setAttribute('aria-pressed',String(ruler.getAttribute('aria-pressed')!=='true'));zoom.value='0';schedule()}
  one('#reset').onclick=()=>{angle=0;ruler.setAttribute('aria-pressed','false');update()}
  one('#moon').onclick=()=>{pair.selectedIndex=1;mode=0;update();one('section').scrollIntoView();tabs[0].focus({preventScroll:true})}
  let last
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=e.clientX}
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return
    angle+=(last-e.clientX)*1.5;last=e.clientX;schedule()
  }
  canvas.onkeydown=e=>{
    if(['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault();angle+=e.key==='ArrowRight'?24:-24;schedule()
    }
  }
  const slider=one('.cube input')
  slider.oninput=()=>{
    const n=Number(slider.value)
    one('#cube-result').textContent=[n,n,n].join(' × ')+' = '+(n**3).toLocaleString('en-US',{maximumFractionDigits:3})+' Earth volumes'
  }
  const shadow=one('#shadow-size')
  function eclipse(){
    const width=Number(shadow.value)
    // Almagest V.15 gives the Moon's radius as 0;17,33 in sexagesimal.
    const moon=17/60+33/3600
    const umbra=width*moon
    const excess=moon+umbra-1
    const distanceRatio=1/excess
    const solarRadius=distanceRatio*moon
    const radius=width*20
    const half=48*umbra
    one('#umbra').setAttribute('d','M48 52L162 '+(100-half)+'V'+(100+half)+'L48 148Z')
    one('#cross').setAttribute('d','M162 '+(100-half)+'V'+(100+half))
    one('#shadow-disc').setAttribute('r',radius)
    one('#eclipsed').setAttribute('transform','translate(0 '+(-radius)+')')
    one('#bite').setAttribute('cy',100+radius)
    one('#bite').setAttribute('r',radius)
    one('#width-label').textContent=width.toFixed(3)+' Moon widths'
    one('#shadow-result').textContent='Sun at '+format(distanceRatio)+' lunar distances ≈ '+
      format(Math.round(distanceRatio*(64+1/6)))+' Earth radii. Solar diameter ≈ '+
      format(solarRadius)+' Earths. Volume ≈ '+format(Math.round(solarRadius**3))+' Earths.'
    one('#equation').textContent='k = 1 ÷ (m + u − 1) ≈ 1 ÷ '+excess.toFixed(6)+' ≈ '+format(distanceRatio)
    root.querySelectorAll('[data-width]').forEach(button=>{
      button.setAttribute('aria-pressed',String(Number(button.dataset.width)===width))
    })
  }
  root.querySelectorAll('[data-width]').forEach(button=>{
    button.onclick=()=>{shadow.value=button.dataset.width;eclipse()}
  })
  shadow.oninput=eclipse
  eclipse()
  const observer=new ResizeObserver(()=>{
    const d=Math.min(2,window.devicePixelRatio)
    canvas.width=canvas.clientWidth*d;canvas.height=canvas.clientHeight*d;schedule()
  })
  observer.observe(canvas)
  document.addEventListener('astro:before-swap',()=>observer.disconnect(),{once:true})
  update()
}
