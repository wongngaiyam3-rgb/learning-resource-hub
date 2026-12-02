import {pupil, eventArgs, queueEvent, upload} from './classroom.js';
import {fieldView, model, routeColors} from './flight.js';

const modes = {
  water: {name: '探究水量', prompt: '角度固定在 45°。試試不同水量，看看落點怎樣改變。'},
  angle: {name: '探究角度', prompt: '水量固定在 35%。飛得較高的一次，也飛得較遠嗎？'},
  free: {name: '自由挑戰', prompt: '你可以同時調校水量和角度，挑戰自己的最遠紀錄。'},
};
const storageKey = 'rocket-flights:' + (pupil?.session || 'guest');
const byId = id => document.getElementById(id);
const water = byId('water');
const angle = byId('angle');
const launchButton = byId('launch');
const modeButtons = [...document.querySelectorAll('[data-mode]')];
const retry = byId('retry');
const table = byId('attempts');
const result = byId('field-result');

function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}

function readLog() {
  try {
    const previous = JSON.parse(localStorage.getItem(storageKey));
    if (previous && typeof previous.session === 'string' && Array.isArray(previous.attempts)) return previous;
  } catch (error) {
    console.warn('Unable to read local flight log', error);
  }
  return {session: newId(), attempts: []};
}
const log = readLog();
let mode = 'water';
let active = null;
let syncing = false;
let durable = true;
let saveFailed = false;
const fmt = distance => `${distance.toFixed(1)} 米`;
const visibleAttempts = () => log.attempts.filter(item => item.id !== active?.attempt.id);
const visiblePaths = () => visibleAttempts().filter(item => item.mode === mode).slice(active ? -1 : -2);
const draw = fieldView(byId('flight'), () => ({paths: visiblePaths(), active,
  angle: Number(angle.value), water: Number(water.value)}));

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(log));
    durable = true;
  } catch (error) {
    durable = false;
    console.warn('Unable to save local flight log', error);
  }
}

function updateControls() {
  byId('water-value').value = `${water.value}%`;
  byId('angle-value').value = `${angle.value}°`;
  water.disabled = Boolean(active) || mode === 'angle';
  angle.disabled = Boolean(active) || mode === 'water';
  launchButton.disabled = Boolean(active);
  launchButton.lastChild.textContent = active ? '飛行中…' : '發射水火箭';
  for (const button of modeButtons) {
    button.disabled = Boolean(active);
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  }
  byId('task').textContent = modes[mode].prompt;
}

function updateRecords() {
  const completed = visibleAttempts();
  const rows = completed.slice().reverse().map(item => {
    const row = document.createElement('tr');
    for (const field of [`第 ${item.number} 次`, modes[item.mode].name, `${item.water}%`,
      `${item.angle}°`, fmt(item.distance), item.synced ? '已儲存' : '待儲存']) {
      row.insertCell().textContent = field;
    }
    return row;
  });
  if (rows.length) table.replaceChildren(...rows);
  byId('record-count').textContent = String(completed.length);
  byId('export').disabled = completed.length === 0;
  byId('best').textContent = completed.length ?
    fmt(completed.reduce((best, item) => Math.max(best, item.distance), 0)) : '—';
}

function updateField() {
  const paths = visiblePaths();
  const chips = paths.map((attempt, i) => {
    const chip = document.createElement('span');
    const dot = document.createElement('i');
    dot.style.background = i === 0 && (paths.length > 1 || active) ? routeColors.previous : routeColors.recent;
    chip.append(dot, `第 ${attempt.number} 次 · ${fmt(attempt.distance)}`);
    return chip;
  });
  byId('legend').replaceChildren(...chips);
  draw();
}

