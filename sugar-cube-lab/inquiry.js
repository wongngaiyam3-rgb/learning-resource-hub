
const steps = ['問題和假說', '三類因素', '實驗材料', '組裝裝置', '模擬和結論'];
const questions = [
  ['temperature', '水溫會影響方糖溶解的快慢嗎？'],
  ['stirring', '攪拌會影響方糖溶解的快慢嗎？'],
  ['volume', '水量會影響方糖溶解的快慢嗎？']
];
export const predictions = [
  ['hot', '熱水中的方糖較快溶解'],
  ['cold', '冷水中的方糖較快溶解'],
  ['same', '兩杯方糖溶解所需的時間差不多']
];
const factors = [
  { key: 'change', title: '改變的因素', prompt: '為了回答探究問題，兩杯要在哪方面不同？', correct: 'temperature',
    options: [['volume', '水量'], ['temperature', '水的溫度'], ['sugar', '方糖的大小']] },
  { key: 'measure', title: '量度的因素', prompt: '要記錄甚麼，才知道哪杯溶解得較快？', correct: 'time',
    options: [['sweetness', '糖水的甜度'], ['time', '方糖完全溶解所需的時間'], ['color', '糖水的顏色']] },
  { key: 'keep', title: '保持相同的因素', prompt: '選出一組兩杯都要保持相同的條件。', correct: 'fair',
    options: [['same-temp', '水溫、水量、方糖大小'], ['different-stir', '水量、方糖大小，只有 A 杯攪拌'],
      ['fair', '杯子、水量、方糖大小和數量、攪拌方式']] }
];
const materials = [
  ['cups', '兩個相同的透明杯', true], ['hot', '熱水', true], ['salt', '食鹽', false],
  ['cold', '冷水', true], ['cubes', '兩粒相同的方糖', true], ['cylinder', '量筒', true],
  ['timer', '秒錶', true], ['spoon', '攪拌棒', false]
];
const parts = [
  { key: 'water', name: '水溫', choices: [['hot', '熱水 50 °C'], ['cold', '冷水 20 °C']] },
  { key: 'volume', name: '水量', choices: [['50', '50 mL'], ['100', '100 mL']] },
  { key: 'sugar', name: '方糖', choices: [['one', '1 粒方糖'], ['two', '2 粒方糖']] },
  { key: 'motion', name: '攪拌方式', choices: [['still', '靜置'], ['stir', '攪拌']] }
];
const sides = ['A', 'B'];
const durations = {
  50: { hotCs: 650, coldCs: 1250 },
  100: { hotCs: 720, coldCs: 1400 }
};

function fairSetup(cups) {
  for (const side of sides) {
    for (const part of parts) {
      if (!part.choices.some(([value]) => value === cups[side]?.[part.key])) {
        return '請填好 ' + side + ' 杯的「' + part.name + '」。';
      }
    }
  }
  if (cups.A.water === cups.B.water) return '要比較水溫，請給一杯熱水，另一杯冷水。';
  if (cups.A.volume !== cups.B.volume) return '兩杯水量不同。請用量筒量取相同水量。';
  if (cups.A.sugar !== 'one' || cups.B.sugar !== 'one') return '你有兩粒相同方糖。請每杯放一粒。';
  if (cups.A.motion !== 'still' || cups.B.motion !== 'still') return '請讓兩杯都靜置，一起比較水溫的影響。';
  return '';
}

function resultFor(cups) {
  return durations[cups.A.volume];
}

function selectedAttr(selected, value) {
  return selected === value ? ' checked' : '';
}

function question(key, title, prompt, options, value) {
  return `<fieldset class="inq-field">
    <legend>${title}</legend><p>${prompt}</p>
    <div class="inq-options">${options.map(([id, label]) => `<label class="inq-choice">
      <input type="radio" name="${key}" value="${id}"${selectedAttr(value, id)}><span>${label}</span>
    </label>`).join('')}</div>
  </fieldset>`;
}

const initial = () => ({
  step: 0, answers: {}, materials: [], cups: { A: {}, B: {} }, completed: false, submitted: false
});

