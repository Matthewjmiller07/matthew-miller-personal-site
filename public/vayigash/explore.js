import {globe} from './globe.js'

function compare(root, data) {
  const find = id => root.querySelector('#'+id)
  const measures = [...find('measures').children]
  const israel = data.find(r=>r[0]==='ISR')
  const select = find('country')
  const region = find('region')
  const format = n => n.toLocaleString('en-US')+' m'
  let field=2, pool
  function filter(){
    const previous=select.value
    pool=data.filter(r=>!region.selectedIndex || ['ISR','EGY','LBN','JOR','SYR'].includes(r[0]))
    select.replaceChildren(...pool.filter(r=>r!==israel).map(r=>new Option(r[1],r[0])))
    select.value=previous || 'NPL'
    if(!select.value) select.value='JOR'
    update()
  }
  function update(){
    const sorted=[...pool].sort((a,b)=>b[field]-a[field])
    const rank=r=>sorted.findIndex(o=>o[field]===r[field])+1
    const other=pool.find(r=>r[0]===select.value)
    const difference=other[field]-israel[field]
    find('rank').textContent=rank(israel)+' / '+pool.length
    find('summary').textContent=other[1]+(difference?' is '+format(Math.abs(difference))+(difference>0?' higher':' lower')+' than Israel.':' ties Israel at this precision.')+' '+(rank(israel)-1)+' map units rank higher than Israel.'
    const rows=region.selectedIndex?sorted:[...new Set([sorted[0],other,israel,sorted.at(-1)])].sort((a,b)=>b[field]-a[field])
    const min=Math.min(0,sorted.at(-1)[field]), range=sorted[0][field]-min
    find('bars').replaceChildren(...rows.map(row=>{
      const bar=document.createElement('div')
      bar.className=row===israel?'israel':row===other?'other':''
      const label=document.createElement('div')
      label.className='row'
      const value=document.createElement('b')
      value.textContent=format(row[field])
      label.append('#'+rank(row)+' '+row[1],value)
      const meter=document.createElement('div')
      meter.className='meter'
      const line=document.createElement('i')
      line.style.width=(100*Math.abs(row[field])/range)+'%'
      line.style.marginLeft=(100*(Math.min(0,row[field])-min)/range)+'%'
      meter.append(line)
      bar.append(label,meter)
      return bar
    }))
    find('list').replaceChildren(...sorted.map(row=>{
      const tr=document.createElement('tr')
      if(row===israel) tr.className='israel'
      tr.insertCell().textContent=rank(row)
      const cell=tr.insertCell()
      if(row===israel) cell.textContent=row[1]
      else {
        const button=document.createElement('button')
        button.textContent=row[1]
        button.onclick=()=>{
          select.value=row[0]
          update()
          select.focus()
          find('ranking').scrollIntoView({block:'center'})
        }
        cell.append(button)
      }
      tr.insertCell().textContent=format(row[field])
      return tr
    }))
  }
  function choose(i){
    measures.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)))
    find('definition').textContent=[
      'Mean elevation gives each square kilometre equal weight. How high is the land on average?',
      'Half the mapped area lies at or below this height. A few tall mountains barely move the midpoint.',
      'The 90th percentile is the threshold for the highest tenth of the area. Does a land stand out for its high country?',
      'What if the highest point alone decides the question?'
    ][i]
    find('ranking').hidden=i===3
    find('peaks').hidden=i!==3
    if(i<3){field=i+2;update()}
  }
  root.querySelectorAll('[data-egypt]').forEach(button=>button.onclick=()=>{
    select.value='EGY'
    choose(+button.dataset.egypt)
    find('measures').scrollIntoView({block:'center'})
    measures[+button.dataset.egypt].focus({preventScroll:true})
  })
  region.onchange=filter
  select.onchange=update
  measures.forEach((button,i)=>button.onclick=()=>choose(i))
  filter()
  choose(0)
}

