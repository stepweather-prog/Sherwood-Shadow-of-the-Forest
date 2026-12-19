import { createCanvas } from './core/canvas.js';
import { Input } from './core/input.js';
import { Loop } from './core/loop.js';
import { Camera } from './core/camera.js';
import { Game } from './logic/game.js?v=11';
import { renderFrame } from './render/renderer.js?v=6';
import { loadAll, loadImage } from './core/assets.js';
import { ACT_ASSETS, DECOR_ASSETS } from './data/assetManifest.js';
import { loadFileOverrides, loadAllOverrides } from './data/levelStore.js?v=3';

const CUSTOM_KEY = 'sherwood_custom_assets_v1';
function getCustomStore() {
  try { const a = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}
import { ACT1_TILES, ACT2_TILES, ACT3_TILES, ACT4_TILES, ACT5_TILES } from './render/drawLevel.js?v=5';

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
const bgPaths = Object.values(ACT_ASSETS).flat().filter(p => /Задний план/i.test(p));
// hero run sprites
const heroRunPaths = [];
for (let i = 0; i < 16; i++) {
  const n = String(i).padStart(2, '0');
  heroRunPaths.push('decor/персонаж/runref/f' + n + '.png');
}
const heroRunAnimPaths = [];
for (let i = 1; i <= 20; i++) heroRunAnimPaths.push('decor/персонаж/бег/бег ' + i + '.png');
const heroShootJumpPaths = [];
for (let i = 1; i <= 21; i++) heroShootJumpPaths.push('decor/персонаж/стрельба в прыжке/стрельба в прыжке ' + i + '.png');
const heroShootMovePaths = [];
for (let i = 1; i <= 15; i++) heroShootMovePaths.push('decor/персонаж/стрельба стоя на ходу/стрельба на ходу ' + i + '.png');
const heroShootCrouchPaths = [];
for (let i = 1; i <= 18; i++) heroShootCrouchPaths.push('decor/персонаж/стрельба и присед/стрельба присед ' + i + '.png');
// crouch idle source frame
const heroCrouchIdlePath = 'decor/персонаж/стрельба и присед/исходник сидя с луком готовность стрелять.png';
const heroShootStandPath = 'decor/персонаж/стрельба стоя на ходу/исходник вид с боку с луком готовность стрелять.png';
const eagerPaths = [
  'decor/стартовый экран фон.png',
  'decor/assets/arrow_h.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_002.png',
  'decor/новый бестиарий/вторая пятерка/Одержимый Следопыт  Павший из Ватаги Робина.png',
  'decor/новый бестиарий/третья пятерка/Фантом-Клинок  Тень Убийцы Скрижали.png',
  'decor/новый бестиарий/вторая пятерка/Рогатый Дух Миазмов  Блуждающий Огонёк Скверны.png',
  'decor/новый бестиарий/вторая пятерка/Хитиновый Жнец  Мутировавший Жук-Олень.png',
  'decor/новый бестиарий/первая пятерка/Король Гнили  Осквернённый Рыцарь.png',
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
  'decor/assets/effects/Магия Скрижали, призраки и про_000.png',
  'decor/assets/effects/Магия Скрижали, призраки и про_001.png',
  'decor/assets/effects/Магия Скрижали, призраки и про_002.png',
  'decor/assets/effects/Магия Скрижали, призраки и про_003.png',
  'decor/assets/effects/Магия Скрижали, призраки и про_004.png',
  'decor/assets/effects/Магия Скрижали, призраки и про_005.png',
  'decor/assets/effects/Магия Скрижали, призраки и про_006.png',
  'decor/assets/effects/Магия Скрижали, призраки и про_007.png',
  'decor/assets/effects/Магия Скрижали, призраки и про_008.png',
  'decor/assets/effects/Магия Скрижали, призраки и про_009.png',
  'decor/assets/effects/Магия Скрижали, призраки и про_010.png',
  'decor/assets/effects/Магия Скрижали, призраки и про_011.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_000.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_001.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_002.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_003.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_004.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_005.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_006.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_007.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_008.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_009.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_010.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_011.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_012.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_013.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_014.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_015.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_016.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_017.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_018.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_019.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_020.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_021.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_022.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_023.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_024.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_025.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_026.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_027.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_028.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_029.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_030.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_031.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_032.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_033.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_034.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_035.png',
  'decor/assets/effects/Плоть, кости и терновые лозы (_036.png',
  'decor/assets/effects/Разломы Бездны и фиолетовые мо_000.png',
  'decor/assets/effects/Разломы Бездны и фиолетовые мо_001.png',
  'decor/assets/effects/Разломы Бездны и фиолетовые мо_002.png',
  'decor/assets/effects/Разломы Бездны и фиолетовые мо_003.png',
  'decor/assets/effects/Разломы Бездны и фиолетовые мо_004.png',
  'decor/assets/effects/Разломы Бездны и фиолетовые мо_005.png',
  'decor/assets/effects/Разломы Бездны и фиолетовые мо_006.png',
  'decor/assets/effects/Разломы Бездны и фиолетовые мо_007.png',
  'decor/assets/effects/Разломы Бездны и фиолетовые мо_008.png',
  'decor/assets/effects/Разломы Бездны и фиолетовые мо_009.png',
  'decor/assets/effects/Разломы Бездны и фиолетовые мо_010.png',
  'decor/assets/effects/Разломы Бездны и фиолетовые мо_011.png',
  'decor/assets/effects/Разломы Бездны и фиолетовые мо_012.png',
  'decor/assets/effects/Разломы Бездны и фиолетовые мо_013.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_000.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_001.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_002.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_003.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_004.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_005.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_006.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_007.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_008.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_009.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_010.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_011.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_012.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_013.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_014.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_015.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_016.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_017.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_018.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_019.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_020.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_021.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_022.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_023.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_024.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_025.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_026.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_027.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_028.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_029.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_030.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_031.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_032.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_033.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_034.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_035.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_036.png',
  'decor/assets/effects/Физические атаки и дёготь (Вол_037.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_000.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_001.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_002.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_003.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_004.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_005.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_006.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_007.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_008.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_009.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_010.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_011.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_012.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_013.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_014.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_015.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_016.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_017.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_018.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_019.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_020.png',
  'decor/assets/effects/Яд, кислота и споры топей (Чер_021.png',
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
  heroImg = assetsMap.get('decor/персонаж/runref/f00.png') || null;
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
  try { menuMusic = new Audio('decor/assets/sound/sherwood_rpg.ogg'); menuMusic.loop = true; menuMusic.volume = 0.5; } catch {}
}
const unlockMusic = () => { initMusic(); if (musicWanted && menuMusic) { const pr = menuMusic.play(); if (pr && pr.catch) pr.catch(() => {}); } };
window.addEventListener('pointerdown', unlockMusic);
window.addEventListener('keydown', unlockMusic);

const loop = new Loop((dt) => {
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
