// Local pivots in the 380-unit artboard. Each joint inherits its parent's transform.
// The underpainting restores the part of the torso hidden by the resting front leg.
const joints=[
 [[233,228,23,'#66d7b4','M216 223L248 214Q263 234 245 251L220 261Q198 256 216 223Z'],
  [273,258,25,'#fc9e42','M259 257Q293 241 298 281L286 312 251 306Q230 292 259 257Z'],
  [264,243,25,'#ffe1d4','M240 236Q281 218 290 259L279 292 233 293Q211 275 240 236Z']],
 [[237,230,23,'#55ccaf','M226 200L267 179Q287 223 242 252Q219 250 226 200Z'],
  [249,230,22,'#ed812c','M226 218L266 218Q285 244 265 272Q234 280 218 240Z'],
  [213,247,20,'#eebdae','M192 235Q218 221 230 242L235 274Q202 274 192 235Z']],
 [[229,179,15,'#9d1232','M220 189L246 174L272 237L259 258 231 250 225 214Z'],
  [226,206,14,'#773126','M216 212L244 206 259 272 248 287 224 283Z'],
  [226,204,13,'#653a86','M215 214L243 202 258 262 234 267Z']]
]
export function arm(p,stage,n){
 const [x,y,r,bg,patch]=joints[stage][p]
 const [light,dark,edge,pad]=[
  ['#b5ffe8','#229e99','#135361','#ff968e'],
  ['#ffb43d','#d45519','#68261a','#ffb59c'],
  ['#fffdf4','#f4b9b2','#78405e','#ff9ab4']][p]
 const fur='url(#'+n+'fur)',gold='url(#'+n+'gold)',length=[45,55,59][stage]
 const hand=p===1&&stage?'#8d4221':fur
 return `<defs>
 <linearGradient id="${n}fur" x2="0" y2="1"><stop stop-color="${light}"/><stop offset=".55" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
 <linearGradient id="${n}gold" x2="0" y2="1"><stop stop-color="#fff6a0"/><stop offset=".4" stop-color="#ffaf18"/><stop offset=".7" stop-color="#ffed78"/><stop offset="1" stop-color="#b75013"/></linearGradient></defs>
 <path d="${patch}" fill="${bg}"/>
 <g transform="translate(${x} ${y})" fill="${fur}" stroke="${edge}" stroke-width="2.8" stroke-linejoin="round">
 <g class="joint shoulder">
 <rect x="-15" y="-${r}" rx="${r}" width="${length+29}" height="${2*r}"/>
 <g transform="translate(${length} 0)"><g class="joint elbow">
 <rect x="-13" y="-${r}" width="${length+22}" height="${r*2}" rx="${r}"/>
 <circle r="${r-2}" stroke="none"/>
 ${stage?'<path d="M5 -20L41 -23 41 23 5 20 14 0Z" fill="'+gold+'" stroke="#92531f"/><path d="M12 0L27-11 38 0 27 11Z" fill="'+dark+'"/>':''}
 <g transform="translate(${length} 0)"><g class="joint wrist">
 <g class="pawFan" fill="${hand}">
 <ellipse cx="12" rx="31" ry="30"/>
 ${[-1,0,1].map(i=>`<g transform="translate(${i?30:40} ${i*21})"><ellipse rx="15" ry="13"/><ellipse rx="8" ry="7" fill="${pad}" stroke="none"/></g>`).join('')}
 <path d="M19-5C32 9 16 25 5 16Q-11 14-6 0Q-10-17 6-16Q18-18 19-5" fill="${pad}" stroke="none"/>
 <ellipse cx="9" cy="-9" rx="6" ry="3" fill="white" opacity=".7" stroke="none"/>
 </g></g></g></g></g></g></g>`
}
export function reach(p,st){
 return (joints[st][p][0]+[90,110,118][st]+66-190)/380
}
