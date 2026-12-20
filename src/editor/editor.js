import { loadAll, loadImage } from '../core/assets.js';
import { DECOR_ASSETS, ACT_ASSETS } from '../data/assetManifest.js';
import { ACT1_LEVELS } from '../data/levels/act1.js';
import { ACT2_LEVELS } from '../data/levels/act2.js';
import { ACT3_LEVELS } from '../data/levels/act3.js';
import { ACT4_LEVELS } from '../data/levels/act4.js';
import { ACT5_LEVELS } from '../data/levels/act5.js';
import { ACT_TILES, drawLevel, drawFrontDecor } from '../render/drawLevel.js?v=5';
import { loadAllOverrides, loadOnlyOverrides, saveAllOverrides, loadAllBases, saveAllBases, loadFileOverrides, saveToServer, saveBaseToServer } from '../data/levelStore.js?v=3';
import { assignEnemySprites } from '../data/bestiary.js?v=2';

const CUSTOM_KEY = 'sherwood_custom_assets_v1';
const FRONT_PREFIX = 'decor/assets/foreground/';
function getCustomStore() {
  try { const a = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}
function setCustomStore(a) {
  try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(a)); } catch {}
}
async function loadCustomAssets() {
  for (const c of getCustomStore()) {
    if (!c || !c.name || !c.data) continue;
    const path = 'custom:' + c.name;
    if (assetsMap.has(path)) continue;
    try { const im = await loadImage(c.data); assetsMap.set(path, im); } catch {}
  }
}
function renderCustomThumbs() {
  const wrap = $('customThumbs');
  if (!wrap) return;
  wrap.innerHTML = '';
  for (const c of getCustomStore()) {
    if (!c || !c.name || !c.data) continue;
    const b = document.createElement('button');
    b.className = 'thumb';
    b.title = c.name;
    const img = document.createElement('img');
    img.src = c.data;
    b.appendChild(img);
    b.addEventListener('click', () => addDecor('custom:' + c.name));
    wrap.appendChild(b);
  }
}

function autoScatterDecor(config, map) {
  const out = [];
  const prefix = 'decor/assets/act' + config.id.charAt(0) + '/';
  const avail = Array.from(map.keys()).filter(k => k.startsWith(prefix)).map(p => ({ path: p, img: map.get(p) })).filter(d => d.img);
  const count = Math.max(16, Math.floor(config.width / 180));
  let cursor = 120;
  for (let i = 0; i < count; i++) {
    const d = avail[i % avail.length];
    if (!d) continue;
    const w = d.img.width * (120 / d.img.height);
    out.push({ path: d.path, x: cursor, y: config.height - 120, w, h: 120 });
    cursor += w + 40 + (i % 4) * 20;
    if (cursor > config.width - 200) break;
  }
  return out;
}

const LEVELS = { 1: ACT1_LEVELS, 2: ACT2_LEVELS, 3: ACT3_LEVELS, 4: ACT4_LEVELS, 5: ACT5_LEVELS };
const canvas = document.getElementById('cv');
const ctx = canvas.getContext('2d');
const stage = document.getElementById('stage');
const assetsMap = new Map();

let act = 1, part = 0;
let cfg = null;
let platforms = [], decor = [], enemies = [], exit = null, spawn = null;
let width = 4200, height = 720;
let bgImg = null;
let selected = null;
let view = { x: 0, y: 0, zoom: 0.6 };
let drag = null;
const activePointers = new Map();
let saveTimer = null;
let ready = false;
let gpIndex = null;
let gpButtons = {};
let gpPressed = new Set();
let gpAxes = [0, 0, 0, 0];
let gpCursor = { x: 300, y: 300 };
let gpActive = false;
let showGpHints = (localStorage.getItem('sherwood_gp_hints') !== '0');

const $ = id => document.getElementById(id);
const actSel = $('act'), partSel = $('part');
const fX = $('fX'), fY = $('fY'), fW = $('fW'), fH = $('fH'), fType = $('fType');
const selTitle = $('selTitle'), selFields = $('selFields');
const decorBtns = $('decorBtns'), platBtns = $('platBtns');

function enemySize(type) {
  return type === 'boss' ? { w: 192, h: 256 } : type === 'tank' ? { w: 128, h: 160 } : { w: 96, h: 128 };
}
function objRect(kind, obj) {
  if (!obj) return null;
  if (kind === 'enemy') return { x: obj.x, y: obj.y, ...enemySize(obj.type) };
  if (kind === 'spawn') return { x: obj.x, y: obj.y, w: 64, h: 96 };
  return obj;
}

function calcWidth() {
  let w = (cfg && cfg.width) || 4200;
  for (const p of platforms) w = Math.max(w, p.x + p.w);
  for (const d of decor) w = Math.max(w, d.x + d.w);
  for (const e of enemies) w = Math.max(w, e.x + enemySize(e.type).w);
  if (spawn) w = Math.max(w, spawn.x + 64);
  if (exit) w = Math.max(w, exit.x + exit.w);
  return Math.ceil(w / 100) * 100;
}

function setStatus(t) { $('status').textContent = t; }

for (let i = 1; i <= 5; i++) {
  const o = document.createElement('option');
  o.value = i; o.textContent = i;
  actSel.appendChild(o);
}
function fillParts() {
  partSel.innerHTML = '';
  LEVELS[act].forEach((l, i) => {
    const o = document.createElement('option');
    o.value = i; o.textContent = (i + 1) + ' — ' + l.name;
    partSel.appendChild(o);
  });
}

