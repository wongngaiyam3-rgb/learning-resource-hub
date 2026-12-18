export const pets=['雲朵小飛龍','晨曦小狐','月芽探險兔'],isles=['因數森林','倍數礦洞','天空城堡','晨曦氣球','星夜氣球'],subjects=['最大公因數','最小公倍數','混合計算','除法','乘法'],tiers=['入門','標準','挑戰'],boxes=['木箱','星銀箱','極光箱'],foods=['雲莓','星蜜梨','極光果'],quality=['普通','稀有','史詩'],items=['雲朵帽','旅人巾','布背囊','葉光','星環帽','星鈴','星圖筒','星點','極光冠','流光領','雲帆','極光帶'],limits=[3,4,5],counts=[5,5,6],xp=[30,45,60],bond=[2,6,12]
export const day=()=>new Date(Date.now()+28800000).toISOString().slice(0,10),stage=x=>x<360?0:x<1800?1:2
const id=()=>crypto.randomUUID()
export const initial=()=>({pet:null,xp:0,bond:0,dust:0,owned:[],gear:[null,null,null,null],colors:[],food:[0,0,0],runs:[],claims:{},active:null,rev:0})
function rand(n){let x;do{x=crypto.getRandomValues(new Uint32Array(1))[0]}while(x>=4294967296-4294967296%n);return x%n}
const pick=a=>a[rand(a.length)]
export function gcd(a,b){while(b)[a,b]=[b,a%b];return a}
const factors=n=>Array.from({length:n},(_,i)=>i+1).filter(i=>n%i===0)
function pair(t,d,used){
 let cap=[20,50,99][d],max=[40,90,180][d]
 for(let k=0;k<1000;k++){
 let a=2+rand(cap-1),b=2+rand(cap-1);if(a>b)[a,b]=[b,a]
 let g=gcd(a,b),l=a/g*b
 if(a===b||used.has(a+'-'+b)||t===1&&(l>max||l/a>[5,8,12][d]))continue
 if(t===0&&g===1&&d===0&&k<35)continue
 if(t===1&&g===1&&d>0&&k<12)continue
 if(d&&b<cap*.3&&k<20)continue
 used.add(a+'-'+b);return [a,b,g,l]
 }
 for(let a=2;a<15;a++)if(!used.has(a+'-'+a*2)){used.add(a+'-'+a*2);return [a,a*2,a,a*2]}
}
export function questionText({a,b,skill}){
 if(skill===3)return a+' ÷ '+b+' ＝ ？'
 if(skill===4)return a+' × '+b+' ＝ ？'
 return a+' 和 '+b+' 的'+subjects[skill]+'是多少？'
}

export function topicDescription(topic,difficulty){
 if(topic===2)return '混合計算（最大公因數、最小公倍數）'
 if(topic<3)return subjects[topic]
 const forms=topic===3?['兩位數 ÷ 一位數','三位數 ÷ 兩位數']:['兩位數 × 一位數','兩位數 × 兩位數']
 const label=difficulty===1?forms.join('、'):forms[difficulty===0?0:1]
 return topic===3?label+'（整除）':label
}

function between(low,high){
 return low+rand(high-low+1)
}

function operands(skill,large,used){
 // Generate the dividend from a divisor and quotient so all answers are integers.
 for(let attempt=0;attempt<80;attempt++){
  let a,b
  if(skill===3){
   b=large?between(11,89):between(2,9)
   const min=Math.max(large?3:2,Math.ceil((large?100:10)/b))
   const max=Math.floor((large?999:99)/b)
   a=b*between(min,max)
  }else{
   a=between(11,99)
   b=large?between(11,99):between(2,9)
  }
  const key=skill===4&&a<b?b+'-'+a:a+'-'+b
  if(used.has(key))continue
  used.add(key)
  return [a,b]
 }
 // A bounded fallback also keeps a round distinct if a random source repeats.
 for(let n=12;n<22;n++){
  const b=large?11:2
  const a=skill===3?n*b:n
  if(!used.has(a+'-'+b)){
   used.add(a+'-'+b)
   return [a,b]
  }
 }
}

