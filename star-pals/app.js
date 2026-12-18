import {startBlinks,smile,meal} from './faces.js?v=109'
startBlinks()
import {catalogue,examine} from './codex.js?v=115'
import {jewel} from './treasures.js?v=107'
let shelf=0,entry=0,tryStage=0,shelfScroll=0
function showEntry(){modal(examine(s,entry,shelf,tryStage),true)}
import {reach} from './rig.js'
import {pets,isles,subjects,topicDescription,tiers,boxes,foods,quality,itemChance,qualityChance,items,limits,counts,xp,bond,stage,day,initial,play,view} from './core.js?v=115'
import {pet,icon,fruit} from './art.js?v=109'
import art from './arena.js'
const $=s=>document.querySelector(s),app=$('#app'),pop=$('#pop'),toast=$('#toast'),base='https://nltqzuhubqhwtfxwuupr.supabase.co',apikey='sb_publishable_lnFCcbPSjbJg_z6QG-KZUw__n6rnwll',key='islepals_v1',demoKey='isle_guest_v1'
let actionTimer,offlineCopy=null, s=null,session=JSON.parse(sessionStorage.getItem(key)||'null'),guest=false,today=day(),screen='title',busy=false,topic=0,tier=1,which=0,phase=0,fit=-1,showFood=false,review=null,selected=null,fxTimer,timer,voice=false,context,lastTouch=Date.now(),authMode='login',profile=null,reminder=false
const stages=['幼年期','少年期','成熟期'],label=['頭飾','頸飾','背飾','軌跡'],modes=['摸摸頭','碰掌','迎接','合照'],escaped=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),claimed=t=>!!s.claims[today+'/'+t],button=(id,txt,cls='btn')=>'<button type="button" class="'+cls+'" data-act="'+id+'">'+txt+'</button>',round=(id,name,i=id)=>'<button data-act="'+id+'" class="round" aria-label="'+name+'" title="'+name+'">'+icon(i)+'</button>',meter=x=>'<div class="meter"><i style="width:'+Math.min(100,x*100)+'%"></i></div>',tex=(k,v)=>'<div class="row"><span>'+k+'</span><strong>'+v+'</strong></div>'
function tell(msg){clearTimeout(timer);if(pop.open)pop.append(toast);else document.body.append(toast);toast.textContent=msg;toast.className='show';timer=setTimeout(()=>toast.className='',3800)}
function shut(){if(pop.contains(toast))document.body.append(toast);pop.close()}
function modal(html,wide=false,lock=false){
 if(pop.contains(toast))document.body.append(toast)
 pop.className=wide?'widebox':'';pop.dataset.lock=lock?'1':'';pop.innerHTML=(lock?'':'<button class="close" data-act="close" aria-label="關閉">×</button>')+html
 if(!pop.open)pop.showModal();pop.scrollTop=0
}
pop.oncancel=e=>{if(pop.dataset.lock||busy)e.preventDefault()}
function sound(notes=[523,659]){
 if(!voice)return
 try{context??=new AudioContext();context.resume();notes.forEach((n,i)=>{let osc=context.createOscillator(),a=context.createGain(),t=context.currentTime+.115*i;osc.frequency.value=n;a.gain.setValueAtTime(.034,t);a.gain.exponentialRampToValueAtTime(.0001,t+.28);osc.connect(a).connect(context.destination);osc.start(t);osc.stop(t+.3)})}catch{}
}
const soundBtn=()=>round('sound',voice?'關閉聲音':'開啟聲音',voice?'sound':'mute')
function bar(name='',back='home'){return '<header>'+(name?button(back,icon('back')+name,'pill'):'<div class="brand">'+icon('compass')+'<span>星空夥伴</span></div>')+'<div class="tools">'+soundBtn()+round('help','玩法說明')+(s?round('settings','帳戶及設定','gear'):'<a class="pill teacherEntry" href="./teacher.html">教師</a>'+button('login',icon('user')+'登入','pill'))+'</div></header>'}
function title(){
 screen='title';s=null
 app.innerHTML='<div class="hero">'+bar()+'<div class="starfield" aria-hidden="true">'+Array.from({length:19},(_,i)=>'<i style="top:'+((i*53)%61+10)+'%;left:'+((i*71)%95+2)+'%;animation-delay:-'+i*.33+'s;font-size:'+(12+i%3*7)+'px">✦</i>').join('')+'</div><div class="logo"><b class="spark left">✦</b><h1>浮空島<span>數學</span>冒險</h1><b class="spark">✦</b><div class="ribbon"><i>✦</i> 星空夥伴 <i>✦</i></div></div><img class="trio" src="trio.webp" alt="晨曦小狐、雲朵小飛龍和月芽探險兔"><div class="col start">'+button('register',icon('compass')+'開始冒險<b>›</b>','btn gold big')+button('guest',icon('play')+(localStorage.getItem(demoKey)?'繼續試玩':'訪客試玩'),'pill')+'</div></div>'
}
const errors={CLASS:'請選擇有效班別和學號。',FORMAT:'密碼最少 12 個字元，最多 72 位元組。',MISSING:'這個學號尚未設定密碼。請按「首次登入 · 設定密碼」。',OCCUPIED:'這個學號已有密碼。請返回登入或請老師協助。',EXPIRED:'重設連結已過期或已使用，請老師重新發出。',CONFLICT:'這個學號有重複的舊紀錄，請老師核對。',ROSTER:'班別或學號已更新，請重新登入。',NEWPASS:'請設定有別於臨時密碼的新密碼，最少 12 個字元，最多 72 位元組。',LIMIT:'嘗試次數太多，請於 10 分鐘後再試。',TAKEN:'無法使用這個帳號，請更改或登入。',LOGIN:'未能登入，請檢查班別、學號和密碼。',STALE:'另一台裝置已更新進度。已同步，請確認後再操作。',AUTH:'登入已過期，請重新登入。',SERVER:'暫時未能連接，請稍後再試。'}
async function request(url,body,extra={}){
 let c=new AbortController(),timeout=setTimeout(()=>c.abort(),14000)
 try{const res=await fetch(base+url,{method:'POST',signal:c.signal,headers:{'Content-Type':'application/json',apikey,...extra},body:JSON.stringify(body)});let x=await res.json();if(!res.ok)throw Error(x.msg||x.message||'SERVER');return x}finally{clearTimeout(timeout)}
}
async function cloud(action,fields={}){
 const body={action,...fields,token:session?.token}
 let r=await request('/functions/v1/star-pals',body).catch(e=>{if(action==='play')return request('/functions/v1/star-pals',body);throw e})
 if(r.error)throw Error(r.error)
 return r
}
function update(r){if(r.staff)throw Error('請使用教師入口登入。');profile=r.profile;s=r.state;today=r.today}
function local(){return JSON.parse(localStorage.getItem(demoKey)||'null')||initial()}
function readGuest(){let x=local();s=view(x);today=day()}
async function change(type,props={}){
 const cmd={type,...props}
 if(offlineCopy){if(type==='start')cmd.practice=true;if(!['answer','hint','start','leave'].includes(type))throw Error('請先恢復連線。');play(s,cmd);return}
 if(guest){let x=local();if(s.rev!==x.rev)throw Error('STALE');play(x,cmd);x.rev++;localStorage.setItem(demoKey,JSON.stringify(x));readGuest()}
 else update(await cloud('play',{rev:s.rev,op:crypto.randomUUID(),cmd}))
}
function exit(){offlineCopy=null;shut();guest=false;sessionStorage.removeItem(key);session=null;showFood=false;review=null;title()}
const classOptions=['4A','4B','4C']
const seatOptions=Array.from({length:25},(_,i)=>String(i+1))
let lastSeat={}
function seatSelect(label,name,values){
 const options=values.map(value=>'<option '+(lastSeat[name]===value?'selected':'')+'>'+value+'</option>').join('')
 return '<label>'+label+'<select required name="'+name+'"><option value="">選擇'+label+'</option>'+options+'</select></label>'
}
let resetCode=null
function auth(mode='seatLogin'){
 authMode=mode
 if(mode==='recover'){
  modal('<h2>忘記密碼</h2><p>請告訴老師你的班別及學號。老師會私下給你一條重設連結，讓你自己設定新密碼。</p>'+button('login','返回登入'))
  return
 }
 const create=mode==='seatCreate',reset=mode==='seatRedeem',change=mode==='seatChange'
 const title=create?'首次登入 · 設定密碼':reset||change?'設定新密碼':'學生登入'
 const fields=reset?'':'<div class="classPick">'+seatSelect('班別','room',classOptions)+seatSelect('學號','seat',seatOptions)+'</div>'
 const pass=(name,label,autocomplete)=>'<label>'+label+'<input name="'+name+'" required type="password" minlength="12" autocomplete="'+autocomplete+'"></label>'
 const info=create?'請選自己的班別及學號，並設定日後登入用的密碼。':reset?'請設定新密碼，最少 12 個字元。':change?'請輸入原有臨時密碼及新密碼。':''
 modal('<h2>'+title+'</h2>'+(info?'<p class="sub">'+info+'</p>':'')+'<form id="auth">'+fields+
  pass('pass',change?'臨時密碼':create||reset?'新密碼':'密碼',create||reset?'new-password':'current-password')+
  (change?pass('newPass','新密碼','new-password'):'')+
  (create||reset?pass('confirm','再次輸入新密碼','new-password'):'')+
  '<p class="pwHint">請勿使用常用密碼，或重用學校及其他網站的密碼。</p>'+
  (create?'<label><input type="checkbox" required> 我已獲家長或老師同意使用。</label>':'')+
  '<div id="err" class="error" role="alert"></div><button class="btn gold wide">'+(create?'設定密碼並登入':title)+'</button></form>'+
  (mode==='seatLogin'?button('firstSeat','首次登入 · 設定密碼','link')+button('recover','忘記密碼','link'):button('login','返回登入','link'))+
  button('privacy','私隱說明','link'))
}
async function submit(form){
 const {confirm,...fields}=Object.fromEntries(new FormData(form))
 if(fields.room)lastSeat={room:fields.room,seat:fields.seat}
 if(confirm!==undefined&&confirm!==fields.pass)throw Error('兩次輸入的密碼不同，請重新輸入。')
 if(authMode==='seatRedeem')fields.code=resetCode
 const r=await cloud(authMode,fields)
 if(r.changeRequired){
  auth('seatChange')
  $('#auth input[name="pass"]').value=fields.pass
  $('#auth input[name="newPass"]').focus()
  return
 }
 if(r.changed){
  resetCode=null
  if(session)exit()
  auth()
  tell('新密碼已設定，請用新密碼登入。')
  return
 }
 session={token:r.ticket}
 sessionStorage.setItem(key,JSON.stringify(session))
 guest=false;update(r);enter()
}
function enter(){shut();lastTouch=Date.now();which=0;phase=0;showFood=false;review=null;if(s.pet===null)return choose()
 home();let box=s.runs.find(x=>x.reward&&!x.reward.seen)
 if(box)reward(box)
 else if(s.active)modal('<h2>繼續冒險嗎？</h2><p>'+isles[s.active.t]+' · 已完成 '+s.active.i+' 題</p>'+button('battle','繼續挑戰','btn gold')+button('close','稍後再去','link'))
}
const center=(html,back='',wide=false)=>'<div class="screen">'+bar(back,screen==='pick'?'logout':'home')+'<div class="center"><section class="panel '+(wide?'widebox':'')+'">'+html+'</section></div></div>'
function choose(){
 screen='pick'
 app.innerHTML=center('<h2>選擇你的星空夥伴</h2><p>點一下打招呼。每個帳戶只能養一隻，能力和獎勵都相同。</p><div class="pick">'+pets.map((name,i)=>button('pick:'+i,pet(i,phase)+'<b>'+name+'</b><small>'+['拍翼吐雲','搖尾畫星','跳躍留光'][i]+'</small>','choice '+(i===which?'on':''))).join('')+'</div><div class="tabs">'+stages.map((v,i)=>button('phase:'+i,v,'tab '+(phase===i?'on':''))).join('')+'</div><small>預覽成長外觀，領養時由幼年期開始。</small><div class="flex adoptActions">'+galleryButton(which)+button('demo:'+(which*3+phase),'試招','pill')+button('confirm','選擇'+pets[which],'btn gold')+'</div>','離開',true)
}
function home(){
 screen='home';let st=stage(s.xp),base=[0,360,1800][st],limit=[360,1800,1800][st],g=s.active
 app.innerHTML='<div class="home"><header><div class="level"><div class="row"><strong>'+pets[s.pet]+'</strong>'+button('demo:'+(s.pet*3+st),stages[st]+' · 試招 ›','tryout')+'</div>'+meter(st===2?1:(s.xp-base)/(limit-base))+'<div class="row tiny"><span>'+s.xp+(st===2?'':' / '+limit)+' XP</span><span>'+icon('heart')+' '+s.bond+'</span></div></div><div class="tools">'+button('book',guest?'試玩紀錄':'學習冊','pill')+soundBtn()+round('settings','設定','gear')+'</div></header><div class="guides">'+button('atlas:0',icon('book')+'道具圖鑑','pill')+galleryButton(s.pet)+'</div><button class="buddy" data-act="pat" aria-label="摸摸夥伴">'+pet(s.pet,st,s.gear,s.colors)+'<span class="bubble">'+(showFood?'把食物拖到嘴邊，或點一下餵我！':g?'繼續剛才的挑戰吧！':s.xp?'今天一起去哪座島？':'摸摸我，然後一起冒險吧！')+'</span></button>'+(showFood?'<div class="feeding flex">'+foods.map((v,i)=>'<button class="pill" data-act="eat:'+i+'" '+(s.food[i]?'':'disabled')+'>'+fruit(i)+v+' ×'+s.food[i]+'</button>').join('')+'</div>':'')+'<div class="dock">'+button('food',icon('feed')+(showFood?'收起':'餵食'),'pill')+button('wear',icon('wear')+'換裝','pill')+button('map',icon('compass')+(g?'繼續冒險':'去冒險'),'btn gold')+button('bag',icon('bag')+'背包','pill')+'</div></div>'
}
function animate(kind,msg){
 const b=$('.buddy');if(!b)return
 clearTimeout(fxTimer);b.className='buddy '+kind;b.querySelector('.bubble').textContent=msg
 if(kind==='pat'||kind==='wavehi')smile(b)
 fxTimer=setTimeout(()=>{b.className='buddy'},1100)
}
function centerOf(el){
 if(!el)return
 const r=el.getBoundingClientRect()
 return {x:r.left+r.width/2,y:r.top+r.height/2}
}
async function feed(i,from,viaBook){
 if($('.buddy.eat')||$('.dining'))return
 await change('feed',{i})
 if(viaBook){shut();showFood=false}
 home()
 const b=$('.buddy'),speech=b.querySelector('.bubble')
 b.classList.add('eat')
 const buttons=[...document.querySelectorAll('.feeding [data-act^="eat:"]:enabled')]
 buttons.forEach(el=>el.disabled=true)
 speech.textContent='啊嗚～'
 meal(b,fruit(i),from,sound,()=>{
   buttons.forEach(el=>el.disabled=false);b.classList.remove('eat')
   speech.textContent=['雲莓好香！','星蜜梨好甜！','極光果好好吃！'][i]+' 親密值 +'+bond[i]
 })
}
function tasting(id){
 const p=Math.floor(id/3),st=id%3
 const tabs=(ns,selected,code)=>'<div class="tabs models">'+ns.map((name,i)=>button('taste:'+code(i),name,'tab '+(selected===i?'on':''))).join('')+'</div>'
 modal('<h2>餵食預覽</h2>'+tabs(pets,p,i=>i*3+st)+'<div class="taster tone'+p+'">'+pet(p,st,p===s.pet?s.gear:[],p===s.pet?s.colors:[])+'</div>'+tabs(stages,st,i=>p*3+i)+'<div class="samples">'+foods.map((v,i)=>button('sample:'+i,fruit(i)+v,'ghost')).join('')+'</div><p class="sub">點選食材觀看動作，不會消耗食材或增加親密值。</p>'+button('demo:'+id,'返回試招','link'))
}
function map(){
 shut();screen='map';review=null;showFood=false
 let n=subjects.filter((_,i)=>claimed(i)).length
 app.innerHTML='<div class="map">'+bar('家園')+isles.map((v,i)=>button('isle:'+i,v+'<small>'+subjects[i]+'</small><em>'+(s.active?.t===i?'繼續挑戰':offlineCopy?'離線練習':claimed(i)?'✓ 今日已領':'◆ 今日可得一箱')+'</em>','island i'+i+(claimed(i)?' done':''))).join('')+'<div class="mapfoot"><div class="level">今日寶箱　'+n+' / '+subjects.length+'　 ·　香港零時更新</div><div class="flex" style="margin-top:12px">'+(offlineCopy?button('resumeOnline','返回原有進度','pill'):button('list','課題清單','pill'))+button('book','學習冊','pill')+'</div></div></div>'
}
function prepare(t){
 topic=t;let r=s.active
 if(r)return modal('<h2>'+isles[r.t]+'進行中</h2><p>你已完成 '+r.i+' / '+counts[r.d]+' 題。放棄後可改選其他任務。</p>'+button('battle','繼續原來的挑戰','btn gold')+button('abandon','放棄這一局','link'))
 let done=claimed(t)||!!offlineCopy,d=tier
 modal('<h2>'+isles[t]+'</h2><p>小四 · '+topicDescription(t,d)+'</p><div class="tabs">'+tiers.map((v,i)=>button('tier:'+i,v,'tab '+(tier===i?'on':''))).join('')+'</div><div class="paper">'+tex('通關條件',counts[d]+' 題答對 '+limits[d]+' 題')+tex('時間','不限時')+(done?'<p>本次為練習，不會另發寶箱。</p>':tex('寶箱',boxes[d])+tex('寵物經驗','+'+xp[d]+' XP')+tex('食材及裝飾',itemChance[d]+'%')+tex('只獲寵物經驗',(100-itemChance[d])+'%'))+'</div>'+(done?'':'<p class="sub">每個課題每日一箱。首次過關決定獎勵，切換難度也不會再派箱。</p><details><summary>查看抽取機率</summary>每箱必得寵物經驗。抽中道具時，可得 '+(d+1)+' 份同款食材和 1 件裝飾。兩者分開抽取品質，普通、稀有、史詩各佔 '+qualityChance[d].join('%、')+'%。已集齊該品質的裝飾會換成星砂。</details>')+button('start',done?'再練一次':'開始冒險','btn gold wide'))
}
function battle(){
 shut();screen='battle'
 let r=s.active||s.runs[0],q=review||r.qs[r.i],ok=review&&q.answer===q.correct,
 j=review?r.i:r.i+1,st=stage(s.xp)
 const msg=review?(ok?['答對了！','好厲害！','做得好！','真細心！','漂亮！','繼續加油！','太棒了！']:['再想一想','一起看看','差一點！','不要放棄','慢慢來','下次再試','繼續努力'])[j%7]:''
 const extra=!review&&r.i>=2&&r.qs.slice(r.i-2,r.i).every(a=>a.answer!==a.correct)?'<p class="sub">一起想一想。可先用下面的提示，看看第一步怎樣算。</p>':''
 const detail=review?'<div class="note"><b>'+(ok?'答對了！':'正確答案是 '+q.correct+'。')+'</b> '+q.why+'</div>'+button('next',s.active?'下一題':'查看結果','btn gold wide'):q.help?'<div class="note">'+q.hint+'</div>':extra+button('hint','給我提示','ghost')
 app.innerHTML='<div class="screen">'+bar('暫停')+'<div class="center"><section class="panel quest"><div class="row" style="margin:0 3px 10px"><span>'+isles[r.t]+' · '+tiers[r.d]+(r.practice?'練習':'')+'</span><span class="badge">第 '+j+' / '+counts[r.d]+' 題</span></div>'+arena(s.pet,st,r.t,ok,msg)+'<div class="row tiny"><span>答對 '+r.score+' 題</span><span>距通關還差 '+Math.max(0,limits[r.d]-r.score)+' 題</span></div><h2 class="question">'+q.q+'</h2><div class="answers">'+q.choices.map((v,i)=>'<button class="answer '+(review?(v===q.correct?'good':v===q.answer?'bad':''):'')+'" data-act="answer:'+v+'" '+(review?'disabled':'')+'><i>'+'ABCD'[i]+'</i>'+v+'</button>').join('')+'</div>'+detail+'</section></div></div>'
}
function result(){
 review=null;let r=s.runs[0];screen='result'
 app.innerHTML=center('<h2>'+(r.pass?'成功過關！':'再接再厲！')+'</h2><p>'+subjects[r.t]+' · '+tiers[r.d]+'</p><div class="paper"><h2>'+r.score+' / '+r.i+'</h2>首次作答正確題數</div>'+(r.reward?'<div class="chestIcon">'+jewel(15+r.d)+'</div>'+button('reveal', '打開'+boxes[r.d],'btn gold wide'):r.pass?'<p>練習完成，這次沒有新寶箱。</p>':'<p>需要答對 '+limits[r.d]+' 題。看看解說後再試吧！</p>'+button('retry','再試一次','btn gold'))+'<div class="actions">'+button('detail:0','本局解析','link')+button('map','返回地圖','link')+'</div>','家園')
}
function reward(r){
 if(!r.reward.seen)return modal('<h2>你有一個'+boxes[r.d]+'</h2><div class="chestIcon">'+jewel(15+r.d)+'</div><p>'+subjects[r.t]+' · '+r.date+'</p>'+button('open:'+r.id,'立即開箱','btn gold wide'))
 const a=r.reward
 const evolved=stage(a.before)!==stage(a.after)
 const growth=evolved
  ? '<div class="fitting jump">'+pet(s.pet,stage(a.after),s.gear,s.colors)+'</div><b>恭喜！進化至'+stages[stage(a.after)]+'！</b>'
  : '<p>經驗由 '+a.before+' 增至 '+a.after+' XP。</p>'
 if(a.empty){
  return modal('<h2>'+boxes[r.d]+' · 獲得經驗</h2><p>'+pets[s.pet]+' · '+r.date+'</p>'+
   '<div class="loot"><div>'+icon('star')+'+'+(a.after-a.before)+' XP<small>寵物經驗</small></div></div>'+
   '<p>這次沒有抽中道具，你的夥伴又成長了！</p>'+growth+
   button('map','返回地圖','btn gold wide')+button('home','返回家園','link'))
 }
 const k=Math.floor(a.item/4)
 modal('<h2>'+boxes[r.d]+'的寶物</h2><p>'+pets[s.pet]+' · '+r.date+'</p><div class="loot"><div>'+icon('star')+'+'+xp[r.d]+' XP<small>寵物經驗</small></div><div>'+fruit(a.f)+foods[a.f]+' ×'+(r.d+1)+'<small>'+quality[a.f]+'食材</small></div><div>'+jewel(a.item,s.colors.includes(a.item))+items[a.item]+'<small>'+quality[k]+'裝飾</small></div></div>'+(a.dust?'<p>重複款已轉為 '+a.dust+' 顆星砂。</p>':'')+growth+'<div class="actions">'+button('feedNow','去餵食','btn gold')+button('fit:'+a.item,'試穿裝飾')+'</div>'+button('map','繼續冒險','link'))
}
function book(){
 let n=0,c=0,miss=subjects.map(()=>0)
 s.runs.forEach(r=>{n+=r.i;c+=r.score;r.qs.forEach(q=>{if(q.answer!==q.correct)miss[q.skill]++})})
 modal('<h2>我的學習冊</h2><p>最近 '+s.runs.length+' 局 · 首次答對 '+c+' / '+n+' 題</p>'+(Math.max(...miss)>=2?'<div class="note">可以再練習「'+subjects[miss.indexOf(Math.max(...miss))]+'」。</div>':'')+'<div class="list">'+(s.runs.map((r,i)=>button('detail:'+i,tex(subjects[r.t]+' · '+tiers[r.d],r.score+' / '+r.i)+'<span class="sub">'+r.date+(r.reward?'　'+boxes[r.d]+(r.reward.seen?(r.reward.empty?' · 只獲經驗':'已開'):'待開'):'　'+(r.pass?'已練習':'再試一次'))+'</span>','ghost')).join('')||'<p>完成第一場冒險後，可以在這裏重溫解題方法。</p>')+'</div>'+button('map','前往地圖','btn gold'))
}
function details(i){
 let r=s.runs[i];modal('<h2>'+subjects[r.t]+' · '+r.score+'/'+r.i+'</h2>'+(r.reward?button('open:'+r.id,'查看寶箱','btn gold'):'')+r.qs.map((q,j)=>'<div class="record paper"><b>'+(j+1)+'. '+q.q+'</b><p class="'+(q.answer===q.correct?'':'error')+'">你的答案 '+q.answer+'　正解 '+q.correct+(q.help?'　已提示':'')+'</p><small>'+q.why+'</small></div>').join('')+button('book','所有紀錄','ghost'),true)
}
function bag(){
 modal('<h2>我的背包</h2><div class="bag">'+foods.map((v,i)=>'<div>'+fruit(i)+v+' × '+s.food[i]+'<small>親密值 +'+bond[i]+'</small></div>').join('')+'</div>'+button('feedNow','餵夥伴吃一份','btn gold')+'<div class="paper">'+tex('已收集裝飾',s.owned.length+' / 12')+tex('星砂',s.dust)+tex('親密值',s.bond)+'</div><p class="sub">親密值達 10、40、100，可依次解鎖碰掌、迎接和合照姿勢。</p>'+'<div class="actions">'+button('atlas:0','道具圖鑑','btn gold')+button('wear','打開衣櫃')+'</div>'+button('book','查看寶箱紀錄','link'))
}
function wardrobe(){
 let i=fit,owned=s.owned.includes(i),eq=s.gear.includes(i),g=s.gear.slice()
 if(i>=0)g[i%4]=i
 modal('<h2>'+pets[s.pet]+'的衣櫃</h2><div class="wardrobe"><div><div class="fitting">'+pet(s.pet,stage(s.xp),g,s.colors)+'</div><b>'+(i<0?'選一件裝飾試穿':items[i]+' · '+label[i%4])+'</b><p class="sub">'+(i<0?'已擁有 '+s.owned.length+' / 12 件':quality[Math.floor(i/4)]+' · '+(eq?'已裝備':owned?'已擁有':'未取得，可預覽'))+'</p></div><div class="bag">'+items.map((v,j)=>button('fit:'+j,jewel(j,s.colors.includes(j))+v+'<small>'+(s.gear.includes(j)?'穿戴中':s.owned.includes(j)?'已擁有':'預覽')+'</small>',i===j?'on':'')).join('')+'</div></div>'+(owned?button('equip',eq?'卸下':'穿上','btn gold')+(s.dust>=12&&!s.colors.includes(i)?button('dye','花 12 星砂解鎖粉紅配色','ghost'):''):'')+'<p class="sub">星砂 '+s.dust+' · 收集同品質全套後，重複款會轉成星砂。</p>'+button('atlas:1','裝飾圖鑑','ghost')+button('home','返回家園','link'),true)
}
function help(){
 modal('<h2>冒險指南</h2><div class="record"><p>① 選一位夥伴，牠會一直陪你成長。</p><p>② 森林練習最大公因數，礦洞練習最小公倍數，城堡交替練習兩種計算。晨曦氣球練除法，星夜氣球練乘法。每次答對，夥伴便會出掌拍擊守關者。完成所有題目並達標，便能取得寶箱。</p><p>③ 每個課題每天只有一箱，香港時間零時更新。每箱必得經驗，另有機會獲得食材和裝飾。重玩可以繼續練習。</p><p>④ 在道具圖鑑查看獎勵和試穿裝飾。用食材餵夥伴，摸摸牠的頭或腳，還可以在衣櫃試穿裝飾。</p><p>⑤ 累積 360 XP 進入少年期，1,800 XP 進入成熟期。不登入也不會扣分。</p></div>'+button('close','知道了','btn gold')+button('privacy','私隱說明','link'))
}
function offlinePrompt(){modal('<h2>網絡暫時中斷</h2><p>已同步的進度會保留。現在可以進行離線練習，練習不會發放寶箱、寫入學習冊或改變原有冒險。</p>'+button('offline','開始離線練習','btn gold')+button('close','取消','link'))}
function settings(){
 modal('<h2>帳戶及設定</h2><p>'+(guest?'訪客進度只儲存在本機，不會轉移到正式帳戶。':'個人帳戶 · 進度儲存在雲端')+'</p><div class="list">'+(guest?'':(profile?'<p class="sub">'+profile.room+' · '+profile.seat+' 號</p>':'<p class="sub">請老師為你的舊紀錄編配班別及學號。</p>'))+button('sync','重新同步進度','ghost')+button('motion',document.body.classList.contains('quiet')?'恢復動態':'減少動態','ghost')+button('help','玩法及成長說明','ghost')+button('privacy','私隱說明','ghost')+(guest?button('clear','清除本機試玩紀錄','ghost'):'')+'</div>'+button('logout',guest?'返回標題':'登出','btn gold'))
}
async function refresh(){if(offlineCopy)return;if(guest)readGuest();else update(await cloud('read'))}
async function act(k,v,point){
 let i=Number(v)
 if(k==='offline'){offlineCopy=s;shut();s=structuredClone(s);s.active=null;showFood=false;return map()}
 if(k==='resumeOnline'){if(!navigator.onLine)return tell('仍未連線，請稍後再試。');s=offlineCopy;offlineCopy=null;shut();enter();await refresh();return enter()}
 if(k==='spin'){let el=pop.querySelector('.turntable canvas');el.autoRotate=!el.autoRotate;pop.querySelector('.spin').textContent=el.autoRotate?'暫停旋轉':'自動旋轉';return}
 if(k==='taste')return tasting(i)
 if(k==='sample'){
  const host=$('.taster')
  if(!host||host.classList.contains('dining'))return
  if(document.body.classList.contains('quiet')||matchMedia('(prefers-reduced-motion:reduce)').matches)return tell('已開啟減少動態，餵食動畫已暫停。')
  return meal(host,fruit(i),point,sound,()=>{})
 }
 if(k==='demo')return showcase(i)
 if(k==='strike'){const ring=pop.querySelector('.fight');ring.classList.remove('cast');void ring.offsetWidth;ring.classList.add('cast');return}
 if(k==='models')return gallery(i)
 if(k==='close'){shut();return}
 if(k==='sound'){voice=!voice;sound();document.querySelectorAll('[data-act="sound"]').forEach(b=>b.outerHTML=soundBtn());return}
 if(k==='help')return help()
 if(k==='privacy')return modal('<h2>私隱說明</h2><div class="record"><p>本遊戲用班別及學號識別你的夥伴，保存學習紀錄、作答時間、寶物及進度。老師可查看詳細作答紀錄及協助重設密碼。</p><p>正式帳戶資料由 Supabase 處理，供本人學習、帳戶復原及營運支援。最近紀錄可在學習冊查看。沒有公開排名或聊天。</p><p>如要查閱、更正或刪除帳戶資料，請向提供遊戲的老師或營運者提出。用共用裝置時，完成後請登出。訪客可在設定清除本機紀錄。</p></div>'+button('close','知道了'))
 if(k==='recover')return auth('recover')
 if(k==='register'||k==='login')return auth()
 if(k==='firstSeat'){const form=$('#auth');if(form){lastSeat={room:form.elements.room.value,seat:form.elements.seat.value}}return auth('seatCreate')}
 if(k==='guest'){session=null;sessionStorage.removeItem(key);guest=true;readGuest();enter();return tell('訪客試玩 · 進度只留在此瀏覽器')}
 if(k==='continue'){enter();return}
 if(k==='logout'){if(session)cloud('logout').catch(()=>{});profile=null;return exit()}
 if(k==='clear')return modal('<h2>清除試玩進度？</h2><p>本機訪客的所有紀錄都會消失，無法復原。</p>'+button('erase','確定清除')+button('close','取消','link'))
 if(k==='erase'&&guest){localStorage.removeItem(demoKey);return exit()}
 if(k==='settings')return settings()
 if(k==='motion'){document.body.classList.toggle('quiet');return settings()}
 if(k==='sync'){await refresh();return enter()}
 if(k==='pick'||k==='phase'){if(k==='pick')which=i;else phase=i;choose();$('.choice.on').classList.add('pat');return}
 if(k==='confirm')return modal('<h2>領養'+pets[which]+'？</h2><div class="fitting">'+pet(which)+'</div><p>確定後，只能陪伴這一隻夥伴，不能更換。</p>'+button('adopt','確認領養','btn gold wide')+button('close','再想一想','link'))
 if(k==='adopt'){await change('adopt',{pet:which});shut();home();sound([523,659,784]);return}
 if(offlineCopy&&['home','book','settings'].includes(k))return modal('<h2>離線練習</h2><p>請重新連線，以返回雲端進度。</p>'+button('resumeOnline','返回原有進度')+button('close','繼續練習','link'));if(k==='home'){showFood=false;shut();home();return}
 if(k==='pat'){if($('.buddy.eat'))return;let b=$('.buddy'),st=s.bond>=100?3:s.bond>=40?2:s.bond>=10?1:0;animate(selected==='feet'?'jump':['pat','wavehi','greet','pose'][st],selected==='feet'?'一起跳起來！':['好舒服啊！','來碰掌吧！','歡迎回家！','一起擺姿勢！'][st]);selected=null;return}
 if(k==='map'){if(!navigator.onLine&&!guest&&!offlineCopy)return offlinePrompt();await refresh();return map()}
 if(k==='list')return modal('<h2>選擇課題</h2><div class="list">'+subjects.map((n,j)=>button('isle:'+j,n+' · '+(claimed(j)?'已領':'可取一箱'),'ghost')).join('')+'</div>')
 if(k==='isle')return prepare(i)
 if(k==='tier'){tier=i;return prepare(topic)}
 if(k==='start'){await change('start',{t:topic,d:tier});review=null;return battle()}
 if(k==='battle'){review=null;return battle()}
 if(k==='abandon'){await change('leave',{id:s.active.id});return prepare(topic)}
 if(k==='hint'){await change('hint',{id:s.active.qs[s.active.i].id});return battle()}
 if(k==='answer'){let idx=s.active.i;await change('answer',{id:s.active.qs[idx].id,answer:i});review=(s.active||s.runs[0]).qs[idx];sound(i===review.correct?[523,784]:[330,294]);return battle()}
 if(k==='next'){review=null;return s.active?battle():result()}
 if(k==='retry'){let r=s.runs[0];tier=r.d;return prepare(r.t)}
 if(k==='reveal'||k==='open'){let id=v||s.runs[0].id,r=s.runs.find(x=>x.id===id);if(!r.reward.seen){await change('reveal',{id});sound([440,554,659,880])}home();return reward(s.runs.find(x=>x.id===id)||{...r,reward:{...r.reward,seen:true}})}
 if(k==='book')return book()
 if(k==='detail')return details(i)
 if(k==='bag')return bag()
 if(k==='atlas'||k==='returnAtlas'){
  if(k==='atlas'){shelf=i;shelfScroll=0}
  modal(catalogue(s,shelf),true);pop.scrollTop=shelfScroll;return
 }
 if(k==='inspect'){
  if(pop.querySelector('.atlas'))shelfScroll=pop.scrollTop
  entry=i;tryStage=stage(s.xp);return showEntry()
 }
 if(k==='costume'){tryStage=i;return showEntry()}
 if(k==='put'){await change('wear',{i});home();showEntry();tell(s.gear.includes(i)?'已穿上'+items[i]:'已卸下'+items[i]);return}
 if(k==='serve')return feed(i,null,true)
 if(k==='food'||k==='feedNow'){shut();showFood=k==='feedNow'||!showFood;home();if(!s.food.some(Boolean))tell('食材用完了，去地圖找寶箱吧！');return}
 if(k==='eat')return feed(i,point,false)
 if(k==='wear'){fit=-1;return wardrobe()}
 if(k==='fit'){fit=i;return wardrobe()}
 if(k==='equip'||k==='dye'){await change(k==='equip'?'wear':'dye',{i:fit});if(screen==='home')home();fit=-1;return wardrobe()}
}
async function run(fn){
 if(busy)return;busy=true;document.body.setAttribute('aria-busy','true')
 try{await fn()}catch(e){
 let m=e.message;if(!navigator.onLine&&s&&!guest&&!offlineCopy&&s.pet!==null)return offlinePrompt()
 if(m==='AUTH')exit()
 if(m==='STALE'){try{await refresh();enter()}catch{}}
 let msg=errors[m]||(/^[\u4e00-\u9fff]/.test(m)?m:'未能連線或驗證失敗，請檢查網絡及資料再試。')
 if($('#err'))$('#err').textContent=msg;else tell(msg)
 }finally{busy=false;document.body.removeAttribute('aria-busy')}
}
document.addEventListener('submit',e=>{e.preventDefault();run(()=>submit(e.target))})
let drag=null,suppress=0
document.addEventListener('click',e=>{
 let el=e.target.closest('[data-act]');if(!el||el.disabled||Date.now()<suppress)return
 let [k,v]=el.dataset.act.split(':')
 if(k==='pat'&&e.detail){let r=el.getBoundingClientRect();selected=e.clientY>r.top+r.height*.73?'feet':'head'}
 run(()=>act(k,v,['eat','sample'].includes(k)?centerOf(el):null))
})
document.addEventListener('pointerdown',e=>{lastTouch=Date.now();reminder=false;let el=e.target.closest('[data-act^="eat:"]');if(!el||el.disabled)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,k:el.dataset.act.split(':')[1],el};el.setPointerCapture(e.pointerId)})
document.addEventListener('keydown',()=>lastTouch=Date.now())
document.addEventListener('pointerout',e=>{if(!e.relatedTarget){let b=$('.buddy');if(b){for(const x of ['--x','--y','--r'])b.style.removeProperty(x)}}})
document.addEventListener('pointermove',e=>{
 let b=$('.buddy');if(!b)return
 let r=b.getBoundingClientRect(),x=Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1)),y=Math.max(-1,Math.min(1,(e.clientY-r.top)/r.height*2-1))
 b.style.setProperty('--x',x*3+'px');b.style.setProperty('--y',y*3+'px');b.style.setProperty('--r',x*5+'deg')
 if(drag&&drag.id===e.pointerId&&Math.hypot(drag.x-e.clientX,drag.y-e.clientY)>9){
 if(!drag.node){drag.node=document.createElement('div');drag.node.className='drag';drag.node.innerHTML=fruit(+drag.k);document.body.append(drag.node)}
 drag.node.style.cssText='left:'+e.clientX+'px;top:'+e.clientY+'px;font-size:42px'
 }
})
function endDrag(e){let a=drag;drag=null;if(!a?.node)return;a.node.remove();suppress=Date.now()+350;let r=$('.buddy .mouth')?.getBoundingClientRect();if(e.type==='pointerup'&&r&&Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)<Math.max(50,r.width*1.6))run(()=>act('eat',a.k,{x:e.clientX,y:e.clientY}));else tell('可把食材拖到嘴巴，或直接點選。')}
document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag)
setInterval(()=>{if(!s||busy)return;if(!guest&&Date.now()-lastTouch>1080000&&!reminder){reminder=true;tell('兩分鐘後將自動登出。請點一下畫面繼續。')}if(!guest&&Date.now()-lastTouch>1200000){exit();tell('閒置時間已達 20 分鐘，請重新登入。');return}if(today!==day()&&!busy&&!pop.open&&['home','map'].includes(screen))run(async()=>{await refresh();screen==='map'?map():home()})},15000)
window.addEventListener('storage',e=>{if(guest&&e.key===demoKey&&!busy){readGuest();enter()}})
async function boot(){
 const reset=new URLSearchParams(location.hash.slice(1)).get('reset')
 if(location.hash)history.replaceState(null,'',location.pathname+location.search)
 if(reset&&/^[a-f0-9]{48}$/.test(reset)){resetCode=reset;auth('seatRedeem');return}
 if(!session?.token){session=null;sessionStorage.removeItem(key)}
 if(session){await refresh();enter()}
}
title();run(boot)

