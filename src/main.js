// main.js — ядро приложения: тема, разделы, задачи, drag & drop.
// Хранение: localStorage (задачи todo.tasks.v2, тема todo.theme), порядок задач сохраняется.

import { updateDashboard } from "./dashboard.js";
import { initPlayer } from "./player.js";

const STORAGE_KEY = "todo.tasks.v2";
const THEME_KEY = "todo.theme";

const $ = (id) => document.getElementById(id);
const form = $("add-form"), input = $("add-input"), list = $("list");
const counterEl = $("counter"), clearBtn = $("clear");
const dateEl = $("date");

// ---------- Тема ----------
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#0e0e0e" : "#ffffff";
}
let theme = "light";
try { theme = localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light"; } catch {}
applyTheme(theme);
$("theme").addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  try { localStorage.setItem(THEME_KEY, theme); } catch {}
});

// ---------- Дата в шапке ----------
dateEl.textContent = new Intl.DateTimeFormat("ru-RU", {
  weekday: "long", day: "numeric", month: "long",
}).format(new Date());

// ---------- Разделы (нижнее меню) с плавными переходами ----------
const sectionBtns = [...document.querySelectorAll("[data-section]")];
const sections = {
  tasks: $("section-tasks"),
  dash: $("section-dash"),
  credits: $("section-credits"),
};
let currentSection = "tasks";
let switching = false;

function updateSectionButtons(name) {
  for (const b of sectionBtns) {
    const active = b.dataset.section === name;
    b.classList.toggle("active", active);
    b.setAttribute("aria-pressed", String(active));
  }
}

function showSection(name) {
  const oldEl = sections[currentSection];
  const newEl = sections[name];
  updateSectionButtons(name);
  currentSection = name;
  if (name === "dash") updateDashboard(tasks);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    oldEl.hidden = true;
    newEl.hidden = false;
    return;
  }
  // исчезновение текущей страницы
  switching = true;
  oldEl.classList.add("section-out");
  oldEl.addEventListener("transitionend", function onOut() {
    oldEl.removeEventListener("transitionend", onOut);
    oldEl.classList.remove("section-out");
    oldEl.hidden = true;
    // появление новой страницы
    newEl.hidden = false;
    newEl.classList.add("section-enter");
    void newEl.offsetWidth; // пересчёт стилей перед анимацией
    newEl.classList.remove("section-enter");
    newEl.addEventListener("transitionend", function onIn() {
      newEl.removeEventListener("transitionend", onIn);
      switching = false;
    });
  });
}

function activateSection(name) {
  if (name === currentSection || switching) return;
  showSection(name);
}
sectionBtns.forEach(b => b.addEventListener("click", () => activateSection(b.dataset.section)));

// ---------- Состояние ----------
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(data)) return [];
    return data
      .filter(t => t && typeof t.text === "string")
      .map(t => ({ completedAt: null, ...t, id: Number(t.id) || 0, done: !!t.done }));
  } catch { return []; }
}
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); } catch {}
}

let tasks = load();
let lastId = tasks.reduce((m, t) => Math.max(m, t.id), 0);
if (lastId === 0 && tasks.length) {
  tasks.forEach((t, i) => { t.id = i + 1; });
  lastId = tasks.length;
}

// ---------- Рендер списка ----------
function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
}

function updateFooter() {
  const total = tasks.length;
  const done = tasks.filter(t => t.done).length;
  const left = total - done;
  counterEl.textContent = total === 0
    ? "Нет задач"
    : `${left} ${plural(left, "задача", "задачи", "задач")} · ${done} ${plural(done, "выполнена", "выполнено", "выполнено")}`;
  clearBtn.disabled = done === 0;
}

