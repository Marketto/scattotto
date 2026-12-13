// Dati solo sul dispositivo (localStorage). Forma: vedi EMPTY; i campi mancanti si completano al caricamento.
const KEY = "scattotto:v1";
export const EMPTY = { tasks: [], rules: [], history: [], prefs: {}, plan: null, view: "timeline", senders: [], handled: [], morning: "", morningOff: false, sleepLog: [] };
export const normalize = s => ({ ...EMPTY, ...(s && typeof s === "object" ? s : {}), tasks: Array.isArray(s?.tasks) ? s.tasks : [], rules: Array.isArray(s?.rules) ? s.rules : [] });
export const load = () => { try { return normalize(JSON.parse(localStorage.getItem(KEY))); } catch { return normalize(null); } };
export const save = state => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