function getSelected() {
  if (!selected) return null;
  if (selected.kind === 'decor') return decor[selected.index] || null;
  if (selected.kind === 'platform') return platforms[selected.index] || null;
  if (selected.kind === 'enemy') return enemies[selected.index] || null;
  if (selected.kind === 'spawn') return spawn;
  if (selected.kind === 'exit') return exit;
  return null;
}

async function buildFrontPalette() {
  const wrap = $('frontThumbs');
  if (!wrap) return;
  let paths = DECOR_ASSETS.filter(p => p.startsWith(FRONT_PREFIX));
  try {
    const res = await fetch('/api/assets?prefix=' + encodeURIComponent(FRONT_PREFIX), { cache: 'no-store' });
    if (res.ok) {
      const list = await res.json();
      if (Array.isArray(list) && list.length) paths = list;
    }
  } catch {}
  const missing = paths.filter(p => !assetsMap.has(p));
  if (missing.length) {
    const loaded = await loadAll(missing);
    for (const r of loaded) if (r.img) assetsMap.set(r.path, r.img);
  }
  wrap.innerHTML = '';
  for (const p of paths) {
    const b = document.createElement('button');
    b.className = 'thumb';
    b.title = p.split('/').pop();
    const img = document.createElement('img');
    img.src = p;
    img.loading = 'lazy';
    b.appendChild(img);
    b.addEventListener('click', () => addDecor(p));
    wrap.appendChild(b);
  }
}

async function buildPalette() {
  const wrap = $('thumbs');
  wrap.innerHTML = '';
  const actNow = act;
  const prefix = 'decor/assets/act' + actNow + '/';
  let paths = DECOR_ASSETS.filter(p => p.startsWith(prefix));
  try {
    const res = await fetch('/api/assets?prefix=' + encodeURIComponent(prefix), { cache: 'no-store' });
    if (res.ok) {
      const list = await res.json();
      if (Array.isArray(list) && list.length) paths = list;
    }
  } catch {}
  if (actNow !== act) return;
  const missing = paths.filter(p => !assetsMap.has(p));
  if (missing.length) {
    const loaded = await loadAll(missing);
    for (const r of loaded) if (r.img) assetsMap.set(r.path, r.img);
  }
  if (actNow !== act) return;
  wrap.innerHTML = '';
  for (const p of paths) {
    const b = document.createElement('button');
    b.className = 'thumb';
    b.title = p.split('/').pop();
    const img = document.createElement('img');
    img.src = p;
    img.loading = 'lazy';
    b.appendChild(img);
    b.addEventListener('click', () => addDecor(p));
    wrap.appendChild(b);
  }
}

function loadLevel() {
  cfg = LEVELS[act][part];
  const ov = loadAllOverrides()[cfg.id];
  renderCustomThumbs();
  platforms = (ov && Array.isArray(ov.platforms) ? ov.platforms : cfg.platforms).map(p => ({ ...p }));
  if (ov && Array.isArray(ov.decor)) {
    decor = ov.decor.map(d => ({ path: d.path, x: d.x, y: d.y, w: d.w, h: d.h, flipX: !!d.flipX, flipY: !!d.flipY, front: !!d.front }));
  } else {
    decor = autoScatterDecor(cfg, assetsMap).map(d => ({ path: d.path, x: d.x, y: d.y, w: d.w, h: d.h, flipX: false, flipY: false }));
  }
  enemies = (ov && Array.isArray(ov.enemies) ? ov.enemies : cfg.enemies).map(e => ({ type: e.type, x: e.x, y: e.y, flipX: !!e.flipX, flipY: !!e.flipY, sprite: e.sprite }));
  const esMiss = [...new Set(assignEnemySprites(cfg.id, enemies).filter(p => p && !assetsMap.has(p)))];
  if (esMiss.length) loadAll(esMiss).then(res => { for (const r of res) if (r.img) assetsMap.set(r.path, r.img); });
  exit = { ...(ov && ov.exit ? ov.exit : cfg.exit) };
  spawn = { ...(ov && ov.playerSpawn ? ov.playerSpawn : cfg.playerSpawn) };
  width = cfg.width;
  height = cfg.height;
  selected = null;
  const list = ACT_ASSETS['АКТ ' + act] || [];
  const bgPath = list.find(p => /Задний план/i.test(p)) || list[0];
  bgImg = assetsMap.get(bgPath) || null;
  const ch = stage.clientHeight || 720;
  view = { x: 0, y: 0, zoom: Math.max(0.3, Math.min(1, (ch - 20) / height)) };
  buildPalette();
  buildFrontPalette();
  updateSelPanel();
  render();
}

function addDecor(path) {
  const img = assetsMap.get(path);
  if (!img) return;
  const h = 120;
  const w = Math.round(img.width * (h / img.height));
  const cx = view.x + (stage.clientWidth / 2) / view.zoom;
  const cy = view.y + (stage.clientHeight / 2) / view.zoom;
  decor.push({ path, x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h, flipX: false, flipY: false });
  selected = { kind: 'decor', index: decor.length - 1 };
  updateSelPanel();
  scheduleSave();
}

function addEnemy(type) {
  const s = enemySize(type);
  const cx = view.x + (stage.clientWidth / 2) / view.zoom;
  const cy = view.y + (stage.clientHeight / 2) / view.zoom;
  enemies.push({ type, x: Math.round(cx - s.w / 2), y: Math.round(cy - s.h / 2), flipX: false, flipY: false });
  selected = { kind: 'enemy', index: enemies.length - 1 };
  updateSelPanel();
  scheduleSave();
}

function addPlatform(type) {
  const w = 200, h = type === 'bridge' ? 60 : 20;
  const cx = view.x + (stage.clientWidth / 2) / view.zoom;
  const cy = view.y + (stage.clientHeight / 2) / view.zoom;
  platforms.push({ x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h, type, flipX: false, flipY: false });
  selected = { kind: 'platform', index: platforms.length - 1 };
  updateSelPanel();
  scheduleSave();
}