function updateStatus() {
  const pending = log.attempts.filter(item => !item.synced).length;
  const status = byId('save-status');
  retry.hidden = !pending || syncing;
  if (syncing) status.textContent = '正在儲存發射紀錄…';
  else if (pending && !durable) status.textContent = '紀錄尚未上傳。請保留此頁並重試。';
  else if (pending && saveFailed) status.textContent = `${pending} 次紀錄已存於此裝置，等待上傳。`;
  else if (pending) status.textContent = `${pending} 次紀錄等待上傳。`;
  else status.textContent = log.attempts.length ? '發射紀錄已儲存至雲端。' : '每次發射後自動儲存。';
}

async function sendAttempt(item) {
  const args = flightArgs(item);
  const result = await upload(args);
  if (result.distance !== item.distance) throw Error('Distance mismatch');
  item.synced = true;
  persist();
}

async function sync() {
  if (syncing || !log.attempts.some(item => !item.synced)) return;
  syncing = true;
  saveFailed = false;
  updateStatus();
  try {
    let pending = log.attempts.filter(item => !item.synced).slice(0, 4);
    while (pending.length) {
      const outcomes = await Promise.allSettled(pending.map(sendAttempt));
      if (outcomes.some(outcome => outcome.status === 'rejected')) {
        saveFailed = true;
        break;
      }
      pending = log.attempts.filter(item => !item.synced).slice(0, 4);
    }
  } finally {
    syncing = false;
    updateRecords();
    updateStatus();
  }
}

function selectMode(selected) {
  mode = selected;
  if (mode === 'water') angle.value = '45';
  if (mode === 'angle') water.value = '35';
  result.hidden = true;
  updateControls();
  updateField();
}

function completeFlight(attempt) {
  active = null;
  const distance = document.createElement('strong');
  distance.textContent = fmt(attempt.distance);
  result.replaceChildren('水平距離', distance);
  result.hidden = false;
  updateControls();
  updateField();
  updateRecords();
  updateStatus();
}

function flightArgs(item) {
  return eventArgs(item.id, 'flight', item.mode, {water:item.water,angle:item.angle}, item.timestamp);
}
function launch() {
  if (active || !pupil) return;
  const waterValue = Number(water.value);
  const angleValue = Number(angle.value);
  const flight = model(waterValue, angleValue);
  const attempt = {id: newId(), number: log.attempts.length + 1, mode, water: waterValue,
    angle: angleValue, distance: flight.distance, synced: false, timestamp: new Date().toISOString()};
  active = {flight, attempt, fraction: 0};
  log.attempts.push(attempt);
  try {queueEvent(flightArgs(attempt));} catch { /* In-memory upload still runs. */ }
  persist();
  result.hidden = true;
  updateControls();
  updateField();
  sync();

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    completeFlight(attempt);
    return;
  }
  const duration = 1300 + flight.time * 240;
  const start = performance.now();
  function animate(now) {
    active.fraction = Math.max(0, Math.min(1, (now - start) / duration));
    if (active.fraction < 1) {
      draw();
      requestAnimationFrame(animate);
    } else completeFlight(attempt);
  }
  requestAnimationFrame(animate);
}

function exportCsv() {
  const headings = ['發射次數', '活動', '水量 (%)', '發射角度 (°)', '水平距離 (米)', '時間 (UTC)', '儲存狀態'];
  const rows = visibleAttempts().map(item => [item.number, modes[item.mode].name, item.water, item.angle,
    item.distance.toFixed(1), item.timestamp, item.synced ? '已儲存' : '待儲存']);
  const csv = [headings, ...rows].map(row => row.join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], {type: 'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = '水火箭實驗記錄.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

for (const button of modeButtons) button.addEventListener('click', () => selectMode(button.dataset.mode));
for (const slider of [water, angle]) slider.addEventListener('input', () => {
  updateControls();
  draw();
});
launchButton.addEventListener('click', launch);
retry.addEventListener('click', sync);
byId('export').addEventListener('click', exportCsv);
window.addEventListener('online', sync);
selectMode(mode);
updateRecords();
updateStatus();
sync();
