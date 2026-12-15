import {day,subjects,tiers,counts,limits} from './core.js?v=106'
const $=s=>document.querySelector(s),root=$('#root'),dialog=$('dialog'),key='teacher110'
const esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const opts=a=>a.map(x=>'<option>'+esc(x)+'</option>').join('')
const classes=['4A','4B','4C'],topics=[0,1,2],pct=(a,b)=>b?Math.round(a/b*100)+'%':'—'
const date=ms=>new Date(ms+28800000).toISOString().slice(0,10),time=ms=>new Date(ms+28800000).toISOString().slice(5,16).replace('T',' ')
const tags=['未開始','進行中','未過關','已過關','未開通'],tag=i=>'<span class="tag '+(['','active','fail','pass',''][i])+'">'+tags[i]+'</span>'
let data=[],rows=[],token=sessionStorage.getItem(key),idle,loading=false,demo=false
const err={CLASS:'請選擇有效班別及學號。',CONFLICT:'此學號有重複紀錄，請先為其中一個舊帳戶編配正確的學號。',OCCUPIED:'所選學號已有學生紀錄，請重新核對。',MISSING:'找不到此學生紀錄。',ROSTER:'名冊已更新，請關閉視窗並更新紀錄。',AUTH:'登入已過期，請重新登入。',INVITE:'啟用碼不正確或已使用。',DENIED:'此帳戶沒有教師權限。',TAKEN:'請選用另一個未登記的帳戶。',LIMIT:'嘗試次數過多，請稍後再試。',FORMAT:'請檢查帳戶和密碼格式。',LOGIN:'請檢查帳戶、密碼或復原碼。'}
async function api(action,fields={}){
 const res=await fetch('https://nltqzuhubqhwtfxwuupr.supabase.co'+'/functions/v1/star-pals',{method:'POST',headers:{apikey:'sb_publishable_lnFCcbPSjbJg_z6QG-KZUw__n6rnwll','Content-Type':'application/json'},body:JSON.stringify({action,token,...fields}),signal:AbortSignal.timeout(20000)})
 const x=await res.json()
 if(!res.ok||x.error)throw Error(x.error||'SERVER')
 return x
}
function gate(mode='login'){
 const first=mode==='activate',reset=mode==='recover',title=first?'首次啟用':reset?'重設密碼':'教師登入'
 root.innerHTML='<article id="gate"><img src="trio.webp" alt=""><h1>'+title+'</h1><p class="note">查看班別進度、個人表現與錯題。</p><form>'+(first?'<label>一次性啟用碼<input required name="invite" type="password" autocomplete="off"></label>':'')+'<label>教師帳戶<input required name="name" pattern="[a-zA-Z][a-zA-Z0-9_]{3,19}" autocomplete="username" placeholder="英文字母開頭，4–20 個英數字或底線"></label>'+(reset?'<label>復原碼<input required autocomplete="off" name="code"></label>':'')+'<label>'+(reset?'新':'')+'密碼<input required name="pass" type="password" minlength="12" autocomplete="'+(mode==='login'?'current-password':'new-password')+'" placeholder="最少 12 個字元"></label><small class="warn">請勿使用常用密碼，或重用其他網站的密碼。</small><div id="err" role="alert"></div><button class="primary">'+title+'</button></form><div class="row">'+(mode==='login'?'<button class="plain" id="first">首次啟用</button><button class="plain" id="reset">忘記密碼</button>':'<button class="plain" id="back">返回登入</button>')+'</div></article>'
 if(mode==='login'){
 $('#gate').insertAdjacentHTML('beforeend','<button id="demo" style="width:100%;margin-top:10px">預覽分析室 · 模擬資料</button>')
 $('#demo').onclick=()=>{
 demo=true
 data=classes.flatMap((room,j)=>Array.from({length:22+j},(_,i)=>{
 const runs=[]
 for(let k=0;k<6;k++)for(let t=0;t<(i+j+k)%4;t++){
 const last=Date.now()-86400000*k-60000*(i+3-t),d=(i+j+t)%3
 const qs=Array.from({length:counts[d]},(_,q)=>{
 const skill=t===2?q%2:t,a=q+2,b=a*2,correct=skill?b:a,wrong=(i+q+t+k)%5<(i%4)
 return [skill,a,b,wrong?correct+1:correct,correct,(i+q)%4===0,6200+q*1210+i*130]
 })
 const pass=qs.filter(q=>q[3]===q[4]).length>=limits[d]
 runs.push({t,d,pass,last,date:date(last),practice:false,reward:pass,qs})
 }
 return {seat:i+1,room,name:'demo_'+room+'_'+(i+1),runs,active:i%4===0?{t:1,d:1,i:2,score:1,time:Date.now(),practice:false}:null}
 }))
 init()
 }
 }
 if($('#first')){$('#first').onclick=()=>gate('activate');$('#reset').onclick=()=>gate('recover')}else $('#back').onclick=()=>gate()
 $('form').onsubmit=async e=>{
 e.preventDefault();const form=e.target,btn=form.querySelector('button');btn.disabled=true
 try{
 const x=await api(mode,Object.fromEntries(new FormData(form)))
 if(!x.staff){if(x.code){root.innerHTML='<article id="gate"><h2>學生密碼已重設</h2>請保存新復原碼，再返回遊戲登入。<p><code>'+esc(x.code)+'</code></p></article>';api('logout',{token:x.ticket}).catch(()=>{});return}if(x.ticket)api('logout',{token:x.ticket}).catch(()=>{});throw Error('DENIED')}
 token=x.ticket;sessionStorage.setItem(key,token);touch()
 if(x.code){root.innerHTML='<article id="gate"><h2>請妥善保存教師復原碼</h2><p>此碼只顯示一次，請勿分享。</p><p><code>'+esc(x.code)+'</code></p><button class="primary" id="saved">已保存，進入分析室</button></article>';$('#saved').onclick=init}
 else init()
 }catch(ex){form.querySelector('#err').textContent=err[ex.message]||'暫時無法連線，請稍後再試。';btn.disabled=false}
 }
}
dialog.oncancel=e=>{if($('#dismiss')?.disabled)e.preventDefault()}
function logout(){
 if(token)api('logout').catch(()=>{})
 demo=false;token=null;sessionStorage.removeItem(key);clearTimeout(idle);data=[];rows=[];dialog.close();dialog.innerHTML='';$('#tools').innerHTML='';$('#message').textContent='';gate()
}
function touch(){if(token){clearTimeout(idle);idle=setTimeout(logout,1200000)}}
for(const e of ['keydown','pointerdown','wheel'])document.addEventListener(e,touch)
function init(){
 touch();$('#message').textContent=''
 $('#tools').innerHTML='<button id="out">登出</button>';$('#out').onclick=logout
 root.innerHTML='<div class="row"><h1>班級學習概覽</h1><section><small id="update"></small><button id="reload">更新紀錄</button><button class="primary" id="csv" disabled>匯出 CSV</button></section></div><article class="filters"><label>班別<select id="room">'+opts(['全部班別',...classes,'未編班'])+'</select></label><label>日期<select id="period">'+opts(['今天','近 7 天','近 30 天','全部日期','自訂日期'])+'</select></label><label>由<input type="date" id="from"></label><label>至<input type="date" id="to"></label><label>課題<select id="topic">'+opts(['全部課題',...subjects])+'</select></label><label>難度<select id="level">'+opts(['全部難度',...tiers])+'</select></label><label>模式<select id="mode">'+opts(['所有回合','正式挑戰','練習'])+'</select></label></article><div id="metrics"></div><article><h2>學生進度</h2><section class="filters"><label>搜尋學生<input type="search" id="find" placeholder="帳戶或學號"></label><label>跟進項目<select id="status">'+opts(['全部學生','未完成所有課題','答對率低於 60%','有使用提示','重複學號',...tags])+'</select></label><label>排序<select id="sort">'+opts(['班別及學號','答對率由低至高','錯題最多','最近作答'])+'</select></label><small id="size"></small></section><p class="note">點選學號查看逐題紀錄、開通登入或重設密碼。名冊預設每班 25 人。</p><div id="list" class="scroll"></div></article><p class="note">香港時間。答對率只計已交卷回合，重試會分開計算。進行中顯示最近作答或開始時間所在日期，離開並放棄的回合不會保存。訪客試玩不計入。</p>'
 if(demo){$('#out').textContent='離開示範';$('#reload').hidden=true}
 $('#reload').onclick=refresh;$('#csv').onclick=csv
 $('#period').onchange=period
 for(const el of root.querySelectorAll('select,input'))if(el.id!=='period')el.oninput=()=>{if(['from','to'].includes(el.id))$('#period').selectedIndex=4;render()}
 period();refresh()
}
function period(){
 let i=$('#period').selectedIndex
 if(i<4){$('#to').value=day();$('#from').value=i===3?'':date(Date.now()-[0,6,29][i]*86400000)}
 render()
}
async function refresh(){
 if(demo){$('#update').textContent='示範資料 · 非真實學生';render();return}
 if(loading)return
 const t=token;loading=true;$('#update').textContent='正在更新…'
 try{
 const x=await api('report');if(t!==token)return
 if(!Array.isArray(x.students))throw Error('SERVER')
 data=x.students;$('#message').textContent='';$('#update').textContent='更新於 '+time(Date.now());render()
 }catch(e){if(t!==token)return;if(err[e.message])logout();else $('#update').textContent='更新失敗';$('#message').textContent=err[e.message]||'暫時未能讀取紀錄，請重試。'}
 finally{loading=false}
}
const idx=id=>$('#'+id).selectedIndex
function stats(runs){
 const qs=runs.flatMap(r=>r.qs),n=qs.length,wrong=qs.filter(q=>q[3]!==q[4]).length,help=qs.filter(q=>q[5]).length
 return {n,wrong,help,ok:n-wrong,rate:pct(n-wrong,n),avg:n?(qs.reduce((v,q)=>v+q[6],0)/n/1000).toFixed(1)+' 秒':'—',pass:runs.filter(r=>r.pass).length}
}
const progress=(n,d)=>'<div class="track"><i style="width:'+(d?n/d*100:0)+'%"></i></div>'
const card=(title,v,note)=>'<div class="box">'+title+'<b>'+v+'</b><small>'+note+'</small></div>'
const table=(heads,body)=>'<table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>'
let ts=[]
function render(){
 const room=$('#room').value,lo=$('#from').value,hi=$('#to').value,level=idx('level')-1,mode=idx('mode')
 const inDate=d=>(!lo||d>=lo)&&(!hi||d<=hi)
 ts=topics.filter(t=>!idx('topic')||idx('topic')===t+1)
 const match=r=>ts.includes(r.t)&&(level<0||r.d===level)&&(!mode||!!r.practice===(mode===2))
 const list=data.filter(u=>!idx('room')||(u.room||'未編班')===room)
 const roster=classes.filter(c=>!idx('room')||c===room)
 for(const room of roster)for(let seat=1;seat<=25;seat++)if(!list.some(s=>s.room===room&&s.seat===seat))list.push({room,seat,runs:[]})
 const people=list.map(u=>{
 const runs=u.runs.filter(r=>inDate(r.date)&&match(r)),a=u.active&&match(u.active)&&inDate(date(u.active.time))?u.active:null
 const states=ts.map(t=>!u.name?4:runs.some(r=>r.t===t&&r.pass)?3:runs.some(r=>r.t===t)?2:a?.t===t?1:0)
 const last=Math.max(a?.time||0,runs[0]?.last||0)
 return {...u,runs,a,states,last,done:states.every(x=>x===3),duplicate:u.seat&&list.filter(v=>v.room===u.room&&v.seat===u.seat).length>1,...stats(runs)}
 })
 const pupils=people.filter(u=>u.name),all=pupils.flatMap(u=>u.runs),total=stats(all),done=pupils.filter(u=>u.done).length
 $('#metrics').innerHTML='<div class="stats">'+card('已開通學生',pupils.length,'未開通座號 '+(list.length-pupils.length))+card('全部所選課題已過關',done+' / '+pupils.length,'未開始 '+pupils.filter(u=>!u.runs.length&&!u.a).length+' 人')+card('全班答對率',total.rate,'答對 '+total.ok+' / '+total.n+' 題')+card('已交卷回合',all.length,'過關 '+total.pass+' 次 · 提示 '+total.help+' 題')+'</div><div class="topics">'+ts.map((t,i)=>{
 const rr=all.filter(r=>r.t===t),s=stats(rr),num=pupils.filter(u=>u.states[i]===3).length
 return '<div class="box"><strong>'+subjects[t]+'</strong>　'+num+' 人過關'+progress(num,pupils.length)+'答對率 '+s.rate+' · '+s.wrong+' 題答錯<br><small>已交卷未過關 '+pupils.filter(u=>u.states[i]===2).length+' 人 · 進行中 '+pupils.filter(u=>u.a?.t===t).length+' 人</small></div>'
 }).join('')+'</div>'+trend(all)
 const f=idx('status'),term=$('#find').value.trim().toLowerCase()
 rows=people.filter(u=>(!term||String(u.seat)===term||u.name?.includes(term))&&(!f||(f===1?u.name&&!u.done:f===2?u.n&&u.ok/u.n<.6:f===3?u.help:f===4?u.duplicate:f===6?u.a:f===5?u.name&&!u.a&&!u.runs.length:u.states.includes(f-5))))
 const sort=idx('sort')
 rows.sort((a,b)=>(sort===1?((a.n?a.ok/a.n:2)-(b.n?b.ok/b.n:2)):sort===2?b.wrong-a.wrong:sort===3?b.last-a.last:0)||(a.room||'Z').localeCompare(b.room||'Z')||a.seat-b.seat)
 $('#size').textContent='顯示 '+rows.length+' 列';$('#csv').disabled=!rows.length
 $('#list').innerHTML=lo&&hi&&lo>hi?'開始日期不能遲於結束日期。':!rows.length?'沒有符合條件的學生。':table(['學生',...ts.map(t=>subjects[t]),'過關／交卷','答對／總題','答對率','提示題數','平均每題','最近作答或開始'],rows.map((u,i)=>'<tr><td>'+(u.name?'<button class="plain" data-id="'+i+'">'+(u.room?u.room+' · '+u.seat+' 號':'未編班')+' ›</button>'+(u.name.startsWith('seat_')?'':'<br><small>'+esc(u.name)+'</small>')+(u.duplicate?' <span class="tag fail">重複</span>':''):(!demo?'<button class="plain" data-id="'+i+'">'+u.room+' · '+u.seat+' 號 ›</button>':u.room+' · '+u.seat+' 號'))+'</td>'+u.states.map((v,j)=>'<td>'+tag(v)+(u.a?.t===ts[j]?'<br><small>作答中 '+u.a.i+'/'+counts[u.a.d]+'</small>':'')+'</td>').join('')+(u.name?'<td>'+u.pass+' / '+u.runs.length+'</td><td>'+u.ok+' / '+u.n+'</td><td><b class="tag '+(u.n?u.ok/u.n<.6?'fail':'pass':'')+'">'+u.rate+'</b></td><td>'+u.help+'</td><td>'+u.avg+'</td><td>'+(u.last?time(u.last):'—')+'</td>':'<td colspan="6">—</td>')+'</tr>').join(''))
 $('#list').onclick=e=>{let b=e.target.closest('[data-id]');if(b)detail(rows[b.dataset.id])}
}
function trend(runs){
 const dates=[...new Set(runs.map(r=>r.date))].sort().slice(-10)
 if(dates.length<2)return ''
 return '<article><h2>每日答對率 <small>最近 '+dates.length+' 個有交卷的日子</small></h2><div class="chart">'+dates.map(d=>{const s=stats(runs.filter(r=>r.date===d));return '<div>'+s.rate+'<i style="height:'+Math.round(85*s.ok/s.n)+'px"></i>'+d.slice(5)+'<br>'+s.n+' 題</div>'}).join('')+'</div></article>'
}
function detail(u){
 dialog.innerHTML='<div class="row sticky"><h2>'+(u.room?u.room+' · '+u.seat+' 號':'未編班')+(u.name&&!u.name.startsWith('seat_')?'　'+esc(u.name):'')+'</h2><button id="dismiss">關閉</button></div><div id="seatControl"></div><p>已交卷 '+u.runs.length+' 回合　過關 '+u.pass+' 次　答對 '+u.ok+'/'+u.n+'　提示 '+u.help+' 題</p>'+(u.a?'<p class="warn">進行中 · '+subjects[u.a.t]+' · '+tiers[u.a.d]+'　已答 '+u.a.i+'/'+counts[u.a.d]+'，答對 '+u.a.score+' 題</p>':'')+
 [0,1].map(i=>{let qs=u.runs.flatMap(r=>r.qs).filter(q=>q[0]===i),s=stats([{qs}]);if(!s.n)return ''
 return '<div class="line">'+subjects[i]+'　'+s.rate+'　答錯 '+s.wrong+' 題　提示 '+s.help+' 題'+progress(s.ok,s.n)+(s.wrong?'<small>建議練習：'+(i?'依次列出兩數的倍數，圈出第一個相同的數。':'列出兩數的因數，圈出共同的，再選最大的一個。')+'</small>':'')+'</div>'}).join('')+trend(u.runs)+'<div class="row"><h2>逐題紀錄</h2><label style="display:block"><input id="wrong" type="checkbox"> 只看錯題</label></div><p class="note">時間包括閱讀、動畫及中途停留，每題最多記錄一小時。</p><div id="history"></div>'
 $('#dismiss').onclick=()=>dialog.close()
 if(!demo)seatControls(u)
 const history=()=>{
 const wrong=$('#wrong').checked
 $('#history').innerHTML=u.runs.map((r,i)=>{
 const s=stats([r]);if(wrong&&!s.wrong)return ''
 return '<details '+(i===0||wrong?'open':'')+'><summary>'+r.date+' '+time(r.last).slice(-5)+'　'+subjects[r.t]+' · '+tiers[r.d]+'　'+(r.practice?'練習':'正式')+' '+s.ok+'/'+s.n+' '+tag(r.pass?3:2)+(r.reward?'　已獲寶箱':'')+'</summary><div class="scroll">'+table(['題目','學生答案','正解','提示','用時'],r.qs.map(([t,a,b,v,c,h,ms],j)=>wrong&&v===c?'':'<tr><td>'+(j+1)+'. '+a+' 和 '+b+' 的'+subjects[t]+'</td><td><span class="tag '+(v===c?'pass':'fail')+'">'+(v===c?'✓ ':'✕ ')+v+'</span></td><td>'+c+'</td><td>'+(h?'有':'—')+'</td><td>'+(ms/1000).toFixed(1)+' 秒</td></tr>').join(''))+'</div></details>'
 }).join('')||(wrong?'沒有錯題。':'所選時段沒有已交卷回合。')
 }
 $('#wrong').onchange=history;history();dialog.showModal();dialog.scrollTop=0
}
function seatControls(student){
 const panel=$('#seatControl')
 const fields={room:student.room,seat:student.seat,name:student.name||''}
 const issueLabel=student.name?'重設密碼':'開通學生登入'
 if(student.room&&!student.duplicate){
  panel.innerHTML='<button id="issue">'+issueLabel+'</button>'
  $('#issue').onclick=()=>{
   panel.innerHTML='<p class="warn">'+student.room+' · '+student.seat+' 號將收到一組由你轉交的臨時密碼，有效期為 7 日。'+
     (student.name?'確認後，舊密碼及登入狀態會失效。學習進度會保留。':'首次登入時，學生須設定新密碼。')+'</p>'+
     '<div class="row"><button id="issueConfirm" class="primary">確認'+issueLabel+'</button><button id="issueCancel">取消</button></div><div class="warn" id="seatError" hidden role="alert"></div>'
   $('#issueCancel').onclick=()=>seatControls(student)
   $('#issueConfirm').onclick=async()=>{
    const confirm=$('#issueConfirm'),error=$('#seatError')
    confirm.disabled=true
    $('#issueCancel').disabled=true
    $('#dismiss').disabled=true
    try{
     const {temporary}=await api('seatReset',fields)
     if(!temporary)throw Error('SERVER')
     panel.innerHTML='<p><strong>'+student.room+' · '+student.seat+' 號的臨時密碼</strong></p>'+
      '<p><code id="temporary">'+esc(temporary)+'</code></p><p class="note">請私下交給該學生。臨時密碼只會顯示一次，7 日內有效。學生登入後須重新設定密碼。</p><button id="copyTemp">複製臨時密碼</button>'
     $('#copyTemp').onclick=async()=>{
      try{await navigator.clipboard.writeText(temporary);$('#copyTemp').textContent='已複製'}
      catch{const range=document.createRange();range.selectNodeContents($('#temporary'));window.getSelection().removeAllRanges();window.getSelection().addRange(range)}
     }
     await refresh()
    }catch(e){error.hidden=false;error.textContent=err[e.message]||'未能發出臨時密碼，請稍後再試。';confirm.disabled=false;$('#issueCancel').disabled=false}
    finally{if($('#dismiss'))$('#dismiss').disabled=false}
   }
  }
 }
 if(student.name&&(!student.room||student.duplicate)){
  panel.innerHTML='<p class="note">'+(student.duplicate?'這個學號有多個舊帳戶。請核對後編配正確且未開通的學號。':'先將舊紀錄編配到正確班別及學號，學生即可用原有密碼登入。')+'</p>'+
   '<form id="assign"><div class="filters"><label>新班別<select name="room" required><option value="">選擇班別</option>'+opts(classes)+'</select></label>'+
   '<label>新學號<select name="seat" required><option value="">選擇學號</option>'+opts(Array.from({length:25},(_,i)=>i+1))+'</select></label>'+
   '<button class="primary">編配班別及學號</button></div><div id="seatError" role="alert"></div></form>'
  $('#assign').onsubmit=async e=>{
   e.preventDefault()
   const form=e.target, btn=form.querySelector('button'), target=Object.fromEntries(new FormData(form))
   btn.disabled=true
   try{
    await api('seatAssign',{name:student.name,...target})
    dialog.close()
    await refresh()
    $('#message').textContent='已編配到 '+target.room+' · '+target.seat+' 號。'
   }catch(e){form.querySelector('#seatError').textContent=err[e.message]||'未能編配學號，請稍後再試。';btn.disabled=false}
  }
 }
}
function csv(){
 const lines=[['班別','學號','舊帳戶',...ts.map(t=>subjects[t]),'過關次數','交卷次數','答對','總題數','答對率','提示題數','平均每題','最近作答或開始','重複學號'],...rows.map(u=>[u.room,u.seat,u.name?.startsWith('seat_')?'':u.name,...u.states.map(v=>tags[v]),u.pass,u.runs.length,u.ok,u.n,u.rate,u.help,u.avg,u.last?date(u.last)+' '+time(u.last).slice(-5):'',u.duplicate?'是':''])]
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+lines.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='數學冒險_'+$('#room').value+'_'+day()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('nav a').onclick=()=>{if(token)logout()}
window.addEventListener('pagehide',()=>{if(token)logout()})
if(token)init();else gate()
