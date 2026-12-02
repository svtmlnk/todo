// dashboard.js — дашборд эффективности: кольцо из точек и статистика.

const RING_DOTS = 56;
let ringBuilt = false;

function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
}

function isToday(ts) {
  if (!ts) return false;
  const d = new Date(ts), n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
}

function buildRing(svg) {
  const NS = "http://www.w3.org/2000/svg";
  svg.textContent = "";
  const cx = 120, cy = 120, baseR = 88;
  for (let i = 0; i < RING_DOTS; i++) {
    const angle = (-90 + (i / RING_DOTS) * 360) * Math.PI / 180;
    const jitter = Math.sin(i * 2.399) * 5; // органичный разброс радиуса
    const r = 2.1 + (Math.sin(i * 1.7) + 1) * 0.65;
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", cx + (baseR + jitter) * Math.cos(angle));
    c.setAttribute("cy", cy + (baseR + jitter) * Math.sin(angle));
    c.setAttribute("r", r.toFixed(2));
    svg.append(c);
  }
}

export function updateDashboard(tasks) {
  const svg = document.getElementById("ring");
  if (!svg) return;
  if (!ringBuilt) { buildRing(svg); ringBuilt = true; }

  const total = tasks.length;
  const done = tasks.filter(t => t.done).length;
  const today = tasks.filter(t => t.done && isToday(t.completedAt)).length;
  const left = total - done;
  const pct = total === 0 ? 0 : done / total;

  const filled = Math.round(pct * RING_DOTS);
  [...svg.children].forEach((c, i) => {
    c.style.fill = i < filled ? "var(--dot-done)" : "var(--dot-todo)";
  });

  document.getElementById("percent").textContent = `${Math.round(pct * 100)}%`;
  document.getElementById("percent-sub").textContent = total === 0
    ? "Задач пока нет — добавьте первую"
    : `выполнено · ${done} из ${total} ${plural(total, "задачи", "задач", "задач")}`;
  document.getElementById("stat-today").textContent = String(today);
  document.getElementById("stat-left").textContent = String(left);
  document.getElementById("stat-total").textContent = String(total);
  document.getElementById("stat-alldone").textContent = String(done);
}
