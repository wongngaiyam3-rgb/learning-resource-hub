import {pupil,eventArgs,queueEvent,upload,flush,pendingForSession} from './classroom.js';
const $=id=>document.getElementById(id);
if(pupil) build();
function build(){
  const names={up:'↑ 正上方',down:'↓ 正下方',rightUp:'↗ 右上方',leftDown:'↙ 左下方'};
  const buttons=(items,attr)=>items.map(([id,label])=>`<button class="quiet-button" ${attr}="${id}">${label}</button>`).join('');
  $('force').innerHTML=`<div class="lesson-grid"><div class="observation" id="scene"><div class="scene-buttons">
    ${buttons([['vertical','瓶口向下'],['tilted','瓶口向左下']], 'data-scene')}</div>
    <img class="bottle" id="bottle" src="assets/rocket.webp" alt="水火箭"><img class="stream" id="stream" src="assets/spray.webp" alt="噴出的水" hidden>
    <canvas id="vector-layer" aria-hidden="true"></canvas>
    <button class="slot" data-object="rocket" hidden>火箭</button><button class="slot" data-object="water" hidden>水</button>
    </div><section class="panel"><h2 id="question"></h2><p id="instruction"></p><div id="work"></div><p id="feedback" role="status"></p>
    <button id="next" class="launch" hidden></button></section></div><div class="statusbar"><span id="cloud" role="status"></span> <button id="force-retry" class="quiet-button" hidden>重試儲存</button></div>`;
  let scene='vertical',step=0,selected='',placed={},dirs={},answered=false,animation=0;
  const sceneEl=$('scene'),slots=[...sceneEl.querySelectorAll('.slot')];
  const tokens={rocketForce:'火箭推水',waterForce:'水推火箭'};
  const point=(el,x,y,turn)=>{el.style.setProperty('--x',x+'%');el.style.setProperty('--y',y+'%');el.style.setProperty('--turn',turn+'deg');};
  const tilted=()=>scene==='tilted';
  function pose(t=0,coast=false){
    const a=tilted()?42:0, rad=a*Math.PI/180, w=sceneEl.clientWidth||500,h=sceneEl.clientHeight||400;
    const x=50+(tilted()?(coast?32:8)*t:0), y=46-(coast?42:10)*t+(coast?76*t*t:0);
    point($('bottle'),x,y,a);
    point($('stream'),x-100*73*Math.sin(rad)/w,y+100*73*Math.cos(rad)/h,a);
  }
  function drawVectors(){
    const cv=$('vector-layer'),w=sceneEl.clientWidth,h=sceneEl.clientHeight;
    cv.width=w;cv.height=h;const c=cv.getContext('2d');
    if(step!==1)return;
    for(const key of Object.keys(tokens)){
      if(!placed[key]||!dirs[key])continue;
      const water=placed[key]==='water', rad=(tilted()?42:0)*Math.PI/180;
      const x=w*.5-(water?73*Math.sin(rad):0),y=h*.46+(water?73*Math.cos(rad):0);
      const angle={up:-Math.PI/2,down:Math.PI/2,rightUp:-Math.PI/4,leftDown:3*Math.PI/4}[dirs[key]];
      c.save();c.translate(x,y);c.rotate(angle);c.strokeStyle=c.fillStyle=key==='rocketForce'?'#a23d14':'#004c77';c.lineWidth=6;
      c.beginPath();c.moveTo(0,0);c.lineTo(47,0);c.stroke();c.beginPath();c.moveTo(54,0);c.lineTo(40,-8);c.lineTo(40,8);c.fill();c.restore();
    }
  }
  function animate(coast,done){
    cancelAnimationFrame(animation);
    const start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?1:1200;
    function frame(now){const t=Math.min(1,(now-start)/duration);pose(t,coast);
      if(t<1)animation=requestAnimationFrame(frame);else done();}
    animation=requestAnimationFrame(frame);
  }
  function cloud(){
    const pending=pendingForSession();$('cloud').textContent=pending?'有紀錄等待上傳。':'';
    $('force-retry').hidden=!pending;
  }
  $('force-retry').onclick=flush;addEventListener('rocket-sync',cloud);
  async function save(kind,answer){
    const args=eventArgs(crypto.randomUUID(),kind,scene,answer,new Date().toISOString());
    let durable=true;
    try{queueEvent(args);}catch{durable=false;}
    try{await upload(args);cloud();if(!pendingForSession())$('cloud').textContent='作答紀錄已儲存。';}
    catch{cloud();if(!durable)$('cloud').textContent='作答未能儲存，請檢查連線後再作答。';}
  }
  function next(label,fn){$('next').hidden=false;$('next').textContent=label;$('next').onclick=fn;}
  function pick(key){
    if(answered)return;
    selected=key;
    $('work').querySelectorAll('[data-key]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key===key)));
  }
  function place(object){
    if(answered||step!==1)return;
    if(!selected){$('feedback').textContent='先點選一張力卡。';return;}
    for(const k of Object.keys(placed))if(placed[k]===object)delete placed[k];
    placed[selected]=object;selected='';refreshSlots();drawVectors();
  }
  function refreshSlots(){
    slots.forEach(s=>{s.hidden=step!==1;const obj=s.dataset.object;
      const key=Object.keys(placed).find(k=>placed[k]===obj);
      s.textContent=(obj==='rocket'?'火箭':'水')+' · '+(key?tokens[key]:'放力卡');});
    $('work').querySelectorAll('[data-key]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key===selected)));
  }
  slots.forEach(s=>{s.onclick=()=>place(s.dataset.object);s.ondragover=e=>e.preventDefault();
    s.ondrop=e=>{e.preventDefault();place(s.dataset.object);};});
  function render(){
    cancelAnimationFrame(animation);pose();answered=false;selected='';placed={};dirs={};
    $('feedback').textContent='';$('next').hidden=true;$('stream').hidden=step===0||step===2;
    sceneEl.querySelectorAll('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scene===scene)));
    const work=$('work');work.innerHTML='';
    const forward=tilted()?'rightUp':'up',back=tilted()?'leftDown':'down';
    if(step===0){
      $('question').textContent='火箭會向哪邊起動？';
      $('instruction').textContent='觀察瓶口的方向，選出你的預測，再看噴水慢鏡。';
      work.className='options';work.innerHTML=buttons(Object.entries(names),'data-dir');
      work.onclick=e=>{const choice=e.target.dataset.dir;if(!choice||answered)return;answered=true;
        save('direction',{choice});$('stream').hidden=false;work.querySelectorAll('button').forEach(b=>b.disabled=true);
        animate(false,()=>{$('feedback').textContent=(choice===forward?'預測正確！':'再看看！')+'水向'+names[back].slice(2)+'噴出，火箭向'+names[forward].slice(2)+'起動。';
          next(choice===forward?'找出這對力':'再預測一次',()=>{if(choice===forward)step=1;render();});});
      };
    }else if(step===1){
      $('question').textContent='誰推誰？把兩支箭嘴放好。';
      $('instruction').textContent='畫面定格在噴水的一刻。點一張力卡，再點圖中受力的物體，最後選箭嘴方向。力卡也可以拖放。';
      work.onclick=null;work.className='panel-body';
      for(const [key,label] of Object.entries(tokens)){
        const row=document.createElement('div');row.className='direction-label';
        row.innerHTML=`<button class="quiet-button force-token" draggable="true" data-key="${key}">${label}</button><select aria-label="${label}的方向"><option value="">選擇方向</option>${Object.entries(names).map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select>`;
        row.style.marginBottom='8px';work.append(row);
        const [btn,sel]=row.children;btn.onclick=()=>pick(key);btn.ondragstart=ev=>{pick(key);ev.dataTransfer.setData('text/plain',key);};
        sel.onchange=()=>{dirs[key]=sel.value;drawVectors();};
      }
      next('核對兩支箭嘴',()=>{
        if(!placed.rocketForce||!placed.waterForce||!dirs.rocketForce||!dirs.waterForce){$('feedback').textContent='請先為兩張力卡各選一個受力物體和方向。';return;}
        const a={...placed,rocketDir:dirs.rocketForce,waterDir:dirs.waterForce};
        const ok=a.rocketForce==='water'&&a.waterForce==='rocket'&&a.rocketDir===back&&a.waterDir===forward;
        save('arrows',a);
        if(!ok){$('feedback').textContent='再想想：「火箭推水」時，誰受到這個力？它的方向朝向哪裏？';return;}
        answered=true;work.querySelectorAll('button,select').forEach(el=>el.disabled=true);
        $('feedback').textContent='正確！兩個力同時出現，大小相等、方向相反，分別作用在水和火箭上。圖中兩支等長的箭嘴表示力的大小相等。';
        next('看看噴射結束後',()=>{step=2;render();});
      });
    }else{
      $('question').textContent='噴射推力剛結束，火箭會怎樣？';$('instruction').textContent='火箭正在上升。先預測，再播放餘下的路線。';
      work.className='options';work.innerHTML=buttons([['stops','立刻停在空中'],['continues','繼續向上飛一段']], 'data-coast');
      work.onclick=e=>{const choice=e.target.dataset.coast;if(!choice||answered)return;answered=true;save('coast',{choice});
        work.querySelectorAll('button').forEach(b=>b.disabled=true);animate(true,()=>{
          $('feedback').textContent='推力結束後，火箭仍會繼續上升一段。地心吸力向下，火箭其後會落回地面。';
          next('換個瓶口方向再試',()=>{scene=tilted()?'vertical':'tilted';step=0;render();});});};
    }
    refreshSlots();drawVectors();
  }
  sceneEl.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>{scene=b.dataset.scene;step=0;render();});
  function tab(force){
    $('force').hidden=!force;$('distance-lab').hidden=force;
    $('show-force').setAttribute('aria-pressed',String(force));$('show-flight').setAttribute('aria-pressed',String(!force));
    if(force)drawVectors();
  }
  $('show-force').onclick=()=>tab(true);$('show-flight').onclick=()=>tab(false);
  new ResizeObserver(()=>{if(!$('force').hidden){drawVectors();}}).observe(sceneEl);
  render();cloud();
}