function galleryButton(i){
 return button('models:'+i,'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 22 7V17L12 22 2 17V7ZM2 7 12 12 22 7M12 12V22"/></svg>3D 圖鑑','pill gallery')
}
const models=["https://d8j0ntlcm91z4.cloudfront.net/user_3JEZj9VFAXM5ksXRLGB7j99068h/hf_20261214_042738_37699475-b619-4d7d-aa3f-a4dbc3239a8e.glb","https://d8j0ntlcm91z4.cloudfront.net/user_3JEZj9VFAXM5ksXRLGB7j99068h/hf_20261214_042725_d74f5fdb-08e3-47a6-8311-7204474fdd3d.glb","https://d8j0ntlcm91z4.cloudfront.net/user_3JEZj9VFAXM5ksXRLGB7j99068h/hf_20261214_042730_f2173195-d79c-4cab-a02d-2cf8ebc7c0e6.glb"]
function gallery(i){
 const rotate=!document.body.classList.contains('quiet')&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 modal('<h2>夥伴 3D 圖鑑</h2><div class="turntable tone'+i+'"><canvas tabindex="0" aria-label="'+pets[i]+'，方向鍵旋轉"></canvas><img src="pet'+i+'.png?v=104" alt="'+pets[i]+'"></div><div class="caption" role="status">正在載入立體模型…</div><div class="tabs models">'+pets.map((name,j)=>button('models:'+j,name,'tab '+(i===j?'on':''))).join('')+'</div><small>3D 模型展示少年期。預覽不會更改領養紀錄。</small>'+button('demo:'+(i*3+1),'成長與試招','btn'))
 const viewer=pop.querySelector('.turntable canvas'),poster=viewer.nextElementSibling,cap=pop.querySelector('.caption')
 function fail(){
   poster.hidden=false
   cap.innerHTML='暫時顯示插畫 · <a href="'+models[i]+'" target="_blank" rel="noopener">下載 3D 模型</a>'
 }
 
 import('./view.js?v=104').then(m=>m.display(viewer,models[i],rotate)).then(()=>{poster.hidden=true;cap.innerHTML='拖動旋轉，雙指縮放 '+button('spin',rotate?'暫停旋轉':'自動旋轉','spin')}).catch(fail)
}
pop.addEventListener('close',()=>{if(!pop.open)pop.querySelector('.turntable canvas')?.remove()})



