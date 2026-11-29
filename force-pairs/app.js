import { rounds } from './content.js';

const byId = id => document.getElementById(id);
const entry = byId('entry');
const classSelect = byId('class');
const numberSelect = byId('number');
const board = byId('board');
const sessionKey = 'force-pairs:v1:student';
const palette = ['#375ac5', '#7d4492', '#8b5118'];
const letters = ['甲', '乙', '丙'];
const emptyRound = () => ({ pairs: [null, null, null], first: null, mastered: false, reviewing: false });
let student = null;
let game = null;
let active = null;

function read(key, store = localStorage) {
  try { return JSON.parse(store.getItem(key)); } catch { return null; }
}
function write(key, value, store = localStorage) {
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
function save() {
  if (!student) return;
  const stored = write(student.key, game);
  byId('local-status').hidden = false;
  byId('local-status').textContent = stored ? '進度儲存在此裝置。' : '此瀏覽器暫時無法儲存進度。';
}
function validStudent(group, number) {
  return ['4A', '4B', '4C'].includes(group) && Number.isInteger(number) && number >= 1 && number <= 25;
}
function schoolYear() {
  const format = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Hong_Kong', year: 'numeric', month: 'numeric' });
  const parts = Object.fromEntries(format.formatToParts().map(({ type, value }) => [type, value]));
  return Number(parts.year) - (Number(parts.month) < 9 ? 1 : 0);
}
function newGame() {
  return { round: 0, done: false, rounds: rounds.map(emptyRound) };
}
function enter(group, number) {
  if (!validStudent(group, number)) return;
  const year = schoolYear();
  const key = 'force-pairs:v1:' + year + ':' + group + ':' + number;
  student = { group, number, key };
  game = read(key) || newGame();
  active = null;
  write(sessionKey, { group, number }, sessionStorage);
  save();
  render();
}
function currentRound() {
  return game?.rounds[game.round] ?? emptyRound();
}
function score(pairs) {
  return pairs.reduce((total, value, index) => total + Number(value === index), 0);
}

function forceBoxes(card) {
  return '<div class="force-row">' + [card.a, card.b].map(([arrow, direction, object]) =>
    `<div class="force-box"><span class="force-arrow" aria-hidden="true">${arrow}</span><div><strong>${direction}</strong><small>作用在${object}上</small></div></div>`
  ).join('') + '</div>';
}

function drawLines() {
  const area = byId('pair-board');
  if (area.hidden) return;
  const canvas = byId('lines');
  const rect = area.getBoundingClientRect();
  const dpi = devicePixelRatio;
  canvas.width = Math.round(rect.width * dpi);
  canvas.height = Math.round(rect.height * dpi);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpi, dpi);
  currentRound().pairs.forEach((reaction, index) => {
    if (reaction === null) return;
    const origin = byId('actions').querySelector('[data-index="' + index + '"]').getBoundingClientRect();
    const destination = byId('reactions').querySelector('[data-index="' + reaction + '"]').getBoundingClientRect();
    const x1 = origin.right - rect.left;
    const x2 = destination.left - rect.left;
    const y1 = origin.top - rect.top + origin.height / 2;
    const y2 = destination.top - rect.top + destination.height / 2;
    const mid = (x1 + x2) / 2;
    ctx.strokeStyle = palette[index];
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(mid, y1, mid, y2, x2, y2);
    ctx.stroke();
  });
}