function createTaskNode(task, animate) {
  const li = document.createElement("li");
  li.className = "task" + (task.done ? " done" : "") + (animate ? " entering" : "");
  li.dataset.id = String(task.id);
  li.draggable = true;

  const grip = document.createElement("button");
  grip.type = "button";
  grip.className = "grip";
  grip.draggable = true;
  grip.setAttribute("aria-label", "Перетащите, чтобы изменить порядок");
  grip.innerHTML = '<svg width="12" height="16" viewBox="0 0 12 16" aria-hidden="true"><g fill="currentColor"><circle cx="3" cy="2.5" r="1.5"/><circle cx="9" cy="2.5" r="1.5"/><circle cx="3" cy="8" r="1.5"/><circle cx="9" cy="8" r="1.5"/><circle cx="3" cy="13.5" r="1.5"/><circle cx="9" cy="13.5" r="1.5"/></g></svg>';

  const check = document.createElement("button");
  check.type = "button";
  check.className = "check";
  check.setAttribute("aria-checked", String(task.done));
  check.setAttribute("aria-label", task.done ? "Отметить как невыполненную" : "Отметить как выполненную");
  check.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.6 2.6L10 3.5"/></svg>';

  const text = document.createElement("span");
  text.className = "text";
  text.textContent = task.text;

  const meta = document.createElement("span");
  meta.className = "meta";
  meta.textContent = new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit" }).format(new Date(task.createdAt || Date.now()));

  const actions = document.createElement("div");
  actions.className = "task-actions";
  const mkMove = (dir, label) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "move";
    b.setAttribute("aria-label", label);
    b.dataset.move = dir;
    b.innerHTML = dir === "up"
      ? '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 7.5 6 4l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return b;
  };
  const del = document.createElement("button");
  del.type = "button";
  del.className = "del";
  del.setAttribute("aria-label", "Удалить задачу");
  del.innerHTML = '<svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  actions.append(mkMove("up", "Переместить вверх"), mkMove("down", "Переместить вниз"), del);

  li.append(grip, check, text, meta, actions);
  return li;
}

function updateMoveButtons() {
  const nodes = [...list.querySelectorAll(".task")];
  nodes.forEach((node, i) => {
    const up = node.querySelector('[data-move="up"]');
    const down = node.querySelector('[data-move="down"]');
    if (up) up.disabled = i === 0;
    if (down) down.disabled = i === nodes.length - 1;
  });
}

function renderEmpty() {
  const empty = document.createElement("li");
  empty.className = "empty";
  const mono = document.createElement("span");
  mono.className = "mono";
  mono.textContent = "Пусто";
  const hint = document.createElement("span");
  hint.textContent = "Добавьте первую задачу — введите текст и нажмите «Добавить» или Enter.";
  empty.append(mono, hint);
  return empty;
}

function render() {
  list.textContent = "";
  if (tasks.length === 0) {
    list.append(renderEmpty());
  } else {
    const frag = document.createDocumentFragment();
    for (const t of tasks) frag.append(createTaskNode(t, false));
    list.append(frag);
  }
  updateFooter();
  updateMoveButtons();
  updateDashboard(tasks);
}

// ---------- Действия ----------
function addTask(text) {
  const task = { id: ++lastId, text, done: false, createdAt: Date.now(), completedAt: null };
  tasks.push(task);
  save();
  if (tasks.length === 1) list.textContent = "";
  const node = createTaskNode(task, true);
  list.append(node);
  requestAnimationFrame(() => node.classList.remove("entering"));
  updateFooter(); updateMoveButtons(); updateDashboard(tasks);
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.done = !task.done;
  task.completedAt = task.done ? Date.now() : null;
  save();
  const node = list.querySelector(`[data-id="${id}"]`);
  if (node) {
    node.classList.toggle("done", task.done);
    const check = node.querySelector(".check");
    check.setAttribute("aria-checked", String(task.done));
    check.setAttribute("aria-label", task.done ? "Отметить как невыполненную" : "Отметить как выполненную");
  }
  updateFooter(); updateDashboard(tasks);
}

function deleteTask(id, node) {
  tasks = tasks.filter(t => t.id !== id);
  save();
  const finish = () => {
    if (!node.isConnected) return;
    node.remove();
    if (tasks.length === 0) render(); else { updateMoveButtons(); }
    updateFooter(); updateDashboard(tasks);
  };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { finish(); return; }
  node.classList.add("leaving");
  node.addEventListener("transitionend", finish, { once: true });
}