function removeSelected() {
  if (!selected || selected.kind === 'spawn' || selected.kind === 'exit') return;
  const arr = selected.kind === 'decor' ? decor : selected.kind === 'enemy' ? enemies : platforms;
  arr.splice(selected.index, 1);
  selected = null;
  updateSelPanel();
  scheduleSave();
}

function duplicateSelected() {
  const obj = getSelected();
  if (!obj || selected.kind === 'spawn' || selected.kind === 'exit') return;
  const arr = selected.kind === 'decor' ? decor : selected.kind === 'enemy' ? enemies : platforms;
  const copy = { ...obj, x: obj.x + 20, y: obj.y + 20 };
  arr.push(copy);
  selected = { kind: selected.kind, index: arr.length - 1 };
  updateSelPanel();
  scheduleSave();
}

function updateSelPanel() {
  const obj = getSelected();
  if (!obj) {
    selTitle.textContent = 'Ничего не выбрано';
    selFields.style.display = 'none';
    return;
  }
  selFields.style.display = 'block';
  const kind = selected.kind;
  const isDecor = kind === 'decor';
  const isPlat = kind === 'platform';
  const isEnemy = kind === 'enemy';
  const isSpawn = kind === 'spawn';
  const isExit = kind === 'exit';
  if (isDecor) { selTitle.textContent = 'Декор: ' + obj.path.split('/').pop(); $('toFront').textContent = obj.front ? 'На задний план' : 'На передний план'; $('toFront').style.borderColor = obj.front ? '#ffd24a' : '#444c5a'; }
  else if (isPlat) selTitle.textContent = 'Платформа: ' + obj.type;
  else if (isEnemy) selTitle.textContent = 'Враг: ' + obj.type;
  else if (isExit) selTitle.textContent = 'Выход с уровня';
  else selTitle.textContent = 'Спавн героя';
  const r = objRect(kind, obj);
  fX.value = Math.round(obj.x); fY.value = Math.round(obj.y);
  fW.value = Math.round(r.w); fH.value = Math.round(r.h);
  fW.disabled = !(isDecor || isPlat || isExit);
  fH.disabled = !(isDecor || isPlat || isExit);
  decorBtns.style.display = isDecor ? 'block' : 'none';
  platBtns.style.display = isPlat ? 'block' : 'none';
  const canFlip = isDecor || isPlat || isEnemy;
  const fx = $('flipX'), fy = $('flipY');
  fx.style.display = canFlip ? 'inline-block' : 'none';
  fy.style.display = canFlip ? 'inline-block' : 'none';
  fx.style.borderColor = obj.flipX ? '#ffd24a' : '#444c5a';
  fy.style.borderColor = obj.flipY ? '#ffd24a' : '#444c5a';
  if (isPlat) fType.value = obj.type;
  $('dup').style.display = (isSpawn || isExit) ? 'none' : 'inline-block';
  $('del').style.display = (isSpawn || isExit) ? 'none' : 'inline-block';
}

function applyFields() {
  const obj = getSelected();
  if (!obj) return;
  const min = (selected.kind === 'platform' || selected.kind === 'exit') ? 20 : 8;
  obj.x = Math.round(+fX.value || 0);
  obj.y = Math.round(+fY.value || 0);
  if (selected.kind === 'platform' || selected.kind === 'decor' || selected.kind === 'exit') {
    obj.w = Math.max(min, Math.round(+fW.value || min));
    obj.h = Math.max(min, Math.round(+fH.value || min));
  }
  if (selected.kind === 'platform') obj.type = fType.value;
  scheduleSave();
}

function scheduleSave() {
  dirty = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 250);
}

let saveChain = Promise.resolve();
let dirty = false;
let retryTimer = null;
function flushSave() {
  if (dirty) saveNow();
  else clearTimeout(saveTimer);
}

function buildOverride() {
  return {
    platforms: platforms.map(p => ({ ...p, flipX: !!p.flipX, flipY: !!p.flipY })),
    decor: decor.map(d => ({ path: d.path, x: d.x, y: d.y, w: d.w, h: d.h, flipX: !!d.flipX, flipY: !!d.flipY, front: !!d.front })),
    enemies: enemies.map(e => ({ type: e.type, x: Math.round(e.x), y: Math.round(e.y), flipX: !!e.flipX, flipY: !!e.flipY })),
    playerSpawn: { x: Math.round(spawn.x), y: Math.round(spawn.y) },
    exit: { ...exit },
    width: calcWidth(),
    __t: Date.now(),
  };
}

async function saveNow() {
  if (!cfg) return;
  clearTimeout(saveTimer);
  clearTimeout(retryTimer);
  const id = cfg.id;
  const all = loadOnlyOverrides();
  all[id] = buildOverride();
  saveAllOverrides(all);
  dirty = false;
  setStatus('Сохранение...');
  saveChain = saveChain.then(async () => {
    const ok = await saveToServer(all);
    if (ok) {
      setStatus('Сохранено в файл ' + new Date().toLocaleTimeString());
    } else {
      setStatus('НЕ сохранено в файл! Только в браузере. Повтор через 2 с...');
      retryTimer = setTimeout(saveNow, 2000);
    }
  });
}

async function saveWithFilePicker() {
  await saveNow();
  if (!window.showSaveFilePicker) return;
  try {
    const handle = await window.showSaveFilePicker({
      suggestedName: 'sherwood-levels.json',
      types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }]
    });
    const writable = await handle.createWritable();
    await writable.write(JSON.stringify(loadOnlyOverrides(), null, 2));
    await writable.close();
    setStatus('Сохранено в файл ' + new Date().toLocaleTimeString());
  } catch (e) {
    if (e && e.name !== 'AbortError') setStatus('Сохранение в файл отменено или ошибка');
  }
}

