const KEY = 'sherwood_levels_v1';
const BASE_KEY = 'sherwood_base_v1';
let fileCache = null;
let fileBaseCache = null;

function readLocal(key) {
  try {
    const raw = localStorage.getItem(key);
    const obj = raw ? JSON.parse(raw) : {};
    if (obj && typeof obj === 'object') return obj;
  } catch {}
  return {};
}

function mergeById(local, file) {
  const out = { ...(local || {}) };
  for (const k of Object.keys(file || {})) {
    const f = file[k], l = out[k];
    if (!l || ((f && f.__t) || 0) >= ((l && l.__t) || 0)) out[k] = f;
  }
  return out;
}

// Только правки (без базовых версий).
export function loadOnlyOverrides() {
  return mergeById(readLocal(KEY), fileCache || {});
}

export function loadAllBases() {
  return mergeById(readLocal(BASE_KEY), fileBaseCache || {});
}

// Итог для игры и редактора: правка уровня, а если её нет — базовая версия.
export function loadAllOverrides() {
  return { ...loadAllBases(), ...loadOnlyOverrides() };
}

export function saveAllOverrides(obj) {
  try {
    localStorage.setItem(KEY, JSON.stringify(obj));
    return true;
  } catch {
    return false;
  }
}

export function saveAllBases(obj) {
  try {
    localStorage.setItem(BASE_KEY, JSON.stringify(obj));
    return true;
  } catch {
    return false;
  }
}

export function getLevelOverride(id) {
  return loadAllOverrides()[id] || null;
}

export async function loadFileOverrides() {
  const opts = { cache: 'no-store' };
  const [ov, bs] = await Promise.all([
    fetch('src/data/levels/overrides.json?t=' + Date.now(), opts).then(r => r.ok ? r.json() : {}).catch(() => ({})),
    fetch('src/data/levels/base.json?t=' + Date.now(), opts).then(r => r.ok ? r.json() : {}).catch(() => ({})),
  ]);
  fileCache = ov && typeof ov === 'object' ? ov : {};
  fileBaseCache = bs && typeof bs === 'object' ? bs : {};
  return fileCache;
}

export async function saveToServer(all) {
  return postJson('/api/levels', all, (v) => { fileCache = v; });
}

export async function saveBaseToServer(all) {
  return postJson('/api/levels/base', all, (v) => { fileBaseCache = v; });
}

async function postJson(url, all, onOk) {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(all),
    });
    if (!res.ok) return false;
    const j = await res.json();
    if (j && j.ok) {
      onOk(all);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