function renderCards(round, state) {
  const renderCard = (card, index, side) => {
    const isAction = side === 'action';
    const linked = isAction ? (state.pairs[index] !== null ? index : -1) : state.pairs.indexOf(index);
    const tag = linked >= 0 ? linked : index;
    const press = isAction && active === index;
    const checked = state.reviewing && linked >= 0;
    const result = checked ? (state.pairs[linked] === linked ? 'correct' : 'wrong') : '';
    const badge = `<span class="card-tag" aria-hidden="true">${isAction || linked >= 0 ? tag + 1 : letters[round.order.indexOf(index)]}</span>`;
    const title = `${isAction ? card.title + '，' + card.action : card.reaction}${linked >= 0 ? '，已配對 ' + (linked + 1) : ''}${checked ? (result === 'correct' ? '，答對' : '，待修正') : ''}`;
    return `<button type="button" data-index="${index}" class="card ${side}" aria-label="${title}"
      ${isAction ? 'aria-pressed="' + press + '"' : ''}
      ${linked >= 0 ? 'data-pair style="--pair-color:' + palette[tag] + '"' : ''}
      ${checked ? 'data-result="' + result + '"' : ''} ${(!student || state.reviewing) ? 'disabled' : ''}>
      ${isAction ? '<span class="card-icon" aria-hidden="true">' + card.icon + '</span>' : badge}
      <span class="card-text">${isAction ? '<small>' + card.title + '</small>' + card.action : card.reaction}</span>
      ${isAction ? badge : ''}
    </button>`;
  };
  byId('actions').innerHTML = round.cards.map((card, index) => renderCard(card, index, 'action')).join('');
  byId('reactions').innerHTML = round.order.map(index => renderCard(round.cards[index], index, 'reaction')).join('');
  requestAnimationFrame(drawLines);
}

function showReview(round, state) {
  byId('review').hidden = !state.reviewing;
  if (!state.reviewing) return;
  const total = score(state.pairs);
  byId('review-title').textContent = '答案與解釋 · ' + total + '／3 對';
  byId('explanations').innerHTML = round.cards.map((card, index) => {
    const correct = state.pairs[index] === index;
    return `<article class="explanation">
      <header><span class="status-chip ${correct ? '' : 'wrong'}">${correct ? '答對' : '待修正'}</span><h4>${card.title}</h4></header>
      ${correct ? '' : `<p>你的配對是「${round.cards[state.pairs[index]].reaction}」。</p>`}
      <p><strong>${card.action}</strong> ↔ <strong>${card.reaction}</strong></p>
      ${forceBoxes(card)}
      <p>${card.why}</p></article>`;
  }).join('');
  byId('retry').hidden = total === 3;
  byId('next').hidden = total !== 3;
  byId('next').innerHTML = (game.round === rounds.length - 1 ? '完成練習' : '下一輪') + ' <span aria-hidden="true">→</span>';
}

function render() {
  const roundIndex = game?.round ?? 0;
  const state = currentRound();
  const round = rounds[roundIndex];
  const paired = state.pairs.filter(value => value !== null).length;
  const done = !!game?.done;
  entry.hidden = !!student;
  byId('identity').hidden = !student;
  if (student) byId('identity-name').textContent = student.group + '・' + student.number + ' 號';
  byId('round-label').textContent = done ? '3 輪挑戰已完成' : '第 ' + (roundIndex + 1) + ' 輪 ／ 共 ' + rounds.length + ' 輪';
  byId('round-title').textContent = done ? '完成配對' : round.title;
  byId('pair-count').textContent = done ? '9／9 已配對' : paired + '／3 已配對';
  byId('pair-board').hidden = done;
  byId('board-footer').hidden = done || state.reviewing;
  byId('clear').disabled = !student || paired === 0;
  byId('check').disabled = !student || paired !== 3;
  byId('feedback').textContent = !student ? '選擇班別和學號後開始。' :
    (active !== null ? '已選第 ' + (active + 1) + ' 張作用力卡。請選它的拍檔。' :
      paired === 3 ? '已配對三組，可以對答案。' : '點選一張作用力卡。');
  byId('progress').innerHTML = rounds.map((item, index) => {
    const mastered = game?.rounds[index].mastered;
    return `<li ${mastered ? 'class="is-done"' : ''} ${index === roundIndex && !done ? 'aria-current="step"' : ''}><span aria-hidden="true">${mastered ? '✓' : index + 1}</span>${item.title}<small>${mastered ? '完成' : index === roundIndex && student ? '進行中' : '待完成'}</small></li>`;
  }).join('');
  byId('finish').hidden = !done;
  if (done) {
    byId('review').hidden = true;
    const firstScore = game.rounds.reduce((sum, item) => sum + score(item.first), 0);
    byId('finish').innerHTML = `<h3>你找到了全部 9 對力！</h3><p>首次配對答對 ${firstScore}／9 對。<br>試用「誰對誰施力」和「力的方向」解釋其中一對。</p><div class="board-buttons"><button id="revisit" class="secondary" type="button">重看各輪解釋</button><button id="again" class="primary" type="button">再玩一次 →</button></div>`;
  } else {
    renderCards(round, state);
    showReview(round, state);
  }
}