window.addEventListener('pagehide', () => {
  if (!dirty || !cfg) return;
  clearTimeout(retryTimer);
  clearTimeout(saveTimer);
  const id = cfg.id;
  const all = loadOnlyOverrides();
  all[id] = buildOverride();
  saveAllOverrides(all);
  dirty = false;
  try { navigator.sendBeacon('/api/levels', new Blob([JSON.stringify(all)], { type: 'application/json' })); } catch {}
});

window.addEventListener('storage', e => {
  if (e.key !== 'sherwood_levels_v1') return;
  setStatus('Уровень изменён в другой вкладке. Нажмите F5, иначе сохранение здесь перезапишет те правки.');
});

function fitView() {
  const cw = stage.clientWidth, ch = stage.clientHeight;
  view.zoom = Math.max(0.1, Math.min(4, Math.min(cw / width, ch / height) * 0.95));
  view.x = Math.max(0, (width - cw / view.zoom) / 2);
  view.y = Math.max(0, (height - ch / view.zoom) / 2);
}

function handlePoints(sx, sy, sw, sh) {
  return [
    { name: 'nw', x: sx, y: sy }, { name: 'n', x: sx + sw / 2, y: sy }, { name: 'ne', x: sx + sw, y: sy },
    { name: 'e', x: sx + sw, y: sy + sh / 2 }, { name: 'se', x: sx + sw, y: sy + sh },
    { name: 's', x: sx + sw / 2, y: sy + sh }, { name: 'sw', x: sx, y: sy + sh }, { name: 'w', x: sx, y: sy + sh / 2 },
  ];
}

function screenToWorld(mx, my) {
  return { x: view.x + mx / view.zoom, y: view.y + my / view.zoom };
}

function handleAt(mx, my, tol = 8) {
  if (!selected || selected.kind === 'enemy' || selected.kind === 'spawn') return null;
  const obj = getSelected();
  if (!obj) return null;
  const sx = (obj.x - view.x) * view.zoom, sy = (obj.y - view.y) * view.zoom;
  const sw = obj.w * view.zoom, sh = obj.h * view.zoom;
  for (const h of handlePoints(sx, sy, sw, sh)) {
    if (Math.abs(mx - h.x) <= tol && Math.abs(my - h.y) <= tol) return h.name;
  }
  return null;
}

function objectAt(wx, wy) {
  if (spawn && wx >= spawn.x && wx <= spawn.x + 64 && wy >= spawn.y && wy <= spawn.y + 96) return { kind: 'spawn', index: 0 };
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    const s = enemySize(e.type);
    if (wx >= e.x && wx <= e.x + s.w && wy >= e.y && wy <= e.y + s.h) return { kind: 'enemy', index: i };
  }
  if (exit && wx >= exit.x && wx <= exit.x + exit.w && wy >= exit.y && wy <= exit.y + exit.h) return { kind: 'exit', index: 0 };
  for (let i = decor.length - 1; i >= 0; i--) {
    const d = decor[i];
    if (wx >= d.x && wx <= d.x + d.w && wy >= d.y && wy <= d.y + d.h) return { kind: 'decor', index: i };
  }
  for (let i = platforms.length - 1; i >= 0; i--) {
    const p = platforms[i];
    if (wx >= p.x && wx <= p.x + p.w && wy >= p.y && wy <= p.y + p.h) return { kind: 'platform', index: i };
  }
  return null;
}

