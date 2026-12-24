// The rules of felting: loose tufts puff up, you stab them flat, and the pet keeps putting its paw in the way. No graphics.
import type { Stars } from '../core/pieces';
import { T } from '../tuning';
/** `puff` runs from 1 (fluffy) to 0 (flat), one step per stab. `age` counts how long it has been left alone. */
export interface Tuft { spot: number; puff: number; age: number; grow: number }
export type Paw = { state: 'away' } | { state: 'reach' | 'rest' | 'back'; tuft: Tuft; t: number; feint: boolean };
export type Hit = 'flat' | 'stab' | 'paw' | 'miss';
export type BenchEvent = 'spawn' | 'puffed' | 'reach' | 'rest' | 'left' | 'done';
export class Bench {
  tufts: Tuft[] = []; paw: Paw = { state: 'away' }; /** 1 is spotless; mistakes and dawdling eat into it. */ neat = 1; ended = false; pawHits = 0;
  readonly total: number; private born = 0; private stabs = 0; private wait = 0.5; private pawIn: number; private lastSpot = -1;
  /** `spots` is how many places on the piece can come loose; `hard` runs from 0 to 1. */
  constructor(private spots: number, private hard: number, private emit: (e: BenchEvent, t?: Tuft) => void = () => {}, private rnd: () => number = Math.random) { this.total = Math.round(T.TUFTS_EASY + (T.TUFTS_HARD - T.TUFTS_EASY) * hard); this.pawIn = T.PAW_FIRST; }
  private mix(easy: number, tough: number): number { return easy + (tough - easy) * this.hard; }
  /** How firm the piece is, 0 to 1. */
  get firm(): number { return this.stabs / (this.total * T.STABS_PER_TUFT); }
  get stars(): Stars { return this.neat >= T.NEAT_THREE ? 3 : this.neat >= T.NEAT_TWO ? 2 : 1; }

  step(dt: number): void {
    if (this.ended) return; const patience = this.mix(T.TUFT_PATIENCE_EASY, T.TUFT_PATIENCE_HARD), under = this.paw.state === 'rest' ? this.paw.tuft : null;
    for (const t of this.tufts) { t.grow = Math.min(1, t.grow + dt / 0.22); if (t === under) continue; t.age += dt; if (t.age > patience) { t.age = 0; t.puff = 1; this.neat = Math.max(0, this.neat - T.NEAT_COST_PUFF); this.emit('puffed', t); } }
    this.wait -= dt; if (this.born < this.total && this.tufts.length < Math.round(this.mix(2, 3)) && this.wait <= 0) this.spawn(); this.movePaw(dt);
  }
  private spawn(): void {
    const free = Array.from({ length: this.spots }, (_, i) => i).filter((i) => i !== this.lastSpot && !this.tufts.some((t) => t.spot === i)); if (!free.length) return;
    const spot = free[Math.floor(this.rnd() * free.length)], t = { spot, puff: 1, age: 0, grow: 0 }; this.lastSpot = spot; this.tufts.push(t); this.born++; this.wait = this.mix(T.TUFT_EVERY_EASY, T.TUFT_EVERY_HARD); this.emit('spawn', t);
  }
  private movePaw(dt: number): void {
    const p = this.paw; if (p.state === 'away') { this.pawIn -= dt; if (this.pawIn > 0 || !this.tufts.length) return; const t = this.tempting()!; this.paw = { state: 'reach', tuft: t, t: 0, feint: this.rnd() < this.hard * T.PAW_FEINT }; this.emit('reach', t); return; }
    p.t += dt; const next = (state: 'rest' | 'back') => { this.paw = { ...p, state, t: 0 }; };
    if (p.state === 'reach' && p.t > T.PAW_REACH) { if (p.feint) next('back'); else { next('rest'); this.emit('rest', p.tuft); } }
    else if (p.state === 'rest' && p.t > this.mix(T.PAW_REST_EASY, T.PAW_REST_HARD)) next('back');
    else if (p.state === 'back' && p.t > T.PAW_BACK) { this.paw = { state: 'away' }; this.pawIn = this.mix(T.PAW_EVERY_EASY, T.PAW_EVERY_HARD) * (0.7 + this.rnd() * 0.6); this.emit('left'); }
  }
  /** It wants whatever you are busy with, or else what you will turn to next. */
  private tempting(): Tuft | undefined { return this.tufts.find((t) => t === this.busy) ?? [...this.tufts].sort((a, b) => b.age - a.age)[0]; }
  private busy: Tuft | null = null;
  /** A stab at a tuft, or at nothing. */
  stab(t: Tuft | null): Hit {
    if (this.ended || !t || !this.tufts.includes(t)) return 'miss'; const p = this.paw; this.busy = t;
    if (p.state === 'rest' && p.tuft === t) { this.pawHits++; this.neat = Math.max(0, this.neat - T.NEAT_COST_PAW); this.stabs -= Math.round((1 - t.puff) * T.STABS_PER_TUFT); t.puff = 1; t.age = 0; this.paw = { ...p, state: 'back', t: 0 }; return 'paw'; }
    t.puff -= 1 / T.STABS_PER_TUFT; t.age = Math.max(0, t.age - 0.5); this.stabs++; if (t.puff > 0.01) return 'stab';
    this.tufts.splice(this.tufts.indexOf(t), 1); if (p.state === 'reach' && p.tuft === t) { const other = this.tempting(); this.paw = other ? { ...p, tuft: other } : { ...p, state: 'back', t: 0 }; } if (this.born >= this.total && !this.tufts.length) { this.ended = true; this.emit('done'); } return 'flat';
  }
}