export function start(root){
  if(!root || root.dataset.ready) return
  root.dataset.ready='yes'
  globe(root).catch(()=>{root.querySelector('#orientation').textContent='Globe unavailable. Reload to retry.'})
  fetch('/vayigash/world.json').then(r=>r.json()).then(data=>compare(root,data))
    .catch(()=>{root.querySelector('#definition').textContent='The ranking data could not load. Reload to retry.'})
  profilesFor(root).catch(()=>{root.querySelector('#finding').textContent='Profile data unavailable. Reload to retry.'})
}
async function profilesFor(root){
  const byId = id => root.querySelector('#'+id)
  const {places, profiles} = await fetch('/vayigash/profiles.json').then(r => r.json())
  const readings = [
    'The Nile lowlands give way to the Judean hills. Most of the rise comes near the end.',
    'From below sea level in Jericho, the climb to Jerusalem gains nearly a kilometre in height.',
    'The ridge around Hebron is higher. Going “up” to the Temple from here ends in a net descent.',
    'From the plateau east of the Jordan, the land falls away into the rift before rising again near Jericho.'
  ]
  const routes = [...byId('routes').children]
  const cursor = byId('cursor')
  const chart = byId('profile')
  let index = 0, scale = 32

  // Orthographic projection matching the Blender camera in render.py.
  function project(name, height) {
    const [lon, lat] = places[name]
    const x = (lon - 33.5) * .95, y = (lat - 31.225) * 3.168 / 2.85
    const yaw = -16 * Math.PI / 180, pitch = 46 * Math.PI / 180
    const along = -x * Math.sin(yaw) + y * Math.cos(yaw)
    return [
      360 + 120 * (x * Math.cos(yaw) + y * Math.sin(yaw)),
      240 - 120 * (along * Math.cos(pitch) + height * scale * .00001 * Math.sin(pitch))
    ]
  }

  function map() {
    const {a,b,heights} = profiles[index]
    const start = project(a,heights[0]), end = project(b,heights.at(-1))
    const t = cursor.value / cursor.max
    const point = start.map((v,i) => v + (end[i]-v)*t)
    byId('track').innerHTML = `
      <path d="M${start} L${end}" stroke="white" stroke-width="5"/>
      <path d="M${start} L${end}" stroke="#b64216" stroke-width="3" stroke-dasharray="6 4"/>
      ${[start,end,point].map(([x,y],i) => `<circle cx="${x}" cy="${y}" r="${i===2?5:7}" fill="${i===2?'#172f2c':'#b64216'}" stroke="white" stroke-width="2"/>`).join('')}`
    for (const [id,name,[x,y]] of [['from',a,start],['to',b,end]]) {
      const pin = byId(id)
      pin.textContent = name
      pin.style.left = x/7.2+'%'
      pin.style.top = y/4.8+'%'
      pin.classList.toggle('down', id==='from' ? index!==3 : index===3)
    }
  }

  function plot() {
    const {heights,km} = profiles[index]
    const width = chart.clientWidth
    const low = Math.min(0,...heights), high = Math.max(...heights)
    const x = i => 48+(width-56)*i/(heights.length-1)
    const y = h => 124-108*(h-low)/(high-low)
    const line = heights.map((h,i) => x(i)+','+y(h)).join(' ')
    const i = +cursor.value
    const readout = Math.round(km*i/cursor.max)+' km · '+heights[i]+' m'
    cursor.setAttribute('aria-valuetext',readout)
    byId('sample').value = readout
    chart.innerHTML = `
      <defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#0891b2"/><stop offset="1" stop-color="#112436"/></linearGradient></defs>
      <path d="M48,124 L${line} L${width-8},124 Z" fill="url(#shade)"/>
      ${[high,0,...(low<0?[low]:[])].map(h=>`
        <text x="41" y="${y(h)+4}" text-anchor="end">${h} m</text>
        <path d="M48,${y(h)} H${width-8}" stroke="#94a3b8" stroke-opacity=".6" stroke-dasharray="3 4"/>`).join('')}
      <polyline points="${line}" fill="none" stroke="#67e8f9" stroke-width="2"/>
      <path d="M${x(i)},8 V124" stroke="#fbbf24" stroke-width="1.5"/>
      <circle cx="${x(i)}" cy="${y(heights[i])}" r="5" fill="#fbbf24" stroke="white" stroke-width="2"/>
      <text x="48" y="147">0 km</text>
      <text x="${width-8}" y="147" text-anchor="end">${km} km</text>`
    map()
  }

  function choose(i) {
    index = i
    routes.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)))
    const {a,b,km,heights} = profiles[i]
    const delta = heights.at(-1)-heights[0]
    byId('change').textContent = (delta>0?'+':'')+delta+' m'
    byId('distance').textContent = 'net over '+km+' km'
    byId('finding').textContent = a+' ('+heights[0]+' m) to '+b+' ('+heights.at(-1)+' m). '+readings[i]
    chart.setAttribute('aria-label',byId('finding').textContent)
    plot()
  }

  for (const n of [1,32]) {
    byId(n===1?'true':'high').onclick = () => {
      scale=n
      byId('true').setAttribute('aria-pressed',String(n===1))
      byId('high').setAttribute('aria-pressed',String(n===32))
      byId('relief').src='/vayigash/relief'+n+'.webp'
      map()
    }
  }
  routes.forEach((button,i)=>button.onclick=()=>choose(i))
  root.querySelectorAll('[data-route]').forEach(button=>button.onclick=()=>{
    choose(+button.dataset.route)
    routes[index].focus({preventScroll:true})
    root.querySelector('#terrain').scrollIntoView({block:'start'})
  })
  cursor.oninput = plot
  const observer=new ResizeObserver(plot)
  observer.observe(chart)
  document.addEventListener('astro:before-swap',()=>observer.disconnect(),{once:true})
  choose(0)
}
