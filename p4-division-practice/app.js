"use strict";

const $ = (id) => document.getElementById(id);
const classes = ["4A", "4B", "4C"];
const numbers = Array.from({ length: 25 }, (_, i) => i + 1);
const config = window.DIVISION_CONFIG || {};
const demo = !config.url || new URLSearchParams(location.search).has("preview");
const storeKey = "p4-division-lab-v1-" + (demo ? "demo" : "live");
const routes = ["home", "practice", "speed", "ranking", "teacher"];
const state = readStorage(sessionStorage, storeKey, {});
let route = "home";
let busy = false;
let teacherToken = "";
let teacherReport = null;
let teacherFilter = { class: "4A", number: "" };
let rankRequest = 0;

function readStorage(storage, key, fallback) {
  try { return JSON.parse(storage.getItem(key)) ?? fallback; } catch { return fallback; }
}

function save() {
  try { sessionStorage.setItem(storeKey, JSON.stringify(state)); } catch { /* Current tab continues in memory. */ }
}

function uid() {
  return crypto.randomUUID();
}

function time(ms) {
  const tenths = Math.floor(Math.max(0, ms || 0) / 100);
  const minutes = Math.floor(tenths / 600);
  const seconds = Math.floor(tenths / 10) % 60;
  return minutes + ":" + String(seconds).padStart(2, "0") + "." + tenths % 10;
}

const errors = {
  expired: "報到已到期。請切換學生，再選班別和學號。",
  run: "這輪練習已到期。請重新開始。",
  stale: "題目進度已更新。請重新載入頁面。",
  closed: "這輪挑戰已結束。請到排行榜查看。",
  teacher: "教師登入已到期，請重新登入。",
  password: "密碼不正確，請再試。",
  limit: "嘗試次數較多，請一分鐘後再試。"
};

