import { ACTS } from '../data/acts.js';
import { ACT1_LEVELS } from '../data/levels/act1.js';
import { ACT2_LEVELS } from '../data/levels/act2.js';
import { ACT3_LEVELS } from '../data/levels/act3.js';
import { ACT4_LEVELS } from '../data/levels/act4.js';
import { ACT5_LEVELS } from '../data/levels/act5.js';
import { Level } from './level.js?v=16';

export const DIFFICULTIES = [
  { key: 'easy', label: 'Лёгкая', mul: 0.6 },
  { key: 'normal', label: 'Средняя', mul: 1 },
  { key: 'nightmare', label: 'Кошмар', mul: 1.8 },
];

const LEVELS_BY_ACT = { 1: ACT1_LEVELS, 2: ACT2_LEVELS, 3: ACT3_LEVELS, 4: ACT4_LEVELS, 5: ACT5_LEVELS };

export class Game {
  constructor(assetsMap) {
    this.assetsMap = assetsMap || null;
    this.state = 'menu'; // menu | actSelect | levelSelect | playing | paused | complete | failed
    this.selectedAct = 1;
    this.selectedPart = 0;
    this.level = null;
    this.message = '';
    const saved = (typeof localStorage !== 'undefined') && localStorage.getItem('sherwood_difficulty');
    this.difficulty = DIFFICULTIES.some(d => d.key === saved) ? saved : 'normal';
  }
  setDifficulty(key) {
    if (!DIFFICULTIES.some(d => d.key === key)) return;
    this.difficulty = key;
    try { localStorage.setItem('sherwood_difficulty', key); } catch {}
  }
  difficultyInfo() { return DIFFICULTIES.find(d => d.key === this.difficulty) || DIFFICULTIES[1]; }
  damageMul() { return this.difficultyInfo().mul; }
  startLevel(actId, partIndex) {
    const levels = LEVELS_BY_ACT[actId];
    const cfg = levels[partIndex];
    this.level = new Level(cfg, this.assetsMap, this.damageMul());
    this.state = 'playing';
  }
  update(dt, input) {
    if (this.state === 'playing' && this.level) {
      this.level.update(dt, input);
      if (this.level.completed) this.state = 'complete';
      if (this.level.failed) this.state = 'failed';
    }
  }
  acts() { return ACTS; }
  parts(actId) { return LEVELS_BY_ACT[actId].map((l, i) => ({ index: i, name: l.name, id: l.id })); }
}