function arithmeticSteps(a,b,skill){
 if(skill===3){
  const quotient=a/b
  const tens=Math.floor(quotient/10)*10
  if(!tens){
   return {
    hint:'想一想，'+b+' 乘多少等於 '+a+'？可以先試乘 5，再調整。',
    why:b+' × '+quotient+' ＝ '+a+'，所以 '+a+' ÷ '+b+' ＝ '+quotient+'。'
   }
  }
  const rest=a-tens*b
  return {
   hint:'先算 '+b+' × 10，看看 '+a+' 裏有多少組這樣的數，再算商的個位。',
   why:rest
    ? b+' × '+tens+' ＝ '+(b*tens)+'，餘下 '+rest+'。'+rest+' ÷ '+b+' ＝ '+rest/b+'，所以商是 '+tens+' ＋ '+rest/b+' ＝ '+quotient+'。'
    : b+' × '+tens+' ＝ '+a+'，所以商是 '+tens+'。'
  }
 }
 const split=b<10?a:b
 const factor=b<10?b:a
 const tens=split-split%10,ones=split%10
 return {
  hint:'把 '+split+' 拆成 '+tens+' 和 '+ones+'，分別乘 '+factor+'，再把兩個積相加。',
  why:factor+' × '+tens+' ＝ '+factor*tens+'，'+factor+' × '+ones+' ＝ '+factor*ones+'。合起來是 '+factor*tens+' ＋ '+factor*ones+' ＝ '+a*b+'。'
 }
}

