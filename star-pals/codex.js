import {items,foods,boxes,quality,bond,xp,tiers,counts,limits,stage,pets,itemChance,qualityChance} from './core.js?v=115'
import {jewel} from './treasures.js?v=107'
import {pet,icon} from './art.js?v=109'

const names=[...items,...foods,...boxes,'星砂','寵物經驗','親密值']
const kinds=['裝飾','食材','寶箱','資源'],tabs=['全部',...kinds,'未集齊']
const slot=['頭飾','頸飾','背飾','軌跡']
const notes=['戴上一團軟綿綿的白雲，讓小星星停在額前。','繫上天藍色的三角巾，跟着星星出發。','金扣布袋會掛在夥伴身旁。','嫩葉在夥伴腳邊輕輕飄動。','金色光環托着一顆紫星。','紫色蝴蝶結下繫着金鈴。','斜背紫色圖筒，把星空地圖帶在身邊。','淡紫星光在腳邊閃動。','金冠中央鑲了一顆碧綠的寶石。','翡翠色領結配上菱形寶石。','一面帶着雲朵的風帆，陪夥伴飛越浮島。','極光在腳邊劃出彩色光帶。']
const cat=i=>i<12?0:i<15?1:i<18?2:3
const grade=i=>i<12?Math.floor(i/4):i<18?(i-12)%3:3
const tint=i=>'grade'+grade(i)
const btn=(act,text,cls='ghost')=>'<button type="button" class="'+cls+'" data-act="'+act+'">'+text+'</button>'
const rates=qualityChance.map((row,k)=>row.map(rate=>rate*itemChance[k]/100))
const entries=(s,filter)=>names.map((_,i)=>i).filter(i=>filter===0||(filter===5?i<12&&!s.owned.includes(i):cat(i)===filter-1))
const status=(s,i)=>i<12?s.gear.includes(i)?'穿戴中':s.owned.includes(i)?'已收集':'未收集':i<15?'持有 × '+s.food[i-12]:i<18?tiers[i-15]+'通關':[s.dust+' 顆',s.xp+' XP',s.bond+' 點'][i-18]
const qualityLabel=i=>i<15?quality[grade(i)]+' · '+(i<12?slot[i%4]:'食材'):i<18?tiers[i-15]+' · 寶箱':'養成資源'
export function catalogue(s,filter){
 const visible=entries(s,filter)
 const card=i=>btn('inspect:'+i,'<span class="rank">'+qualityLabel(i)+'</span>'+jewel(i,s.colors.includes(i))+'<b>'+names[i]+'</b><span class="count">'+status(s,i)+'</span>','specimen '+tint(i)+(i<12&&s.owned.includes(i)?' found':''))
 const groups=kinds.map((title,j)=>{
  const row=visible.filter(i=>cat(i)===j)
  return row.length?'<section><h3>'+title+'<small>'+row.length+' 款</small></h3><div class="specimens '+(j===0?'four':'')+'">'+row.map(card).join('')+'</div></section>':''
 }).join('')
 return '<div class="atlas"><h2>'+icon('book')+' 道具圖鑑</h2><div class="atlasStatus"><b>裝飾收集 '+s.owned.length+' / 12</b><span class="meter"><i style="width:'+s.owned.length/12*100+'%"></i></span><b>'+jewel(18)+' 星砂 '+s.dust+'</b></div><div class="atlasTabs">'+tabs.map((v,j)=>btn('atlas:'+j,v,'tab '+(filter===j?'on':''))).join('')+'</div>'+(groups||'<div class="paper">'+jewel(8)+'<p>恭喜！你已集齊全部 12 件裝飾。</p></div>')+'<div class="actions">'+btn('bag','我的背包')+btn('wear','打開衣櫃')+'</div></div>'
}
function chances(i){
 const rank=grade(i)
 return '<div class="odds">'+boxes.map((box,k)=>btn('inspect:'+(15+k),jewel(15+k)+box+'<b>'+rates[k][rank]+'%</b>','chance')).join('')+'</div>'
}
const line=(a,b)=>'<div class="statline"><span>'+a+'</span><strong>'+b+'</strong></div>'
export function examine(s,i,filter,preview){
 const list=entries(s,filter),at=list.indexOf(i)
 const rank=grade(i),owned=s.owned.includes(i),on=s.gear.includes(i),pink=s.colors.includes(i)
 let panel='',controls='',picture=jewel(i,pink)
 if(i<12){
  const g=s.gear.slice();g[i%4]=i
  const left=items.filter((_,j)=>grade(j)===rank&&!s.owned.includes(j)).length
  picture=pet(s.pet,preview,g,s.colors)+'<small>'+pets[s.pet]+' · 試穿預覽</small><div class="tryStages">'+['幼年','少年','成熟'].map((name,k)=>btn('costume:'+k,name,'tab '+(preview===k?'on':''))).join('')+'</div>'
  panel='<p>'+notes[i]+'</p><b>抽中'+quality[rank]+'裝飾的機率</b>'+chances(i)+'<p class="sub">'+(left?'這個品質還差 '+left+' 款。抽中後，會從未收集的款式中等機率抽出一件。':'這個品質已集齊，再抽中會換成 '+[1,3,8][rank]+' 顆星砂。')+'</p>'
  controls=owned?btn('put:'+i,on?'卸下':'穿上','btn gold')+(pink?'<small>已解鎖粉紅配色</small>':btn('inspect:18','星砂配色')):btn('map','去冒險','btn gold')
  if(owned&&!pink)panel+='<small>在衣櫃消耗 12 顆星砂，可永久改為粉紅色。</small>'
  controls+=btn('fit:'+i,'到衣櫃')
 }else if(i<15){
  panel='<p>餵給'+pets[s.pet]+'，每份增加 <strong>'+bond[rank]+' 點親密值</strong>。食材不會增加經驗值。</p><b>抽中'+names[i]+'的機率</b>'+chances(i)+'<p class="sub">抽中時，木箱給 1 份、星銀箱給 2 份、極光箱給 3 份同款食材。</p>'
  controls=s.food[rank]?btn('serve:'+rank,'餵食 1 份','btn gold'):btn('map','去找食材','btn gold')
  controls+=btn('taste:'+(s.pet*3+stage(s.xp)),'餵食預覽')+btn('inspect:20','親密值獎勵')
 }else if(i<18){
  const pending=s.runs.find(r=>r.d===rank&&r.reward&&!r.reward.seen)
  panel=line(tiers[rank]+'難度',counts[rank]+' 題答對 '+limits[rank]+' 題或以上')+line('寵物經驗','+'+xp[rank]+' XP')+line('食材及裝飾',itemChance[rank]+'%')+line('只獲寵物經驗',(100-itemChance[rank])+'%')+'<p>每箱必得經驗。抽中道具時，獲得 '+(rank+1)+' 份同款食材及 1 件裝飾。兩者分開抽取品質，機率如下。</p><div class="odds">'+quality.map((q,j)=>'<div class="chance grade'+j+'">'+q+'<b>'+qualityChance[rank][j]+'%</b></div>').join('')+'</div><small>每個課題每日只發一箱，按當日首次過關的難度決定。香港時間午夜重設。</small>'
  controls=pending?btn('open:'+pending.id,'打開寶箱','btn gold'):btn('map','前往地圖','btn gold')
  controls+=btn('book','寶箱紀錄')
 }else if(i===18){
  panel='<p>集齊同一品質的 4 件裝飾後，再抽中該品質的裝飾，便會自動換成星砂。</p>'+quality.map((v,j)=>line(v+'重複款','+'+[1,3,8][j]+' 顆')).join('')+'<p>每 12 顆星砂可為一件已收集的裝飾永久換上粉紅配色。</p>'
  controls=btn('wear','打開衣櫃','btn gold')
 }else if(i===19){
  panel='<p>完成每日課題取得寶箱，經驗會自動加到夥伴身上。</p>'+boxes.map((v,j)=>line(v,'+'+xp[j]+' XP')).join('')+'<p>360 XP 進入少年期，1,800 XP 進入成熟期。</p>'
  controls=btn('demo:'+(s.pet*3+stage(s.xp)),'成長與試招','btn gold')
 }else{
  panel='<p>每次餵食都會增加親密值。返回家園點一下夥伴，看看牠的新反應。</p>'+['碰掌','迎接','合照姿勢'].map((v,j)=>line([10,40,100][j]+' 點',v+(s.bond>=[10,40,100][j]?' ✓':''))).join('')
  controls=btn('atlas:2','查看食材','btn gold')
 }
 const nav=at>=0&&list.length>1
 return '<div class="inspector"><div class="shelfNav">'+btn('returnAtlas','‹ 道具圖鑑','link')+(nav?'<small>'+(at+1)+' / '+list.length+'</small>':'')+'</div><div class="itemLayout"><div class="showpiece '+tint(i)+'">'+picture+'</div><div class="itemText"><div class="itemName">'+jewel(i,pink)+'<div><small>'+qualityLabel(i)+'</small><h2>'+names[i]+'</h2></div><span class="count">'+status(s,i)+'</span></div>'+panel+'</div></div><div class="itemActions">'+controls+'</div>'+(nav?'<div class="browse">'+btn('inspect:'+list[(at+list.length-1)%list.length],'‹ 上一件')+btn('inspect:'+list[(at+1)%list.length],'下一件 ›')+'</div>':'')+'</div>'
}