function render() {
  if (!cfg) return;
  width = calcWidth();
  const cw = stage.clientWidth, ch = stage.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
    canvas.width = Math.floor(cw * dpr);
    canvas.height = Math.floor(ch * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = '#14161a';
  ctx.fillRect(0, 0, cw, ch);

  ctx.save();
  ctx.translate(-view.x * view.zoom, -view.y * view.zoom);
  ctx.scale(view.zoom, view.zoom);

  if (bgImg) {
    ctx.globalAlpha = 0.35;
    const bw = bgImg.width * (height / bgImg.height);
    for (let x = 0; x < width; x += bw) ctx.drawImage(bgImg, x, 0, bw, height);
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 1 / view.zoom;
  ctx.beginPath();
  for (let x = 0; x <= width; x += 100) { ctx.moveTo(x, 0); ctx.lineTo(x, height); }
  for (let y = 0; y <= height; y += 100) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
  ctx.stroke();

  const fake = {
    config: { id: cfg.id },
    platforms,
    decor: decor.map(d => ({ ...d, img: assetsMap.get(d.path) })).filter(d => d.img),
    exit,
  };
  drawLevel(ctx, fake, assetsMap);

  const eSprites = assignEnemySprites(cfg.id, enemies);
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    const s = enemySize(e.type);
    const img = assetsMap.get(e.sprite || eSprites[i]);
    if (img) {
      const sc = Math.min(s.w / img.width, s.h / img.height);
      const dw = img.width * sc, dh = img.height * sc;
      ctx.drawImage(img, e.x + (s.w - dw) / 2, e.y + s.h - dh, dw, dh);
    } else {
      ctx.fillStyle = 'rgba(255,80,80,0.22)';
      ctx.fillRect(e.x, e.y, s.w, s.h);
    }
    ctx.strokeStyle = 'rgba(255,80,80,0.85)';
    ctx.lineWidth = 2 / view.zoom;
    ctx.strokeRect(e.x, e.y, s.w, s.h);
    ctx.fillStyle = '#ffb0b0';
    ctx.font = (14 / view.zoom) + 'px sans-serif';
    ctx.fillText(e.type, e.x + 4, e.y + 16 / view.zoom);
  }
  if (spawn) {
    ctx.fillStyle = 'rgba(74,163,255,0.18)';
    ctx.fillRect(spawn.x, spawn.y, 64, 96);
    ctx.strokeStyle = '#4aa3ff';
    ctx.lineWidth = 2 / view.zoom;
    ctx.strokeRect(spawn.x, spawn.y, 64, 96);
    ctx.fillStyle = '#bcd9ff';
    ctx.font = (14 / view.zoom) + 'px sans-serif';
    ctx.fillText('спавн', spawn.x + 4, spawn.y + 16 / view.zoom);
  }
  drawFrontDecor(ctx, fake);
  ctx.restore();
  if (gpActive) {
    ctx.save();
    ctx.strokeStyle = '#ffd24a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gpCursor.x, gpCursor.y, 12, 0, Math.PI * 2);
    ctx.stroke();
    if (showGpHints) {
      const hover = window.__gpHover;
      let hint = '✕: выбрать';
      if (hover) {
        if (hover.kind === 'enemy') hint = '✕: выбрать врага';
        else if (hover.kind === 'platform') hint = '✕: выбрать платформу';
        else if (hover.kind === 'decor') hint = '✕: выбрать декор';
      }
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(gpCursor.x + 14, gpCursor.y + 14, 150, 22);
      ctx.fillStyle = '#fff';
      ctx.font = '12px sans-serif';
      ctx.fillText(hint, gpCursor.x + 18, gpCursor.y + 30);
    }
    ctx.restore();
  }

  const obj = getSelected();
  if (obj) {
    const r = objRect(selected.kind, obj);
    const sx = (r.x - view.x) * view.zoom, sy = (r.y - view.y) * view.zoom;
    const sw = r.w * view.zoom, sh = r.h * view.zoom;
    ctx.strokeStyle = '#ffd24a';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(sx, sy, sw, sh);
    ctx.setLineDash([]);
    if (selected.kind !== 'enemy' && selected.kind !== 'spawn') {
      for (const h of handlePoints(sx, sy, sw, sh)) {
        ctx.fillStyle = '#ffd24a';
        ctx.fillRect(h.x - 5, h.y - 5, 10, 10);
      }
    }
  }
}

function pollGamepad() {
  const gps = navigator.getGamepads ? navigator.getGamepads() : [];
  let gp = null;
  if (gpIndex !== null && gps[gpIndex]) gp = gps[gpIndex];
  else { for (let i = 0; i < gps.length; i++) { if (gps[i]) { gp = gps[i]; gpIndex = i; break; } } }
  if (!gp) { gpActive = false; return; }
  gpActive = true;
  for (let i = 0; i < gp.buttons.length; i++) {
    const was = gpButtons[i];
    const now = gp.buttons[i].pressed || gp.buttons[i].value > 0.5;
    if (now && !was) gpPressed.add(i);
    gpButtons[i] = now;
  }
  gpAxes = gp.axes.slice(0, 4).map(v => (Math.abs(v) < 0.2 ? 0 : v));
  // move cursor with right stick, pan with left stick
  const cw = stage.clientWidth, ch = stage.clientHeight;
  gpCursor.x = Math.max(0, Math.min(cw, gpCursor.x + gpAxes[2] * 12));
  gpCursor.y = Math.max(0, Math.min(ch, gpCursor.y + gpAxes[3] * 12));
  // pan view with left stick
  view.x = Math.max(0, view.x + gpAxes[0] * 8);
  view.y = Math.max(0, view.y + gpAxes[1] * 8);
  // zoom on L1/L2 shoulder buttons (only when not dragging)
  if (!drag) {
    if (gpButtons[4]) view.zoom = Math.min(4, view.zoom * 1.01);
    if (gpButtons[6]) view.zoom = Math.max(0.1, view.zoom * 0.99);
  }
}
function handleGamepadEditor() {
  if (!gpActive || !ready) return;
  const w = screenToWorld(gpCursor.x, gpCursor.y);
  const hit = objectAt(w.x, w.y);
  // hover highlight
  if (hit && (!selected || selected.kind !== hit.kind || selected.index !== hit.index)) {
    window.__gpHover = hit;
  } else if (!hit) {
    window.__gpHover = null;
  }
  if (gpPressed.has(0)) { // Cross: select
    gpPressed.delete(0);
    if (hit) { selected = hit; updateSelPanel(); }
  }
  if (gpPressed.has(1)) { // Circle: delete
    gpPressed.delete(1);
    if (selected) { removeSelected(); }
  }
  if (gpPressed.has(9)) { // Options: toggle hints
    gpPressed.delete(9);
    showGpHints = !showGpHints;
    try { localStorage.setItem('sherwood_gp_hints', showGpHints ? '1' : '0'); } catch {}
    const btn = $('gpHintsBtn');
    if (btn) btn.textContent = showGpHints ? 'Подсказки геймпада: вкл' : 'Подсказки геймпада: выкл';
  }
  // drag/resize with right trigger (R2)
  if (gpButtons[7]) {
    if (!drag) {
      if (hit) { selected = hit; updateSelPanel(); }
      const h = selected ? handleAt(gpCursor.x, gpCursor.y) : null;
      const obj = getSelected();
      if (h && obj) {
        drag = { type: 'resize', handle: h, start: { x: obj.x, y: obj.y, w: obj.w, h: obj.h }, wx: w.x, wy: w.y };
      } else if (obj) {
        drag = { type: 'move', start: { x: obj.x, y: obj.y }, wx: w.x, wy: w.y };
      }
    } else {
      const obj = getSelected();
      if (obj && drag.type === 'move') {
        obj.x = Math.round(drag.start.x + (w.x - drag.wx));
        obj.y = Math.round(drag.start.y + (w.y - drag.wy));
      } else if (obj && drag.type === 'resize') {
        const dx = w.x - drag.wx, dy = w.y - drag.wy;
        const s = drag.start, h = drag.handle;
        const min = (selected.kind === 'platform' || selected.kind === 'exit') ? 20 : 8;
        let x = s.x, y = s.y, ww = s.w, hh = s.h;
        if (h.includes('e')) ww = s.w + dx;
        if (h.includes('s')) hh = s.h + dy;
        if (h.includes('w')) { ww = s.w - dx; x = s.x + dx; }
        if (h.includes('n')) { hh = s.h - dy; y = s.y + dy; }
        if (ww < min) { if (h.includes('w')) x = s.x + s.w - min; ww = min; }
        if (hh < min) { if (h.includes('n')) y = s.y + s.h - min; hh = min; }
        obj.x = Math.round(x); obj.y = Math.round(y);
        obj.w = Math.round(ww); obj.h = Math.round(hh);
      }
      updateSelPanel();
    }
  } else {
    if (drag && (drag.type === 'move' || drag.type === 'resize')) {
      scheduleSave();
      drag = null;
    }
  }
}
function loop() {
  pollGamepad();
  handleGamepadEditor();
  render();
  requestAnimationFrame(loop);
}

function pinchData() {
  const pts = Array.from(activePointers.values());
  if (pts.length < 2) return null;
  const a = pts[0], b = pts[1];
  return { d: Math.hypot(b.x - a.x, b.y - a.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
}

canvas.addEventListener('pointerdown', e => {
  if (!ready) return;
  const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
  activePointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  // two fingers: pinch zoom and pan
  if (isTouch && activePointers.size === 2) {
    if (drag && drag.type !== 'pan') scheduleSave();
    const pd = pinchData();
    drag = { type: 'pinch', pid: null, d0: pd.d, mx0: pd.mx, my0: pd.my, zoom0: view.zoom, wx: view.x + pd.mx / view.zoom, wy: view.y + pd.my / view.zoom };
    return;
  }
  if (activePointers.size > 2) return;
  const mx = e.offsetX, my = e.offsetY;
  const w = screenToWorld(mx, my);
  if (e.button === 1 || e.button === 2 || e.altKey) {
    drag = { type: 'pan', pid: e.pointerId, mx, my, vx: view.x, vy: view.y };
    return;
  }
  const h = handleAt(mx, my, isTouch ? 22 : 8);
  if (h) {
    const obj = getSelected();
    drag = { type: 'resize', pid: e.pointerId, handle: h, start: { x: obj.x, y: obj.y, w: obj.w, h: obj.h }, wx: w.x, wy: w.y };
    return;
  }
  const hit = objectAt(w.x, w.y);
  if (hit) {
    selected = hit;
    updateSelPanel();
    const obj = getSelected();
    drag = { type: 'move', pid: e.pointerId, start: { x: obj.x, y: obj.y }, wx: w.x, wy: w.y };
  } else {
    selected = null;
    updateSelPanel();
    drag = { type: 'pan', pid: e.pointerId, mx, my, vx: view.x, vy: view.y };
  }
});

canvas.addEventListener('pointermove', e => {
  if (activePointers.has(e.pointerId)) activePointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  if (!drag) return;
  if (drag.type === 'pinch') {
    const pd = pinchData();
    if (!pd) return;
    const z = Math.max(0.1, Math.min(4, drag.zoom0 * (pd.d / (drag.d0 || 1))));
    view.zoom = z;
    view.x = drag.wx - pd.mx / z;
    view.y = drag.wy - pd.my / z;
    return;
  }
  if (drag.pid !== e.pointerId) return;
  const mx = e.offsetX, my = e.offsetY;
  if (drag.type === 'pan') {
    view.x = drag.vx - (mx - drag.mx) / view.zoom;
    view.y = drag.vy - (my - drag.my) / view.zoom;
    return;
  }
  const obj = getSelected();
  if (!obj) return;
  const w = screenToWorld(mx, my);
  if (drag.type === 'move') {
    obj.x = Math.round(drag.start.x + (w.x - drag.wx));
    obj.y = Math.round(drag.start.y + (w.y - drag.wy));
  } else if (drag.type === 'resize') {
    const dx = w.x - drag.wx, dy = w.y - drag.wy;
    const s = drag.start, h = drag.handle;
    const min = (selected.kind === 'platform' || selected.kind === 'exit') ? 20 : 8;
    let x = s.x, y = s.y, ww = s.w, hh = s.h;
    if (h.includes('e')) ww = s.w + dx;
    if (h.includes('s')) hh = s.h + dy;
    if (h.includes('w')) { ww = s.w - dx; x = s.x + dx; }
    if (h.includes('n')) { hh = s.h - dy; y = s.y + dy; }
    if (ww < min) { if (h.includes('w')) x = s.x + s.w - min; ww = min; }
    if (hh < min) { if (h.includes('n')) y = s.y + s.h - min; hh = min; }
    obj.x = Math.round(x); obj.y = Math.round(y);
    obj.w = Math.round(ww); obj.h = Math.round(hh);
  }
  updateSelPanel();
});

function endPointer(e) {
  activePointers.delete(e.pointerId);
  if (!drag) return;
  if (drag.type === 'pinch') {
    if (activePointers.size < 2) drag = null;
    return;
  }
  if (drag.pid !== e.pointerId) return;
  if (drag.type !== 'pan') scheduleSave();
  drag = null;
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('lostpointercapture', endPointer);
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const mx = e.offsetX, my = e.offsetY;
  const wx = view.x + mx / view.zoom, wy = view.y + my / view.zoom;
  const f = e.deltaY < 0 ? 1.12 : 1 / 1.12;
  view.zoom = Math.max(0.1, Math.min(4, view.zoom * f));
  view.x = wx - mx / view.zoom;
  view.y = wy - my / view.zoom;
}, { passive: false });

window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('help').classList.contains('show')) { $('help').classList.remove('show'); return; }
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  const obj = getSelected();
  if (!obj) return;
  if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault();
    removeSelected();
  } else if (e.key === 'Escape') {
    selected = null;
    updateSelPanel();
  } else if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowLeft') obj.x -= step;
    if (e.key === 'ArrowRight') obj.x += step;
    if (e.key === 'ArrowUp') obj.y -= step;
    if (e.key === 'ArrowDown') obj.y += step;
    updateSelPanel();
    scheduleSave();
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
    e.preventDefault();
    duplicateSelected();
  }
});

