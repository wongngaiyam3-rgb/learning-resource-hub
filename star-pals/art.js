import {arm} from './rig.js'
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
export function pet(p,st=0,gear=[],dyed=[],combat=false){
 const n='pal'+(++seq), [l,r,y,w,c,m,h,t,neck,fur]=[
 [[135,236,137,27,186,184,186,53,212,'#8df3cf'],
 [145,246,163,27,195,211,195,52,247,'#ffbc70'],
 [138,241,148,28,189,195,189,55,233,'#fff1e3']],
 [
 [149,232,123,19,190,166,190,47,227,'#9bf0c6'],
 [165,238,134,16,201,172,182,54,210,'#ffb147'],
 [145,214,161,15,180,194,180,101,229,'#fff2e0']],
 [[173,208,100,8,191,120,191,57,164,'#7af6cd'],
 [173,209,134,8,191,151,191,89,192,'#ffb159'],
 [174,207,134,8,191,151,191,90,183,'#fff2e2']]
 ][st][p]
 const src=st===1?'pet'+p+'.png?v=104':'st'+(p+(st===2?3:0))+'.png'
 const star=(x,y,z,color='#ffe05e')=>`<path transform="translate(${x} ${y}) scale(${z})" fill="${color}" stroke="#fffde2" stroke-width="2" d="M0-15Q2-2 12 0Q2 2 0 15Q-2 2-12 0Q-2-2 0-15"/>`
 const eyes=[l,r].map((x,i)=>`<clipPath id="${n}eye${i}"><ellipse cx="${x}" cy="${y}" rx="${w-1}" ry="${w+2}"/></clipPath>
 <g clip-path="url(#${n}eye${i})"><use href="#${n}" class="pupil"/></g>
 <g class="lids" transform="translate(${x} ${y}) scale(${w/18})"><ellipse rx="29" ry="29" fill="url(#${n}lid)"/><path d="M-17 4Q0 -11 17 4" fill="none" stroke="#452033" stroke-width="5" stroke-linecap="round"/></g>`).join('')
 const paint=k=>dyed.includes(k)?'#ff79a8':['#4bbde5','#986ce6','#21d8b6'][Math.floor(k/4)]
 const [hat,scarf,pack,trail]=gear
 const wear=(id,x,y,options)=>id==null?'':`<g transform="translate(${x} ${y}) scale(${st===2?.68:1})" fill="${paint(id)}" stroke="#633945" stroke-linejoin="round" stroke-width="3">${options[Math.floor(id/4)]}</g>`
 const head=wear(hat,c,t,[
 '<path d="M-44 6Q-62-20-32-21C-24-53 23-53 32-20Q62-17 44 6Z"/><path fill="white" d="M-46 0Q-58 16-29 16H31Q56 17 46 0Z"/>',
 '<ellipse cy="-14" rx="51" ry="12" stroke="#ffe173" stroke-width="7" fill="none"/>'+star(30,-4,1.3,paint(hat)),
 '<path d="M-39 10L-48-27-21-12 0-44 21-12 48-27 39 10Z" stroke="#a85c20" fill="#ffce49"/><path d="M0-29L13-10 0 6-13-10Z"/>'+star(-37,-20,.7)])
 const collar=wear(scarf,h,neck,[
 '<path d="M-24 1Q-48 6-42 44L-27 32-15 42-5 6M-27-8Q0-16 32-7L28 6 0 30-25 6Z"/><path d="M-17-2L0 15 19-2" fill="none" stroke="white"/>',
 '<circle r="20"/><circle r="15" fill="#ffdc72"/><path d="M0 17V7M-13-4H13"/><circle cy="6" r="3"/>',
 '<path d="M0 7Q-53 32-38-15L-5-6Q0-13 5-6L38-15Q53 32 0 7Z"/>'+star(0,0,1.3)])
 const back=wear(pack,combat?94:st===2?245:[294,262,246][p],270,[
 '<rect width="61" height="65" y="-21" rx="13"/><rect width="61" height="28" y="-23" rx="9"/><rect x="23" y="1" width="15" height="15" rx="4" fill="#ffd760"/>',
 '<g transform="rotate(26)"><rect y="-57" width="34" height="94" rx="7"/><ellipse cx="17" cy="-54" rx="17" ry="7" fill="#ffeeb3"/>'+star(17,-10,1)+'</g>',
 '<path d="M5 39V-57L73 1Q42 0 5 17Z"/>'+star(23,-14,1)])
 const path=trail==null?'':`<g class="petTrail" fill="${paint(trail)}">${trail===11?'<path d="M5 286Q54 393 375 311Q166 404 5 286" opacity=".8"/>':''}${[26,61,312,353].map((x,i)=>trail===3?`<path transform="translate(${x} ${278+i*15}) rotate(${i*42})" d="M0 18Q-23-1 6-18Q18 0 0 18" stroke="white" stroke-width="2"/>`:star(x,284+(i%2)*38,1.15,paint(trail))).join('')}</g>`
 const z=combat?1:[.74,.89,1][st]
 return `<svg class="model" aria-hidden="true" viewBox="0 0 380 380">
 <defs><image id="${n}" href="${src}" width="380" height="380"/><linearGradient id="${n}lid" x2="0" y2="1"><stop stop-color="${fur}"/><stop offset="1" stop-color="#fff3dd"/></linearGradient></defs>
 <g transform="translate(${190*(1-z)} ${370*(1-z)}) scale(${z})">
 <ellipse cx="190" cy="358" rx="122" ry="17" fill="#372750" opacity=".19"/>
 <g class="bodypet"><use href="#${n}"/>${eyes}
 <g class="mouth"><ellipse cx="${c}" cy="${m}" rx="25" ry="16" fill="transparent"/><path class="chew" transform="translate(${c} ${m}) scale(${st===2?.36:1})" d="M-24 -17q24 10 48 0q-24 69-48 0" fill="#ff8478" stroke="#963d3a" stroke-width="3"/></g>
 ${back}${collar}${head}${path}${combat?'<g class="limb">'+arm(p,st,n)+'</g>':""}
 <g class="shine">${star(76,108,.8)}${star(307,65,1.1)}${star(327,83,.5)}</g></g></g></svg>`
}