function focusCard(box, index) {
  byId(box).querySelector('[data-index="' + index + '"]')?.focus({ preventScroll:true });
}
function goTo(id) {
  const target = byId(id);
  target.focus({ preventScroll:true });
  target.scrollIntoView({ block:'nearest' });
}
function record() {
  save();
  render();
}
 
for (let i = 1; i <= 25; i++) numberSelect.add(new Option(i + ' 號', String(i)));
entry.addEventListener('submit', event => {
  event.preventDefault();
  enter(classSelect.value, Number(numberSelect.value));
  goTo('round-title');
});
byId('switch').addEventListener('click', () => {
  save();
  write(sessionKey, null, sessionStorage);
  student = null;
  game = null;
  active = null;
  entry.reset();
  render();
  byId('local-status').hidden = true;
  classSelect.focus();
});
byId('actions').addEventListener('click', event => {
  const button = event.target.closest('button[data-index]');
  if (!button || button.disabled) return;
  const index = Number(button.dataset.index);
  active = active === index ? null : index;
  render();
  focusCard('actions', index);
});
byId('reactions').addEventListener('click', event => {
  const button = event.target.closest('button[data-index]');
  if (!button || button.disabled) return;
  const index = Number(button.dataset.index);
  if (active === null) {
    byId('feedback').textContent = '請先選左邊一張作用力卡。';
    return;
  }
  const pairs = currentRound().pairs;
  const displaced = pairs.indexOf(index);
  if (displaced >= 0) pairs[displaced] = null;
  pairs[active] = index;
  active = null;
  record();
  focusCard('reactions', index);
});
byId('clear').addEventListener('click', () => {
  currentRound().pairs.fill(null);
  active = null;
  record();
  focusCard('actions', 0);
});
byId('check').addEventListener('click', () => {
  const state = currentRound();
  if (!student || state.pairs.some(value => value === null)) return;
  state.first ??= state.pairs.slice();
  state.reviewing = true;
  state.mastered ||= score(state.pairs) === 3;
  record();
  goTo('review-title');
});
byId('retry').addEventListener('click', () => {
  const state = currentRound();
  state.pairs = state.pairs.map((value, index) => value === index ? value : null);
  state.reviewing = false;
  record();
  focusCard('actions', state.pairs.indexOf(null));
});
byId('next').addEventListener('click', () => {
  if (!currentRound().mastered) return;
  if (game.round < rounds.length - 1) game.round++;
  else game.done = true;
  record();
  goTo('round-title');
});
board.addEventListener('click', event => {
  if (event.target.id === 'revisit') {
    game.done = false;
    game.round = 0;
    record();
    goTo('review-title');
  }
  if (event.target.id === 'again') {
    game = newGame();
    active = null;
    record();
    goTo('round-title');
  }
});
new ResizeObserver(drawLines).observe(byId('pair-board'));

const demo = byId('demo');
byId('demo-pair').innerHTML = forceBoxes(rounds[0].cards[2]);
['demo-open', 'tip-demo'].forEach(id => byId(id).addEventListener('click', () => demo.showModal()));
['demo-close', 'demo-done'].forEach(id => byId(id).addEventListener('click', () => demo.close()));
const previous = read(sessionKey, sessionStorage);
if (previous && validStudent(previous.group, previous.number)) enter(previous.group, previous.number);
else render();