async function rpc(group, action, payload) {
  if (demo) return demoRpc(group, action, payload);
  const response = await fetch(config.url + "/rest/v1/rpc/p4_division_" + group, {
    method: "POST",
    headers: { apikey: config.key, "Content-Type": "application/json" },
    body: JSON.stringify({ p_action: action, p: payload }),
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error("network");
  const result = await response.json();
  if (result.error) throw new Error(result.error);
  return result;
}

function studentRpc(action, payload = {}) {
  return rpc("student", action, { student: state.student.token, ...payload });
}

const pool = [];
for (let n = 10; n < 100; n++) {
  for (let d = 1; d < 10; d++) pool.push({ n, d });
}
const pools = {
  speed: pool,
  exact: pool.filter(({ n, d }) => d > 1 && n % d === 0),
  remainder: pool.filter(({ n, d }) => d > 1 && n % d > 0)
};
function demoRpc(group, action, payload) {
  if (group === "teacher") throw new Error("teacher");
  if (action === "entry") return { ok: true };
  const boardKey = storeKey + "-board-" + state.student.class;
  const rows = readStorage(localStorage, boardKey, []);
  if (action === "board") {
    rows.sort((a, b) => b.solved - a.solved || a.ms - b.ms || a.student_no - b.student_no);
    return { rows: rows.map((row) => ({
      ...row, rank: rows.findIndex((other) => other.solved === row.solved && other.ms === row.ms) + 1
    })) };
  }
  const runs = state.demoRuns || (state.demoRuns = {});
  if (action === "start" && !runs[payload.run]) {
    const runPool = pools[payload.mode];
    runs[payload.run] = { index: 0, at: Date.now(), seed: Math.floor(Math.random() * runPool.length), mode: payload.mode };
  }
  const run = runs[payload.run];
  if (!run) throw new Error("run");
  const runPool = pools[run.mode];
  const question = () => runPool[(run.seed + 1009 * run.index) % runPool.length];
  if (action === "answer") {
    const { n, d } = question();
    if (run.lastAttempt !== payload.attempt) {
      if (payload.quotient !== Math.floor(n / d) || payload.remainder !== n % d) return { correct: false };
      run.index++;
      run.scoreTime = Date.now() - run.at;
      run.lastAttempt = payload.attempt;
    }
  }
  if (action === "finish" && !run.finished) {
    run.finished = Date.now();
    const row = { student_no: state.student.number, solved: run.index, ms: run.scoreTime || 0 };
    const old = rows.find((entry) => entry.student_no === row.student_no);
    if (row.solved && (!old || row.solved > old.solved || (row.solved === old.solved && row.ms < old.ms))) {
      try { localStorage.setItem(boardKey, JSON.stringify(rows.filter((entry) => entry !== old).concat(row))); } catch { /* Current round remains available. */ }
    }
  }
  save();
  return { elapsed: (run.finished || Date.now()) - run.at, finished: Boolean(run.finished),
    index: run.index, question: question(), scoreTime: run.scoreTime || 0, correct: action === "answer" };
}

function note(id, message, error = false) {
  const target = $(id);
  if (!target) return;
  target.textContent = message;
  target.classList.toggle("error", error);
}

function message(error, fallback = "連線暫時中斷，請再試。") {
  return errors[error.message] || fallback;
}

function option(value, label = value, selected = "") {
  return '<option value="' + value + '"' + (String(value) === String(selected) ? " selected" : "") + ">" + label + "</option>";
}

function classOptions(selected) {
  return classes.map((c) => option(c, c, selected)).join("");
}

function numberOptions(selected) {
  return numbers.map((n) => option(n, n + " 號", selected)).join("");
}

function requestedPage() {
  const requested = location.hash.slice(1);
  return routes.includes(requested) ? requested : "home";
}

function navigate(page) {
  const hash = page === "home" ? "" : "#" + page;
  if (location.hash !== hash) location.hash = hash;
  else render(true);
}

function render(moveFocus = false) {
  const requested = requestedPage();
  route = requested === "teacher" || state.student ? requested : "home";
  routes.forEach((view) => { $(view).hidden = view !== route; });
  document.querySelectorAll(".nav-link").forEach((link) => {
    if (link.hash === "#" + route) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  $("identity").hidden = !state.student || route === "teacher";
  if (state.student) $("student-label").textContent = state.student.class + " · " + state.student.number + " 號";
  $("footer-mode").textContent = demo ? "試玩版 · 排行榜只在此瀏覽器" : "小四數學";
  if (route === "home") renderHome(requested);
  if (route === "practice") renderPractice();
  if (route === "speed") renderSpeed();
  if (route === "ranking") renderRanking();
  if (route === "teacher") renderTeacher();
  if (moveFocus) $("main").focus({ preventScroll: true });
}

function renderHome(requested) {
  $("home-content").innerHTML = `
  ${state.student ? "" : `
    <form class="join" id="join-form">
      <div><h2>學生報到</h2><p>選擇班別和學號，便可進入${({ practice: "入門班", speed: "進階版", ranking: "排行榜" })[requested] || "練習"}。</p></div>
      <div class="join-fields">
        <label class="field">班別<select id="class-select" required><option value="">選班別</option>${classOptions("")}</select></label>
        <label class="field">學號<select id="number-select" required><option value="">選學號</option>${numberOptions("")}</select></label>
        <button class="btn primary" type="submit" id="join-btn">${requested === "home" ? "確認報到" : "確認並進入"} <span aria-hidden="true">→</span></button>
      </div>
      <p id="entry-note" class="feedback" role="status" hidden></p>
    </form>`}
  <div class="section-head"><h2>選擇練習模式</h2></div>
  <div class="modes">
    <article class="mode"><div><span class="mode-icon" aria-hidden="true">▤</span><h3>入門班</h3><p>跟着直式逐步填數，有提示可看。</p><button class="btn primary" id="go-practice">開始直式練習 <span aria-hidden="true">→</span></button></div><div class="mini-math" aria-hidden="true">4⟌84</div></article>
    <article class="mode advanced"><div><span class="mode-icon" aria-hidden="true">◷</span><h3>進階版</h3><p>連續答題，計時挑戰你的最佳紀錄。</p><button class="btn blue" id="go-speed">開始計時挑戰 <span aria-hidden="true">→</span></button></div><div class="mini-math" aria-hidden="true">00:12</div></article>
  </div>`;
  $("join-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    join(requested);
  });
  $("go-practice").onclick = () => state.student ? navigate("practice") : join("practice");
  $("go-speed").onclick = () => state.student ? navigate("speed") : join("speed");
}

async function join(destination) {
  if (busy || !$("join-form").reportValidity()) return;
  const selected = { class: $("class-select").value, number: Number($("number-select").value), token: uid() };
  if (!classes.includes(selected.class) || !numbers.includes(selected.number)) return;
  busy = true;
  $("join-btn").disabled = true;
  $("entry-note").hidden = false;
  note("entry-note", "正在報到…");
  try {
    await rpc("student", "entry", { student: selected.token, class: selected.class, number: selected.number });
    state.student = selected;
    save();
    navigate(destination);
  } catch (error) {
    note("entry-note", message(error, "暫時未能連線報到，請再試。"), true);
  } finally {
    busy = false;
    if ($("join-btn")) $("join-btn").disabled = false;
  }
}

function pageHead(title, subtitle, icon = "") {
  return `<div class="page-head"><div><a class="back" href="#">← 返回首頁</a><h1>${title}</h1><p class="muted">${subtitle}</p></div>${icon}</div>`;
}

function stepsFor({ n, d }) {
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  const quotient = Math.floor(n / d);
  const remainder = n % d;
  if (tens < d) {
    return [
      { title: "先看十位", text: `十位的 ${tens} 小於 ${d}，要把十位和個位合起來看。`,
        hint: "商的十位留空，下一步在個位寫商。", cells: [7, 8] },
      { title: "除：寫商", text: `${n} 裏最多有多少個 ${d}？把商寫在個位。`, hint: "想一想：哪一個乘積最接近被除數，並且沒有超過它？", value: quotient, cells: [5], fill: [quotient] },
      { title: "乘：寫乘積", text: `計算 ${quotient} × ${d}，把乘積寫在被除數下面。`, hint: "用剛寫下的商乘以除數。", value: quotient * d, cells: [10, 11], fill: split(quotient * d) },
      { title: "減：找餘數", text: `計算 ${n} − ${quotient * d}。`, hint: "把乘積從被除數減去，餘數應比除數小。", value: remainder, cells: [14], fill: [remainder] }
    ];
  }
  const qTens = Math.floor(tens / d);
  const product = qTens * d;
  const left = tens - product;
  const regrouped = left * 10 + ones;
  const tensSteps = [
    { title: "除：寫商的十位", text: `${tens} 裏最多有多少個 ${d}？把商寫在十位。`, hint: "先看被除數的十位，找不超過它的最大乘積。", value: qTens, cells: [4], fill: [qTens] },
    { title: "乘：寫十位的乘積", text: `計算 ${qTens} × ${d}，把乘積寫在十位下方。`, hint: "用商的十位乘以除數。", value: product, cells: [10], fill: [product] },
    { title: "減：找剩下的十", text: `計算 ${tens} − ${product}。`, hint: "用被除數的十位減去剛寫下的乘積。", value: left, cells: [13], fill: [regrouped === 0 ? "" : left] }
  ];
  if (regrouped === 0) {
    return [...tensSteps, {
      title: "除：寫商的個位",
      text: "十位剛好除盡，被除數的個位也是 0。商的個位應寫甚麼？",
      hint: "寫上 0，保留商的個位。",
      value: 0, cells: [5], fill: [0]
    }];
  }

  const qOnes = quotient % 10;
  const productOnes = qOnes * d;
  return [
    ...tensSteps,
    { title: "落：把個位落下來", text: "把原來的個位數字放到這一行的個位。", hint: `看看被除數 ${n} 的最右邊是甚麼數字。`, value: ones, cells: [14], fill: [ones] },
    { title: "除：寫商的個位", text: `${regrouped} 裏最多有多少個 ${d}？把商寫在個位。`, hint: `如果 ${regrouped} 比 ${d} 小，商的個位要寫 0。`, value: qOnes, cells: [5], fill: [qOnes] },
    { title: "乘：寫個位的乘積", text: `計算 ${qOnes} × ${d}。`, hint: "用商的個位乘以除數，乘積要對齊個位。", value: productOnes,
      cells: productOnes > 9 ? [16, 17] : [17], fill: productOnes > 9 ? split(productOnes) : [productOnes] },
    { title: "減：找餘數", text: `計算 ${regrouped} − ${productOnes}。`, hint: "餘數比除數小。剛好除盡時，餘數是 0。", value: remainder, cells: [20], fill: [remainder] }
  ];
}

function split(n) {
  return [Math.floor(n / 10), n % 10];
}

function workGrid(question, steps, position) {
  const { n, d } = question;
  const cells = ["", "十位", "個位", "", "", "", d, ...split(n)];
  const active = steps[position]?.cells || [];
  for (const step of steps.slice(0, position)) {
    if (!step.fill) continue;
    step.cells.forEach((cell, i) => { cells[cell] = step.fill[i]; });
    if (step.title.startsWith("乘")) cells[step.cells[0] < 15 ? 9 : 15] = "−";
  }
  if (cells[13] === 0 && cells[14] !== undefined) cells[13] = "";
  const lineRows = steps.length === 4 ? [4] : [4, 6];
  const total = lineRows.at(-1) * 3 + 3;
  return '<div class="work-grid" aria-label="除法直式，十位在左、個位在右">' + Array.from({ length: total }, (_, i) => {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const style = [row === 0 ? "heading" : "digit",
      row === 2 && col > 0 ? "dividend" : "", i === 7 ? "bracket-start" : "",
      lineRows.includes(row) && col > 0 ? "line" : "", active.includes(i) ? "current" : ""].join(" ");
    return '<span class="' + style + '">' + (cells[i] ?? (active.includes(i) ? "□" : "")) + "</span>";
  }).join("") + "</div>";
}

function practicePills(mode) {
  return `<div class="choice" aria-label="題目類型"><button id="pick-exact" aria-pressed="${mode === "exact"}">整除</button><button id="pick-remainder" aria-pressed="${mode === "remainder"}">有餘數</button></div>`;
}

function renderPractice(focus = false) {
  const round = state.practice;
  const mode = round?.mode || "exact";
  const title = pageHead("入門班", "跟着提示，逐步完成除法直式。", practicePills(mode));
  if (!round?.question) {
    $("practice").innerHTML = title + `<div class="card start-card">
      <h2>${mode === "exact" ? "先練整除" : "練習有餘數"}</h2><p class="muted">每次填一格。需要幫忙時，可以按「看提示」。</p>
      <div class="actions"><button class="btn primary" id="practice-start">${round ? "重新連線" : "開始練習"} →</button></div>
      <p class="feedback" id="practice-note" role="status"></p></div>`;
    $("practice-start").onclick = () => startRound("practice", mode);
  } else {
    const { question } = round;
    const steps = stepsFor(question);
    // A question in progress from the longer layout may resume past the final visible step.
    if (round.step >= steps.length && !round.pending && !round.next) {
      round.step = steps.length - 1;
      save();
    }
    const position = round.step;
    const step = steps[position];
    const quotient = Math.floor(question.n / question.d);
    const remainder = question.n % question.d;
    $("practice").innerHTML = title + `<div class="practice-layout">
      <section class="card board-card"><p class="board-label">直式工作板</p>
      <div class="equation">${question.n} ÷ ${question.d}</div>${workGrid(question, steps, position)}</section>
      <section class="card steps-card">
      <div class="step-track" aria-hidden="true">${steps.map((_, i) => '<span class="' + (i < position ? "past" : i === position ? "now" : "") + '"></span>').join("")}</div>
      ${step ? `<span class="step-caption">第 ${position + 1}／${steps.length} 步</span><h2>${step.title}</h2><p>${step.text}</p>
        ${step.value === undefined ? '<div class="actions"><button id="continue-step" class="btn primary">合看兩位數 →</button></div>' :
          '<form class="step-form" id="step-form"><label class="field">這一步的數字<input id="step-value" type="text" inputmode="numeric" pattern="[0-9]{1,2}" maxlength="2" autocomplete="off" required></label><button type="submit" class="btn primary" id="check-step">檢查這一步 →</button></form>'}
        <div class="actions"><button id="hint-btn" class="btn secondary" aria-expanded="false" aria-controls="step-hint">看提示</button></div>
        <p id="step-hint" class="hint" hidden>${step.hint}</p>` :
       `<span class="results-mark" aria-hidden="true">✓</span><h2>完成這一題！</h2>
         <p>${question.n} ÷ ${question.d} ＝ ${quotient}${remainder ? " 餘 " + remainder : ""}</p>
         <p class="muted">驗算：${question.d} × ${quotient} + ${remainder} ＝ ${question.n}</p>
         <div class="actions"><button id="next-practice" class="btn primary">${round.pending ? "儲存後繼續" : "下一題"} →</button></div>`}
      <p class="feedback" id="practice-note" role="status"></p>
      ${step ? `<p class="subtle">已完成 ${round.index} 題</p>` : ""}
      </section></div>`;
    $("hint-btn")?.addEventListener("click", () => {
      const visible = $("step-hint").hidden;
      $("step-hint").hidden = !visible;
      $("hint-btn").setAttribute("aria-expanded", String(visible));
      $("hint-btn").textContent = visible ? "收起提示" : "看提示";
    });
    $("continue-step")?.addEventListener("click", () => advanceStep(round, steps.length));
    $("step-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      if (Number($("step-value").value) !== step.value) {
        note("practice-note", "再試一次，可以看看這一步的提示。", true);
        $("step-value").select();
        return;
      }
      advanceStep(round, steps.length);
    });
    $("next-practice")?.addEventListener("click", async () => {
      if (busy) return;
      if (round.pending && !await savePractice(round)) return;
      if (!round.next) return;
      Object.assign(round, { question: round.next.question, index: round.next.index, step: 0, next: null });
      save();
      if (route === "practice") renderPractice(true);
    });
    if (focus) ($("step-value") || $("continue-step") || $("next-practice"))?.focus();
    if (round.pending) note("practice-note", "這一題等候儲存。");
  }
  $("pick-exact").onclick = () => changePracticeType("exact");
  $("pick-remainder").onclick = () => changePracticeType("remainder");
}

async function changePracticeType(mode) {
  if (busy || state.practice?.mode === mode || (!state.practice && mode === "exact")) return;
  if (state.practice?.pending && !await savePractice(state.practice)) return;
  state.practice = { mode };
  save();
  if (route === "practice") renderPractice();
}

function answerPayload(round, quotient, remainder) {
  return { run: round.token, attempt: uid(), index: round.index, quotient, remainder };
}

function advanceStep(round, size) {
  if (busy) return;
  round.step++;
  if (round.step === size) {
    const { n, d } = round.question;
    round.pending = answerPayload(round, Math.floor(n / d), n % d);
  }
  save();
  renderPractice(true);
  if (round.pending) void savePractice(round);
  else note("practice-note", "這一步正確！繼續。");
}

async function savePractice(round) {
  busy = true;
  if ($("next-practice")) $("next-practice").disabled = true;
  try {
    const result = await studentRpc("answer", round.pending);
    if (!result.correct) throw new Error("stale");
    round.next = result;
    round.pending = null;
    save();
    if (route === "practice" && $("next-practice")) {
      $("next-practice").textContent = "下一題 →";
      note("practice-note", "已儲存。");
    }
    return true;
  } catch (error) {
    if (error.message === "run") {
      state.practice = { mode: round.mode };
      save();
      if (route === "practice") renderPractice();
    }
    note("practice-note", message(error, "這題仍在等候儲存，請按「儲存後繼續」再試。"), true);
    return false;
  } finally {
    busy = false;
    if ($("next-practice")) $("next-practice").disabled = false;
  }
}

async function startRound(kind, mode) {
  if (busy) return;
  const old = state[kind];
  const round = old?.token && !old.question ? old : { token: uid(), mode, step: 0 };
  state[kind] = round;
  save();
  const id = kind + "-note";
  const button = $(kind + "-start");
  if (button) button.disabled = true;
  note(id, "正在準備題目…");
  busy = true;
  try {
    const result = await studentRpc("start", { run: round.token, mode });
    Object.assign(round, result, { tickAt: Date.now() });
    save();
    if (route === kind) {
      if (kind === "practice") renderPractice(true);
      else renderSpeed(true);
    }
  } catch (error) {
    if (["run", "expired"].includes(error.message)) {
      state[kind] = { mode };
      save();
    }
    note(id, message(error), true);
  } finally {
    busy = false;
    if (button) button.disabled = false;
  }
}

function renderSpeed(focus = false) {
  const round = state.speed;
  const heading = pageHead("進階版", "答對後立即出下一題，隨時可以結束挑戰。");
  if (!round?.question) {
    $("speed").innerHTML = heading + `<div class="card start-card">
      <h2>計時挑戰</h2><p>每題填寫商和餘數。可以整除時，餘數填 0。</p>
      <p class="muted">答錯可重試，計時會繼續。排行榜先比答對題數，同題數再比用時。</p>
      <div class="actions"><button class="btn blue" id="speed-start">${round?.token ? "重新連線" : "開始計時"} →</button><a class="btn secondary" href="#ranking">查看排行榜</a></div>
      <p class="feedback" id="speed-note" role="status"></p></div>`;
    $("speed-start").onclick = () => startRound("speed", "speed");
    return;
  }
  if (round.finished) {
    $("speed").innerHTML = heading + `<section class="card start-card">
      <span class="results-mark" aria-hidden="true">✓</span><h2>挑戰完成</h2>
      <div class="stats"><div class="statbox"><span>答對</span><strong>${round.index} 題</strong></div><div class="statbox"><span>上榜用時</span><strong>${round.index ? time(round.scoreTime) : "—"}</strong></div></div>
      <p class="muted">${round.index ? "排行榜已保存這輪成績。每人只列出最佳一輪。" : "這輪尚未答對題目，可以再挑戰一次。"}</p>
      <div class="actions"><a class="btn blue" href="#ranking">查看排行榜 →</a><button class="btn secondary" id="speed-again">再挑戰</button></div></section>`;
    $("speed-again").onclick = () => {
      state.speed = null;
      save();
      renderSpeed();
      $("speed-start").focus();
    };
    return;
  }

  const pending = round.pending;
  $("speed").innerHTML = heading + `<div class="speed-layout">
    <section class="card speed-board"><p class="board-label">第 ${round.index + 1} 題</p><div class="equation">${round.question.n} ÷ ${round.question.d} ＝ ?</div></section>
    <section class="card steps-card">
      <div class="stats"><div class="statbox"><span>答對題數</span><strong>${round.index} 題</strong></div><div class="statbox"><span>已用時間</span><strong id="timer">0:00.0</strong></div></div>
      <form class="speed-form" id="speed-form"><div class="speed-inputs">
        <label class="field">商<input id="quotient" type="text" inputmode="numeric" pattern="[0-9]{1,2}" maxlength="2" autocomplete="off" required value="${pending?.quotient ?? ""}"></label>
        <label class="field">餘數<input id="remainder" type="text" inputmode="numeric" pattern="[0-9]" maxlength="1" autocomplete="off" placeholder="0" required value="${pending?.remainder ?? ""}"></label>
      </div><button class="btn blue" id="speed-submit" type="submit">${pending ? "重試提交" : "提交答案"} →</button></form>
      <p class="feedback" id="speed-note" role="status">${pending ? "答案等候提交。" : ""}</p>
      <div class="actions"><button id="speed-finish" class="btn secondary">結束並查看成績</button></div>
      <p class="subtle">排行榜用時由開始計至最後一題答對。</p>
    </section></div>`;
  updateTimer();
  $("speed-form").onsubmit = (event) => {
    event.preventDefault();
    void submitSpeed(round);
  };
  $("speed-finish").onclick = () => finishSpeed(round);
  if (focus) $("quotient").focus();
}

async function submitSpeed(round) {
  if (busy) return false;
  if (!round.pending) {
    const quotient = Number($("quotient").value);
    const remainder = Number($("remainder").value);
    if (remainder >= round.question.d) {
      note("speed-note", "餘數要比除數小。", true);
      $("remainder").select();
      return false;
    }
    round.pending = answerPayload(round, quotient, remainder);
    save();
  }
  busy = true;
  toggleSpeedButtons(true);
  try {
    const result = await studentRpc("answer", round.pending);
    round.pending = null;
    if (!result.correct) {
      save();
      note("speed-note", "答案未正確。試用「除數 × 商 + 餘數」驗算。", true);
      $("quotient")?.select();
      return true;
    }
    Object.assign(round, result, { tickAt: Date.now() });
    save();
    if (route === "speed") {
      renderSpeed(true);
      note("speed-note", "答對了！");
    }
    return true;
  } catch (error) {
    if (error.message === "run") {
      state.speed = null;
      save();
      if (route === "speed") renderSpeed();
    }
    note("speed-note", message(error, "答案等候提交，請再按一次提交。"), true);
    if ($("speed-submit")) $("speed-submit").textContent = "重試提交 →";
    return false;
  } finally {
    busy = false;
    toggleSpeedButtons(false);
  }
}

function toggleSpeedButtons(disabled) {
  for (const id of ["speed-submit", "speed-finish"]) if ($(id)) $(id).disabled = disabled;
}

async function finishSpeed(round) {
  if (busy || (round.pending && !await submitSpeed(round))) return;
  busy = true;
  toggleSpeedButtons(true);
  note("speed-note", "正在儲存成績…");
  try {
    const result = await studentRpc("finish", { run: round.token });
    Object.assign(round, result, { tickAt: Date.now() });
    save();
    if (route === "speed") renderSpeed();
  } catch (error) {
    if (error.message === "run") {
      state.speed = null;
      save();
      if (route === "speed") renderSpeed();
    }
    note("speed-note", message(error, "成績仍未儲存，請再次按結束。"), true);
  } finally {
    busy = false;
    toggleSpeedButtons(false);
  }
}

function updateTimer() {
  const timer = $("timer");
  if (route === "speed" && timer && state.speed) {
    timer.textContent = time(state.speed.elapsed + Math.max(0, Date.now() - state.speed.tickAt));
  }
}

function renderRanking() {
  const thisRequest = ++rankRequest;
  const { class: className, number } = state.student;
  $("ranking").innerHTML = pageHead("排行榜", "每位同學只列出最佳一輪。先比答對題數，同題數再比用時。") + `
    <section class="card rank-card"><div class="rank-heading"><h2>${className} 班排行榜</h2><button class="btn secondary" id="refresh-board">更新排行榜</button></div>
    <p class="notice">${demo ? "試玩版只顯示這個瀏覽器的紀錄。" : ""}</p>
    <div id="rank-data" aria-live="polite"><p class="loading">正在讀取排行榜…</p></div>
    <div class="actions"><a class="btn blue" href="#speed">返回計時挑戰 →</a></div></section>`;
  $("refresh-board").onclick = renderRanking;
  studentRpc("board").then(({ rows }) => {
    if (route !== "ranking" || rankRequest !== thisRequest) return;
    $("rank-data").innerHTML = rows.length ? `<div class="table-wrap"><table class="table"><thead><tr><th scope="col">名次</th><th scope="col">學號</th><th scope="col">答對題數</th><th scope="col">用時</th></tr></thead>
      <tbody>${rows.map((row) => `<tr class="${row.student_no === number ? "me" : ""}"><td class="rank-no">${row.rank}</td><td>${row.student_no} 號${row.student_no === number ? "（你）" : ""}</td><td>${row.solved} 題</td><td>${time(row.ms)}</td></tr>`).join("")}</tbody></table></div>` :
      '<p class="loading">本班暫時未有成績。答對至少一題並結束挑戰後，便會上榜。</p>';
  }).catch((error) => {
    if (route === "ranking" && rankRequest === thisRequest) note("rank-data", message(error, "暫時未能讀取，請按「更新排行榜」再試。"), true);
  });
}

function renderTeacher() {
  const heading = pageHead("教師入口", "按班別及學號查看入門班和進階版的練習紀錄。");
  if (demo) {
    $("teacher").innerHTML = heading + '<section class="card start-card"><p>教師紀錄請在正式網站查閱。</p></section>';
    return;
  }
  if (!teacherToken) {
    $("teacher").innerHTML = heading + `<form class="card start-card" id="teacher-login">
      <h2>教師登入</h2><label class="field">教師密碼<input id="teacher-password" type="password" maxlength="72" autocomplete="current-password" required></label>
      <div class="actions"><button class="btn primary" id="teacher-login-btn">登入 →</button></div>
      <p class="feedback" id="teacher-note" role="status"></p></form>`;
    $("teacher-login").onsubmit = async (event) => {
      event.preventDefault();
      const loginButton = $("teacher-login-btn");
      loginButton.disabled = true;
      try {
        const result = await rpc("teacher", "login", { password: $("teacher-password").value });
        teacherToken = result.token;
        if (route === "teacher") renderTeacher();
      } catch (error) {
        note("teacher-note", message(error), true);
      } finally {
        loginButton.disabled = false;
      }
    };
    return;
  }
  $("teacher").innerHTML = heading + `<section class="card">
    <div class="rank-heading"><h2>學生練習紀錄 <span class="muted" id="teacher-year"></span></h2><button class="btn secondary" id="teacher-logout">登出</button></div>
    <div class="teacher-controls"><label class="field">班別<select id="teacher-class">${classOptions(teacherFilter.class)}</select></label>
    <label class="field">學號<select id="teacher-number"><option value="">全班</option>${numberOptions(teacherFilter.number)}</select></label>
    <button class="btn secondary" id="teacher-refresh">更新紀錄</button></div>
    <p class="feedback" id="teacher-note" role="status"></p><div id="teacher-data"></div>
    </section>`;
  $("teacher-class").onchange = (event) => { teacherFilter.class = event.target.value; renderReport(); };
  $("teacher-number").onchange = (event) => { teacherFilter.number = event.target.value; renderReport(); };
  $("teacher-refresh").onclick = fetchReport;
  $("teacher-logout").onclick = async () => {
    const logoutButton = $("teacher-logout");
    logoutButton.disabled = true;
    try {
      await rpc("teacher", "logout", { token: teacherToken });
      teacherToken = "";
      teacherReport = null;
      if (route === "teacher") renderTeacher();
    } catch (error) {
      if (error.message === "teacher") {
        teacherToken = "";
        teacherReport = null;
        if (route === "teacher") renderTeacher();
      } else {
        note("teacher-note", message(error), true);
      }
    } finally {
      logoutButton.disabled = false;
    }
  };
  if (teacherReport) renderReport();
  else void fetchReport();
}

async function fetchReport() {
  const token = teacherToken;
  const refresh = $("teacher-refresh");
  refresh.disabled = true;
  note("teacher-note", "正在讀取紀錄…");
  try {
    const result = await rpc("teacher", "report", { token });
    if (token !== teacherToken) return;
    teacherReport = result;
    renderReport();
    note("teacher-note", "");
  } catch (error) {
    if (token !== teacherToken) return;
    if (error.message === "teacher") {
      teacherToken = "";
      teacherReport = null;
      if (route === "teacher") renderTeacher();
    }
    note("teacher-note", message(error), true);
  } finally {
    refresh.disabled = false;
  }
}

const formatter = new Intl.DateTimeFormat("zh-HK", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Hong_Kong" });

function renderReport() {
  if (route !== "teacher" || !$("teacher-data") || !teacherReport) return;
  const { rows, year } = teacherReport;
  $("teacher-year").textContent = year + "/" + (year + 1) + " 學年";
  const filtered = rows.filter((row) => row.class === teacherFilter.class &&
    (!teacherFilter.number || row.number === Number(teacherFilter.number)));
  $("teacher-data").innerHTML = `<div class="table-wrap"><table class="table"><thead><tr><th scope="col">學生</th><th scope="col">直式完成</th><th scope="col">計時輪數</th><th scope="col">最佳答對</th><th scope="col">最佳用時</th><th scope="col">最近答對</th></tr></thead>
    <tbody>${filtered.map((row) => `<tr><td>${row.class} · ${row.number} 號</td><td>${row.practice} 題</td><td>${row.rounds}</td><td>${row.rounds ? row.best + " 題" : "—"}</td><td>${row.rounds ? time(row.ms) : "—"}</td><td>${row.latest ? formatter.format(new Date(row.latest)) : "—"}</td></tr>`).join("")}</tbody></table></div>`;
}

$("switcher").onclick = async () => {
  if (busy) return;
  if (state.practice?.pending && !await savePractice(state.practice)) {
    navigate("practice");
    return;
  }
  if (state.speed?.question && !state.speed.finished) {
    const round = state.speed;
    navigate("speed");
    if (route !== "speed") {
      route = "speed";
      render();
    }
    await finishSpeed(round);
    if (state.speed && !round.finished) return;
  }
  Object.keys(state).forEach((key) => delete state[key]);
  save();
  navigate("home");
};

window.addEventListener("hashchange", () => render(true));
window.setInterval(updateTimer, 200);
render();
