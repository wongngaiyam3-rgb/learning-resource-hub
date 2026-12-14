export const pets=['雲朵小飛龍','晨曦小狐','月芽探險兔'],isles=['因數森林','倍數礦洞','天空城堡'],subjects=['最大公因數','最小公倍數','混合計算'],tiers=['入門','標準','挑戰'],boxes=['木箱','星銀箱','極光箱'],foods=['雲莓','星蜜梨','極光果'],quality=['普通','稀有','史詩'],items=['雲朵帽','旅人巾','布背囊','葉光','星環帽','星鈴','星圖筒','星點','極光冠','流光領','雲帆','極光帶'],limits=[3,4,5],counts=[5,5,6],xp=[30,45,60],bond=[2,6,12]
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
function wording({a,b,skill}){
 return a+' 和 '+b+' 的'+subjects[skill]+'是多少？'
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
 const skill=t===2?(first+i)%2:t,[a,b,g,l]=pair(skill,d,used),correct=skill?l:g
 const pool=skill?[a,b,a+b,b*2,a*2,l-b,l+b,l-a,2*l]:[...factors(a),...factors(b),g+1,g-1,2,3,4,5]
 const wrong=[...new Set(pool)].filter(n=>n>0&&n!==correct&&n<=(skill?[60,120,200][d]:b))
 const choices=[correct]
 while(choices.length<4&&wrong.length)choices.push(wrong.splice(rand(wrong.length),1)[0])
 for(let n=1;choices.length<4;n++)if(!choices.includes(n))choices.push(n)
 for(let j=3;j;j--){let k=rand(j+1);[choices[j],choices[k]]=[choices[k],choices[j]]}
 return {id:id(),skill,a,b,q:wording({a,b,skill}),choices,correct,...explain(a,b,skill,g,l),help:false,answer:null}
 })
}
export function rarity(d,n){return n<[8000,6000,4000][d]?0:n<[9800,9200,8200][d]?1:2}
function prize(s,r){
 let d=r.d,f=rarity(d,rand(10000)),k=rarity(d,rand(10000)),pool=[0,1,2,3].map(i=>4*k+i),newOnes=pool.filter(i=>!s.owned.includes(i)),item=pick(newOnes.length?newOnes:pool),dust=newOnes.length?0:[1,3,8][k]
 if(!dust)s.owned.push(item)
 s.dust+=dust;s.food[f]+=d+1;s.xp+=xp[d]
 return {f,item,dust,before:s.xp-xp[d],after:s.xp,seen:false}
}
function check(x,m='操作未能完成，請重新同步。'){if(!x)throw Error(m)}
const three=x=>[0,1,2].includes(x)
export function play(s,a,date=day()){
 if(a.type==='adopt'){check(s.pet===null&&three(a.pet),'每人只能領養一隻夥伴。');s.pet=a.pet;s.birthday=date;return}
 check(three(s.pet))
 let r=s.active
 switch(a.type){
 case 'start':
 check(!r&&three(a.t)&&three(a.d))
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
   if(q.q===wording(q)&&!q.why?.includes('÷')&&!q.hint?.includes('整除'))continue
   q.q=wording(q)
   const g=gcd(q.a,q.b),info=explain(q.a,q.b,q.skill,g,q.a/g*q.b)
   if('hint' in q)q.hint=info.hint
   if('why' in q)q.why=info.why
  }
 }
 return out
}

