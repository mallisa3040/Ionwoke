import { Input } from "./input";
import { Sfx } from "./audio";
import { blit, blitCell, loadSprites, type Sprites } from "./sprites";
import { hydrateScores, useHud, type Phase } from "./store";
import { insertScore, qualifies, saveScores, type ScoreRow } from "./scores";

const W = 420;
const H = 740;
const STEP = 1 / 60;
const MAX_DT = 0.1;

type Kind = "scout" | "fighter" | "bomber";
type PKind = "spread" | "shield" | "speed";

type Bullet = {
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dmg: number;
  from: "p" | "e";
  life: number;
};
type Enemy = {
  alive: boolean;
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  max: number;
  t: number;
  fire: number;
  value: number;
  flash: number;
  baseX: number;
  pattern: "line" | "sine" | "seek";
};
type Pickup = { alive: boolean; kind: PKind; x: number; y: number; vy: number; r: number; bob: number };
type Particle = {
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
};
type Flash = { alive: boolean; x: number; y: number; t: number };
type Boom = { alive: boolean; x: number; y: number; t: number; scale: number };
type Floater = { alive: boolean; x: number; y: number; t: number; text: string; color: string };
type Spawn = { t: number; kind: Kind; x: number; pattern: Enemy["pattern"] };

function pool<T>(n: number, make: () => T): T[] {
  return Array.from({ length: n }, make);
}
function grab<T extends { alive: boolean }>(xs: T[]): T | null {
  for (const x of xs) if (!x.alive) return x;
  return null;
}
function hit(ax: number, ay: number, ar: number, bx: number, by: number, br: number) {
  const dx = ax - bx,
    dy = ay - by;
  return dx * dx + dy * dy < (ar + br) * (ar + br);
}

declare global {
  interface Window {
    __controlsTest?: {
      getYaw: () => number;
      getSpeed: () => number;
      getX: () => number;
      getY: () => number;
      setKeys?: (codes: string[]) => void;
    };
  }
}

export class Game {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  input: Input;
  sfx = new Sfx();
  sprites: Sprites | null = null;
  running = false;
  raf = 0;
  acc = 0;
  last = 0;
  phase: Phase = "title";
  world = { ox: 0, oy: 0, scale: 1 };

  player = {
    x: W / 2,
    y: H - 110,
    vx: 0,
    vy: 0,
    r: 15,
    inv: 0,
    fire: 0,
    spread: 1,
    shield: 0,
    speedT: 0,
  };
  lives = 3;
  score = 0;
  wave = 1;
  combo = 1;
  comboT = 0;
  muted = false;
  shakeOn = true;
  trauma = 0;
  hitstop = 0;
  flashA = 0;
  banner = "";
  bannerT = 0;
  spawnQ: Spawn[] = [];
  spawnClock = 0;
  waveClearT = 0;
  pendingRow: ScoreRow | null = null;
  scoresReturn: Phase = "title";

  bullets = pool(220, (): Bullet => ({ alive: false, x: 0, y: 0, vx: 0, vy: 0, r: 4, dmg: 1, from: "p", life: 1 }));
  enemies = pool(48, (): Enemy => ({
    alive: false,
    kind: "scout",
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    r: 14,
    hp: 1,
    max: 1,
    t: 0,
    fire: 0,
    value: 80,
    flash: 0,
    baseX: 0,
    pattern: "line",
  }));
  pickups = pool(12, (): Pickup => ({ alive: false, kind: "spread", x: 0, y: 0, vy: 70, r: 12, bob: 0 }));
  parts = pool(220, (): Particle => ({
    alive: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    max: 1,
    size: 2,
    color: "#3ee0c5",
  }));
  flashes = pool(24, (): Flash => ({ alive: false, x: 0, y: 0, t: 0 }));
  booms = pool(24, (): Boom => ({ alive: false, x: 0, y: 0, t: 0, scale: 1 }));
  floats = pool(24, (): Floater => ({ alive: false, x: 0, y: 0, t: 0, text: "", color: "#3ee0c5" }));

