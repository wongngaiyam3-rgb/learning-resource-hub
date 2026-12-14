// Each portrait has its own eye outline, muzzle and jaw in 380-unit art space.
// Left eye centre, right centre, top, bottom, half-width, mouth x, smile y, half-width, chin.
const profiles=[
 [128,244,98,170,37,186,163,29,207],
 [137,254,124,198,38,195,190,28,238],
 [130,249,108,182,39,189,174,25,217],
 [144,237,93,147,26,190,148,29,190],
 [156,248,110,155,24,202,154,22,192],
 [141,219,139,182,21,180,180,19,211],
 [170,211,89,110,10.5,191,114,14,130],
 [171,210,123,144,11,191,147,10,160],
 [172,209,124,144,10.5,191,147,9,159]
]
const tones=[
 ['#9cf2c5','#a1edc4','#f9ebc4','#ffedc6'],
 ['#ff9b32','#ffac4c','#fff1da','#fff2df'],
 ['#ffecdd','#fff1e5','#fff3e7','#ffebdf']
]
const grad=(id,stops)=>'<linearGradient id="'+id+'" x1="0" x2="0" y1="0" y2="1">'+stops.map((v,i)=>'<stop offset="'+i/(stops.length-1)+'" stop-color="'+v+'"/>').join('')+'</linearGradient>'
export function features(id,p,st){
 const ix=st*3+p,[left,right,top,bottom,rx,x,y,w,base]=profiles[ix],h=base-y
 const [a,b,c,d]=tones[p]
 // Mirrored outer lashes stay inside a fitted contour while both lids close.
 const eyeOutline=['M-96 82C-126 17-62-17 3-4C72-5 118 42 95 81Q83 112 7 102Q-74 107-96 82Z',
 'M-137 35Q-125 37-95 20C-47-16 67-16 95 29Q119 95 38 101Q-80 110-94 71L-101 52Z',
 'M-136 29L-104 32L-121 8L-88 16C-36-14 71-9 91 30C126 89 62 107 5 101Q-94 107-100 52Z'][p]
 const eyes=[left,right].map((e,i)=>`<g transform="translate(${e} ${top}) scale(${(i?-rx:rx)/100} ${(bottom-top)/100})">
 <defs><clipPath id="${id}edge${i}"><path d="${eyeOutline}"/></clipPath><clipPath id="${id}fold${i}"><path class="fold"/></clipPath></defs>
 <g class="eyelid" opacity="0" clip-path="url(#${id}edge${i})"><g clip-path="url(#${id}fold${i})"><rect x="-145" y="-7" width="270" height="114" fill="url(#${id}coat)"/></g>
 <path class="lash" stroke="${p===0?'#21213a':'#541e2b'}" stroke-width="8" stroke-linecap="round" fill="none"/></g></g>`).join('')
 return `<g class="expression" data-form="${ix}">
 <defs>${grad(id+'coat',[a,b,p===0?'#b4f3ce':p===1?'#ffbd70':c,p===0?'#e9f4ce':c])}
 ${grad(id+'muzzle',[p===0?'#b9f2cc':c,d,d])}
 ${grad(id+'inside',['#4e1725','#b42b3a','#ed6262'])}
 <radialGradient id="${id}pink"><stop stop-color="#ff6371" stop-opacity=".74"/><stop offset="1" stop-color="#ff7886" stop-opacity="0"/></radialGradient>
 <clipPath id="${id}lips"><path class="cavity"/></clipPath></defs>
 ${eyes}
 <g class="mouth"><ellipse cx="${x}" cy="${y+h*.44}" rx="${Math.max(18,w)}" ry="${Math.max(10,h*.43)}" fill="transparent"/></g>
 <g transform="translate(${x} ${y}) scale(${w/50} ${h/80})">
 <g class="snackFace" opacity="0">
 <path d="M-55-6Q-31 1-21-6Q0-14 21-6Q32 0 55-6Q43 87 0 84Q-43 87-55-6" fill="url(#${id}muzzle)"/>
 <g class="rosy" fill="url(#${id}pink)"><ellipse cx="-114" cy="27" rx="48" ry="24"/><ellipse cx="114" cy="27" rx="48" ry="24"/></g>
 <g clip-path="url(#${id}lips)"><rect x="-60" y="-25" width="120" height="130" fill="url(#${id}inside)"/>
 <ellipse class="tongue" rx="41" ry="39" fill="#ff857d"/>
 ${p===0?'<path d="M-42 0Q-29 35-21 0M21 0Q29 35 42 0" fill="#fff9e5"/>':''}</g>
 <path class="lip" stroke="#772735" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
 </g></g></g>`
}
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t)
const ramp=(t,a,b)=>ease((t-a)/(b-a))
const windowed=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))
function eyelids(face,amount,happy=false){
 const y=happy?62:68
 const mid=happy?y-36:y+16
 const top=-13+(y+13)*amount,lower=109-(109-y)*amount
 const high=top+(mid-y)*amount,low=lower+(mid-y)*amount
 for(const lid of face.querySelectorAll('.eyelid')){
  lid.setAttribute('opacity',Math.min(1,amount*6))
  if(!amount)continue
  lid.parentElement.querySelector('.fold').setAttribute('d',amount>.98?'M-160 -16H140V115H-160Z':`M-160 -16H140V${top}L95 ${top}Q0 ${high+1} -95 ${top}H-160ZM-160 115H140V${lower}L95 ${lower}Q0 ${low-1} -95 ${lower}H-160Z`)
  const end=95-22*amount
  lid.querySelector('.lash').setAttribute('d',`M${-end} ${top}Q0 ${high} ${end} ${top}`)
 }
}
const reduced=()=>document.body.classList.contains('quiet')||matchMedia('(prefers-reduced-motion:reduce)').matches
const motions=new WeakMap()
function sequence(face,duration,render,done){
 const key={},start=performance.now()
 motions.set(face,key)
 function tick(now){
  if(motions.get(face)!==key||!face.isConnected)return
  const t=reduced()?duration:Math.min(duration,Math.max(0,now-start))
  render(t)
  if(t<duration)requestAnimationFrame(tick)
  else{eyelids(face,0);motions.delete(face);done?.()}
 }
 requestAnimationFrame(tick)
}
export function startBlinks(){
 const next=new WeakMap()
 setInterval(()=>{
  if(document.hidden||reduced())return
  const now=performance.now()
  for(const face of document.querySelectorAll('dialog[open] .expression,main .expression')){
   if(face.closest('main')&&document.querySelector('dialog[open]'))continue
   if(!next.has(face))next.set(face,now+900+Math.random()*2200)
   if(now<next.get(face)||motions.has(face))continue
   next.set(face,now+2800+Math.random()*3600)
   const twice=Math.random()<.19
   sequence(face,twice?600:252,t=>eyelids(face,windowed(t,0,83,112,252)+windowed(t,372,448,465,600)))
  }
 },220)
}
export function smile(host){
 const face=host.querySelector('.expression')
 if(face&&!reduced())sequence(face,910,t=>eyelids(face,windowed(t,0,125,608,910),true))
}
function bite(face,open,pressure,swallow){
 const width=46+open*4-pressure*9,corner=pressure*10+swallow*6
 const depth=open*76+corner+6
 const d=`M${-width} ${corner} Q${-width/2} ${corner+14-open*6} 0 ${corner-6}Q${width/2} ${corner+14-open*6} ${width} ${corner} C${width*.84} ${depth*.84} ${width*.45} ${depth} 0 ${depth} S${-width*.84} ${depth*.84} ${-width} ${corner}Z`
 face.querySelector('.lip').setAttribute('d',d)
 face.querySelector('.cavity').setAttribute('d',d)
 face.querySelector('.tongue').setAttribute('cy',depth+5)
 face.querySelector('.rosy').setAttribute('opacity',.32+.56*pressure)
}
export function meal(host,fruit,from,sound,done){
 const face=host.querySelector('.expression')
 if(!face||reduced()){done();return}
 const ix=+face.dataset.form,[,,,,,x,y,w,bottom]=profiles[ix],cy=y+(bottom-y)*.46
 const fx=document.createElementNS('http://www.w3.org/2000/svg','g')
 fx.setAttribute('transform','translate('+x+' '+cy+')')
 const radius=Math.max(22,w*1.42)
 fx.innerHTML='<g class="morsel">'+fruit.replace('<svg ','<svg x="-50" y="-50" width="100" height="100" style="width:100px;height:100px" ')+'</g>'+
 [-1,1,-1,1,1].map((dir,j)=>'<circle class="crumb" r="'+(radius*(j%2?.072:.1))+'" fill="'+['#ffe797','#fff6d6','#ffc064'][j%3]+'" stroke="#ad6336" stroke-width=".8"/>').join('')+
 [-1,1,0].map(()=>'<path class="thanks" d="M0 13C-36-10-9-25 0-12C9-25 36-10 0 13" fill="#ff648d" stroke="#fffaf2" stroke-width="2.7"/>').join('')
 face.closest('.bodypet').append(fx)
 const item=fx.querySelector('.morsel'),bits=fx.querySelectorAll('.crumb'),hearts=fx.querySelectorAll('.thanks')
 const local=from&&fx.getScreenCTM()?new DOMPoint(from.x,from.y).matrixTransform(fx.getScreenCTM().inverse()):{x:65,y:140}
 const near=Math.hypot(local.x,local.y)<90
 const start=near?100:460,layer=face.querySelector('.snackFace')
 let chimes=0
 host.classList.add('dining')
 sequence(face,start+1790,ms=>{
  const t=ms-start,approach=ramp(ms,0,start)
  const chew=windowed(t,-40,125,192,377)+windowed(t,386,515,592,739)+windowed(t,747,867,921,1056)
  const swallow=windowed(t,1000,1120,1260,1550)
  const happy=windowed(t,-44,94,1050,1350)
  eyelids(face,happy,true)
  layer.setAttribute('opacity',windowed(t,-100,0,1330,1540))
  bite(face,Math.max(.025,1-.94*chew-.95*swallow-.41*windowed(t,194,330,1000,1200)),chew,swallow)
  const back=windowed(t,90,245,305,440)
  const size=(1-.38*ramp(t,44,140))*(1-ramp(t,328,518))
  const foodX=local.x*(1-approach)+radius*.68*back,foodY=local.y*(1-approach)+back*radius*.76-(near?0:45)*Math.sin(Math.PI*approach)
  item.setAttribute('transform',`translate(${foodX} ${foodY}) rotate(${-27*(1-approach)+back*21}) scale(${radius*.02*size})`)
  bits.forEach((el,i)=>{
   const u=ramp(t<412?t:t-412,48+i*10,383+i*5)
   el.setAttribute('opacity',Math.sin(Math.PI*u))
   el.setAttribute('cx',(i%2?1:-1)*radius*(.58+u*(.6+i*.22)))
   el.setAttribute('cy',radius*(u*u*1.8-u*(1.4+i*.17)))
  })
  hearts.forEach((el,i)=>{
   const u=ramp(t,1030+i*90,1590+i*93)
   el.setAttribute('opacity',Math.sin(u*Math.PI))
   el.setAttribute('transform',`translate(${[1,-1,1][i]*(radius+31+u*48+i*16)} ${-u*99-i*13}) scale(${[1,.76,.52][i]*(.4+u)})`)
  })
  if(!chimes&&t>=75){sound([392]);chimes++}
  if(chimes===1&&t>=480){sound([523]);chimes++}
  if(chimes===2&&t>=1130){sound([659,784]);chimes++}
 },()=>{
  layer.setAttribute('opacity',0);fx.remove();host.classList.remove('dining');done()
 })
}