const strikes=['雲翼拍擊','焰尾飛撲','月影跳拍']
function arena(p,st,topic,correct,msg=''){
 const mine=s.pet===p
 const backdrop=[0,1,2,0,2][topic]
 const guardian=['slime','golem','aurora','aurora','golem'][topic]
 const style='--reach:'+reach(p,st)+';--tone:'+['#61ffef','#ffae29','#e2a4ff'][p]+';background-image:url('+art['higgs-arena'+backdrop]+')'
 return '<div class="fight zone'+topic+' form'+st+' kind'+p+(correct?' cast':msg?' think':'')+'" style="'+style+'">'+
 '<div class="ally" role="img" aria-label="'+pets[p]+' · '+stages[st]+'">'+pet(p,st,mine?s.gear:[],mine?s.colors:[],true)+'</div>'+
 '<img class="guardian" alt="守關者" src="'+art[guardian]+'">'+
 '<div class="burst" aria-hidden="true"></div>'+
 (msg?'<div class="fx">'+msg+'</div>':'')+
 '<div class="skillTag">'+pets[p]+' · '+(correct?strikes[p]:stages[st])+'</div></div>'
}
function showcase(id){
 const p=Math.floor(id/3),st=id%3
 const tabs=(names,now,code)=>'<div class="tabs models">'+names.map((v,i)=>button('demo:'+code(i),v,'tab '+(now===i?'on':''))).join('')+'</div>'
 modal('<h2>成長與試招</h2>'+tabs(pets,p,i=>i*3+st)+arena(p,st,p,false)+
 tabs(stages,st,i=>p*3+i)+'<p class="sub">'+[0,360,1800][st]+' XP 開始 · '+(p===s.pet&&st===stage(s.xp)?'目前形態':'預覽形態')+'</p>'+
 '<div class="actions previewActions">'+button('strike','試招 · '+strikes[p],'btn gold')+button('taste:'+id,'餵食預覽','ghost')+'</div><small>試招不會更改已領養的夥伴或進度。</small>',true)
}




