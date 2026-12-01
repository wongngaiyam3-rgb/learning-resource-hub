"use strict";

const names = {both:"兩項一起練",gcd:"最大公因數",lcm:"最小公倍數"};
const classes = ["4A","4B","4C"];
const seats = Array.from({length:25},(_,i)=>i+1);
const key = "short-division-v1";
const $ = (id) => document.getElementById(id);
let state = {};

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function gcd(a,b) {
  while (b) [a,b] = [b,a%b];
  return a;
}

const pairCount=4950;
let queueCache=null;

function makeQueue(seed) {
  // Deterministic shuffle lets the same student resume on this device.
  let randomState=seed || 1;
  const random=()=>{
    randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;
    return randomState / 4294967296;
  };
  const shuffle=(list)=>{
    for(let i=list.length-1;i>0;i--) {
      const j=Math.floor(random()*(i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  };
  const common=[], coprime=[];
  for(let a=1;a<100;a++) {
    for(let b=a+1;b<=100;b++) (gcd(a,b)>1 ? common : coprime).push([a,b]);
  }
  shuffle(common);
  shuffle(coprime);
  const list=[];
  const commonCount=common.length;
  for(let i=0;i<pairCount;i++) {
    const pool=Math.floor((i+1)*commonCount/pairCount)>Math.floor(i*commonCount/pairCount) ? common : coprime;
    const pair=pool.pop();
    list.push(random()<.5 ? pair : pair.reverse());
  }
  return list;
}

function nextQuestion() {
  const round=state.round;
  const seed=(round.seed+Math.floor(round.solved/pairCount))>>>0;
  if(queueCache?.seed!==seed) queueCache={seed,questions:makeQueue(seed)};
  round.pair=queueCache.questions[round.solved%pairCount];
  round.steps=[];
  round.stage="factor";
  round.factor=null;
}

function options(values,selected="") {
  return values.map((v)=>'<option value="'+v+'"'+(String(v)===String(selected)?" selected":"")+'>'+v+(typeof v==="number"?" 號":"")+'</option>').join("");
}
function element(id,html) { $(id).innerHTML=html; }
function feedback(text,error=false) {
  const box=$("feedback");
  box.textContent=text;
  box.classList.toggle("error",error);
}
function setFocus(id) { $(id)?.focus({preventScroll:true}); }

function setup() {
  $("intro").hidden=false;
  element("app",
    '<form class="card" id="join"><h2>學生報到</h2><div class="row">'+
    '<label>班別<select id="class" required><option value="">選班別</option>'+options(classes,state.student?.class)+'</select></label>'+
    '<label>學號<select id="seat" required><option value="">選學號</option>'+options(seats,state.student?.seat)+'</select></label></div>'+
    '<label>選擇練習內容<select id="mode">'+Object.entries(names).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join("")+
    '</select></label><div class="actions"><button class="primary" type="submit">開始練習 →</button></div>'+
    '<p class="muted">首次目標為 20 題。進度保存在目前的瀏覽器。</p></form>');
  $("join").onsubmit=(event)=>{
    event.preventDefault();
    const cls=$("class").value, seat=Number($("seat").value), mode=$("mode").value;
    if(!classes.includes(cls)||!seats.includes(seat)||!Object.hasOwn(names,mode)) return;
    const id=cls+"-"+seat+"-"+mode;
    const keyForStudent=key+"-"+id;
    state={student:{class:cls,seat},mode,id,round:read(keyForStudent,null)};
    if(!state.round) {
      state.round={solved:0,seed:Math.floor(Math.random()*4294967296)};
      nextQuestion();
    }
    location.hash="practice";
    persist();
    render();
  };
}

function persist() {
  const stored=save();
  try {
    localStorage.setItem(key+"-"+state.id,JSON.stringify(state.round));
    return stored;
  } catch { return false; }
}

function currentPair(round) {
  return round.steps.length ? round.steps.at(-1).to : round.pair;
}

function board(round) {
  const [a,b]=round.pair;
  const current=currentPair(round);
  const marks=round.steps.map((step)=>'<tr class="mark"><td>'+step.factor+'</td><td>'+step.from[0]+'</td><td>'+step.from[1]+'</td></tr>').join("");
  const newRow=round.stage==="quotient";
  return '<section class="card board"><h2>'+a+' 和 '+b+'</h2><table class="ladder" aria-label="短除法算式"><thead><tr><th>公因數</th><th>左邊</th><th>右邊</th></tr></thead><tbody>'+marks+
    '<tr class="'+(newRow?"mark":round.stage==="final"||round.stage==="correct"?"last":"")+'"><td>'+(newRow?round.factor:"")+'</td><td>'+current[0]+'</td><td>'+current[1]+'</td></tr>'+
    (newRow?'<tr class="last"><td></td><td>□</td><td>□</td></tr>':'')+'</tbody></table></section>';
}

function input(id,label,max=3) {
  return '<label>'+label+'<input id="'+id+'" type="text" inputmode="numeric" pattern="[0-9]{1,'+max+'}" maxlength="'+max+'" autocomplete="off" required></label>';
}

function pressAnswer(label) {
  return '<div class="actions"><button class="primary" type="submit">'+label+' →</button></div>';
}

function lesson(round) {
  const [x,y]=currentPair(round);
  const [a,b]=round.pair;
  const divisor=gcd(a,b), multiple=a/divisor*b;
  const factors=round.steps.map(s=>s.factor);
  let title, text, hint, content;
  if(round.stage==="factor") {
    title="找公因數";
    text="輸入一個大於 1、同時能整除 "+x+" 和 "+y+" 的數。";
    hint="試一試小質數，例如 2、3、5、7。若沒有大於 1 的公因數，可以停止短除。";
    content=input("factor","公因數")+pressAnswer("確認公因數");
    content='<form id="answer">'+content+'</form><div class="actions"><button id="stop">沒有大於 1 的公因數</button></div>';
  } else if(round.stage==="quotient") {
    title="寫出兩個商";
    text="分別用 "+x+" 和 "+y+" 除以 "+round.factor+"。";
    hint="左邊和右邊都要用同一個公因數去除。";
    content='<form id="answer"><div class="row">'+input("left","左邊的商")+input("right","右邊的商")+'</div>'+pressAnswer("確認兩個商")+'</form>';
  } else if(round.stage==="final") {
    title="計算答案";
    const prompts={gcd:"最大公因數是左欄公因數的乘積。",lcm:"最小公倍數是左欄公因數和最下排兩個商的乘積。"};
    text=state.mode==="both"?prompts.gcd+" "+prompts.lcm:prompts[state.mode];
    hint=factors.length ? "左欄："+factors.join(" × ")+"。最下排："+x+" 和 "+y+"。" : "這兩個數互質，最大公因數是 1，最小公倍數是原來兩個數的乘積。";
    content='<form id="answer"><div class="row">'+(state.mode==="lcm"?"":input("gcd","最大公因數"))+
      (state.mode==="gcd"?"":input("lcm","最小公倍數",4))+'</div>'+pressAnswer("對答案")+'</form>';
  } else {
    title=round.solved%20===0?"完成 "+round.solved+" 題！":"答對了！";
    const left=factors.length?factors.join(" × "):"1";
    text="最大公因數＝"+left+(left===String(divisor)?"":"＝"+divisor)+"。最小公倍數＝"+left+" × "+x+" × "+y+"＝"+multiple+"。";
    content='<div class="actions"><button class="primary" id="next">'+(round.solved%20===0?"再練 20 題":"下一題")+' →</button></div>';
  }
  return '<section class="card lesson"><h2>'+title+'</h2><p>'+text+'</p>'+content+
    (hint?'<details><summary>看提示</summary><p class="hint">'+hint+'</p></details>':'')+
    '<p class="feedback" id="feedback" role="status"></p></section>';
}

function move(stage,focus) {
  state.round.stage=stage;
  const stored=persist();
  render();
  setFocus(focus);
  if(!stored) feedback("瀏覽器未能儲存進度，仍可繼續練習。",true);
}

function practice() {
  $("intro").hidden=true;
  const round=state.round;
  const number=round.solved+(round.stage==="correct"?0:1);
  const goal=20*Math.ceil(number/20);
  element("app",
    '<div class="identity"><span class="tag">'+state.student.class+' · '+state.student.seat+' 號</span><button id="switch">更換學生或練習內容</button></div>'+
    '<h1>'+names[state.mode]+'</h1><div class="progress"><span>第 '+number+' 題</span><progress aria-label="本輪完成進度" max="20" value="'+(round.solved-(goal-20))+'"></progress><span>已完成 '+round.solved+'／'+goal+' 題</span></div>'+
    '<div class="problem">'+board(round)+lesson(round)+'</div>');
  $("switch").onclick=()=>{location.hash="";};
  $("stop")?.addEventListener("click",()=>{
    const [x,y]=currentPair(round);
    if(gcd(x,y)>1) return feedback("這兩個數還有共同的因數，可以繼續短除。",true);
    move("final",state.mode==="lcm"?"lcm":"gcd");
  });
  $("next")?.addEventListener("click",()=>{nextQuestion();move("factor","factor");});
  $("answer")?.addEventListener("submit",event=>{
    event.preventDefault();
    const [x,y]=currentPair(round);
    if(round.stage==="factor") {
      const factor=Number($("factor").value);
      if(factor<2||x%factor||y%factor) return feedback("請再試。這個數要大於 1，並同時整除兩個數。",true);
      round.factor=factor;
      move("quotient","left");
    } else if(round.stage==="quotient") {
      const left=Number($("left").value),right=Number($("right").value);
      if(left!==x/round.factor||right!==y/round.factor) return feedback("至少有一個商未正確。請用剛選的公因數分別計算。",true);
      round.steps.push({factor:round.factor,from:[x,y],to:[left,right]});
      move("factor",gcd(left,right)===1?"stop":"factor");
    } else if(round.stage==="final") {
      const [a,b]=round.pair, divisor=gcd(a,b);
      const wrong=[];
      if($("gcd")&&Number($("gcd").value)!==divisor) wrong.push("最大公因數");
      if($("lcm")&&Number($("lcm").value)!==a/divisor*b) wrong.push("最小公倍數");
      if(wrong.length) return feedback(wrong.join("、")+"要再檢查，可以按「看提示」。",true);
      round.solved++;
      move("correct","next");
    }
  });
}

function render() {
  if(location.hash==="#practice"&&state.student&&state.round) practice();
  else setup();
}

state=read(key,{});
window.addEventListener("hashchange",render);
render();
