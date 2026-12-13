// Attività senza data (logica pura): aggiungere, togliere, completare con il tempo reale (storico per le stime).
// state: { tasks:[{id, title, priority:'alta'|'media'|'bassa', minutes, category, deadline?, done?, actual?}], history:[{category, estimated, actual}] }

export const PRIORITIES = ["alta", "media", "bassa"];
export const CATEGORIES = ["casa", "lavoro", "commissioni", "studio", "telefonate", "sport", "altro"];
const HISTORY_MAX = 200;

const newId = (tasks, now) => { let id = `t${now.toString(36)}`, n = 0; while (tasks.some(t => t.id === id)) id = `t${now.toString(36)}${++n}`; return id; };

/** Aggiunge un'attività valida; titolo vuoto o durata non valida → stato invariato. */
export function addTask(state, { title, priority = "media", minutes, category = "altro", deadline = "" }, now = Date.now()) {
  const text = String(title ?? "").trim().slice(0, 120);
  const m = Math.round(Number(minutes));
  if (!text || !(m >= 5 && m <= 720)) return state;
  const task = { id: newId(state.tasks || [], now), title: text, priority: PRIORITIES.includes(priority) ? priority : "media",
    minutes: m, category: CATEGORIES.includes(category) ? category : "altro", ...(/^\d{4}-\d\d-\d\d$/.test(deadline) ? { deadline } : {}) };
  return { ...state, tasks: [...(state.tasks || []), task] };
}

export const removeTask = (state, id) => ({ ...state, tasks: (state.tasks || []).filter(t => t.id !== id) });

/** Segna fatta con il tempo reale (default: quello stimato) e lo aggiunge allo storico. */
export function completeTask(state, id, actual) {
  const task = (state.tasks || []).find(t => t.id === id);
  if (!task || task.done) return state;
  const real = Math.round(Number(actual) > 0 ? Number(actual) : task.minutes);
  const history = [...(state.history || []), { category: task.category, estimated: task.minutes, actual: real }].slice(-HISTORY_MAX);
  return { ...state, history, tasks: state.tasks.map(t => t.id === id ? { ...t, done: true, actual: real } : t) };
}