function arithmeticQuestion(skill,large,used){
 const [a,b]=operands(skill,large,used)
 const correct=skill===3?a/b:a*b
 const offsets=skill===3?[1,2,3,5,10]:[1,10,100,a,b,a*10,b*10]
 const wrong=[...new Set(offsets.flatMap(n=>[correct-n,correct+n]))]
  .filter(n=>n>0&&n<(skill===3?a:10000))
 const choices=[correct]
 while(choices.length<4)choices.push(wrong.splice(rand(wrong.length),1)[0])
 for(let j=3;j>0;j--){
  const k=rand(j+1)
  ;[choices[j],choices[k]]=[choices[k],choices[j]]
 }
 return {id:id(),skill,a,b,q:questionText({a,b,skill}),choices,correct,
  ...arithmeticSteps(a,b,skill),help:false,answer:null}
}
function explain(a,b,skill,g,l){
 const multiples=n=>Array.from({length:l/n},(_,i)=>n*(i+1)).join('、')
 const hint=skill?'從 '+b+' 開始，逐個列出它的倍數，找出第一個也是 '+a+' 的倍數的數。':'先列出 '+a+' 的所有因數，再圈出同時是 '+b+' 的因數的數，選出最大的一個。'
 const why=skill?a+' 的倍數有 '+multiples(a)+'……。'+b+' 的倍數有 '+multiples(b)+'……。第一個相同的數是 '+l+'，所以最小公倍數是 '+l+'。':a+' 的因數有 '+factors(a).join('、')+'。'+b+' 的因數有 '+factors(b).join('、')+'。公因數有 '+factors(g).join('、')+'，所以最大公因數是 '+g+'。'
 return {hint,why}
}
export function questions(t,d){
 const used=new Set(),first=rand(2)
 return Array.from({length:counts[d]},(_,i)=>{
 if(t===3||t===4){
  const large=d===2||(d===1&&(first+i)%2===1)
  return arithmeticQuestion(t,large,used)
 }
 const skill=t===2?(first+i)%2:t,[a,b,g,l]=pair(skill,d,used),correct=skill?l:g
 const pool=skill?[a,b,a+b,b*2,a*2,l-b,l+b,l-a,2*l]:[...factors(a),...factors(b),g+1,g-1,2,3,4,5]
 const wrong=[...new Set(pool)].filter(n=>n>0&&n!==correct&&n<=(skill?[60,120,200][d]:b))
 const choices=[correct]
 while(choices.length<4&&wrong.length)choices.push(wrong.splice(rand(wrong.length),1)[0])
 for(let n=1;choices.length<4;n++)if(!choices.includes(n))choices.push(n)
 for(let j=3;j;j--){let k=rand(j+1);[choices[j],choices[k]]=[choices[k],choices[j]]}
 return {id:id(),skill,a,b,q:questionText({a,b,skill}),choices,correct,...explain(a,b,skill,g,l),help:false,answer:null}
 })
}
// Each chest rolls once for the entire bundle, then separately for each quality.
export const itemChance=[80,90,95]
export const qualityChance=[[80,18,2],[60,32,8],[40,42,18]]
export function rarity(d,n){
 const [common,rare]=qualityChance[d]
 if(n<common*100)return 0
 if(n<(common+rare)*100)return 1
 return 2
}
function prize(s,r){
 const d=r.d
 const before=s.xp
 s.xp+=xp[d]
 const receipt={before,after:s.xp,seen:false}
 if(rand(100)>=itemChance[d])return {...receipt,empty:true}

 const f=rarity(d,rand(10000))
 const rank=rarity(d,rand(10000))
 const pool=[0,1,2,3].map(i=>4*rank+i)
 const missing=pool.filter(i=>!s.owned.includes(i))
 const item=pick(missing.length?missing:pool)
 const dust=missing.length?0:[1,3,8][rank]
 if(!dust)s.owned.push(item)
 s.dust+=dust
 s.food[f]+=d+1
 return {...receipt,f,item,dust}
}
function check(x,m='操作未能完成，請重新同步。'){if(!x)throw Error(m)}
const three=x=>[0,1,2].includes(x)
export function play(s,a,date=day()){
 if(a.type==='adopt'){check(s.pet===null&&three(a.pet),'每人只能領養一隻夥伴。');s.pet=a.pet;s.birthday=date;return}
 check(three(s.pet))
 let r=s.active
 switch(a.type){
 case 'start':
 check(!r&&Number.isInteger(a.t)&&a.t>=0&&a.t<subjects.length&&three(a.d))
 s.active={id:id(),t:a.t,d:a.d,practice:!!s.claims[date+'/'+a.t]||!!a.practice,i:0,score:0,qs:questions(a.t,a.d),started:Date.now()};break
 case 'leave':check(r&&a.id===r.id);s.active=null;break
 case 'hint':case 'answer':{
 check(r&&r.qs[r.i]?.id===a.id)
 let q=r.qs[r.i]
 if(a.type==='hint'){q.help=true;break}
 check(q.choices.includes(a.answer))
 q.answer=a.answer;q.ms=Math.min(3600000,Math.max(0,Date.now()-(r.last||r.started)));r.last=Date.now()
 if(q.answer===q.correct)r.score++
 r.i++
 if(r.i===r.qs.length){
 r.pass=r.score>=limits[r.d];r.date=date
 let key=date+'/'+r.t
 if(!r.practice&&r.pass&&!s.claims[key]){s.claims[key]=r.id;r.reward=prize(s,r)}
 s.runs.unshift(r);s.active=null
 }break}
 case 'reveal':{let found=s.runs.find(x=>x.id===a.id);check(found?.reward);found.reward.seen=true;break}
 case 'feed':check(three(a.i)&&s.food[a.i]>0,'這份食物已經吃完了。');s.food[a.i]--;s.bond+=bond[a.i];break
 case 'wear':check(s.owned.includes(a.i));s.gear[a.i%4]=s.gear[a.i%4]===a.i?null:a.i;break
 case 'dye':check(s.owned.includes(a.i)&&!s.colors.includes(a.i)&&s.dust>=12);s.dust-=12;s.colors.push(a.i);break
 default:throw Error('未知操作')
 }
}
export function view(s){
 let out=structuredClone(s)
 if(out.active)out.active.qs=out.active.qs.slice(0,out.active.i+1).map(q=>{
 if(q.answer===null){delete q.correct;delete q.why;if(!q.help)delete q.hint}
 return q
 })
 out.runs=out.runs.filter((r,i)=>i<40||r.reward&&!r.reward.seen)
 // Reword saved games for display only. Keep their original IDs, choices and scoring.
 for(const r of [out.active,...out.runs]){
  if(!r)continue
  for(const q of r.qs){
   if(q.skill===3||q.skill===4)continue
   if(q.q===questionText(q)&&!q.why?.includes('÷')&&!q.hint?.includes('整除'))continue
   q.q=questionText(q)
   const g=gcd(q.a,q.b),info=explain(q.a,q.b,q.skill,g,q.a/g*q.b)
   if('hint' in q)q.hint=info.hint
   if('why' in q)q.why=info.why
  }
 }
 return out
}

