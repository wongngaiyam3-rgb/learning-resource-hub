
export const steps = ['問題和假說', '三類因素', '實驗材料', '組裝裝置', '模擬和結論'];
const questions = [
  ['temperature', '水溫會影響方糖溶解的快慢嗎？'],
  ['stirring', '攪拌會影響方糖溶解的快慢嗎？'],
  ['volume', '水量會影響方糖溶解的快慢嗎？']
];
export const predictions = [
  ['hot', '水溫越高，方糖在水中溶解得越快'],
  ['cold', '水溫越低，方糖在水中溶解得越快']
];
const factors = [
  { key: 'change', title: '改變的因素', prompt: '為了回答探究問題，兩杯要在哪方面不同？', correct: 'temperature',
    options: [['volume', '水量'], ['temperature', '水的溫度'], ['sugar', '方糖的大小']] },
  { key: 'measure', title: '量度的因素', prompt: '要記錄甚麼，才知道哪杯溶解得較快？', correct: 'time',
    options: [['sweetness', '糖水的甜度'], ['time', '方糖完全溶解所需的時間'], ['color', '糖水的顏色']] }
];
const controlFactors = [
  ['cups', '杯子的種類和大小', true],
  ['temperature', '水的溫度', false],
  ['volume', '水量', true],
  ['size', '方糖的大小', true],
  ['time', '完全溶解所需的時間', false],
  ['number', '方糖的數量', true],
  ['stirring', '是否攪拌', true]
];
const materials = [
  ['cups', '兩個相同的透明杯', true], ['hot', '熱水', true], ['salt', '食鹽', false],
  ['cold', '冷水', true], ['cubes', '兩粒相同的方糖', true], ['cylinder', '量筒', true],
  ['timer', '秒錶', true], ['spoon', '攪拌棒', false]
];
const parts = [
  { key: 'water', name: '水溫', choices: [['hot', '熱水 50 °C'], ['cold', '冷水 20 °C']] },
  { key: 'volume', name: '水量', choices: [['50', '50 mL'], ['100', '100 mL']] },
  { key: 'sugar', name: '方糖數量', choices: [['one', '1 粒方糖'], ['two', '2 粒方糖']] },
  { key: 'motion', name: '是否攪拌', choices: [['still', '靜置'], ['stir', '攪拌']] }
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

function question(key, title, prompt, options, value, multiple = false) {
  return `<fieldset class="inq-field">
    <legend>${title}</legend><p>${prompt}</p>
    <div class="inq-options">${options.map(([id, label]) => `<label class="inq-choice">
      <input type="${multiple ? 'checkbox' : 'radio'}" name="${key}" value="${id}"${multiple ? (value?.includes(id) ? ' checked' : '') : selectedAttr(value, id)}><span>${label}</span>
    </label>`).join('')}</div>
  </fieldset>`;
}

const initial = () => ({
  step: 0, answers: {}, materials: [], cups: { A: {}, B: {} }, completed: false, submitted: false
});

export function createInquiry(host, { cacheKey, onSubmit, onComplete, onProgress = () => {} }) {
  let state;
  try { state = JSON.parse(localStorage.getItem(cacheKey)) || initial(); }
  catch { state = initial(); }
  if (!state.submitted && state.answers?.prediction === 'same') {
    delete state.answers.prediction;
    state.step = 0;
  }
  let active = false;
  let task = 0;
  let frame = 0;
  let running = false;
  let saving = false;
  let destroyed = false;
  let feedback = '';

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
    render();
    persist();
    view.querySelector('h3').focus();
  }

  function apparatusMarkup(side) {
    const cube = side
      ? `<div class="inq-cube-drop"${!running || state.completed ? ' hidden' : ''}>
        <div class="inq-sim-cube" data-sugar="${side}"></div></div>`
      : '<div class="inq-cube-tray"><i class="inq-cube-model"></i><i class="inq-cube-model"></i></div>';
    return `<div class="inq-apparatus" aria-hidden="true">
      <div class="inq-bench-shadow"></div>
      <div class="inq-beaker-outline">
        <div class="inq-warm-vapour"><i></i><i></i><i></i></div>
        <img class="inq-beaker-image" src="./assets/beaker.webp" width="350" height="439" alt="">
        <div class="inq-beaker-walls"><div class="inq-beaker-fill"><i></i></div></div>
        <div class="inq-stirrer"></div>
        ${side ? cube : ''}
      </div>
      ${side ? '' : cube}
    </div>`;
  }

  function simMarkup() {
    const readings = resultFor(state.cups);
    return `<p>兩杯已準備好。按開始後，觀察方糖完全溶解時兩杯各停在哪個時間。</p>
     <p class="inq-note">畫面上的數字是模擬時間，以秒為單位。</p>
     <div class="inq-cups">${sides.map(side => {
       const hot = state.cups[side].water === 'hot';
       const duration = hot ? readings.hotCs : readings.coldCs;
       return `<div class="inq-cup inq-sim-cup ${hot ? 'hot' : 'cold'}" data-water="${state.cups[side].water}" data-volume="${state.cups[side].volume}">
         <h4>${side} 杯 · ${hot ? '熱水 50 °C' : '冷水 20 °C'}</h4>
         <p>${state.cups.A.volume} mL · 1 粒方糖 · 靜置</p>
         ${apparatusMarkup(side)}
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
    return `<p>直接點選 A 杯和 B 杯下方的四個方格。看看插圖，再檢查兩杯的設計是否公平。</p>
      <div class="inq-build-grid">${sides.map(side => `<section class="inq-build-card" data-build-cup="${side}" aria-labelledby="inq-cup-${side}">
        <div class="inq-build-scene">
          <div class="inq-build-head"><h4 id="inq-cup-${side}">${side} 杯</h4><span class="inq-build-temperature"></span></div>
          ${apparatusMarkup()}
          <p class="inq-build-status" role="status"></p>
        </div>
        <div class="inq-build-controls">${parts.map(part => {
          const choice = state.cups[side][part.key];
          return `<label class="inq-setting">
            <span class="inq-setting-title">${part.name}</span>
            <select aria-label="${side} 杯${part.name}" data-cup-side="${side}" data-condition="${part.key}">
              <option value="" disabled${choice ? '' : ' selected'}>請選擇</option>
              ${part.choices.map(([id, label]) => `<option value="${id}"${choice === id ? ' selected' : ''}>${label}</option>`).join('')}
            </select>
          </label>`;
        }).join('')}</div>
      </section>`).join('')}</div>`;
  }

  function body() {
    if (state.step === 0) {
      return question('problem', '探究問題', '這次想比較熱水和冷水，哪個問題適合？', questions, state.answers.problem) +
        question('prediction', '我的假說', '先選你的預測，模擬之後再比較。', predictions, state.answers.prediction);
    }
    if (state.step === 1) {
      const selected = Array.isArray(state.answers.keep) ? state.answers.keep : [];
      return factors.map(item => question(item.key, item.title, item.prompt, item.options, state.answers[item.key])).join('') +
        question('keep', '保持相同的因素（可多選）', '逐一勾選 A 杯和 B 杯都要保持相同的條件。', controlFactors, selected, true);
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
    if (state.step === 3) sides.forEach(drawCup);
    if (final) updateSimulationButtons();
    if (state.submitted && final) showReflection();
    if (feedback) setFeedback(feedback);
    onComplete(state.step === 4 && state.completed);
    if (active) onProgress(state.step + 1);
  }

  function drawCup(side) {
    const cup = view.querySelector(`[data-build-cup="${side}"]`);
    const sample = state.cups[side];
    for (const { key } of parts) cup.dataset[key] = sample[key] || '';
    const temperature = parts[0].choices.find(([id]) => id === sample.water)?.[1];
    cup.querySelector('.inq-build-temperature').textContent = temperature || '水溫待選';
    const count = parts.filter(({ key }) => sample[key]).length;
    cup.querySelector('.inq-build-status').textContent = count === parts.length
      ? '已選好全部條件'
      : '已選 ' + count + '／' + parts.length + ' 項條件';
  }

  function next() {
    if (state.step === 0) {
      if (state.answers.problem !== 'temperature') return setFeedback('請選一個比較熱水和冷水的探究問題。');
      if (!predictions.some(([id]) => id === state.answers.prediction)) {
        return setFeedback('請先選出你的假說。');
      }
    }
    if (state.step === 1) {
      const missing = factors.find(item => item.correct !== state.answers[item.key]);
      if (missing) return setFeedback('再看看「' + missing.title + '」。' + missing.prompt);
      const kept = Array.isArray(state.answers.keep) ? state.answers.keep : [];
      if (controlFactors.some(([id, , same]) => !same && kept.includes(id))) {
        return setFeedback('再看看你選的條件。要改變或量度的因素，要放在前兩題。');
      }
      if (controlFactors.some(([id, , same]) => same && !kept.includes(id))) {
        return setFeedback('還有條件要保持相同。想想兩杯會用甚麼材料和做法。');
      }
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
    const { cupSide, condition } = input.dataset;
    if (sides.includes(cupSide) && condition) {
      state.cups[cupSide][condition] = input.value;
      drawCup(cupSide);
    } else if (input.type === 'radio') {
      state.answers[input.name] = input.value;
      if (state.step === 4) {
        if (input.value !== 'hot') view.querySelector('.inq-reflection').hidden = true;
        updateSimulationButtons();
      }
    } else if (input.type === 'checkbox' && input.name === 'keep') {
      state.answers.keep = Array.from(view.querySelectorAll('input[name="keep"]:checked'), element => element.value);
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
    const { action } = button.dataset;
    if (action === 'next') next();
    else if (action === 'back') move(state.step - 1);
    else if (action === 'run') run();
    else if (action === 'submit') submit();
  });

  render();
  return {
    setActive(value) {
      if (active === value) return;
      active = value;
      if (active) onProgress(state.step + 1);
      if (!active && running) {
        stopAnimation();
        feedback = '';
        render();
      }
    },
    destroy() {
      destroyed = true;
      stopAnimation();
      host.replaceChildren();
    }
  };
}

export function inquiryRecord(report) {
  const times = durations[report.volume];
  return { ...report, ...times };
}

