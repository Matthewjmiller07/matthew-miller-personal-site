// Orthographic projection of a textured unit sphere. Invert each visible ray
// to latitude/longitude. Render fewer pixels while the pointer is moving.
export async function globe(root) {
  const canvas = root.querySelector('#globe')
  const ctx = canvas.getContext('2d')
  const note = root.querySelector('#orientation')
  const buttons = [...root.querySelectorAll('#centres button')]
  const rad = Math.PI / 180
  const image = new Image()
  image.src = '/vayigash/earth.webp'
  await image.decode()
  const tex = document.createElement('canvas')
  const w = tex.width = image.width, h = tex.height = image.height
  const src = tex.getContext('2d')
  src.drawImage(image,0,0)
  const pixels = src.getImageData(0,0,w,h).data
  const cities = [['Jerusalem',35.235,31.778,'#67e8f9'],['Everest',86.925,27.988,'#fcd34d']]
  let lon = 52, lat = 0, drag, frame
  function draw() {
    const size = drag ? 360 : 760
    canvas.width = canvas.height = size
    const r = size*.424, mid = size/2
    const co = Math.cos(lat*rad), si = Math.sin(lat*rad)
    const target = ctx.createImageData(size,size), out = target.data
    for(let j=0;j<size;j++){
      const y=(mid-j)/r
      for(let i=0;i<size;i++){
        const x=(i-mid)/r, q=1-x*x-y*y
        if(q<=0) continue
        const z=Math.sqrt(q)
        const phi=Math.asin(Math.min(1,Math.max(-1,y*co+z*si)))
        const lambda=Math.atan2(x,z*co-y*si)+lon*rad
        const u=Math.floor(w*((lambda/(2*Math.PI)+1.5)%1))
        const v=Math.min(h-1,Math.floor(h*(.5-phi/Math.PI)))
        const a=4*(u+v*w), b=4*(i+j*size)
        const light=.66+.49*z+.24*y-.22*x
        const line=Math.abs(Math.sin(12*phi))<.025 || Math.abs(Math.sin(12*lambda))<.025
        const edge=110*(1-z)**4+(line?14:0)
        for(let c=0;c<3;c++) out[b+c]=pixels[a+c]*light+edge*(c===0?.35:1)
        out[b+3]=255
      }
    }
    ctx.putImageData(target,0,0)
    ctx.scale(size/380,size/380)
    for(const [name,lng,latitude,color] of cities){
      const phi=latitude*rad, delta=(lng-lon)*rad
      const dz=Math.cos(phi)*Math.cos(delta)
      if (dz*co+Math.sin(phi)*si < -.0001) continue
      const x=190+161*Math.cos(phi)*Math.sin(delta)
      const y=190-161*(Math.sin(phi)*co-dz*si)
      ctx.fillStyle=color
      ctx.beginPath();ctx.arc(x,y,4,0,2*Math.PI);ctx.fill()
      ctx.strokeStyle='#081625';ctx.lineWidth=1.5;ctx.stroke()
      ctx.font='bold 13px Inter, sans-serif'
      const width=ctx.measureText(name).width+14
      const left=Math.max(0,Math.min(380-width,x-width/2))
      const top=y>330?y-33:y<50?y+10:name==='Jerusalem'?y+10:y-33
      ctx.fillStyle='#081625ed'
      ctx.fillRect(left,top,width,22)
      ctx.fillStyle=color
      ctx.fillText(name,left+7,top+16)
    }
  }
  function refresh(){
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(draw)
  }
  function move(x,y) {
    lon=(x%360+360)%360
    lat=Math.max(-90,Math.min(90,y))
    buttons.forEach(b=>b.setAttribute('aria-pressed','false'))
    note.textContent='The view changes. Heights above sea level stay fixed.'
    refresh()
  }
  function select(i){
    drag=null
    lon=i?cities[i-1][1]:52
    lat=i?cities[i-1][2]-90:0
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    note.textContent=['North is up by convention. Try Jerusalem.',
      'Jerusalem sits at the top. Everest is still higher above sea level.',
      'Everest now sits at the top. What made Jerusalem special?'][i]
    refresh()
  }
  buttons.forEach((b,i)=>b.onclick=()=>select(i))
  root.querySelector('#reorient').onclick=()=>{
    select(1)
    canvas.scrollIntoView({block:'center'})
    buttons[1].focus({preventScroll:true})
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    drag=[e.clientX,e.clientY,lon,lat]
  }
  canvas.onpointermove=e=>{
    if(drag) move(drag[2]-(e.clientX-drag[0])*180/canvas.clientWidth,
      drag[3]+(e.clientY-drag[1])*180/canvas.clientHeight)
  }
  canvas.onlostpointercapture=()=>{drag=null;refresh()}
  canvas.onkeydown=e=>{
    const delta={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[e.key]
    if(delta){e.preventDefault();move(lon+delta[0],lat+delta[1])}
  }
  select(0)
}
