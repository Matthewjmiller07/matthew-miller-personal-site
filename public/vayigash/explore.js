const byId = id => document.getElementById(id)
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
    <defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#639d88"/><stop offset="1" stop-color="#dfe6ce"/></linearGradient></defs>
    <path d="M48,124 L${line} L${width-8},124 Z" fill="url(#shade)"/>
    ${[high,0,...(low<0?[low]:[])].map(h=>`
      <text x="41" y="${y(h)+4}" text-anchor="end">${h} m</text>
      <path d="M48,${y(h)} H${width-8}" stroke="#59716b" stroke-opacity=".6" stroke-dasharray="3 4"/>`).join('')}
    <polyline points="${line}" fill="none" stroke="#165b51" stroke-width="2"/>
    <path d="M${x(i)},8 V124" stroke="#ad4216" stroke-width="1.5"/>
    <circle cx="${x(i)}" cy="${y(heights[i])}" r="5" fill="#ad4216" stroke="white" stroke-width="2"/>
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
document.querySelectorAll('.jump').forEach(button=>button.onclick=()=>{
  choose(+button.dataset.route)
  routes[index].focus({preventScroll:true})
  document.querySelector('figure').scrollIntoView({block:'start'})
})
cursor.oninput = plot
new ResizeObserver(plot).observe(chart)
choose(0)
