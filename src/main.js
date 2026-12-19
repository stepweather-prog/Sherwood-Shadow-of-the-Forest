import { createCanvas } from './core/canvas.js';
import { Input } from './core/input.js';
import { Loop } from './core/loop.js';
import { Camera } from './core/camera.js';
import { Game } from './logic/game.js?v=14';
import { renderFrame } from './render/renderer.js?v=8';
import { loadAll, loadImage } from './core/assets.js';
import { ACT_ASSETS, DECOR_ASSETS } from './data/assetManifest.js';
import { loadFileOverrides, loadAllOverrides } from './data/levelStore.js?v=3';

const CUSTOM_KEY = 'sherwood_custom_assets_v1';
function getCustomStore() {
  try { const a = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}
import { ACT1_TILES, ACT2_TILES, ACT3_TILES, ACT4_TILES, ACT5_TILES } from './render/drawLevel.js?v=6';

const container = document.getElementById('app');
const { ctx, size } = createCanvas(container);
const input = new Input();
const game = new Game();
const camera = new Camera(size.w, size.h);

let heroImg = null;
let enemyImgs = [];
let loaded = false;
const editorBtn = document.getElementById('editorBtn');
editorBtn.addEventListener('click', e => { e.stopPropagation(); window.location.href = 'editor.html'; });
const assetsMap = new Map();

// load assets
const bgPaths = Object.values(ACT_ASSETS).flat();
// hero run sprites
const heroRunPaths = [];
for (let i = 0; i < 16; i++) {
  const n = String(i).padStart(2, '0');
  heroRunPaths.push('assets/hero/base/f' + n + '.png');
}
const heroRunAnimPaths = [];
for (let i = 1; i <= 20; i++) heroRunAnimPaths.push('assets/hero/run/r' + String(i).padStart(2, '0') + '.png');
const heroShootJumpPaths = [];
for (let i = 1; i <= 21; i++) heroShootJumpPaths.push('assets/hero/shoot_jump/j' + String(i).padStart(2, '0') + '.png');
const heroShootMovePaths = [];
for (let i = 1; i <= 15; i++) heroShootMovePaths.push('assets/hero/shoot_walk/w' + String(i).padStart(2, '0') + '.png');
const heroShootCrouchPaths = [];
for (let i = 1; i <= 18; i++) heroShootCrouchPaths.push('assets/hero/shoot_crouch/c' + String(i).padStart(2, '0') + '.png');
// crouch idle source frame
const heroCrouchIdlePath = 'assets/hero/shoot_crouch/idle.png';
const heroShootStandPath = 'assets/hero/shoot_walk/idle.png';
const eagerPaths = [
  'assets/backgrounds/menu.png',
  'assets/arrow_h.png',
  'assets/effects/poison_03.png',
  ...Object.values(ACT1_TILES),
  ...Object.values(ACT2_TILES),
  ...Object.values(ACT3_TILES),
  ...Object.values(ACT4_TILES),
  ...Object.values(ACT5_TILES),
  ...bgPaths,
      ...heroRunPaths,
  ...DECOR_ASSETS,
  ...heroRunAnimPaths,
  ...heroShootJumpPaths,
  ...heroShootMovePaths,
  ...heroShootCrouchPaths,
  heroCrouchIdlePath,
  heroShootStandPath,
  // effects (first few)
  'assets/effects/magic_01.png',
  'assets/effects/magic_02.png',
  'assets/effects/magic_03.png',
  'assets/effects/magic_04.png',
  'assets/effects/magic_05.png',
  'assets/effects/magic_06.png',
  'assets/effects/magic_07.png',
  'assets/effects/magic_08.png',
  'assets/effects/magic_09.png',
  'assets/effects/magic_10.png',
  'assets/effects/magic_11.png',
  'assets/effects/magic_12.png',
  'assets/effects/flesh_01.png',
  'assets/effects/flesh_02.png',
  'assets/effects/flesh_03.png',
  'assets/effects/flesh_04.png',
  'assets/effects/flesh_05.png',
  'assets/effects/flesh_06.png',
  'assets/effects/flesh_07.png',
  'assets/effects/flesh_08.png',
  'assets/effects/flesh_09.png',
  'assets/effects/flesh_10.png',
  'assets/effects/flesh_11.png',
  'assets/effects/flesh_12.png',
  'assets/effects/flesh_13.png',
  'assets/effects/flesh_14.png',
  'assets/effects/flesh_15.png',
  'assets/effects/flesh_16.png',
  'assets/effects/flesh_17.png',
  'assets/effects/flesh_18.png',
  'assets/effects/flesh_19.png',
  'assets/effects/flesh_20.png',
  'assets/effects/flesh_21.png',
  'assets/effects/flesh_22.png',
  'assets/effects/flesh_23.png',
  'assets/effects/flesh_24.png',
  'assets/effects/flesh_25.png',
  'assets/effects/flesh_26.png',
  'assets/effects/flesh_27.png',
  'assets/effects/flesh_28.png',
  'assets/effects/flesh_29.png',
  'assets/effects/flesh_30.png',
  'assets/effects/flesh_31.png',
  'assets/effects/flesh_32.png',
  'assets/effects/flesh_33.png',
  'assets/effects/flesh_34.png',
  'assets/effects/flesh_35.png',
  'assets/effects/flesh_36.png',
  'assets/effects/flesh_37.png',
  'assets/effects/rift_01.png',
  'assets/effects/rift_02.png',
  'assets/effects/rift_03.png',
  'assets/effects/rift_04.png',
  'assets/effects/rift_05.png',
  'assets/effects/rift_06.png',
  'assets/effects/rift_07.png',
  'assets/effects/rift_08.png',
  'assets/effects/rift_09.png',
  'assets/effects/rift_10.png',
  'assets/effects/rift_11.png',
  'assets/effects/rift_12.png',
  'assets/effects/rift_13.png',
  'assets/effects/rift_14.png',
  'assets/effects/phys_01.png',
  'assets/effects/phys_02.png',
  'assets/effects/phys_03.png',
  'assets/effects/phys_04.png',
  'assets/effects/phys_05.png',
  'assets/effects/phys_06.png',
  'assets/effects/phys_07.png',
  'assets/effects/phys_08.png',
  'assets/effects/phys_09.png',
  'assets/effects/phys_10.png',
  'assets/effects/phys_11.png',
  'assets/effects/phys_12.png',
  'assets/effects/phys_13.png',
  'assets/effects/phys_14.png',
  'assets/effects/phys_15.png',
  'assets/effects/phys_16.png',
  'assets/effects/phys_17.png',
  'assets/effects/phys_18.png',
  'assets/effects/phys_19.png',
  'assets/effects/phys_20.png',
  'assets/effects/phys_21.png',
  'assets/effects/phys_22.png',
  'assets/effects/phys_23.png',
  'assets/effects/phys_24.png',
  'assets/effects/phys_25.png',
  'assets/effects/phys_26.png',
  'assets/effects/phys_27.png',
  'assets/effects/phys_28.png',
  'assets/effects/phys_29.png',
  'assets/effects/phys_30.png',
  'assets/effects/phys_31.png',
  'assets/effects/phys_32.png',
  'assets/effects/phys_33.png',
  'assets/effects/phys_34.png',
  'assets/effects/phys_35.png',
  'assets/effects/phys_36.png',
  'assets/effects/phys_37.png',
  'assets/effects/phys_38.png',
  'assets/effects/poison_01.png',
  'assets/effects/poison_02.png',
  'assets/effects/poison_03.png',
  'assets/effects/poison_04.png',
  'assets/effects/poison_05.png',
  'assets/effects/poison_06.png',
  'assets/effects/poison_07.png',
  'assets/effects/poison_08.png',
  'assets/effects/poison_09.png',
  'assets/effects/poison_10.png',
  'assets/effects/poison_11.png',
  'assets/effects/poison_12.png',
  'assets/effects/poison_13.png',
  'assets/effects/poison_14.png',
  'assets/effects/poison_15.png',
  'assets/effects/poison_16.png',
  'assets/effects/poison_17.png',
  'assets/effects/poison_18.png',
  'assets/effects/poison_19.png',
  'assets/effects/poison_20.png',
  'assets/effects/poison_21.png',
  'assets/effects/poison_22.png',
];
Promise.all([
  loadAll(eagerPaths, (d, t) => {
    const el = document.getElementById('loading');
    if (el) el.textContent = 'Загрузка ' + d + '/' + t;
  }),
  loadFileOverrides(),
]).then(async ([results]) => {
  for (const r of results) if (r.img) assetsMap.set(r.path, r.img);
  const allOv = loadAllOverrides();
  const custom = getCustomStore();
  const customByName = new Map();
  for (const c of custom) if (c && c.name && c.data) customByName.set('custom:' + c.name, c.data);
  const extra = [];
  const customExtra = [];
  const addPath = (path) => {
    if (!path || assetsMap.has(path)) return;
    if (path.startsWith('custom:')) { if (customByName.has(path) && !customExtra.includes(path)) customExtra.push(path); }
    else if (!extra.includes(path)) extra.push(path);
  };
  for (const k of Object.keys(allOv)) {
    for (const d of (allOv[k].decor || [])) addPath(d.path);
    for (const p of (allOv[k].platforms || [])) addPath(p.path);
  }
  if (extra.length) {
    const res2 = await loadAll(extra);
    for (const r of res2) if (r.img) assetsMap.set(r.path, r.img);
  }
  for (const path of customExtra) {
    try { const im = await loadImage(customByName.get(path)); assetsMap.set(path, im); } catch {}
  }
  heroImg = assetsMap.get('assets/hero/base/f00.png') || null;
  enemyImgs = [];
  game.assetsMap = assetsMap;
  const el = document.getElementById('loading');
  if (el) el.style.display = 'none';
  loaded = true;
}).catch(e => { console.error(e); });

let menuMusic = null;
let musicWanted = false;
function initMusic() {
  if (menuMusic) return;
  try { menuMusic = new Audio('assets/sound/sherwood_rpg.ogg'); menuMusic.loop = true; menuMusic.volume = 0.5; } catch {}
}
const unlockMusic = () => { initMusic(); if (musicWanted && menuMusic) { const pr = menuMusic.play(); if (pr && pr.catch) pr.catch(() => {}); } };
window.addEventListener('pointerdown', unlockMusic);
window.addEventListener('keydown', unlockMusic);

const pendingSprites = new Set();
function ensureEnemySprites(lvl) {
  if (!lvl || !lvl.enemies) return;
  const need = [];
  for (const e of lvl.enemies) {
    const p = e.sprite;
    if (p && !assetsMap.has(p) && !pendingSprites.has(p)) { pendingSprites.add(p); need.push(p); }
  }
  if (!need.length) return;
  loadAll(need).then(res => {
    for (const r of res) if (r.img) assetsMap.set(r.path, r.img);
    for (const p of need) pendingSprites.delete(p);
  }).catch(() => { for (const p of need) pendingSprites.delete(p); });
}

const loop = new Loop((dt) => {
  input.pollGamepad();
  ensureEnemySprites(game.level);
  editorBtn.style.display = (game.state === 'menu' && loaded) ? 'block' : 'none';
  const inMenu = game.state === 'menu' || game.state === 'actSelect' || game.state === 'levelSelect';
  if (inMenu !== musicWanted) {
    musicWanted = inMenu;
    if (menuMusic) {
      if (inMenu) { const pr = menuMusic.play(); if (pr && pr.catch) pr.catch(() => {}); }
      else menuMusic.pause();
    }
  }
  // menu navigation
  if (game.state === 'menu') {
    if (input.consume('Digit1') || input.consume('Numpad1')) game.setDifficulty('easy');
    if (input.consume('Digit2') || input.consume('Numpad2')) game.setDifficulty('normal');
    if (input.consume('Digit3') || input.consume('Numpad3')) game.setDifficulty('nightmare');
    if (input.consume('ArrowLeft')) game.setDifficulty('easy');
    if (input.consume('ArrowRight')) game.setDifficulty('nightmare');
    if (input.consume('Enter') || input.consume('Space')) game.state = 'actSelect';
  } else if (game.state === 'actSelect') {
    if (input.consume('ArrowUp') || input.consume('KeyW')) game.selectedAct = Math.max(1, game.selectedAct - 1);
    if (input.consume('ArrowDown') || input.consume('KeyS')) game.selectedAct = Math.min(5, game.selectedAct + 1);
    if (input.consume('Enter')) game.state = 'levelSelect';
    if (input.consume('Escape')) game.state = 'menu';
  } else if (game.state === 'levelSelect') {
    const parts = game.parts(game.selectedAct);
    if (input.consume('ArrowUp') || input.consume('KeyW')) game.selectedPart = Math.max(0, game.selectedPart - 1);
    if (input.consume('ArrowDown') || input.consume('KeyS')) game.selectedPart = Math.min(parts.length - 1, game.selectedPart + 1);
    if (input.consume('Enter')) game.startLevel(game.selectedAct, game.selectedPart);
    if (input.consume('Escape')) game.state = 'actSelect';
  } else if (game.state === 'playing') {
    if (input.consume('KeyP') || input.consume('Escape')) game.state = 'paused';
    game.update(dt, input);
  } else if (game.state === 'paused') {
    if (input.consume('KeyP') || input.consume('Escape')) game.state = 'playing';
  } else if (game.state === 'complete') {
    if (input.consume('Enter')) {
      const parts = game.parts(game.selectedAct);
      if (game.selectedPart + 1 < parts.length) {
        game.selectedPart++;
        game.startLevel(game.selectedAct, game.selectedPart);
      } else {
        game.state = 'menu';
      }
    }
    if (input.consume('Escape')) game.state = 'menu';
  } else if (game.state === 'failed') {
    if (input.consume('KeyR')) game.startLevel(game.selectedAct, game.selectedPart);
    if (input.consume('Escape')) game.state = 'menu';
  }
  // camera resize
  camera.viewW = size.w; camera.viewH = size.h;
}, () => {
  const { w, h } = size;
  ctx.clearRect(0, 0, w, h);
  renderFrame(ctx, game, camera, w, h, heroImg, assetsMap, enemyImgs);
});

loop.start();
// click to start from menu
container.addEventListener('click', () => {
  if (game.state === 'menu') game.state = 'actSelect';
});
// touch controls: simple on-screen buttons
setupTouch(container, input);

function setupTouch(container, input) {
  const btn = (label, x, y, w, h, onDown, onUp) => {
    const el = document.createElement('button');
    el.textContent = label;
    el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;opacity:0.5;border-radius:8px;border:none;background:#0D0D0D;color:#fff;font-size:14px;`;
    el.addEventListener('touchstart', e => { e.preventDefault(); onDown(); });
    el.addEventListener('touchend', e => { e.preventDefault(); onUp && onUp(); });
    el.addEventListener('mousedown', e => { e.preventDefault(); onDown(); });
    el.addEventListener('mouseup', e => { onUp && onUp(); });
    container.appendChild(el);
  };
  const w = () => container.clientWidth;
  const h = () => container.clientHeight;
  // left/right
  btn('◀', 10, h() - 90, 60, 60, () => { input.touch.left = true; }, () => { input.touch.left = false; });
  btn('▶', 80, h() - 90, 60, 60, () => { input.touch.right = true; }, () => { input.touch.right = false; });
  btn('⤒', w() - 140, h() - 90, 60, 60, () => { input.touch.jump = true; }, () => { input.touch.jump = false; });
  btn('🏹', w() - 70, h() - 90, 60, 60, () => { input.touch.shoot = true; }, () => { input.touch.shoot = false; });
}
