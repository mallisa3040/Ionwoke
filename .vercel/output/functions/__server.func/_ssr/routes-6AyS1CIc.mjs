import { i as __toESM } from "../_runtime.mjs";
import { L as require_react, v as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { c as Play, i as Trophy, l as Pause, n as VolumeX, o as Shield, r as Volume2, s as RotateCcw, t as Zap, u as Crosshair } from "../_libs/lucide-react.mjs";
import { t as create } from "../_libs/zustand.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-6AyS1CIc.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var GAME_KEYS = /* @__PURE__ */ new Set([
	"KeyW",
	"KeyA",
	"KeyS",
	"KeyD",
	"ArrowUp",
	"ArrowDown",
	"ArrowLeft",
	"ArrowRight",
	"Space",
	"Escape",
	"KeyP",
	"KeyM"
]);
function radial(x, y, dz = .18) {
	const m = Math.hypot(x, y);
	if (m < dz) return {
		x: 0,
		y: 0
	};
	const scale = (m - dz) / (1 - dz) / m;
	return {
		x: x * scale,
		y: y * scale
	};
}
var Input = class {
	keys = /* @__PURE__ */ new Set();
	injected = null;
	pointer = {
		x: 0,
		y: 0,
		down: false,
		id: -1
	};
	pauseQueued = false;
	canvas;
	view = {
		ox: 0,
		oy: 0,
		scale: 1
	};
	constructor(canvas) {
		this.canvas = canvas;
		this.onKey = this.onKey.bind(this);
		this.onUp = this.onUp.bind(this);
		this.onBlur = this.onBlur.bind(this);
		this.onPtr = this.onPtr.bind(this);
		window.addEventListener("keydown", this.onKey);
		window.addEventListener("keyup", this.onUp);
		window.addEventListener("blur", this.onBlur);
		document.addEventListener("visibilitychange", this.onBlur);
		canvas.addEventListener("pointerdown", this.onPtr);
		canvas.addEventListener("pointermove", this.onPtr);
		canvas.addEventListener("pointerup", this.onPtr);
		canvas.addEventListener("pointercancel", this.onPtr);
	}
	destroy() {
		window.removeEventListener("keydown", this.onKey);
		window.removeEventListener("keyup", this.onUp);
		window.removeEventListener("blur", this.onBlur);
		document.removeEventListener("visibilitychange", this.onBlur);
		this.canvas.removeEventListener("pointerdown", this.onPtr);
		this.canvas.removeEventListener("pointermove", this.onPtr);
		this.canvas.removeEventListener("pointerup", this.onPtr);
		this.canvas.removeEventListener("pointercancel", this.onPtr);
	}
	setKeys(codes) {
		this.injected = codes;
	}
	held() {
		if (this.injected) return new Set(this.injected);
		return this.keys;
	}
	onKey(e) {
		if (GAME_KEYS.has(e.code)) e.preventDefault();
		this.keys.add(e.code);
		if (e.code === "Escape" || e.code === "KeyP") this.pauseQueued = true;
	}
	onUp(e) {
		this.keys.delete(e.code);
	}
	onBlur() {
		this.keys.clear();
		this.pointer.down = false;
	}
	toWorld(clientX, clientY) {
		const r = this.canvas.getBoundingClientRect();
		const s = this.view.scale || 1;
		return {
			x: (clientX - r.left - this.view.ox) / s,
			y: (clientY - r.top - this.view.oy) / s
		};
	}
	onPtr(e) {
		if (e.target !== this.canvas) return;
		const w = this.toWorld(e.clientX, e.clientY);
		this.pointer.x = w.x;
		this.pointer.y = w.y;
		if (e.type === "pointerdown") {
			this.pointer.down = true;
			this.pointer.id = e.pointerId;
			this.canvas.setPointerCapture(e.pointerId);
		}
		if (e.type === "pointerup" || e.type === "pointercancel") {
			if (e.pointerId === this.pointer.id) this.pointer.down = false;
		}
	}
	actions() {
		const k = this.held();
		let mx = 0, my = 0;
		if (k.has("KeyA") || k.has("ArrowLeft")) mx -= 1;
		if (k.has("KeyD") || k.has("ArrowRight")) mx += 1;
		if (k.has("KeyW") || k.has("ArrowUp")) my -= 1;
		if (k.has("KeyS") || k.has("ArrowDown")) my += 1;
		const pads = typeof navigator !== "undefined" ? navigator.getGamepads?.() : null;
		if (pads) for (const p of pads) {
			if (!p || p.mapping !== "standard") continue;
			const st = radial(p.axes[0] ?? 0, p.axes[1] ?? 0);
			mx += st.x;
			my += st.y;
			if (p.buttons[9]?.pressed) this.pauseQueued = true;
		}
		const m = Math.hypot(mx, my);
		if (m > 1) {
			mx /= m;
			my /= m;
		}
		const pause = this.pauseQueued;
		this.pauseQueued = false;
		return {
			mx,
			my,
			pause
		};
	}
};
var Sfx = class {
	ctx = null;
	master = null;
	muted = false;
	voices = 0;
	unlock() {
		if (!this.ctx) {
			const AC = window.AudioContext || window.webkitAudioContext;
			this.ctx = new AC({ latencyHint: "interactive" });
			this.master = this.ctx.createGain();
			this.master.gain.value = this.muted ? 0 : .28;
			this.master.connect(this.ctx.destination);
		}
		if (this.ctx.state === "suspended") this.ctx.resume();
	}
	setMuted(m) {
		this.muted = m;
		if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : .28, this.ctx.currentTime, .03);
	}
	tone(freq, dur, type, gain, slide = 0) {
		if (!this.ctx || !this.master || this.muted || this.voices > 18) return;
		const t = this.ctx.currentTime;
		const osc = this.ctx.createOscillator();
		const g = this.ctx.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime(freq, t);
		if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
		g.gain.setValueAtTime(gain, t);
		g.gain.exponentialRampToValueAtTime(1e-4, t + dur);
		osc.connect(g);
		g.connect(this.master);
		this.voices++;
		osc.onended = () => {
			this.voices--;
			osc.disconnect();
			g.disconnect();
		};
		osc.start(t);
		osc.stop(t + dur + .02);
	}
	noise(dur, gain, hp = 800) {
		if (!this.ctx || !this.master || this.muted || this.voices > 18) return;
		const n = this.ctx.sampleRate * dur;
		const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
		const data = buf.getChannelData(0);
		for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
		const src = this.ctx.createBufferSource();
		src.buffer = buf;
		const filter = this.ctx.createBiquadFilter();
		filter.type = "highpass";
		filter.frequency.value = hp;
		const g = this.ctx.createGain();
		const t = this.ctx.currentTime;
		g.gain.setValueAtTime(gain, t);
		g.gain.exponentialRampToValueAtTime(1e-4, t + dur);
		src.connect(filter);
		filter.connect(g);
		g.connect(this.master);
		this.voices++;
		src.onended = () => {
			this.voices--;
			src.disconnect();
			filter.disconnect();
			g.disconnect();
		};
		src.start(t);
	}
	shoot() {
		const f = 620 + Math.random() * 80;
		this.tone(f, .09, "sawtooth", .07, -280);
	}
	hit() {
		this.tone(220 + Math.random() * 40, .08, "square", .06, -80);
		this.noise(.06, .08, 1200);
	}
	boom() {
		this.tone(90, .28, "sine", .12, -50);
		this.noise(.22, .16, 400);
	}
	pickup() {
		this.tone(520, .08, "triangle", .08, 80);
		this.tone(780, .12, "triangle", .06, 120);
	}
	hurt() {
		this.tone(140, .22, "sawtooth", .1, -90);
	}
	wave() {
		this.tone(440, .12, "triangle", .07, 220);
	}
};
function load(src) {
	return new Promise((resolve) => {
		const img = new Image();
		img.crossOrigin = "anonymous";
		img.onload = () => resolve(img);
		img.onerror = () => resolve(null);
		img.src = src;
	});
}
async function loadSprites() {
	const [player, scout, fighter, bomber, boltP, boltE, spread, shield, speed, muzzle, boom] = await Promise.all([
		load("/sprites/player.png"),
		load("/sprites/enemy-scout.png"),
		load("/sprites/enemy-fighter.png"),
		load("/sprites/enemy-bomber.png"),
		load("/sprites/bolt-player.png"),
		load("/sprites/bolt-enemy.png"),
		load("/sprites/pickup-spread.png"),
		load("/sprites/pickup-shield.png"),
		load("/sprites/pickup-speed.png"),
		load("/sprites/muzzle.png"),
		load("/sprites/explosion.png")
	]);
	return {
		player,
		scout,
		fighter,
		bomber,
		boltP,
		boltE,
		spread,
		shield,
		speed,
		muzzle,
		boom
	};
}
function blit(ctx, img, x, y, w, h, rot = 0, alpha = 1) {
	if (!img) return false;
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.translate(x, y);
	ctx.rotate(rot);
	ctx.drawImage(img, -w / 2, -h / 2, w, h);
	ctx.restore();
	return true;
}
function blitCell(ctx, img, cols, rows, i, x, y, w, h, rot = 0, alpha = 1) {
	if (!img) return false;
	const cw = img.width / cols;
	const ch = img.height / rows;
	const col = i % cols;
	const row = Math.floor(i / cols);
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.translate(x, y);
	ctx.rotate(rot);
	ctx.drawImage(img, col * cw, row * ch, cw, ch, -w / 2, -h / 2, w, h);
	ctx.restore();
	return true;
}
var KEY = "ion-wake-scores";
var VERSION = 1;
var MAX = 8;
function empty() {
	return [];
}
function loadScores() {
	try {
		const raw = localStorage.getItem(KEY);
		if (!raw) return empty();
		const parsed = JSON.parse(raw);
		const rows = Array.isArray(parsed) ? parsed : parsed.rows;
		if (!Array.isArray(rows)) return empty();
		return rows.filter((r) => r && typeof r.score === "number").slice(0, MAX).map((r) => ({
			name: String(r.name ?? "ACE").slice(0, 12),
			score: Math.max(0, Math.floor(r.score)),
			wave: Math.max(1, Math.floor(r.wave ?? 1)),
			at: typeof r.at === "number" ? r.at : Date.now()
		}));
	} catch {
		return empty();
	}
}
function saveScores(rows) {
	try {
		const blob = {
			version: VERSION,
			rows: rows.slice(0, MAX)
		};
		localStorage.setItem(KEY, JSON.stringify(blob));
		localStorage.setItem(KEY + ":bak", JSON.stringify(blob));
	} catch {}
}
function qualifies(score, rows) {
	if (score <= 0) return false;
	if (rows.length < MAX) return true;
	return score > rows[rows.length - 1].score;
}
function insertScore(rows, row) {
	return [...rows, row].sort((a, b) => b.score - a.score || b.at - a.at).slice(0, MAX);
}
var useHud = create(() => ({
	phase: "title",
	score: 0,
	lives: 3,
	wave: 1,
	combo: 1,
	spread: 1,
	shield: 0,
	speedT: 0,
	muted: false,
	shake: true,
	scores: [],
	banner: ""
}));
function hydrateScores() {
	useHud.setState({ scores: loadScores() });
}
var W = 420;
var H = 740;
var STEP = 1 / 60;
var MAX_DT = .1;
function pool(n, make) {
	return Array.from({ length: n }, make);
}
function grab(xs) {
	for (const x of xs) if (!x.alive) return x;
	return null;
}
function hit(ax, ay, ar, bx, by, br) {
	const dx = ax - bx, dy = ay - by;
	return dx * dx + dy * dy < (ar + br) * (ar + br);
}
var Game = class {
	canvas;
	ctx;
	input;
	sfx = new Sfx();
	sprites = null;
	running = false;
	raf = 0;
	acc = 0;
	last = 0;
	phase = "title";
	world = {
		ox: 0,
		oy: 0,
		scale: 1
	};
	player = {
		x: W / 2,
		y: 630,
		vx: 0,
		vy: 0,
		r: 15,
		inv: 0,
		fire: 0,
		spread: 1,
		shield: 0,
		speedT: 0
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
	spawnQ = [];
	spawnClock = 0;
	waveClearT = 0;
	pendingRow = null;
	scoresReturn = "title";
	bullets = pool(220, () => ({
		alive: false,
		x: 0,
		y: 0,
		vx: 0,
		vy: 0,
		r: 4,
		dmg: 1,
		from: "p",
		life: 1
	}));
	enemies = pool(48, () => ({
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
		pattern: "line"
	}));
	pickups = pool(12, () => ({
		alive: false,
		kind: "spread",
		x: 0,
		y: 0,
		vy: 70,
		r: 12,
		bob: 0
	}));
	parts = pool(220, () => ({
		alive: false,
		x: 0,
		y: 0,
		vx: 0,
		vy: 0,
		life: 0,
		max: 1,
		size: 2,
		color: "#3ee0c5"
	}));
	flashes = pool(24, () => ({
		alive: false,
		x: 0,
		y: 0,
		t: 0
	}));
	booms = pool(24, () => ({
		alive: false,
		x: 0,
		y: 0,
		t: 0,
		scale: 1
	}));
	floats = pool(24, () => ({
		alive: false,
		x: 0,
		y: 0,
		t: 0,
		text: "",
		color: "#3ee0c5"
	}));
	stars = this.makeStars();
	nebula = 0;
	ro = new ResizeObserver(() => this.layout());
	constructor(canvas) {
		this.canvas = canvas;
		this.ctx = canvas.getContext("2d");
		this.input = new Input(canvas);
		this.ro.observe(canvas);
		this.layout();
		window.__controlsTest = {
			getYaw: () => -this.player.x * .01,
			getSpeed: () => Math.hypot(this.player.vx, this.player.vy),
			getX: () => this.player.x,
			getY: () => this.player.y,
			setKeys: (codes) => this.input.setKeys(codes)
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
	submitName(name) {
		if (!this.pendingRow) {
			this.phase = "title";
			this.syncHud();
			return;
		}
		const row = {
			...this.pendingRow,
			name: (name || "ACE").slice(0, 12).toUpperCase()
		};
		const scores = insertScore(useHud.getState().scores, row);
		saveScores(scores);
		this.pendingRow = null;
		useHud.setState({
			scores,
			phase: "scores"
		});
		this.phase = "scores";
	}
	resetRun() {
		this.player = {
			x: W / 2,
			y: 630,
			vx: 0,
			vy: 0,
			r: 15,
			inv: 1.6,
			fire: 0,
			spread: 1,
			shield: 0,
			speedT: 0
		};
		this.lives = 3;
		this.score = 0;
		this.wave = 1;
		this.combo = 1;
		this.comboT = 0;
		this.trauma = 0;
		this.hitstop = 0;
		this.flashA = 0;
		for (const xs of [
			this.bullets,
			this.enemies,
			this.pickups,
			this.parts,
			this.flashes,
			this.booms,
			this.floats
		]) for (const x of xs) x.alive = false;
		this.queueWave(1);
	}
	queueWave(n) {
		this.wave = n;
		this.spawnQ = [];
		this.spawnClock = 0;
		this.waveClearT = .8;
		this.banner = `WAVE ${n}`;
		this.bannerT = 1.8;
		this.sfx.wave();
		let t = .4;
		const scouts = 4 + n;
		const fighters = Math.floor(n / 2);
		const bombers = n >= 4 ? 1 + Math.floor((n - 4) / 3) : 0;
		for (let i = 0; i < scouts; i++) {
			const x = 50 + i * 67 % 320;
			this.spawnQ.push({
				t,
				kind: "scout",
				x,
				pattern: i % 2 ? "sine" : "line"
			});
			t += Math.max(.18, .42 - n * .02);
		}
		for (let i = 0; i < fighters; i++) {
			const x = 70 + i * 93 % 280;
			this.spawnQ.push({
				t,
				kind: "fighter",
				x,
				pattern: "seek"
			});
			t += .55;
		}
		for (let i = 0; i < bombers; i++) {
			this.spawnQ.push({
				t,
				kind: "bomber",
				x: W / 2 + (i % 2 ? -80 : 80),
				pattern: "line"
			});
			t += .9;
		}
	}
	spawnEnemy(s) {
		const e = grab(this.enemies);
		if (!e) return;
		const spec = s.kind === "scout" ? {
			r: 13,
			hp: 1,
			value: 80,
			vy: 70 + this.wave * 6
		} : s.kind === "fighter" ? {
			r: 17,
			hp: 3,
			value: 160,
			vy: 48 + this.wave * 3
		} : {
			r: 24,
			hp: 8 + Math.floor(this.wave / 2),
			value: 420,
			vy: 32
		};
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
		e.fire = .6 + Math.random() * .8;
		e.value = spec.value;
		e.flash = 0;
		e.pattern = s.pattern;
	}
	layout() {
		const r = this.canvas.getBoundingClientRect();
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		const cssW = Math.max(1, r.width);
		const cssH = Math.max(1, r.height);
		this.canvas.width = Math.floor(cssW * dpr);
		this.canvas.height = Math.floor(cssH * dpr);
		const scale = Math.min(cssW / W, cssH / H);
		this.world = {
			scale,
			ox: (cssW - W * scale) / 2,
			oy: (cssH - H * scale) / 2
		};
		this.input.view = this.world;
	}
	makeStars() {
		const layer = (n, s) => Array.from({ length: n }, () => ({
			x: Math.random() * W,
			y: Math.random() * H,
			s,
			a: .25 + Math.random() * .7,
			z: .6 + Math.random() * 1.6
		}));
		return [
			layer(50, .7),
			layer(80, 1.3),
			layer(40, 2.2)
		];
	}
	loop(now) {
		if (!this.running) return;
		let dt = (now - this.last) / 1e3;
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
	updateIdle(dt) {
		this.nebula += dt;
		for (const layer of this.stars) for (const s of layer) s.y = (s.y + s.s * 18 * dt) % H;
		if (this.input.actions().pause && this.phase === "paused") this.resume();
	}
	update(dt) {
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
	drawJuice(dt) {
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
		for (const layer of this.stars) for (const s of layer) s.y = (s.y + s.s * 22 * dt) % H;
	}
	updatePlayer(dt, mx, my) {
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
			p.vx = (tx - p.x) / Math.max(dt, .001);
			p.vy = (ty - p.y) / Math.max(dt, .001);
		} else {
			p.vx += mx * accel * dt;
			p.vy += my * accel * dt;
			const drag = Math.exp(-4.2 * dt);
			p.vx *= drag;
			p.vy *= drag;
			const sp = Math.hypot(p.vx, p.vy);
			if (sp > max) {
				p.vx = p.vx / sp * max;
				p.vy = p.vy / sp * max;
			}
			p.x += p.vx * dt;
			p.y += p.vy * dt;
		}
		p.x = Math.max(22, Math.min(398, p.x));
		p.y = Math.max(50, Math.min(704, p.y));
		if (p.inv > 0) p.inv -= dt;
		if (p.speedT > 0) p.speedT -= dt;
		p.fire -= dt;
		if (p.fire <= 0) {
			this.firePlayer();
			p.fire = p.spread >= 4 ? .1 : .14;
		}
	}
	firePlayer() {
		const p = this.player;
		const n = p.spread;
		const spread = (n - 1) * .12;
		for (let i = 0; i < n; i++) {
			const a = n === 1 ? -Math.PI / 2 : -Math.PI / 2 - spread / 2 + spread * i / Math.max(1, n - 1);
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
			f.t = .08;
		}
		this.sfx.shoot();
	}
	updateSpawns(dt) {
		this.spawnClock += dt;
		this.spawnQ = this.spawnQ.filter((s) => {
			if (s.t <= this.spawnClock) {
				this.spawnEnemy(s);
				return false;
			}
			return true;
		});
		if (!this.enemies.some((e) => e.alive) && this.spawnQ.length === 0) {
			this.waveClearT -= dt;
			if (this.waveClearT <= 0) this.queueWave(this.wave + 1);
		}
	}
	updateEnemies(dt) {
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
				if (e.fire <= 0 && e.y > 20 && e.y < 660) {
					this.fireEnemy(e);
					e.fire = e.kind === "bomber" ? 1.1 : .85;
				}
			}
			if (e.y > 780) e.alive = false;
		}
	}
	fireEnemy(e) {
		const shots = e.kind === "bomber" ? 3 : 1;
		for (let i = 0; i < shots; i++) {
			const b = grab(this.bullets);
			if (!b) return;
			const a = Math.PI / 2 + (shots === 1 ? 0 : (i - 1) * .22);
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
	updateBullets(dt) {
		for (const b of this.bullets) {
			if (!b.alive) continue;
			b.x += b.vx * dt;
			b.y += b.vy * dt;
			b.life -= dt;
			if (b.life <= 0 || b.y < -20 || b.y > 760 || b.x < -20 || b.x > 440) b.alive = false;
		}
	}
	updatePickups(dt) {
		for (const u of this.pickups) {
			if (!u.alive) continue;
			u.y += u.vy * dt;
			u.bob += dt;
			if (u.y > 760) u.alive = false;
		}
	}
	collisions() {
		const p = this.player;
		for (const b of this.bullets) {
			if (!b.alive || b.from !== "p") continue;
			for (const e of this.enemies) {
				if (!e.alive) continue;
				if (!hit(b.x, b.y, b.r, e.x, e.y, e.r)) continue;
				b.alive = false;
				e.hp -= b.dmg;
				e.flash = .08;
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
			if (hit(e.x, e.y, e.r * .8, p.x, p.y, p.r)) this.hurt();
		}
		for (const u of this.pickups) {
			if (!u.alive) continue;
			if (hit(u.x, u.y, u.r, p.x, p.y, p.r + 4)) {
				u.alive = false;
				this.takePickup(u.kind);
			}
		}
	}
	killEnemy(e) {
		e.alive = false;
		this.combo = Math.min(8, this.combo + .25);
		this.comboT = 2.4;
		const pts = Math.round(e.value * this.combo);
		this.score += pts;
		this.float(e.x, e.y, `+${pts}`, "#3ee0c5");
		this.boom(e.x, e.y, e.kind === "bomber" ? 1.4 : 1);
		this.burst(e.x, e.y, 14, e.kind === "scout" ? "#ff5a6a" : "#f0c14a");
		this.trauma = Math.min(1, this.trauma + (e.kind === "bomber" ? .5 : .22));
		this.hitstop = e.kind === "bomber" ? .06 : .03;
		this.sfx.boom();
		if (Math.random() < .16 || e.kind === "bomber") this.drop(e.x, e.y);
	}
	drop(x, y) {
		const u = grab(this.pickups);
		if (!u) return;
		const kinds = [
			"spread",
			"shield",
			"speed"
		];
		u.alive = true;
		u.kind = kinds[Math.floor(Math.random() * 3)];
		u.x = x;
		u.y = y;
		u.vy = 70;
		u.bob = 0;
	}
	takePickup(kind) {
		const p = this.player;
		if (kind === "spread") p.spread = Math.min(5, p.spread + 1);
		if (kind === "shield") p.shield = Math.min(3, p.shield + 1);
		if (kind === "speed") p.speedT = 8;
		this.sfx.pickup();
		this.float(p.x, p.y - 20, kind.toUpperCase(), "#f0c14a");
	}
	hurt() {
		const p = this.player;
		if (p.inv > 0) return;
		if (p.shield > 0) {
			p.shield--;
			p.inv = 1.1;
			this.flashA = .35;
			this.trauma = Math.min(1, this.trauma + .3);
			this.sfx.hurt();
			return;
		}
		this.lives--;
		p.inv = 2;
		p.spread = Math.max(1, p.spread - 1);
		this.flashA = .55;
		this.trauma = .85;
		this.hitstop = .08;
		this.sfx.hurt();
		this.burst(p.x, p.y, 18, "#ff5a6a");
		if (this.lives <= 0) this.gameOver();
	}
	gameOver() {
		this.phase = "over";
		const row = {
			name: "ACE",
			score: this.score,
			wave: this.wave,
			at: Date.now()
		};
		this.pendingRow = qualifies(this.score, useHud.getState().scores) ? row : null;
		this.syncHud();
	}
	burst(x, y, n, color) {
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
			p.life = .3 + Math.random() * .35;
			p.max = p.life;
			p.size = 1.4 + Math.random() * 2.4;
			p.color = color;
		}
	}
	boom(x, y, scale) {
		const b = grab(this.booms);
		if (!b) return;
		b.alive = true;
		b.x = x;
		b.y = y;
		b.t = .35;
		b.scale = scale;
	}
	float(x, y, text, color) {
		const f = grab(this.floats);
		if (!f) return;
		f.alive = true;
		f.x = x;
		f.y = y;
		f.t = .8;
		f.text = text;
		f.color = color;
	}
	syncHud() {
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
			banner: this.bannerT > 0 ? this.banner : ""
		});
	}
	hudTick = 0;
	syncHudSoft() {
		this.hudTick++;
		if (this.hudTick % 4 === 0) this.syncHud();
	}
	draw() {
		const ctx = this.ctx;
		const { width, height } = this.canvas;
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		const cssW = width / dpr;
		const cssH = height / dpr;
		ctx.fillStyle = "#07090d";
		ctx.fillRect(0, 0, cssW, cssH);
		const { ox, oy, scale } = this.world;
		let sx = 0, sy = 0;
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
			ctx.fillStyle = `rgba(255,90,106,${this.flashA * .35})`;
			ctx.fillRect(ox, oy, W * scale, H * scale);
		}
	}
	drawStars(ctx) {
		const t = this.nebula;
		ctx.fillStyle = "rgba(62,224,197,0.05)";
		ctx.beginPath();
		ctx.ellipse(W * .3, t * 12 % 940 - 80, 90, 140, .4, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = "rgba(255,90,106,0.04)";
		ctx.beginPath();
		ctx.ellipse(W * .75, (t * 7 + 200) % 980 - 100, 70, 110, -.3, 0, Math.PI * 2);
		ctx.fill();
		for (const layer of this.stars) for (const s of layer) {
			ctx.fillStyle = `rgba(232,238,246,${s.a})`;
			ctx.fillRect(s.x, s.y, s.z, s.z);
		}
	}
	drawEntities(ctx) {
		const sp = this.sprites;
		for (const u of this.pickups) {
			if (!u.alive) continue;
			const bob = Math.sin(u.bob * 6) * 3;
			if (!blit(ctx, (u.kind === "spread" ? sp?.spread : u.kind === "shield" ? sp?.shield : sp?.speed) ?? null, u.x, u.y + bob, 28, 28)) {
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
			const alpha = e.flash > 0 ? .45 : 1;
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
			const frame = Math.min(3, Math.floor((.08 - f.t) / .02));
			blitCell(ctx, sp?.muzzle ?? null, 2, 2, frame, f.x, f.y, 28, 28);
		}
		for (const b of this.booms) {
			if (!b.alive) continue;
			const frame = Math.min(3, Math.floor((.35 - b.t) / .08));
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
			ctx.fillText(this.banner, W / 2, H * .28);
			ctx.globalAlpha = 1;
		}
	}
	drawPlayer(ctx) {
		const p = this.player;
		if (p.inv > 0 && Math.floor(p.inv * 12) % 2 === 0) return;
		const bank = Math.max(-.35, Math.min(.35, p.vx / 420));
		if (!blit(ctx, this.sprites?.player ?? null, p.x, p.y, 36, 42, bank)) {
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
			ctx.strokeStyle = `rgba(62,224,197,${.45 + .2 * p.shield})`;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.arc(p.x, p.y, p.r + 8, 0, Math.PI * 2);
			ctx.stroke();
		}
	}
};
/** AdMob / Play-store banner config.
*
* Play Store apps must use AdMob (not AdSense). This web build reserves a
* native-height strip so the canvas is never covered. Swap TEST ids for
* production units when packaging with TWA / Capacitor.
*
* Official Google test banner unit:
*   ca-app-pub-3940256099942544/6300978111
*
* Optional env (set at build time, VITE_ prefix):
*   VITE_ADSENSE_CLIENT  — web fallback publisher (AdSense)
*   VITE_ADSENSE_SLOT    — web fallback slot
*   VITE_ADMOB_BANNER_UNIT — native wrapper reads this from the DOM
*/
var ADMOB_TEST_BANNER_UNIT = "ca-app-pub-3940256099942544/6300978111";
function adSlot() {
	return ADMOB_TEST_BANNER_UNIT;
}
function AdBanner() {
	const slot = adSlot();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
		id: "ad-banner-slot",
		"data-ad-format": "banner",
		"data-admob-unit": slot,
		"data-admob-test-unit": ADMOB_TEST_BANNER_UNIT,
		className: "relative z-20 flex h-[var(--ad-banner-h)] shrink-0 items-center justify-center border-t border-border bg-ad pb-[env(safe-area-inset-bottom)]",
		"aria-label": "Advertisement",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TestCreative, { unit: slot })
	});
}
function TestCreative({ unit }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex h-[50px] w-full max-w-[728px] items-center gap-3 overflow-hidden bg-surface-2 px-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "shrink-0 rounded-sm bg-gold px-1.5 py-0.5 font-display text-[10px] font-bold tracking-wider text-bg",
				children: "AD"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate font-display text-xs font-semibold tracking-wide text-fg",
					children: "AdMob test banner"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-[10px] text-muted",
					children: unit
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "hidden shrink-0 text-[10px] text-muted sm:block",
				children: "Anchored · 50dp · canvas clear"
			})
		]
	});
}
function Panel({ children, className = "" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "w-[min(92vw,22rem)] max-h-[90dvh] overflow-y-auto rounded-xl border border-border bg-surface/95 p-5 shadow-[0_20px_60px_rgb(0_0_0_/_0.45)] backdrop-blur-md " + className,
		children
	});
}
function Btn({ children, onClick, primary, className = "" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		onClick,
		className: "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-4 font-display text-sm font-semibold tracking-wide transition " + (primary ? "bg-primary text-bg hover:brightness-110" : "bg-surface-2 text-fg hover:bg-border") + " " + className,
		children
	});
}
function TitleScreen({ game }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "game-vignette absolute inset-0 z-10 flex flex-col items-center justify-center px-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "reveal text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-[11px] font-semibold tracking-[0.35em] text-primary",
						children: "SECTOR 7 · ION LINE"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
						className: "font-display mt-2 text-5xl font-extrabold leading-none tracking-tight text-fg sm:text-6xl",
						children: ["ION", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block text-primary",
							children: "WAKE"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mx-auto mt-4 max-w-xs text-sm leading-relaxed text-muted",
						children: "Hold the ion line. Wave the swarm. Grab spread, shield, and speed before the bombers close."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "reveal reveal-delay mt-8 flex w-full max-w-xs flex-col gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
					primary: true,
					onClick: () => game?.engage(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "size-4" }), " Engage"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
					onClick: () => game?.openScores(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "size-4" }), " High scores"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "reveal reveal-delay mt-6 text-center text-[11px] tracking-wide text-muted",
				children: "WASD / arrows · tap-drag to fly · auto-fire · Esc pause"
			})
		]
	});
}
function PauseMenu({ game }) {
	const muted = useHud((s) => s.muted);
	const shake = useHud((s) => s.shake);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "absolute inset-0 z-10 flex items-center justify-center bg-bg/70 px-4 backdrop-blur-[2px]",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Panel, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-display text-center text-xs tracking-[0.3em] text-primary",
				children: "SYSTEMS HOLD"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-display mt-1 text-center text-2xl font-bold",
				children: "Paused"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 flex flex-col gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
						primary: true,
						onClick: () => game?.resume(),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "size-4" }), " Resume"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
							onClick: () => game?.toggleMute(),
							children: [muted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolumeX, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Volume2, { className: "size-4" }), muted ? "Muted" : "Sound"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn, {
							onClick: () => game?.toggleShake(),
							children: shake ? "Shake on" : "Shake off"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
						onClick: () => game?.openScores(),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "size-4" }), " High scores"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
						onClick: () => game?.restart(),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-4" }), " Restart"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn, {
						onClick: () => game?.quit(),
						children: "Quit to title"
					})
				]
			})
		] })
	});
}
function Scores({ game }) {
	const scores = useHud((s) => s.scores);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "absolute inset-0 z-10 flex items-center justify-center bg-bg/80 px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Panel, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-display text-center text-xs tracking-[0.3em] text-primary",
				children: "ION LEDGER"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-display mt-1 text-center text-2xl font-bold",
				children: "High scores"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
				className: "mt-4 space-y-1.5",
				children: [scores.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "py-6 text-center text-sm text-muted",
					children: "No wakes recorded yet."
				}), scores.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex items-baseline gap-3 border-b border-border/70 py-1.5 text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-5 font-display text-muted",
							children: i + 1
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "flex-1 font-display font-semibold",
							children: r.name
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-xs text-muted",
							children: ["W", r.wave]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-display text-primary",
							children: r.score.toLocaleString()
						})
					]
				}, r.at + r.name))]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn, {
					primary: true,
					onClick: () => game?.closeScores(),
					children: "Back"
				})
			})
		] })
	});
}
function GameOver({ game }) {
	const score = useHud((s) => s.score);
	const wave = useHud((s) => s.wave);
	const scores = useHud((s) => s.scores);
	const isHigh = scores.length < 8 || score > (scores[scores.length - 1]?.score ?? 0);
	const [name, setName] = (0, import_react.useState)("ACE");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "absolute inset-0 z-10 flex items-center justify-center bg-bg/80 px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Panel, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-display text-center text-xs tracking-[0.3em] text-danger",
				children: "SIGNAL LOST"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-display mt-1 text-center text-2xl font-bold",
				children: "Game over"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-center font-display text-3xl text-primary",
				children: score.toLocaleString()
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-center text-sm text-muted",
				children: ["Wave ", wave]
			}),
			isHigh && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "mt-4 block",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs uppercase tracking-wider text-muted",
					children: "Callsign"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: name,
					maxLength: 8,
					onChange: (e) => setName(e.target.value.toUpperCase()),
					className: "mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-display tracking-[0.2em] text-fg outline-none focus:border-primary"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 flex flex-col gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn, {
						primary: true,
						onClick: () => isHigh ? game?.submitName(name) : game?.restart(),
						children: isHigh ? "Save score" : "Fly again"
					}),
					isHigh && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
						onClick: () => game?.restart(),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-4" }), " Skip & restart"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn, {
						onClick: () => game?.quit(),
						children: "Title"
					})
				]
			})
		] })
	});
}
function Hud({ game }) {
	const lives = useHud((s) => s.lives);
	const score = useHud((s) => s.score);
	const wave = useHud((s) => s.wave);
	const combo = useHud((s) => s.combo);
	const spread = useHud((s) => s.spread);
	const shield = useHud((s) => s.shield);
	const speedT = useHud((s) => s.speedT);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-display text-lg font-bold leading-none text-fg",
				children: score.toLocaleString()
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-[11px] tracking-wide text-muted",
				children: [
					"WAVE ",
					wave,
					combo > 1.1 ? ` · ×${combo.toFixed(2)}` : ""
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-2 flex gap-1",
				children: Array.from({ length: 3 }, (_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "inline-block size-2 rounded-full " + (i < lives ? "bg-danger" : "bg-border") }, i))
			})
		] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-end gap-1",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "pointer-events-auto inline-flex size-11 items-center justify-center rounded-lg bg-surface/80 text-fg",
				onClick: () => game?.pause(),
				"aria-label": "Pause",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "size-4" })
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-1 flex gap-1",
				children: [
					spread > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crosshair, { className: "size-3" }),
						label: `×${spread}`
					}),
					shield > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "size-3" }),
						label: String(shield)
					}),
					speedT > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "size-3" }),
						label: `${Math.ceil(speedT)}s`
					})
				]
			})]
		})]
	});
}
function Chip({ icon, label }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "inline-flex items-center gap-1 rounded-md bg-surface/80 px-1.5 py-1 font-display text-[10px] text-primary",
		children: [icon, label]
	});
}
function GameView() {
	const canvasRef = (0, import_react.useRef)(null);
	const [game, setGame] = (0, import_react.useState)(null);
	const phase = useHud((s) => s.phase);
	(0, import_react.useEffect)(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const g = new Game(canvas);
		setGame(g);
		g.start();
		return () => {
			g.destroy();
			setGame(null);
		};
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex h-dvh flex-col overflow-hidden bg-bg text-fg",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative min-h-0 flex-1",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
					ref: canvasRef,
					className: "absolute inset-0 h-full w-full touch-none select-none",
					style: { touchAction: "none" }
				}),
				phase === "playing" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Hud, { game }),
				phase === "title" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TitleScreen, { game }),
				phase === "paused" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PauseMenu, { game }),
				phase === "over" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GameOver, { game }),
				phase === "scores" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scores, { game })
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdBanner, {})]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GameView, {});
}
//#endregion
export { Home as component };
