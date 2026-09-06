export type Sprites = {
  player: HTMLImageElement | null;
  scout: HTMLImageElement | null;
  fighter: HTMLImageElement | null;
  bomber: HTMLImageElement | null;
  boltP: HTMLImageElement | null;
  boltE: HTMLImageElement | null;
  spread: HTMLImageElement | null;
  shield: HTMLImageElement | null;
  speed: HTMLImageElement | null;
  muzzle: HTMLImageElement | null;
  boom: HTMLImageElement | null;
};

function load(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function loadSprites(): Promise<Sprites> {
  const [player, scout, fighter, bomber, boltP, boltE, spread, shield, speed, muzzle, boom] =
    await Promise.all([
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
      load("/sprites/explosion.png"),
    ]);
  return { player, scout, fighter, bomber, boltP, boltE, spread, shield, speed, muzzle, boom };
}

export function blit(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  rot = 0,
  alpha = 1,
) {
  if (!img) return false;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
  return true;
}

export function blitCell(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  cols: number,
  rows: number,
  i: number,
  x: number,
  y: number,
  w: number,
  h: number,
  rot = 0,
  alpha = 1,
) {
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