function moveTask(id, dir) {
  const i = tasks.findIndex(t => t.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= tasks.length) return;
  [tasks[i], tasks[j]] = [tasks[j], tasks[i]];
  save();
  const nodes = [...list.querySelectorAll(".task")];
  const a = nodes[i], b = nodes[j];
  if (a && b) {
    if (dir === -1) list.insertBefore(a, b); else list.insertBefore(b, a);
  }
  updateMoveButtons();
}

function reorderTask(draggedId, targetId, before) {
  const from = tasks.findIndex(t => t.id === draggedId);
  const to = tasks.findIndex(t => t.id === targetId);
  if (from < 0 || to < 0 || from === to) return;
  const [moved] = tasks.splice(from, 1);
  let insertAt = to;
  if (from < to && !before) insertAt = to - 1;
  if (from > to && before) insertAt = to;
  tasks.splice(insertAt, 0, moved);
  save();
  render();
}

function clearDone() {
  const doneNodes = [...list.querySelectorAll(".task.done")];
  tasks = tasks.filter(t => !t.done);
  save();
  if (doneNodes.length === 0) { updateFooter(); updateDashboard(tasks); return; }
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let remaining = doneNodes.length;
  for (const node of doneNodes) {
    const finish = () => {
      node.remove();
      if (--remaining === 0) {
        if (tasks.length === 0) render(); else { updateMoveButtons(); updateFooter(); updateDashboard(tasks); }
      }
    };
    if (reduced) finish();
    else { node.classList.add("leaving"); node.addEventListener("transitionend", finish, { once: true }); }
  }
}

// ---------- Drag & Drop ----------
let dragId = null;

list.addEventListener("dragstart", (e) => {
  const li = e.target.closest(".task");
  if (!li) return;
  if (!e.target.closest(".grip") && e.target !== li) { e.preventDefault(); return; }
  dragId = Number(li.dataset.id);
  li.classList.add("dragging");
  e.dataTransfer.effectAllowed = "move";
  try { e.dataTransfer.setData("text/plain", String(dragId)); } catch {}
});
list.addEventListener("dragend", () => {
  dragId = null;
  list.querySelectorAll(".dragging, .drag-over").forEach(n => n.classList.remove("dragging", "drag-over"));
});
list.addEventListener("dragover", (e) => {
  if (dragId === null) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
  const target = e.target.closest(".task");
  list.querySelectorAll(".drag-over").forEach(n => n.classList.remove("drag-over"));
  if (target && Number(target.dataset.id) !== dragId) {
    const rect = target.getBoundingClientRect();
    const before = e.clientY < rect.top + rect.height / 2;
    target.classList.add("drag-over");
    target.dataset.before = String(before);
  }
});
list.addEventListener("dragleave", (e) => {
  const target = e.target.closest(".task");
  if (target) target.classList.remove("drag-over");
});
list.addEventListener("drop", (e) => {
  e.preventDefault();
  const target = e.target.closest(".task");
  list.querySelectorAll(".drag-over").forEach(n => n.classList.remove("drag-over"));
  if (target && dragId !== null && Number(target.dataset.id) !== dragId) {
    reorderTask(dragId, Number(target.dataset.id), target.dataset.before === "true");
  }
  dragId = null;
});

// ---------- События списка ----------
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) {
    input.classList.remove("flash");
    void input.offsetWidth;
    input.classList.add("flash");
    input.focus();
    return;
  }
  addTask(text);
  input.value = "";
  input.focus();
});

list.addEventListener("click", (e) => {
  const node = e.target.closest(".task");
  if (!node) return;
  const id = Number(node.dataset.id);
  if (e.target.closest(".check")) toggleTask(id);
  else if (e.target.closest(".del")) deleteTask(id, node);
  else if (e.target.closest('[data-move="up"]')) moveTask(id, -1);
  else if (e.target.closest('[data-move="down"]')) moveTask(id, 1);
});

clearBtn.addEventListener("click", clearDone);

// ---------- Модули ----------
initPlayer();

// ---------- Старт ----------
render();
