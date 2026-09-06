const GAME_KEYS = new Set([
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
  "KeyM",
]);

function radial(x: number, y: number, dz = 0.18) {
  const m = Math.hypot(x, y);
  if (m < dz) return { x: 0, y: 0 };
  const scale = (m - dz) / (1 - dz) / m;
  return { x: x * scale, y: y * scale };
}

export class Input {
  keys = new Set<string>();
  injected: string[] | null = null;
  pointer = { x: 0, y: 0, down: false, id: -1 };
  pauseQueued = false;
  canvas: HTMLCanvasElement;
  view = { ox: 0, oy: 0, scale: 1 };

  constructor(canvas: HTMLCanvasElement) {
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

  setKeys(codes: string[]) {
    this.injected = codes;
  }

  private held(): Set<string> {
    if (this.injected) return new Set(this.injected);
    return this.keys;
  }

  private onKey(e: KeyboardEvent) {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    this.keys.add(e.code);
    if (e.code === "Escape" || e.code === "KeyP") this.pauseQueued = true;
  }
  private onUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }
  private onBlur() {
    this.keys.clear();
    this.pointer.down = false;
  }

  private toWorld(clientX: number, clientY: number) {
    const r = this.canvas.getBoundingClientRect();
    const s = this.view.scale || 1;
    return {
      x: (clientX - r.left - this.view.ox) / s,
      y: (clientY - r.top - this.view.oy) / s,
    };
  }

  private onPtr(e: PointerEvent) {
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
    let mx = 0,
      my = 0;
    if (k.has("KeyA") || k.has("ArrowLeft")) mx -= 1;
    if (k.has("KeyD") || k.has("ArrowRight")) mx += 1;
    if (k.has("KeyW") || k.has("ArrowUp")) my -= 1;
    if (k.has("KeyS") || k.has("ArrowDown")) my += 1;

    const pads = typeof navigator !== "undefined" ? navigator.getGamepads?.() : null;
    if (pads) {
      for (const p of pads) {
        if (!p || p.mapping !== "standard") continue;
        const st = radial(p.axes[0] ?? 0, p.axes[1] ?? 0);
        mx += st.x;
        my += st.y;
        if (p.buttons[9]?.pressed) this.pauseQueued = true;
      }
    }

    const m = Math.hypot(mx, my);
    if (m > 1) {
      mx /= m;
      my /= m;
    }
    const pause = this.pauseQueued;
    this.pauseQueued = false;
    return { mx, my, pause };
  }
}
