import {rpc} from './classroom.js';
import {model} from './flight.js';
import {dragLabels, nozzleLabels, flightModes} from './flight-settings.js';
const $=id=>document.getElementById(id);
const labels={up:'上',down:'下',rightUp:'右上',leftDown:'左下',water:'水',rocket:'火箭',vertical:'瓶口向下',tilted:'瓶口向左下',continues:'繼續飛',stops:'立刻停下',direction:'起動預測',arrows:'兩支力箭嘴',coast:'推力結束',flight:'發射'};
let rows=[],secret='',csvRows=[];
function row(body,values){const tr=body.insertRow();for(const s of values)tr.insertCell().textContent=s;}
const grade=v=>v===undefined?'未作答':v?'正確':'待鞏固';
function detail(r){
  const a=r.answer;
  if(r.kind==='flight') {
    const setup = `水量 ${a.water}% · ${a.angle}°`;
    if (!a.version) return setup + '（舊模型）';
    const spray = model(a.water, a.angle, a).sprayDuration.toFixed(2);
    return `${setup} · 瓶身 ${a.mass} 克 · 尾翼阻力 ${dragLabels[a.drag]} · 噴嘴 ${nozzleLabels[a.nozzle]} · 噴水 ${spray} 秒`;
  }
  if(r.kind==='arrows')return `火箭推水 → ${labels[a.rocketForce]}（${labels[a.rocketDir]}）；水推火箭 → ${labels[a.waterForce]}（${labels[a.waterDir]}）`;
  return labels[a.choice]??'其他選擇';
}
function render(){
  const pupils=new Map(),filtered=rows.filter(r=>!$('filter').value||r.class_code===$('filter').value);
  $('summary').replaceChildren();$('detail').replaceChildren();
  for(const r of filtered.slice().sort((a,b)=>a.answered_at.localeCompare(b.answered_at)||a.received_at.localeCompare(b.received_at))){
    const key=r.class_code+'-'+r.seat;
    if(!pupils.has(key))pupils.set(key,{code:r.class_code,seat:r.seat,flights:0});
    const p=pupils.get(key);
    if(r.kind==='flight'){p.flights++;p.best=Math.max(p.best||0,r.distance);}
    else if(p[r.kind]===undefined)p[r.kind]=r.correct;
  }
  for(const p of [...pupils.values()].sort((a,b)=>a.code.localeCompare(b.code)||a.seat-b.seat))
    row($('summary'),[p.code,p.seat,grade(p.direction),grade(p.arrows),p.flights,p.flights?p.best+' 米':'—']);
  csvRows=[['香港時間','班別','學號','活動','作答或設定','結果']];
  for(const r of filtered){
    const fields=[new Date(r.answered_at).toLocaleString('zh-HK',{timeZone:'Asia/Hong_Kong',hour12:false}),r.class_code,r.seat,
      labels[r.kind]+' · '+(r.kind==='flight'?flightModes[r.scene]?.name:labels[r.scene]),detail(r),r.kind==='flight'?r.distance+' 米':grade(r.correct)];
    row($('detail'),fields);csvRows.push(fields);
  }
  $('notice').textContent=filtered.length?'共 '+filtered.length+' 項紀錄。':'此班別暫時未有紀錄。';
}
async function load(){
  $('refresh').disabled=$('staff').querySelector('button').disabled=true;
  try{
    const items=[];let cursor=null;
    do{
      const page=await rpc('rocket_teacher_page',{p_password:secret,p_before:cursor?.received_at??null,p_before_id:cursor?.id??null});
      items.push(...page);cursor=page.length===300?page.at(-1):null;
    }while(cursor);
    rows=items;const selected=$('filter').value;
    $('filter').replaceChildren(new Option('全部班別',''),...[...new Set(rows.map(r=>r.class_code))].sort().map(c=>new Option(c,c)));
    $('filter').value=selected;$('staff').hidden=true;$('report').hidden=false;render();
  }catch{$('notice').textContent='未能讀取紀錄，請檢查密碼及網絡連線。';}
  finally{$('refresh').disabled=$('staff').querySelector('button').disabled=false;}
}
$('staff').onsubmit=e=>{e.preventDefault();secret=$('staff').querySelector('input').value;$('staff').querySelector('input').value='';load();};
$('filter').onchange=render;$('refresh').onclick=load;$('exit').onclick=()=>location.reload();
$('csv').onclick=()=>{
  const body=csvRows.map(line=>line.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\ufeff',body],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='水火箭班級紀錄.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
};
