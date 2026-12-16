import { updateFlightScene } from "./scene.mjs";

const $ = id => document.getElementById(id);
const ui = $("flight");
const root = $("view");
const hud = $("hud");
const notice = $("notice");
const dcEdition = document.documentElement.dataset.edition === "dc";
const storagePrefix = dcEdition ? "dc-krillion:" : "marvelillion:";

if (document.documentElement.dataset.embedded) {
  const partnerOrigins = new Set([
    "https://noillirk.co",
    "https://farflungnoillirk.com",
    "https://kegillion.games",
    "https://kabloom.cc",
    "https://gdkrillion.online",
    "https://xmasillion.com",
    "https://fortillion.app"
  ]);
  window.addEventListener("message", event => {
    if (event.source !== window.parent || !partnerOrigins.has(event.origin) ||
        event.data?.type !== "marvelillion:ping") return;
    window.parent.postMessage({ type: "marvelillion:ready" }, event.origin);
  });
  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && !document.querySelector("dialog[open]")) {
      window.parent.postMessage({ type: "marvelillion:exit-expanded" }, window.location.origin);
    }
  });
}
const storage = {
  get(key) { try { return localStorage.getItem(storagePrefix + key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(storagePrefix + key, value); } catch { /* storage is optional */ } },
  clear(key) { try { localStorage.removeItem(storagePrefix + key); } catch { /* storage is optional */ } }
};
const player = storage.get("player") ?? crypto.randomUUID();
storage.set("player", player);
let state = null;
let busy = false;
let remainingUntil = 0;
let tickId = 0;
let needsConfirm = false;
let report = null;
let feedbackRequest = 0;
const receiptKey = ({ flight, round }) => "receipt:" + flight + ":" + (round ?? "flight");

const escape = value => String(value ?? "").replace(/[&<>"']/gu, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
const statusName = { correct: "Correct", skipped: "Passed", timeout: "Time’s up" };
function button(action, label, shape, style = "neutral", round = null) {
  return '<button type="button" class="button ' + style + '" data-action="' + action + '"' +
    (round === null ? "" : ' data-round="' + round + '"') + '>' + icon(shape) + escape(label) + '</button>';
}

async function api(path, payload) {
  const options = payload ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) } : {};
  const response = await fetch(new URL("." + path, import.meta.url), options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Please try again.");
  return data;
}

function hint(text = "") {
  notice.textContent = text;
}

function format(value) {
  return new Intl.NumberFormat("en").format(value);
}

function headline(row, offset) {
  return "<summary>" + icon("book") + "Round " + (offset + 1) + " · " + escape(row.question.scope.work) + " · " + row.points + " pts</summary>";
}

function sourceList(row, open = false) {
  const items = row.reference.map(item => '<div class="source-item"><strong>' + escape(item.label) +
    '</strong><p class="small">' + escape(item.why) + '</p><a target="_blank" rel="noopener noreferrer" href="' +
    escape(item.source.url) + '">' + icon("link") + escape(item.source.title) + '</a></div>').join("");
  return '<details' + (open ? ' open' : '') + '><summary>' + icon("book") +
    'View sources and valid answers</summary><div class="sources">' + items + '</div></details>';
}

function questionArt({ stills, stillsPending }) {
  if (stillsPending) {
    return '<aside class="round-art" aria-label="Scene reference"><figure><p class="round-art-state">' +
      icon("book") + 'Film still available after scoring</p></figure></aside>';
  }
  if (!stills?.length) return "";
  const cards = stills.map(still => '<figure><img src="' + escape(still.src) + '" alt="' + escape(still.alt) +
    '" width="480" height="270" decoding="async" referrerpolicy="no-referrer"><p class="round-art-state" hidden>' +
    icon("book") + 'Film still unavailable</p><figcaption>' + escape(still.credit) +
    (still.source ? '<br><a href="' + escape(still.source) + '" target="_blank" rel="noopener noreferrer">' + icon("link") +
      escape(still.provider) + '</a>' : '') + '</figcaption></figure>').join("");
  return '<aside class="round-art" aria-label="Scene reference">' + cards + '</aside>';
}

function roundLayout(question, copy) {
  const art = questionArt(question);
  return art ? '<div class="round-layout"><div class="round-copy">' + copy + '</div>' + art + '</div>' : copy;
}

function readout(q) {
  const s = q.scope;
  const timing = state.remaining === null ? "" : '<span class="timer" id="timer">' + icon("clock") + '<span id="countdown"></span></span>';
  return roundLayout(q, '<div class="q-meta"><p class="kicker">QUESTION ' + (state.index + 1) + ' / ' + state.total + '</p>' + timing + '</div>' +
    '<p class="work">' + escape(s.work) + '</p><div class="scope"><span>' + escape(s.year + " · " + s.basis) +
    '</span><span>' + escape(s.media) + '</span><span>' + escape(q.kind) + '</span></div>' +
    '<h2 id="question-heading" tabindex="-1">' + escape(q.prompt) + '</h2>' +
    (timing ? '<div class="bar" aria-hidden="true"><span id="progress"></span></div>' : '') +
    '<form id="answer-form" class="answer-form"><input name="answer" id="answer" aria-label="Your answer" maxlength="90"' +
    ' placeholder="Type your answer" autocomplete="off" autocapitalize="off" spellcheck="false">' +
    '<button class="button primary" id="submit-answer" type="submit">' + icon("arrow") + '<span>Submit</span></button></form>' +
    '<div class="micro-actions">' + button("skip", "Pass", "pass", "quiet") + '</div>');
}

function findReveal(row) {
  const correct = row.status === "correct";
  const score = correct ? "+" + row.points : "0";
  return roundLayout(row.question, '<div class="reveal-row"><p class="kicker">' + statusName[row.status] + ' · Round ' + (state.index + 1) +
    '</p><span class="points">' + score + ' pts</span></div>' +
    '<p class="work">' + escape(row.question.scope.work) + '</p>' +
    '<h2 tabindex="-1">' + escape(row.answer.label) + '</h2>' +
    '<p class="explain"><span class="clear-label">' + (correct ? "Why it counts" : "Reference answer") +
    '</span> · ' + escape(row.answer.why) + '</p>' +
    (correct ? '<p class="small">' + escape(row.band) + ' rarity · editorial estimate</p>' : '') +
    sourceList(row) + '<div class="action-grid">' + button("feedback", "Report question", "flag", "neutral", state.index) +
    button("next", state.index + 1 === state.total ? "See results" : "Next question", "arrow", "primary") + '</div>');
}

function results() {
  const correct = state.history.filter(row => row.status === "correct").length;
  const log = state.history.map((row, round) => '<details>' + headline(row, round) +
    '<p class="small">' + escape(row.question.prompt) + '</p>' +
    '<p class="explain">' + escape(row.answer.label + " — " + row.answer.why) + '</p>' + sourceList(row, true) +
    '<div class="report">' + button("feedback", "Report question", "flag", "quiet", round) + '</div></details>').join("");
  return '<p class="kicker">FLIGHT COMPLETE</p><h2 tabindex="-1">' + escape(state.height.landmark) +
    '</h2><p class="result-score">' + state.score + '<span> / 600</span></p><p class="small">' +
    correct + ' / ' + state.total + ' correct · ' + format(state.height.metres) + ' m altitude</p>' +
    '<div class="action-grid result-actions">' + button("lobby", "Lobby", "back") + button("feedback", "Give feedback", "flag") +
    button("share", "Copy result", "share", "primary") +
    '</div><div class="round-log" aria-label="Round review">' + log + '</div>';
}

function render() {
  clearInterval(tickId);
  needsConfirm = false;
  hint();
  ui.dataset.phase = state?.phase ?? "lobby";
  hud.hidden = !state;
  if (!state) {
    root.innerHTML = original;
    root.after(notice);
    updateFlightScene(0);
    return;
  }
  const chips = Array.from({ length: state.total }, (_, index) => {
    const kind = state.history[index]?.status ?? (index === state.index ? "active" : "");
    return '<li class="' + (kind === "correct" || kind === "active" ? kind : kind ? "passed" : "") + '"></li>';
  }).join("");
  hud.innerHTML = '<span class="hud-number">' + state.score + '<span class="hud-label">pts</span></span>' +
    '<ol class="pips" aria-label="Flight progress">' + chips + '</ol>' +
    '<span class="hud-number">' + format(state.height.metres) + '<span class="hud-label">m</span></span>';
  const current = state.history.at(-1);
  root.innerHTML = state.phase === "question" ? readout(state.question) : state.phase === "reveal" ? findReveal(current) : results();
  const roundCopy = root.querySelector(".round-copy");
  if (roundCopy) roundCopy.append(notice);
  else root.after(notice);
  for (const image of root.querySelectorAll(".round-art img")) {
    image.addEventListener("error", () => {
      image.hidden = true;
      image.nextElementSibling.hidden = false;
    }, { once: true });
  }
  updateFlightScene(state.score, state.phase === "reveal" ? current?.points ? "boost" : "stall" : "");
  if (state.phase === "question" && state.remaining !== null) {
    remainingUntil = performance.now() + state.remaining;
    updateClock();
    tickId = setInterval(updateClock, 90);
  }
  if (state.phase === "question" && !matchMedia("(pointer: coarse)").matches) $("answer")?.focus({ preventScroll: true });
  else root.querySelector("h2")?.focus({ preventScroll: true });
}

function updateClock() {
  const output = $("countdown");
  if (!output) return;
  const left = Math.max(0, remainingUntil - performance.now());
  output.textContent = Math.ceil(left / 1000) + "s";
  $("timer").toggleAttribute("data-low", left <= 6000);
  $("progress").style.setProperty("--left", left / state.duration);
  if (left <= 0 && !busy) {
    clearInterval(tickId);
    act("timeout");
  }
}

function apply(data) {
  const changed = !state || state.phase !== data.phase || state.index !== data.index || state.id !== data.id;
  state = data;
  storage.set("active", data.id);
  if (changed) render();
  else if (state.remaining !== null) remainingUntil = performance.now() + state.remaining;
  const verdict = data.notice;
  if (!verdict) return;
  needsConfirm = verdict.kind === "confirm";
  $("submit-answer")?.querySelector("span").replaceChildren(needsConfirm ? "Confirm" : "Submit");
  if (needsConfirm) hint("Did you mean " + verdict.suggestion + "? Confirm to use that spelling.");
  if (verdict.kind === "empty") hint("Enter one answer to submit.");
  if (verdict.kind === "unknown") hint("That answer is outside this question’s accepted list. Try again, or pass to see the reference answers.");
  if (verdict.kind === "ambiguous") hint("That could refer to more than one answer. Try a fuller name.");
}

function setBusy(value) {
  busy = value;
  for (const node of root.querySelectorAll("button")) node.disabled = value;
}

async function start(mode) {
  if (busy) return;
  setBusy(true);
  try { apply(await api("/api/start", { mode, player })); }
  catch (error) { hint(error.message); }
  finally { setBusy(false); }
}

async function act(action, input = "") {
  if (busy || !state) return;
  setBusy(true);
  try {
    const data = await api("/api/flight/" + state.id + "/action", { action, round: state.index, input, confirm: needsConfirm });
    apply(data);
    if ($("countdown") && action === "timeout") tickId = setInterval(updateClock, 200);
  } catch (error) {
    hint(error.message);
    if (action === "timeout") hint(error.message + " Use Pass to reconnect and reveal the answer.");
  } finally {
    setBusy(false);
  }
}

async function share() {
  const message = (dcEdition ? "DC Krillion" : "Marvelillion") + " · " + state.date + " · " + state.score + "/600 · " + state.height.landmark + "\n" +
    state.history.map(item => item.points ? "◆" : "◇").join("") + "\n" + location.origin + (dcEdition ? "/dc-krillion/" : "");
  try { await navigator.clipboard.writeText(message); hint("Flight result copied."); }
  catch {
    const fallback = document.createElement("textarea");
    fallback.value = message;
    fallback.setAttribute("aria-label", "Result to copy");
    notice.replaceChildren(fallback);
    fallback.select();
  }
}

function selectFeedbackRound(round) {
  report = { flight: state.id, round };
  const played = round === null ? null : state.history[round];
  $("feedback-title").textContent = played ? "Report a question" : "Give flight feedback";
  $("feedback-question").textContent = played?.question.prompt ?? "Tell us about the quiz, scoring, controls, or images.";
  $("feedback-category").hidden = !played;
  $("category").value = played ? "missing" : "experience";
  $("feedback-status").textContent = "";
  $("check-feedback").hidden = !storage.get(receiptKey(report));
}

function openFeedback(control) {
  const round = control.dataset.round === undefined ? null : Number(control.dataset.round);
  const scope = $("feedback-scope");
  $("feedback-form").reset();
  $("feedback-target").hidden = state.phase !== "result";
  scope.replaceChildren(new Option("Entire flight", "flight"), ...state.history.map(({ question }, index) =>
    new Option("Round " + (index + 1) + " · " + question.scope.work, String(index))));
  scope.value = round ?? "flight";
  selectFeedbackRound(round);
  $("feedback").showModal();
}

async function checkFeedback() {
  const { flight } = report;
  const receipt = storage.get(receiptKey(report));
  if (!receipt) return;
  const target = report;
  const request = ++feedbackRequest;
  try {
    const result = await api("/api/flight/" + flight + "/feedback?receipt=" + encodeURIComponent(receipt));
    if (report === target && request === feedbackRequest) $("feedback-status").textContent =
      "Receipt " + result.receipt + " · " + result.status + (result.note ? " · " + result.note : "");
  } catch (error) {
    if (report === target && request === feedbackRequest) $("feedback-status").textContent = error.message;
  }
}

document.addEventListener("click", event => {
  const control = event.target.closest("button[data-action]");
  if (!control) return;
  const action = control.dataset.action;
  if (action === "daily" || action === "practice") start(action);
  if (action === "help") $("help").showModal();
  if (action === "close-help") $("help").close();
  if (action === "close-feedback") $("feedback").close();
  if (action === "skip" || action === "next") act(action);
  if (action === "share") share();
  if (action === "lobby") {
    state = null;
    storage.clear("active");
    render();
  }
  if (action === "feedback") openFeedback(control);
  if (action === "check-feedback") checkFeedback();
});

$("feedback-scope").addEventListener("change", event => {
  const { value } = event.currentTarget;
  selectFeedbackRound(value === "flight" ? null : Number(value));
});

document.addEventListener("input", event => {
  if (event.target.id === "answer") {
    if (needsConfirm) $("submit-answer")?.querySelector("span").replaceChildren("Submit");
    needsConfirm = false;
    hint();
  }
});

document.addEventListener("submit", async event => {
  const form = event.target;
  if (form.id !== "answer-form" && form.id !== "feedback-form") return;
  event.preventDefault();
  if (form.id === "answer-form") {
    act("answer", $("answer").value);
    return;
  }
  const submit = form.querySelector("[type=submit]");
  if (submit.disabled) return;
  const target = report;
  const key = receiptKey(target);
  const data = Object.fromEntries(new FormData(form));
  ++feedbackRequest;
  submit.disabled = true;
  $("feedback-scope").disabled = true;
  $("check-feedback").disabled = true;
  $("feedback-status").textContent = "Sending feedback…";
  try {
    const outcome = await api("/api/flight/" + target.flight + "/feedback", { ...data, round: target.round });
    storage.set(key, outcome.receipt);
    if (report === target) {
      $("feedback-status").textContent = "Feedback received. Receipt: " + outcome.receipt;
      $("feedback-note").value = "";
      $("feedback-source").value = "";
    }
  } catch (error) {
    if (report === target) $("feedback-status").textContent = error.message;
  } finally {
    submit.disabled = false;
    $("feedback-scope").disabled = false;
    $("check-feedback").disabled = false;
    $("check-feedback").hidden = !storage.get(receiptKey(report));
  }
});

setBusy(false);
const original = root.innerHTML;
const saved = storage.get("active");
if (saved) {
  setBusy(true);
  api("/api/flight/" + encodeURIComponent(saved)).then(apply).catch(() => storage.clear("active")).finally(() => setBusy(false));
}