export function createInquiry(host, { cacheKey, onSubmit, onComplete }) {
  let state;
  try { state = JSON.parse(localStorage.getItem(cacheKey)) || initial(); }
  catch { state = initial(); }
  let active = false;
  let task = 0;
  let frame = 0;
  let running = false;
  let saving = false;
  let destroyed = false;
  let selected = null;
  let feedback = '';
  let drag = null;
  let ignoredClick = null;

  const view = document.createElement('div');
  view.className = 'inq';
  host.replaceChildren(view);

  function persist() {
    try { localStorage.setItem(cacheKey, JSON.stringify(state)); } catch {}
  }

  function setFeedback(text, error = true) {
    feedback = text;
    const target = view.querySelector('.inq-feedback');
    if (!target) return;
    target.textContent = text;
    target.classList.toggle('error', error);
  }

  function move(step) {
    state.step = step;
    feedback = '';
    selected = null;
    render();
    persist();
    view.querySelector('h3').focus();
  }

  function simMarkup() {
    const readings = resultFor(state.cups);
    return `<p>兩杯已準備好。按開始後，觀察方糖完全溶解時兩杯各停在哪個時間。</p>
     <p class="inq-note">畫面上的數字是模擬時間，以秒為單位。</p>
     <div class="inq-cups">${sides.map(side => {
       const hot = state.cups[side].water === 'hot';
       const duration = hot ? readings.hotCs : readings.coldCs;
       return `<div class="inq-cup ${hot ? 'hot' : 'cold'}">
         <h4>${side} 杯 · ${hot ? '熱水 50 °C' : '冷水 20 °C'}</h4>
         <p>${state.cups.A.volume} mL · 1 粒方糖 · 靜置</p>
         <div class="inq-glass" aria-hidden="true"><div class="inq-water"></div><div class="inq-sugar" data-sugar="${side}"${!running || state.completed ? ' hidden' : ''}></div></div>
         <output data-timer="${side}" aria-label="${side} 杯的模擬時間">${state.completed ? (duration / 100).toFixed(1) : '0.0'} 秒</output>
         <p data-observe="${side}">${state.completed ? '已完全溶解' : '等候放入方糖'}</p>
       </div>`;
     }).join('')}</div>
     <div class="inq-sim-actions"><button type="button" class="primary" data-action="run">${state.completed ? '再做一次模擬' : '同時放入方糖並開始'}</button></div>
     <div class="inq-result"${state.completed ? '' : ' hidden'}>
       ${question('conclusion', '根據這次模擬結果，哪一杯較快？', '比較兩杯記錄的溶解時間，再選出你的結論。',
         [['cold', '冷水杯較快'], ['same', '兩杯用時一樣'], ['hot', '熱水杯較快']], state.answers.conclusion)}
       <p class="inq-reflection" hidden></p>
     </div>`;
  }

  function assemblyMarkup() {
    return `<p>把上面的卡拖到 A 杯或 B 杯的對應方格。也可先點卡，再點方格。</p>
      <div class="inq-parts" aria-label="裝置選項">${parts.map(part => `<section class="inq-part">
        <h4>${part.name}</h4>
        ${part.choices.map(([id, text]) => `<button type="button" class="inq-chip" data-piece="${part.key}:${id}" aria-pressed="false">${text}</button>`).join('')}
      </section>`).join('')}</div>
      <div class="inq-cups">${sides.map(side => `<section class="inq-cup inq-build">
        <h4>${side} 杯</h4><p>透明杯 · 與另一杯相同</p>
        <div class="inq-glass mini neutral" aria-hidden="true"><div class="inq-water"></div><div class="inq-sugar" hidden></div></div>
        <div class="inq-slots">${parts.map(part => `<button type="button" class="inq-slot" data-side="${side}" data-slot="${part.key}"><span>${part.name}</span><strong></strong></button>`).join('')}</div>
      </section>`).join('')}</div>`;
  }

  function body() {
    if (state.step === 0) {
      return question('problem', '探究問題', '這次想比較熱水和冷水，哪個問題適合？', questions, state.answers.problem) +
        question('prediction', '我的假說', '先選你的預測，模擬之後再比較。', predictions, state.answers.prediction);
    }
    if (state.step === 1) {
      return factors.map(item => question(item.key, item.title, item.prompt, item.options, state.answers[item.key])).join('');
    }
    if (state.step === 2) {
      return `<fieldset class="inq-field"><legend>從材料枱選出實驗用品</legend>
        <p>想想要盛水、量水、加入方糖和記錄時間。兩杯都會靜置。</p>
        <div class="inq-options inq-materials">${materials.map(([id, name]) => `<label class="inq-choice">
          <input type="checkbox" value="${id}"${state.materials.includes(id) ? ' checked' : ''}><span>${name}</span>
        </label>`).join('')}</div></fieldset>`;
    }
    return state.step === 3 ? assemblyMarkup() : simMarkup();
  }

  function render() {
    const final = state.step === 4;
    view.innerHTML = `
      <ol class="inq-steps" aria-label="探究進度">${steps.map((label, index) => `<li${index === state.step ? ' aria-current="step"' : ''}${index < state.step ? ' class="done"' : ''}><b>${index + 1}</b><span>${label}</span></li>`).join('')}</ol>
      <section class="card inq-stage">
        <h3 tabindex="-1">${steps[state.step]}</h3>
        ${body()}
        <p class="msg inq-feedback" role="status"></p>
        <div class="inq-nav">
          ${state.step > 0 ? '<button type="button" class="secondary" data-action="back">上一步</button>' : ''}
          ${final ? '<button type="button" class="primary" data-action="submit">提交探究紀錄</button>' : '<button type="button" class="primary" data-action="next">' +
            (state.step === 3 ? '檢查裝置並繼續' : '檢查並繼續') + '</button>'}
        </div>
      </section>`;
    if (state.step === 3) drawAssembly();
    if (final) updateSimulationButtons();
    if (state.submitted && final) showReflection();
    if (feedback) setFeedback(feedback);
    onComplete(state.step === 4 && state.completed);
  }

  function drawAssembly() {
    for (const tile of view.querySelectorAll('[data-piece]')) {
      tile.setAttribute('aria-pressed', String(tile.dataset.piece === selected));
    }
    for (const slot of view.querySelectorAll('[data-slot]')) {
      const { side, slot: key } = slot.dataset;
      const part = parts.find(item => item.key === key);
      const value = state.cups[side][key];
      const label = part.choices.find(([id]) => id === value)?.[1] || '放入選項';
      slot.querySelector('strong').textContent = label;
      slot.classList.toggle('filled', Boolean(value));
      slot.classList.toggle('target', selected?.startsWith(key + ':') || false);
      slot.setAttribute('aria-label', side + ' 杯' + part.name + '：' + label);
    }
    for (const side of sides) {
      const cup = view.querySelector(`[data-side="${side}"]`).closest('.inq-cup');
      const sample = state.cups[side];
      cup.classList.toggle('hot', sample.water === 'hot');
      cup.classList.toggle('cold', sample.water === 'cold');
      cup.querySelector('.inq-glass').classList.toggle('neutral', !sample.water);
      cup.querySelector('.inq-sugar').hidden = !sample.sugar;
      cup.querySelector('.inq-water').style.height = sample.volume === '100' ? '64%' : '44%';
    }
  }

  function place(slot, piece) {
    const { side, slot: key } = slot.dataset;
    const [type, value] = piece.split(':');
    const part = parts.find(item => item.key === key);
    if (!part || !sides.includes(side) || type !== key || !part.choices.some(([id]) => id === value)) {
      setFeedback('這張卡要放到同一類的方格。');
      return;
    }
    state.cups[side][key] = value;
    selected = null;
    state.completed = false;
    state.submitted = false;
    persist();
    drawAssembly();
    setFeedback(side + ' 杯的「' + part.name + '」已設定。', false);
  }

  function slotAt(event) {
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-slot]');
    return target && view.contains(target) ? target : null;
  }

  function clearDrag() {
    if (!drag) return;
    drag.ghost?.remove();
    drag.target?.classList.remove('over');
    drag = null;
  }

  function next() {
    if (state.step === 0) {
      if (state.answers.problem !== 'temperature') return setFeedback('請選一個比較熱水和冷水的探究問題。');
      if (!state.answers.prediction) return setFeedback('請先選出你對結果的預測。');
    }
    if (state.step === 1) {
      const missing = factors.find(item => item.correct !== state.answers[item.key]);
      if (missing) return setFeedback('再看看「' + missing.title + '」。' + missing.prompt);
    }
    if (state.step === 2) {
      if (materials.some(([id, , needed]) => !needed && state.materials.includes(id))) {
        return setFeedback('再想想有沒有用不着的材料。這次用方糖，兩杯都靜置。');
      }
      if (materials.some(([id, , needed]) => needed && !state.materials.includes(id))) {
        return setFeedback('材料還欠一點。兩杯要用不同水溫，也要能量水及計時。');
      }
    }
    if (state.step === 3) {
      const issue = fairSetup(state.cups);
      if (issue) return setFeedback(issue);
    }
    move(state.step + 1);
  }

  function updateSimulationButtons() {
    const run = view.querySelector('[data-action="run"]');
    const submit = view.querySelector('[data-action="submit"]');
    run.disabled = running || saving;
    submit.disabled = running || saving || !state.completed || !state.answers.conclusion || state.submitted;
    submit.textContent = saving ? '提交中…' : state.submitted ? '已提交探究紀錄' : '提交探究紀錄';
    view.querySelector('[data-action="back"]').disabled = running || saving;
    view.querySelectorAll('[name="conclusion"]').forEach(input => { input.disabled = saving || state.submitted; });
  }

  function showReflection() {
    const target = view.querySelector('.inq-reflection');
    if (!target) return;
    const { hotCs, coldCs } = resultFor(state.cups);
    const supports = state.answers.prediction === 'hot';
    target.textContent = '這次模擬中，熱水杯快了 ' + ((coldCs - hotCs) / 100).toFixed(1) + ' 秒。' +
      (supports ? '結果支持你的假說。' : '結果和你的假說不同。') + '兩杯只改變了水溫。';
    target.hidden = false;
  }

  function stopAnimation() {
    cancelAnimationFrame(frame);
    task++;
    running = false;
  }

  function run() {
    if (running || saving || !active || fairSetup(state.cups)) return;
    state.completed = false;
    state.submitted = false;
    delete state.answers.conclusion;
    persist();
    feedback = '';
    running = true;
    render();
    setFeedback('兩杯已同時加入方糖。', false);
    const current = ++task;
    const start = performance.now();
    const reading = resultFor(state.cups);
    const total = reading.coldCs;
    const nodes = sides.map(side => ({
      target: state.cups[side].water === 'hot' ? reading.hotCs : reading.coldCs,
      sugar: view.querySelector(`[data-sugar="${side}"]`),
      time: view.querySelector(`[data-timer="${side}"]`),
      status: view.querySelector(`[data-observe="${side}"]`)
    }));
    function advance(now) {
      if (!active || current !== task) return;
      const elapsed = Math.max(0, (now - start) / 10);
      for (const node of nodes) {
        const finished = elapsed >= node.target;
        node.sugar.hidden = finished;
        node.sugar.style.setProperty('--cube-scale', String(Math.max(.12, 1 - elapsed / node.target)));
        const next = (Math.min(elapsed, node.target) / 100).toFixed(1) + ' 秒';
        if (node.time.textContent !== next) node.time.textContent = next;
        node.status.textContent = finished ? '已完全溶解' : '溶解中';
      }
      if (elapsed < total) {
        frame = requestAnimationFrame(advance);
        return;
      }
      running = false;
      state.completed = true;
      feedback = '';
      persist();
      render();
      setFeedback('兩杯已完全溶解。比較時間，再選出結論。', false);
    }
    frame = requestAnimationFrame(advance);
  }

  async function submit() {
    if (!active || saving || running || !state.completed || state.submitted) return;
    if (state.answers.conclusion !== 'hot') {
      setFeedback('再比較兩個讀數。完全溶解用時較短的是哪杯？');
      return;
    }
    showReflection();
    const report = {
      prediction: state.answers.prediction,
      volume: Number(state.cups.A.volume),
      hotCup: state.cups.A.water === 'hot' ? 'A' : 'B',
      conclusion: state.answers.conclusion
    };
    saving = true;
    updateSimulationButtons();
    setFeedback('正在提交探究紀錄…', false);
    try {
      await onSubmit(report);
      if (destroyed) return;
      state.submitted = true;
      persist();
      setFeedback('探究紀錄已提交，老師可以查看。', false);
    } catch (error) {
      if (!destroyed) setFeedback(error.message === 'locked'
        ? '老師已鎖定活動，請等待再次開放。' : '未能提交紀錄。請再試一次。');
    } finally {
      saving = false;
      if (!destroyed) updateSimulationButtons();
    }
  }

  view.addEventListener('change', event => {
    const input = event.target;
    if (input.type === 'radio') {
      state.answers[input.name] = input.value;
      if (state.step === 4) {
        if (input.value !== 'hot') view.querySelector('.inq-reflection').hidden = true;
        updateSimulationButtons();
      }
    } else if (input.type === 'checkbox') {
      state.materials = Array.from(view.querySelectorAll('input[type=checkbox]:checked'), element => element.value);
    }
    if (state.step < 4) {
      state.completed = false;
      state.submitted = false;
      delete state.answers.conclusion;
    }
    persist();
    setFeedback('');
  });
  view.addEventListener('click', event => {
    if (!active) return;
    const button = event.target.closest('button');
    if (!button) return;
    if (button === ignoredClick) {
      ignoredClick = null;
      return;
    }
    const { action, piece, slot } = button.dataset;
    if (action === 'next') next();
    else if (action === 'back') move(state.step - 1);
    else if (action === 'run') run();
    else if (action === 'submit') submit();
    else if (piece) {
      selected = piece;
      drawAssembly();
      setFeedback('已選「' + button.textContent + '」。請點一個對應方格。', false);
    } else if (slot) {
      if (selected) place(button, selected);
      else setFeedback('請先點選或拖動一張選項卡。');
    }
  });
  view.addEventListener('pointerdown', event => {
    const tile = event.target.closest('[data-piece]');
    if (!active || !tile || event.button !== 0 || !event.isPrimary) return;
    ignoredClick = null;
    drag = { tile, id: event.pointerId, x: event.clientX, y: event.clientY, target: null, ghost: null };
    tile.setPointerCapture(event.pointerId);
  });
  view.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.ghost) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 7) return;
      const card = document.createElement('div');
      card.className = 'inq-drag-ghost';
      card.textContent = drag.tile.textContent;
      card.setAttribute('aria-hidden', 'true');
      document.body.append(card);
      drag.ghost = card;
    }
    drag.ghost.style.transform = 'translate(' + (event.clientX + 10) + 'px,' + (event.clientY + 10) + 'px)';
    const target = slotAt(event);
    if (target === drag.target) return;
    drag.target?.classList.remove('over');
    target?.classList.add('over');
    drag.target = target;
  });
  view.addEventListener('pointerup', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const tile = drag.tile;
    const moved = Boolean(drag.ghost) || Math.hypot(event.clientX - drag.x, event.clientY - drag.y) >= 7;
    const slot = moved ? slotAt(event) : null;
    clearDrag();
    if (!moved) return;
    ignoredClick = tile;
    setTimeout(() => { if (ignoredClick === tile) ignoredClick = null; }, 0);
    if (slot) place(slot, tile.dataset.piece);
  });
  view.addEventListener('pointercancel', clearDrag);
  view.addEventListener('lostpointercapture', clearDrag);

  render();
  return {
    setActive(value) {
      if (active === value) return;
      active = value;
      if (!active) clearDrag();
      if (!active && running) {
        stopAnimation();
        feedback = '';
        render();
      }
    },
    destroy() {
      destroyed = true;
      clearDrag();
      stopAnimation();
      host.replaceChildren();
    }
  };
}

export function inquiryRecord(report) {
  const times = durations[report.volume];
  return { ...report, ...times };
}

