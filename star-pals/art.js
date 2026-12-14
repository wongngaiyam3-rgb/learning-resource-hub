const shapes={
star:'<path fill="#ffcb36" stroke="#ab5818" d="M16 1l4 10 11 1-8 8 2 10-9-5-9 5 2-10-8-8 11-1z"/><path fill="#fff6a2" stroke="none" d="M16 6v11l-8-3 6-1z"/>',
user:'<circle cx="16" cy="10" r="6"/><path d="M5 28v-3c0-10 22-10 22 0v3"/>',
sound:'<path d="M4 13h5l7-7v20l-7-7H4zM21 11q5 5 0 10m4-15q10 10 0 20"/>',
mute:'<path d="M3 13h5l7-7v20l-7-7H3zM21 12l8 8m0-8-8 8"/>',
help:'<path d="M9 10c0-10 16-9 14 0-1 5-7 4-7 10m0 6v1"/>',
back:'<path d="M26 16H6m10-10L6 16l10 10"/>',
compass:'<circle cx="16" cy="16" r="14" fill="#ffc84b" stroke="#753e20"/><circle cx="16" cy="16" r="11" fill="#176ca7" stroke="#ffefab"/><path d="M23 7l-3 12-11 6 3-12z" fill="#fff6ce" stroke="#633a26" stroke-width="1"/><path fill="#ff7443" stroke="none" d="M23 7l-3 12-8-6z"/><circle cx="16" cy="16" r="2" fill="white" stroke="none"/>',
book:'<path d="M16 9Q10 4 2 6v20q8-2 14 2 6-4 14-2V6q-8-2-14 3v19" fill="#fff4bf"/><path d="M6 12l6 1m-6 4 6 1m8-5 6-1m-6 6 6-1"/>',
wear:'<path d="M3 9l8-6q5 8 10 0l8 6-3 7-4-2v14H10V14l-4 2z" fill="#ceacff"/>',
bag:'<rect x="11" y="2" width="10" height="9" rx="3"/><rect x="5" y="6" width="22" height="23" rx="7" fill="#f2aa57"/><path fill="#ffe586" d="M9 17h14v9H9z"/><path d="M10 12h12"/>',
feed:'<path d="M16 10Q1 5 4 19t12 9q9 5 12-9T16 10Z" fill="#ff7567"/><path d="M16 10Q16 3 10 2m6 8Q17 1 26 3q-2 7-10 7" fill="#9ada79"/>',
gear:'<circle cx="16" cy="16" r="9"/><circle cx="16" cy="16" r="3"/>'+Array.from({length:8},(_,i)=>'<path transform="rotate('+i*45+' 16 16)" d="M16 3v4" stroke-width="4"/>').join(''),
heart:'<path d="M16 28C-11 12 8-3 16 8 25-3 43 12 16 28" fill="#ff808c" stroke="#b83b65"/>',
play:'<path d="M8 5l18 11L8 27z" fill="#fff9d3"/>'
}
export function icon(k){return '<svg aria-hidden="true" class="ic" viewBox="0 0 32 32" stroke="currentColor" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+(['help','mute','sound','user'].includes(k)?3:2)+'">'+shapes[k]+'</svg>'}
export const fruit=i=>'<span style="display:inline-block;filter:hue-rotate('+[270,55,165][i]+'deg)">'+icon('feed')+'</span>'
let seq=0
export function pet(p,st=0,gear=[],dyed=[]){
let n='p'+(++seq),f=p===1,b=p===2,d=!f&&!b,base=['#71e6c1','#ff9d45','#fff7ee'][p],shade=['#279e9f','#db5527','#f0b9a9'][p],light=['#b4ffdf','#ffd677','#fff'][p],stroke=['#154254','#71341e','#794459'][p],iris=['#197fca','#bf550c','#af3467'][p],accent=['#eb4748','#53a548','#9860ca'][p],skin='url(#'+n+'s)',belly='#fff2ce'
const both=fn=>[0,1].map(i=>'<g transform="'+(i?'translate(320 0) scale(-1 1)':'')+'">'+fn(i)+'</g>').join('')
const path=(a,c,extra='')=>'<path d="'+a+'" fill="'+c+'" '+extra+'/>',circle=(x,y,r,c,s=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke-width="'+s+'"/>',star=(x,y,z=1,c='#ffcd3e')=>'<g transform="translate('+x+' '+y+') scale('+z+')">'+path('M0 -14L5 -5 15 -3 7 5 9 14 0 9 -9 14 -7 5 -15 -3 -5 -5Z',c)+'</g>'
let [h,t,a,g]=gear,col=k=>dyed.includes(k)?'#ff85bd':['#75cfff','#af83ff','#ffce42'][Math.floor(k/4)]
const trail=g==null?'':both(()=>Array.from({length:5},(_,i)=>'<g class="orbit" style="animation-delay:'+i*.42+'s">'+star(25+i*8,145+i*30,.6,col(g))+'</g>').join(''))
const hat=h==null?'':h===0?path('M117 90Q121 46 161 51T201 89Q169 79 117 90',col(h))+path('M116 89Q158 70 207 88L202 96Q159 86 116 98Z','#fff')+star(160,69,.7):h===4?'<ellipse cx="160" cy="57" rx="58" ry="12" stroke="'+col(h)+'" stroke-width="8" fill="none"/>'+star(206,63,.7):path('M124 88L112 49 141 64 160 36 179 64 208 49 196 88Z',col(h))+circle(160,65,7,'#f44862',2)
const back=a==null?'':a===2?'<rect x="205" y="180" width="56" height="73" rx="18" fill="'+col(a)+'"/>'+path('M205 206h56v10h-56Z','#ffd268'):a===6?'<rect x="228" y="140" width="24" height="102" rx="9" transform="rotate(24 240 191)" fill="'+col(a)+'"/>':path('M230 219L262 110Q305 192 230 219',col(a))
const tail=f?path('M142 253Q15 299 23 152Q61 184 99 181Q151 204 142 253',skin)+path('M23 152Q54 176 86 181L58 188 67 208 45 207 38 226Q20 202 23 152',belly):b?circle(89,239,29,'#fff',4):path('M141 263Q7 296 33 202Q45 255 134 218',skin)+star(34,204,.85)
let wings=d?both(()=>'<g class="wing" style="transform-origin:110px 208px"><g transform="translate(110 208) scale('+(.78+st*.22)+') translate(-110 -208)">'+path('M121 230Q118 151 35 146L48 167Q22 178 21 208Q47 194 62 217Q88 201 121 230',skin)+path('M56 174L104 211 62 217Z',shade,'stroke="none"')+'</g></g>'):''
let ears=both(i=>'<g class="ear" style="animation-delay:-'+i*2+'s">'+(d?path('M108 101Q72 84 28 113Q56 119 55 151Q98 151 108 101',skin)+path(st?'M121 99Q60 66 92 17Q90 53 137 63Z':'M121 99Q75 77 93 45Q97 63 137 68Z','#ffd671'):b?path(i&&!st?'M203 106Q171 20 114 40Q43 101 93 104Q106 103 125 74L146 117Z':'M99 112Q43 7 86 6Q125 3 141 98Z',skin)+path(i&&!st?'M121 61Q62 103 104 96Z':'M109 96Q66 15 90 22Q110 27 127 95Z','#ffaba9','stroke="none"'):path('M76 142Q36 109 61 26Q110 43 140 90Z',skin)+path('M79 106Q64 80 72 50Q102 66 116 92Z','#ffb19b','stroke-width="3"'))+'</g>')
let face=path('M160 77C43 76 33 197 105 213Q158 232 215 213C287 197 277 76 160 77Z',skin)
+path('M73 163Q98 189 130 173Q160 156 190 173Q222 189 247 163Q227 222 160 218Q91 220 73 163',b?'#fffafa':belly,'stroke="none"')
+both(()=>'<ellipse cx="96" cy="177" rx="14" ry="7" fill="#ff8f93" opacity=".68" stroke="none"/><g class="blink">'+
'<ellipse cx="117" cy="150" rx="17" ry="23" fill="white"/><g class="pupil">'+
'<ellipse cx="119" cy="151" rx="14" ry="20" fill="url(#'+n+'i)" stroke="none"/>'+circle(118,147,9,'#20213e')+circle(115,140,6,'white')+circle(124,158,3,'white')+'</g></g>'+path('M102 119Q113 111 123 116','none','stroke-width="3"'))
+(d?circle(155,166,2.5,stroke)+circle(165,166,2.5,stroke):path('M154 166Q160 164 166 166L160 171Z',b?'#f88687':stroke,'stroke-width="2"'))
+'<g class="mouth">'+path('M142 177Q160 182 178 177Q174 203 160 203Q146 203 142 177','#963543','stroke-width="3"')+path('M149 193Q160 186 171 193Q160 211 149 193','#ff9998','stroke="none"')+'</g>'
+(st?star(160,103,st===1?.58:.86,b?'#bb78ec':'#ffea76'):'')+hat
return '<svg class="model" viewBox="0 0 320 315" stroke="'+stroke+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="4.2"><defs><linearGradient id="'+n+'s" x2=".27" y2="1"><stop stop-color="'+light+'"/><stop offset=".52" stop-color="'+base+'"/><stop offset="1" stop-color="'+shade+'"/></linearGradient><linearGradient id="'+n+'i" x2="0" y2="1"><stop stop-color="#191d39"/><stop offset="1" stop-color="'+iris+'"/></linearGradient></defs><ellipse cx="160" cy="291" rx="103" ry="15" fill="#142b4c" stroke="none" opacity=".2"/><g class="bodypet"><g transform="translate(160 292) scale('+(.81+.085*st)+') translate(-160 -292)">'+trail+'<g class="tail">'+tail+(f&&st===2?'<g transform="translate(-20 75) rotate(-25 130 240)">'+tail+'</g>':'')+'</g>'+wings+back+path('M160 162C81 150 65 301 160 289C255 301 239 150 160 162Z',skin)+'<ellipse cx="160" cy="247" rx="39" ry="40" fill="'+belly+'" stroke="none"/>'+both(()=>'<ellipse cx="111" cy="274" rx="26" ry="21" fill="'+skin+'"/><g class="paw">'+path('M117 209Q73 232 104 252Q131 263 136 224',skin)+'</g>')+path('M108 196Q160 214 212 196L207 224L160 245L113 224Z',t==null?accent:col(t))+(t===5?circle(160,234,12,'gold',3):star(160,231,t===9?1.15:.76))+'<g class="head"><g transform="translate(160 217) scale('+(1.02-st*.055)+') translate(-160 -217)">'+ears+face+'</g></g></g></g></svg>'
}