  stars = this.makeStars();
  nebula = 0;
  ro = new ResizeObserver(() => this.layout());

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.input = new Input(canvas);
    this.ro.observe(canvas);
    this.layout();
    window.__controlsTest = {
      getYaw: () => -this.player.x * 0.01,
      getSpeed: () => Math.hypot(this.player.vx, this.player.vy),
      getX: () => this.player.x,
      getY: () => this.player.y,
      setKeys: (codes) => this.input.setKeys(codes),
    };
  }

  async start() {
    hydrateScores();
    this.sprites = await loadSprites();
    this.running = true;
    this.last = performance.now();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
    this.syncHud();
  }

  destroy() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.input.destroy();
    this.ro.disconnect();
    delete window.__controlsTest;
  }

  engage() {
    this.sfx.unlock();
    this.resetRun();
    this.phase = "playing";
    this.syncHud();
  }
  pause() {
    if (this.phase !== "playing") return;
    this.phase = "paused";
    this.syncHud();
  }
  resume() {
    if (this.phase !== "paused") return;
    this.phase = "playing";
    this.syncHud();
  }
  restart() {
    this.sfx.unlock();
    this.resetRun();
    this.phase = "playing";
    this.syncHud();
  }
  quit() {
    this.phase = "title";
    this.syncHud();
  }
  toggleMute() {
    this.muted = !this.muted;
    this.sfx.setMuted(this.muted);
    this.syncHud();
  }
  toggleShake() {
    this.shakeOn = !this.shakeOn;
    this.syncHud();
  }
  openScores() {
    this.scoresReturn = this.phase === "paused" ? "paused" : "title";
    this.phase = "scores";
    this.syncHud();
  }
  closeScores() {
    if (this.scoresReturn === "paused") this.resume();
    else this.quit();
  }
  submitName(name: string) {
    if (!this.pendingRow) {
      this.phase = "title";
      this.syncHud();
      return;
    }
    const row = { ...this.pendingRow, name: (name || "ACE").slice(0, 12).toUpperCase() };
    const scores = insertScore(useHud.getState().scores, row);
    saveScores(scores);
    this.pendingRow = null;
    useHud.setState({ scores, phase: "scores" });
    this.phase = "scores";
  }

  private resetRun() {
    this.player = { x: W / 2, y: H - 110, vx: 0, vy: 0, r: 15, inv: 1.6, fire: 0, spread: 1, shield: 0, speedT: 0 };
    this.lives = 3;
    this.score = 0;
    this.wave = 1;
    this.combo = 1;
    this.comboT = 0;
    this.trauma = 0;
    this.hitstop = 0;
    this.flashA = 0;
    for (const xs of [this.bullets, this.enemies, this.pickups, this.parts, this.flashes, this.booms, this.floats]) {
      for (const x of xs) x.alive = false;
    }
    this.queueWave(1);
  }

  private queueWave(n: number) {
    this.wave = n;
    this.spawnQ = [];
    this.spawnClock = 0;
    this.waveClearT = 0.8;
    this.banner = `WAVE ${n}`;
    this.bannerT = 1.8;
    this.sfx.wave();
    let t = 0.4;
    const scouts = 4 + n;
    const fighters = Math.floor(n / 2);
    const bombers = n >= 4 ? 1 + Math.floor((n - 4) / 3) : 0;
    for (let i = 0; i < scouts; i++) {
      const x = 50 + ((i * 67) % (W - 100));
      this.spawnQ.push({ t, kind: "scout", x, pattern: i % 2 ? "sine" : "line" });
      t += Math.max(0.18, 0.42 - n * 0.02);
    }
    for (let i = 0; i < fighters; i++) {
      const x = 70 + ((i * 93) % (W - 140));
      this.spawnQ.push({ t, kind: "fighter", x, pattern: "seek" });
      t += 0.55;
    }
    for (let i = 0; i < bombers; i++) {
      this.spawnQ.push({ t, kind: "bomber", x: W / 2 + (i % 2 ? -80 : 80), pattern: "line" });
      t += 0.9;
    }
  }

  private spawnEnemy(s: Spawn) {
    const e = grab(this.enemies);
    if (!e) return;
    const spec =
      s.kind === "scout"
        ? { r: 13, hp: 1, value: 80, vy: 70 + this.wave * 6 }
        : s.kind === "fighter"
          ? { r: 17, hp: 3, value: 160, vy: 48 + this.wave * 3 }
          : { r: 24, hp: 8 + Math.floor(this.wave / 2), value: 420, vy: 32 };
    e.alive = true;
    e.kind = s.kind;
    e.x = s.x;
    e.y = -30;
    e.baseX = s.x;
    e.vx = 0;
    e.vy = spec.vy;
    e.r = spec.r;
    e.hp = spec.hp;
    e.max = spec.hp;
    e.t = 0;
    e.fire = 0.6 + Math.random() * 0.8;
    e.value = spec.value;
    e.flash = 0;
    e.pattern = s.pattern;
  }

  private layout() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = Math.max(1, r.width);
    const cssH = Math.max(1, r.height);
    this.canvas.width = Math.floor(cssW * dpr);
    this.canvas.height = Math.floor(cssH * dpr);
    const scale = Math.min(cssW / W, cssH / H);
    this.world = { scale, ox: (cssW - W * scale) / 2, oy: (cssH - H * scale) / 2 };
    this.input.view = this.world;
  }

  private makeStars() {
    const layer = (n: number, s: number) =>
      Array.from({ length: n }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        s,
        a: 0.25 + Math.random() * 0.7,
        z: 0.6 + Math.random() * 1.6,
      }));
    return [layer(50, 0.7), layer(80, 1.3), layer(40, 2.2)];
  }

  private loop(now: number) {
    if (!this.running) return;
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > MAX_DT) dt = MAX_DT;
    this.acc += dt;
    while (this.acc >= STEP) {
      if (this.phase === "playing") this.update(STEP);
      else this.updateIdle(STEP);
      this.acc -= STEP;
    }
    this.draw();
    this.raf = requestAnimationFrame(this.loop);
  }

  private updateIdle(dt: number) {
    this.nebula += dt;
    for (const layer of this.stars) {
      for (const s of layer) {
        s.y = (s.y + s.s * 18 * dt) % H;
      }
    }
    const act = this.input.actions();
    if (act.pause && this.phase === "paused") this.resume();
  }

  private update(dt: number) {
    const act = this.input.actions();
    if (act.pause) {
      this.pause();
      return;
    }
    this.nebula += dt;
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      this.drawJuice(dt);
      return;
    }
    this.updatePlayer(dt, act.mx, act.my);
    this.updateSpawns(dt);
    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updatePickups(dt);
    this.collisions();
    this.drawJuice(dt);
    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) this.combo = 1;
    }
    if (this.bannerT > 0) this.bannerT -= dt;
    this.syncHudSoft();
  }

  private drawJuice(dt: number) {
    this.trauma = Math.max(0, this.trauma - dt * 1.8);
    this.flashA = Math.max(0, this.flashA - dt * 4);
    for (const p of this.parts) {
      if (!p.alive) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) p.alive = false;
    }
    for (const f of this.flashes) {
      if (!f.alive) continue;
      f.t -= dt;
      if (f.t <= 0) f.alive = false;
    }
    for (const b of this.booms) {
      if (!b.alive) continue;
      b.t -= dt;
      if (b.t <= 0) b.alive = false;
    }
    for (const f of this.floats) {
      if (!f.alive) continue;
      f.y -= 28 * dt;
      f.t -= dt;
      if (f.t <= 0) f.alive = false;
    }
    for (const layer of this.stars) {
      for (const s of layer) s.y = (s.y + s.s * 22 * dt) % H;
    }
  }

  private updatePlayer(dt: number, mx: number, my: number) {
    const p = this.player;
    const boost = p.speedT > 0 ? 1.45 : 1;
    const accel = 1650 * boost;
    const max = 280 * boost;
    if (this.input.pointer.down) {
      const tx = this.input.pointer.x;
      const ty = this.input.pointer.y - 42;
      const k = 1 - Math.exp(-14 * dt);
      p.x += (tx - p.x) * k;
      p.y += (ty - p.y) * k;
      p.vx = (tx - p.x) / Math.max(dt, 0.001);
      p.vy = (ty - p.y) / Math.max(dt, 0.001);
    } else {
      p.vx += mx * accel * dt;
      p.vy += my * accel * dt;
      const drag = Math.exp(-4.2 * dt);
      p.vx *= drag;
      p.vy *= drag;
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > max) {
        p.vx = (p.vx / sp) * max;
        p.vy = (p.vy / sp) * max;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    p.x = Math.max(22, Math.min(W - 22, p.x));
    p.y = Math.max(50, Math.min(H - 36, p.y));
    if (p.inv > 0) p.inv -= dt;
    if (p.speedT > 0) p.speedT -= dt;
    p.fire -= dt;
    if (p.fire <= 0) {
      this.firePlayer();
      p.fire = p.spread >= 4 ? 0.1 : 0.14;
    }
  }

  private firePlayer() {
    const p = this.player;
    const n = p.spread;
    const spread = (n - 1) * 0.12;
    for (let i = 0; i < n; i++) {
      const a = n === 1 ? -Math.PI / 2 : -Math.PI / 2 - spread / 2 + (spread * i) / Math.max(1, n - 1);
      const b = grab(this.bullets);
      if (!b) break;
      b.alive = true;
      b.x = p.x;
      b.y = p.y - 16;
      b.vx = Math.cos(a) * 520;
      b.vy = Math.sin(a) * 520;
      b.r = 4;
      b.dmg = 1;
      b.from = "p";
      b.life = 1.4;
    }
    const f = grab(this.flashes);
    if (f) {
      f.alive = true;
      f.x = p.x;
      f.y = p.y - 18;
      f.t = 0.08;
    }
    this.sfx.shoot();
  }

  private updateSpawns(dt: number) {
    this.spawnClock += dt;
    this.spawnQ = this.spawnQ.filter((s) => {
      if (s.t <= this.spawnClock) {
        this.spawnEnemy(s);
        return false;
      }
      return true;
    });
    const live = this.enemies.some((e) => e.alive);
    if (!live && this.spawnQ.length === 0) {
      this.waveClearT -= dt;
      if (this.waveClearT <= 0) this.queueWave(this.wave + 1);
    }
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.t += dt;
      e.flash = Math.max(0, e.flash - dt);
      if (e.pattern === "sine") e.x = e.baseX + Math.sin(e.t * 2.4) * 46;
      else if (e.pattern === "seek") {
        const dx = p.x - e.x;
        e.vx += Math.sign(dx) * 40 * dt;
        e.vx *= Math.exp(-1.2 * dt);
        e.x += e.vx * dt;
      }
      e.y += e.vy * dt;
      if (e.kind !== "scout") {
        e.fire -= dt;
        if (e.fire <= 0 && e.y > 20 && e.y < H - 80) {
          this.fireEnemy(e);
          e.fire = e.kind === "bomber" ? 1.1 : 0.85;
        }
      }
      if (e.y > H + 40) e.alive = false;
    }
  }

  private fireEnemy(e: Enemy) {
    const shots = e.kind === "bomber" ? 3 : 1;
    for (let i = 0; i < shots; i++) {
      const b = grab(this.bullets);
      if (!b) return;
      const a = Math.PI / 2 + (shots === 1 ? 0 : (i - 1) * 0.22);
      b.alive = true;
      b.x = e.x;
      b.y = e.y + e.r;
      b.vx = Math.cos(a) * 210;
      b.vy = Math.sin(a) * 210;
      b.r = 4.5;
      b.dmg = 1;
      b.from = "e";
      b.life = 3;
    }
  }

  private updateBullets(dt: number) {
    for (const b of this.bullets) {
      if (!b.alive) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.y < -20 || b.y > H + 20 || b.x < -20 || b.x > W + 20) b.alive = false;
    }
  }

  private updatePickups(dt: number) {
    for (const u of this.pickups) {
      if (!u.alive) continue;
      u.y += u.vy * dt;
      u.bob += dt;
      if (u.y > H + 20) u.alive = false;
    }
  }

  private collisions() {
    const p = this.player;
    for (const b of this.bullets) {
      if (!b.alive || b.from !== "p") continue;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (!hit(b.x, b.y, b.r, e.x, e.y, e.r)) continue;
        b.alive = false;
        e.hp -= b.dmg;
        e.flash = 0.08;
        this.burst(e.x, e.y, 4, "#3ee0c5");
        this.sfx.hit();
        if (e.hp <= 0) this.killEnemy(e);
        break;
      }
    }
    if (p.inv > 0) return;
    for (const b of this.bullets) {
      if (!b.alive || b.from !== "e") continue;
      if (hit(b.x, b.y, b.r, p.x, p.y, p.r)) {
        b.alive = false;
        this.hurt();
      }
    }
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (hit(e.x, e.y, e.r * 0.8, p.x, p.y, p.r)) this.hurt();
    }
    for (const u of this.pickups) {
      if (!u.alive) continue;
      if (hit(u.x, u.y, u.r, p.x, p.y, p.r + 4)) {
        u.alive = false;
        this.takePickup(u.kind);
      }
    }
  }

  private killEnemy(e: Enemy) {
    e.alive = false;
    this.combo = Math.min(8, this.combo + 0.25);
    this.comboT = 2.4;
    const pts = Math.round(e.value * this.combo);
    this.score += pts;
    this.float(e.x, e.y, `+${pts}`, "#3ee0c5");
    this.boom(e.x, e.y, e.kind === "bomber" ? 1.4 : 1);
    this.burst(e.x, e.y, 14, e.kind === "scout" ? "#ff5a6a" : "#f0c14a");
    this.trauma = Math.min(1, this.trauma + (e.kind === "bomber" ? 0.5 : 0.22));
    this.hitstop = e.kind === "bomber" ? 0.06 : 0.03;
    this.sfx.boom();
    if (Math.random() < 0.16 || e.kind === "bomber") this.drop(e.x, e.y);
  }

  private drop(x: number, y: number) {
    const u = grab(this.pickups);
    if (!u) return;
    const kinds: PKind[] = ["spread", "shield", "speed"];
    u.alive = true;
    u.kind = kinds[Math.floor(Math.random() * 3)]!;
    u.x = x;
    u.y = y;
    u.vy = 70;
    u.bob = 0;
  }

  private takePickup(kind: PKind) {
    const p = this.player;
    if (kind === "spread") p.spread = Math.min(5, p.spread + 1);
    if (kind === "shield") p.shield = Math.min(3, p.shield + 1);
    if (kind === "speed") p.speedT = 8;
    this.sfx.pickup();
    this.float(p.x, p.y - 20, kind.toUpperCase(), "#f0c14a");
  }

  private hurt() {
    const p = this.player;
    if (p.inv > 0) return;
    if (p.shield > 0) {
      p.shield--;
      p.inv = 1.1;
      this.flashA = 0.35;
      this.trauma = Math.min(1, this.trauma + 0.3);
      this.sfx.hurt();
      return;
    }
    this.lives--;
    p.inv = 2;
    p.spread = Math.max(1, p.spread - 1);
    this.flashA = 0.55;
    this.trauma = 0.85;
    this.hitstop = 0.08;
    this.sfx.hurt();
    this.burst(p.x, p.y, 18, "#ff5a6a");
    if (this.lives <= 0) this.gameOver();
  }

  private gameOver() {
    this.phase = "over";
    const row: ScoreRow = { name: "ACE", score: this.score, wave: this.wave, at: Date.now() };
    this.pendingRow = qualifies(this.score, useHud.getState().scores) ? row : null;
    this.syncHud();
  }

  private burst(x: number, y: number, n: number, color: string) {
    for (let i = 0; i < n; i++) {
      const p = grab(this.parts);
      if (!p) return;
      const a = Math.random() * Math.PI * 2;
      const s = 40 + Math.random() * 160;
      p.alive = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * s;
      p.vy = Math.sin(a) * s;
      p.life = 0.3 + Math.random() * 0.35;
      p.max = p.life;
      p.size = 1.4 + Math.random() * 2.4;
      p.color = color;
    }
  }
  private boom(x: number, y: number, scale: number) {
    const b = grab(this.booms);
    if (!b) return;
    b.alive = true;
    b.x = x;
    b.y = y;
    b.t = 0.35;
    b.scale = scale;
  }
  private float(x: number, y: number, text: string, color: string) {
    const f = grab(this.floats);
    if (!f) return;
    f.alive = true;
    f.x = x;
    f.y = y;
    f.t = 0.8;
    f.text = text;
    f.color = color;
  }

  private syncHud() {
    useHud.setState({
      phase: this.phase,
      score: this.score,
      lives: this.lives,
      wave: this.wave,
      combo: this.combo,
      spread: this.player.spread,
      shield: this.player.shield,
      speedT: this.player.speedT,
      muted: this.muted,
      shake: this.shakeOn,
      banner: this.bannerT > 0 ? this.banner : "",
    });
  }
  private hudTick = 0;
  private syncHudSoft() {
    this.hudTick++;
    if (this.hudTick % 4 === 0) this.syncHud();
  }

  private draw() {
    const ctx = this.ctx;
    const { width, height } = this.canvas;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cssW = width / dpr;
    const cssH = height / dpr;
    ctx.fillStyle = "#07090d";
    ctx.fillRect(0, 0, cssW, cssH);

    const { ox, oy, scale } = this.world;
    let sx = 0,
      sy = 0;
    if (this.shakeOn && this.trauma > 0 && this.phase === "playing") {
      const mag = this.trauma * this.trauma * 10;
      sx = (Math.random() * 2 - 1) * mag;
      sy = (Math.random() * 2 - 1) * mag;
    }
    ctx.save();
    ctx.translate(ox + sx, oy + sy);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    ctx.fillStyle = "#07090d";
    ctx.fillRect(0, 0, W, H);
    this.drawStars(ctx);
    this.drawEntities(ctx);
    ctx.restore();

    if (this.flashA > 0) {
      ctx.fillStyle = `rgba(255,90,106,${this.flashA * 0.35})`;
      ctx.fillRect(ox, oy, W * scale, H * scale);
    }
  }

  private drawStars(ctx: CanvasRenderingContext2D) {
    const t = this.nebula;
    ctx.fillStyle = "rgba(62,224,197,0.05)";
    ctx.beginPath();
    ctx.ellipse(W * 0.3, (t * 12) % (H + 200) - 80, 90, 140, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,90,106,0.04)";
    ctx.beginPath();
    ctx.ellipse(W * 0.75, (t * 7 + 200) % (H + 240) - 100, 70, 110, -0.3, 0, Math.PI * 2);
    ctx.fill();
    for (const layer of this.stars) {
      for (const s of layer) {
        ctx.fillStyle = `rgba(232,238,246,${s.a})`;
        ctx.fillRect(s.x, s.y, s.z, s.z);
      }
    }
  }

  private drawEntities(ctx: CanvasRenderingContext2D) {
    const sp = this.sprites;
    for (const u of this.pickups) {
      if (!u.alive) continue;
      const bob = Math.sin(u.bob * 6) * 3;
      const img = u.kind === "spread" ? sp?.spread : u.kind === "shield" ? sp?.shield : sp?.speed;
      if (!blit(ctx, img ?? null, u.x, u.y + bob, 28, 28)) {
        ctx.fillStyle = u.kind === "spread" ? "#3ee0c5" : u.kind === "shield" ? "#f0c14a" : "#c084fc";
        ctx.beginPath();
        ctx.arc(u.x, u.y + bob, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const b of this.bullets) {
      if (!b.alive) continue;
      const img = b.from === "p" ? sp?.boltP : sp?.boltE;
      const rot = Math.atan2(b.vy, b.vx) + Math.PI / 2;
      if (!blit(ctx, img ?? null, b.x, b.y, 10, 22, rot)) {
        ctx.fillStyle = b.from === "p" ? "#3ee0c5" : "#ff5a6a";
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, 2.4, 7, rot, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const img = e.kind === "scout" ? sp?.scout : e.kind === "fighter" ? sp?.fighter : sp?.bomber;
      const size = e.r * 2.4;
      const alpha = e.flash > 0 ? 0.45 : 1;
      if (!blit(ctx, img ?? null, e.x, e.y, size, size, 0, alpha)) {
        ctx.fillStyle = e.flash > 0 ? "#e8eef6" : "#ff5a6a";
        ctx.beginPath();
        ctx.moveTo(e.x, e.y + e.r);
        ctx.lineTo(e.x - e.r, e.y - e.r);
        ctx.lineTo(e.x + e.r, e.y - e.r);
        ctx.closePath();
        ctx.fill();
      }
      if (e.hp < e.max) {
        ctx.fillStyle = "rgba(7,9,13,0.6)";
        ctx.fillRect(e.x - e.r, e.y - e.r - 8, e.r * 2, 3);
        ctx.fillStyle = "#3ee0c5";
        ctx.fillRect(e.x - e.r, e.y - e.r - 8, e.r * 2 * (e.hp / e.max), 3);
      }
    }
    for (const f of this.flashes) {
      if (!f.alive) continue;
      const frame = Math.min(3, Math.floor((0.08 - f.t) / 0.02));
      blitCell(ctx, sp?.muzzle ?? null, 2, 2, frame, f.x, f.y, 28, 28);
    }
    for (const b of this.booms) {
      if (!b.alive) continue;
      const frame = Math.min(3, Math.floor((0.35 - b.t) / 0.08));
      blitCell(ctx, sp?.boom ?? null, 2, 2, frame, b.x, b.y, 48 * b.scale, 48 * b.scale, 0, Math.min(1, b.t * 4));
    }
    for (const p of this.parts) {
      if (!p.alive) continue;
      ctx.globalAlpha = p.life / p.max;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
      ctx.globalAlpha = 1;
    }
    this.drawPlayer(ctx);
    ctx.font = "700 12px Oxanium, sans-serif";
    ctx.textAlign = "center";
    for (const f of this.floats) {
      if (!f.alive) continue;
      ctx.globalAlpha = Math.min(1, f.t * 2);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.globalAlpha = 1;
    }
    if (this.bannerT > 0 && this.phase === "playing") {
      ctx.globalAlpha = Math.min(1, this.bannerT);
      ctx.fillStyle = "#3ee0c5";
      ctx.font = "800 28px Oxanium, sans-serif";
      ctx.fillText(this.banner, W / 2, H * 0.28);
      ctx.globalAlpha = 1;
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    if (p.inv > 0 && Math.floor(p.inv * 12) % 2 === 0) return;
    const bank = Math.max(-0.35, Math.min(0.35, p.vx / 420));
    const ok = blit(ctx, this.sprites?.player ?? null, p.x, p.y, 36, 42, bank);
    if (!ok) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(bank);
      ctx.fillStyle = "#e8eef6";
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(12, 14);
      ctx.lineTo(0, 8);
      ctx.lineTo(-12, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#3ee0c5";
      ctx.fillRect(-3, 10, 2, 6);
      ctx.fillRect(1, 10, 2, 6);
      ctx.restore();
    }
    if (p.shield > 0) {
      ctx.strokeStyle = `rgba(62,224,197,${0.45 + 0.2 * p.shield})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

export type GameHandle = Game;