actSel.addEventListener('change', () => {
  flushSave();
  act = +actSel.value;
  fillParts();
  part = 0;
  partSel.value = 0;
  loadLevel();
});
partSel.addEventListener('change', () => {
  flushSave();
  part = +partSel.value;
  loadLevel();
});
$('addSolid').addEventListener('click', () => addPlatform('solid'));
$('addBridge').addEventListener('click', () => addPlatform('bridge'));
$('addOneway').addEventListener('click', () => addPlatform('oneway'));
const helpEl = $('help');
$('helpBtn').addEventListener('click', () => helpEl.classList.toggle('show'));
$('helpClose').addEventListener('click', () => helpEl.classList.remove('show'));
helpEl.addEventListener('click', e => { if (e.target === helpEl) helpEl.classList.remove('show'); });
document.querySelectorAll('#enemyBtns button').forEach(b => b.addEventListener('click', () => addEnemy(b.dataset.enemy)));
function zoomBy(f) {
  const mx = stage.clientWidth / 2, my = stage.clientHeight / 2;
  const wx = view.x + mx / view.zoom, wy = view.y + my / view.zoom;
  view.zoom = Math.max(0.1, Math.min(4, view.zoom * f));
  view.x = wx - mx / view.zoom;
  view.y = wy - my / view.zoom;
}
$('zoomIn').addEventListener('click', () => zoomBy(1.25));
$('zoomOut').addEventListener('click', () => zoomBy(0.8));
$('fit').addEventListener('click', fitView);
$('save').addEventListener('click', saveWithFilePicker);
$('reset').addEventListener('click', () => {
  if (!confirm('Вернуть уровень ' + cfg.id + ' к базовой версии? Текущие правки уровня будут удалены.')) return;
  clearTimeout(saveTimer); clearTimeout(retryTimer); dirty = false;
  const all = loadOnlyOverrides();
  delete all[cfg.id];
  saveAllOverrides(all);
  saveToServer(all).then(ok => setStatus(ok ? 'Вернули базовую версию (файл обновлён)' : 'Вернули базовую версию (в браузере)'));
  loadLevel();
});
$('makeBase').addEventListener('click', () => {
  if (!confirm('Сделать текущий вид уровня ' + cfg.id + ' базовой версией? Правки этого уровня станут его исходником.')) return;
  clearTimeout(saveTimer); clearTimeout(retryTimer); dirty = false;
  const id = cfg.id;
  const bases = loadAllBases();
  bases[id] = buildOverride();
  saveAllBases(bases);
  const all = loadOnlyOverrides();
  delete all[id];
  saveAllOverrides(all);
  Promise.all([saveBaseToServer(bases), saveToServer(all)]).then(([okB, okO]) => {
    setStatus(okB && okO ? 'Уровень ' + id + ' стал базовым (файл обновлён)' : 'Уровень ' + id + ' стал базовым (в браузере)');
  });
  loadLevel();
});
$('addAsset').addEventListener('click', () => $('assetFile').click());
$('assetFile').addEventListener('change', async e => {
  const files = Array.from(e.target.files || []);
  const store = getCustomStore();
  for (const file of files) {
    const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
    const name = Date.now() + '_' + file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    store.push({ name, data });
    try { const im = await loadImage(data); assetsMap.set('custom:' + name, im); } catch {}
  }
  setCustomStore(store);
  renderCustomThumbs();
  setStatus('Добавлено своих ассетов: ' + store.length);
  e.target.value = '';
});
$('export').addEventListener('click', () => {
  saveNow();
  const blob = new Blob([JSON.stringify(loadOnlyOverrides(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'sherwood-levels.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$('importBtn').addEventListener('click', () => $('importFile').click());
$('importFile').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || typeof data !== 'object') throw new Error('bad json');
      const merged = { ...loadOnlyOverrides(), ...data };
      saveAllOverrides(merged);
      saveToServer(merged).then(ok => setStatus(ok ? 'Импортировано в файл' : 'Импортировано в браузер'));
      loadLevel();
    } catch (err) {
      setStatus('Ошибка импорта');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});
[fX, fY, fW, fH].forEach(inp => inp.addEventListener('change', applyFields));
fType.addEventListener('change', applyFields);
$('flipX').addEventListener('click', () => { const o = getSelected(); if (o) { o.flipX = !o.flipX; updateSelPanel(); scheduleSave(); } });
$('flipY').addEventListener('click', () => { const o = getSelected(); if (o) { o.flipY = !o.flipY; updateSelPanel(); scheduleSave(); } });
// Границы основной (плотной) части картинки: одиночные травинки и выступы по краям не считаются.
// Строка/столбец считается твёрдым, если непрозрачных пикселей в нём не меньше 35%.
function alphaBounds(img) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const cx = c.getContext('2d');
  cx.drawImage(img, 0, 0);
  const W = img.width, H = img.height;
  const data = cx.getImageData(0, 0, W, H).data;
  const rows = new Array(H).fill(0);
  for (let y = 0; y < H; y++) {
    const off = y * W * 4;
    for (let x = 0; x < W; x++) if (data[off + x * 4 + 3] > 24) rows[y]++;
  }
  const rowMin = Math.max(1, Math.round(W * 0.35));
  let y0 = 0, y1 = H - 1;
  while (y0 < H && rows[y0] < rowMin) y0++;
  while (y1 > y0 && rows[y1] < rowMin) y1--;
  if (y0 > y1) return null;
  const cols = new Array(W).fill(0);
  for (let y = y0; y <= y1; y++) {
    const off = y * W * 4;
    for (let x = 0; x < W; x++) if (data[off + x * 4 + 3] > 24) cols[x]++;
  }
  const colMin = Math.max(1, Math.round((y1 - y0 + 1) * 0.35));
  let x0 = 0, x1 = W - 1;
  while (x0 < W && cols[x0] < colMin) x0++;
  while (x1 > x0 && cols[x1] < colMin) x1--;
  if (x0 > x1) return null;
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
function trimPlatform(p) {
  const img = p.path ? assetsMap.get(p.path) : null;
  if (!img || !img.width) return;
  const b = alphaBounds(img);
  if (!b) return;
  const vx = p.vx ?? p.x, vy = p.vy ?? p.y, vw = p.vw ?? p.w, vh = p.vh ?? p.h;
  const kx = vw / img.width, ky = vh / img.height;
  let left = b.x * kx, top = b.y * ky;
  if (p.flipX) left = vw - (b.x + b.w) * kx;
  if (p.flipY) top = vh - (b.y + b.h) * ky;
  p.vx = vx; p.vy = vy; p.vw = vw; p.vh = vh;
  p.x = Math.round(vx + left); p.y = Math.round(vy + top);
  p.w = Math.max(8, Math.round(b.w * kx)); p.h = Math.max(8, Math.round(b.h * ky));
}
$('toPlat').addEventListener('click', () => {
  if (!selected || selected.kind !== 'decor') return;
  const d = decor[selected.index];
  if (!d) return;
  decor.splice(selected.index, 1);
  const p = { x: Math.round(d.x), y: Math.round(d.y), w: Math.round(d.w), h: Math.round(d.h), type: 'solid', flipX: !!d.flipX, flipY: !!d.flipY, path: d.path, vx: Math.round(d.x), vy: Math.round(d.y), vw: Math.round(d.w), vh: Math.round(d.h) };
  trimPlatform(p);
  platforms.push(p);
  selected = { kind: 'platform', index: platforms.length - 1 };
  updateSelPanel();
  scheduleSave();
});
$('toFront').addEventListener('click', () => {
  if (!selected || selected.kind !== 'decor') return;
  const d = decor[selected.index];
  if (!d) return;
  d.front = !d.front;
  updateSelPanel();
  scheduleSave();
});
$('trimPlat').addEventListener('click', () => {
  if (!selected || selected.kind !== 'platform') return;
  const p = platforms[selected.index];
  if (!p || !p.path) return;
  if (p.vx === undefined) { p.vx = p.x; p.vy = p.y; p.vw = p.w; p.vh = p.h; }
  trimPlatform(p);
  updateSelPanel();
  scheduleSave();
});
$('up').addEventListener('click', () => {
  if (!selected || selected.kind !== 'decor' || selected.index >= decor.length - 1) return;
  const i = selected.index;
  [decor[i], decor[i + 1]] = [decor[i + 1], decor[i]];
  selected.index = i + 1;
  scheduleSave();
});
$('down').addEventListener('click', () => {
  if (!selected || selected.kind !== 'decor' || selected.index <= 0) return;
  const i = selected.index;
  [decor[i], decor[i - 1]] = [decor[i - 1], decor[i]];
  selected.index = i - 1;
  scheduleSave();
});
$('dup').addEventListener('click', duplicateSelected);
$('del').addEventListener('click', removeSelected);

const bgPaths = Object.values(ACT_ASSETS).flat().filter(p => /Задний план/i.test(p));
const tilePaths = Object.values(ACT_TILES).flatMap(t => Object.values(t));
const loadPaths = [...new Set([...DECOR_ASSETS, ...tilePaths, ...bgPaths])];
Promise.all([
  loadAll(loadPaths, (d, t) => setStatus('Загрузка ' + d + '/' + t)),
  loadFileOverrides(),
  loadCustomAssets(),
]).then(([results]) => {
  for (const r of results) if (r.img) assetsMap.set(r.path, r.img);
  ready = true;
  fillParts();
  loadLevel();
  setStatus('Готово');
  const gpHintsBtn = $('gpHintsBtn');
  if (gpHintsBtn) {
    gpHintsBtn.textContent = showGpHints ? 'Подсказки геймпада: вкл' : 'Подсказки геймпада: выкл';
    gpHintsBtn.addEventListener('click', () => {
      showGpHints = !showGpHints;
      try { localStorage.setItem('sherwood_gp_hints', showGpHints ? '1' : '0'); } catch {}
      gpHintsBtn.textContent = showGpHints ? 'Подсказки геймпада: вкл' : 'Подсказки геймпада: выкл';
    });
  }
  loop();
}).catch(err => {
  console.error(err);
  setStatus('Ошибка загрузки');
});
