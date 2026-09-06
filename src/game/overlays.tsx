import { useState } from "react";
import {
  Pause,
  Play,
  RotateCcw,
  Shield,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
  Crosshair,
} from "lucide-react";
import { useHud } from "./store";
import type { Game } from "./game";

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={
        "w-[min(92vw,22rem)] max-h-[90dvh] overflow-y-auto rounded-xl border border-border bg-surface/95 p-5 shadow-[0_20px_60px_rgb(0_0_0_/_0.45)] backdrop-blur-md " +
        className
      }
    >
      {children}
    </div>
  );
}

function Btn({
  children,
  onClick,
  primary,
  className = "",
}: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-4 font-display text-sm font-semibold tracking-wide transition " +
        (primary
          ? "bg-primary text-bg hover:brightness-110"
          : "bg-surface-2 text-fg hover:bg-border") +
        " " +
        className
      }
    >
      {children}
    </button>
  );
}

export function TitleScreen({ game }: { game: Game | null }) {
  return (
    <div className="game-vignette absolute inset-0 z-10 flex flex-col items-center justify-center px-4">
      <div className="reveal text-center">
        <p className="font-display text-[11px] font-semibold tracking-[0.35em] text-primary">SECTOR 7 · ION LINE</p>
        <h1 className="font-display mt-2 text-5xl font-extrabold leading-none tracking-tight text-fg sm:text-6xl">
          ION
          <span className="block text-primary">WAKE</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xs text-sm leading-relaxed text-muted">
          Hold the ion line. Wave the swarm. Grab spread, shield, and speed before the bombers close.
        </p>
      </div>
      <div className="reveal reveal-delay mt-8 flex w-full max-w-xs flex-col gap-2">
        <Btn primary onClick={() => game?.engage()}>
          <Play className="size-4" /> Engage
        </Btn>
        <Btn onClick={() => game?.openScores()}>
          <Trophy className="size-4" /> High scores
        </Btn>
      </div>
      <p className="reveal reveal-delay mt-6 text-center text-[11px] tracking-wide text-muted">
        WASD / arrows · tap-drag to fly · auto-fire · Esc pause
      </p>
    </div>
  );
}

export function PauseMenu({ game }: { game: Game | null }) {
  const muted = useHud((s) => s.muted);
  const shake = useHud((s) => s.shake);
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-bg/70 px-4 backdrop-blur-[2px]">
      <Panel>
        <p className="font-display text-center text-xs tracking-[0.3em] text-primary">SYSTEMS HOLD</p>
        <h2 className="font-display mt-1 text-center text-2xl font-bold">Paused</h2>
        <div className="mt-5 flex flex-col gap-2">
          <Btn primary onClick={() => game?.resume()}>
            <Play className="size-4" /> Resume
          </Btn>
          <div className="grid grid-cols-2 gap-2">
            <Btn onClick={() => game?.toggleMute()}>
              {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
              {muted ? "Muted" : "Sound"}
            </Btn>
            <Btn onClick={() => game?.toggleShake()}>{shake ? "Shake on" : "Shake off"}</Btn>
          </div>
          <Btn onClick={() => game?.openScores()}>
            <Trophy className="size-4" /> High scores
          </Btn>
          <Btn onClick={() => game?.restart()}>
            <RotateCcw className="size-4" /> Restart
          </Btn>
          <Btn onClick={() => game?.quit()}>Quit to title</Btn>
        </div>
      </Panel>
    </div>
  );
}

export function Scores({ game }: { game: Game | null }) {
  const scores = useHud((s) => s.scores);
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-bg/80 px-4">
      <Panel>
        <p className="font-display text-center text-xs tracking-[0.3em] text-primary">ION LEDGER</p>
        <h2 className="font-display mt-1 text-center text-2xl font-bold">High scores</h2>
        <ol className="mt-4 space-y-1.5">
          {scores.length === 0 && <p className="py-6 text-center text-sm text-muted">No wakes recorded yet.</p>}
          {scores.map((r, i) => (
            <li key={r.at + r.name} className="flex items-baseline gap-3 border-b border-border/70 py-1.5 text-sm">
              <span className="w-5 font-display text-muted">{i + 1}</span>
              <span className="flex-1 font-display font-semibold">{r.name}</span>
              <span className="text-xs text-muted">W{r.wave}</span>
              <span className="font-display text-primary">{r.score.toLocaleString()}</span>
            </li>
          ))}
        </ol>
        <div className="mt-5">
          <Btn primary onClick={() => game?.closeScores()}>
            Back
          </Btn>
        </div>
      </Panel>
    </div>
  );
}

export function GameOver({ game }: { game: Game | null }) {
  const score = useHud((s) => s.score);
  const wave = useHud((s) => s.wave);
  const scores = useHud((s) => s.scores);
  const isHigh = scores.length < 8 || score > (scores[scores.length - 1]?.score ?? 0);
  const [name, setName] = useState("ACE");
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-bg/80 px-4">
      <Panel>
        <p className="font-display text-center text-xs tracking-[0.3em] text-danger">SIGNAL LOST</p>
        <h2 className="font-display mt-1 text-center text-2xl font-bold">Game over</h2>
        <p className="mt-3 text-center font-display text-3xl text-primary">{score.toLocaleString()}</p>
        <p className="text-center text-sm text-muted">Wave {wave}</p>
        {isHigh && (
          <label className="mt-4 block">
            <span className="text-xs uppercase tracking-wider text-muted">Callsign</span>
            <input
              value={name}
              maxLength={8}
              onChange={(e) => setName(e.target.value.toUpperCase())}
              className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-display tracking-[0.2em] text-fg outline-none focus:border-primary"
            />
          </label>
        )}
        <div className="mt-5 flex flex-col gap-2">
          <Btn primary onClick={() => (isHigh ? game?.submitName(name) : game?.restart())}>
            {isHigh ? "Save score" : "Fly again"}
          </Btn>
          {isHigh && (
            <Btn onClick={() => game?.restart()}>
              <RotateCcw className="size-4" /> Skip & restart
            </Btn>
          )}
          <Btn onClick={() => game?.quit()}>Title</Btn>
        </div>
      </Panel>
    </div>
  );
}

export function Hud({ game }: { game: Game | null }) {
  const lives = useHud((s) => s.lives);
  const score = useHud((s) => s.score);
  const wave = useHud((s) => s.wave);
  const combo = useHud((s) => s.combo);
  const spread = useHud((s) => s.spread);
  const shield = useHud((s) => s.shield);
  const speedT = useHud((s) => s.speedT);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3">
      <div>
        <p className="font-display text-lg font-bold leading-none text-fg">{score.toLocaleString()}</p>
        <p className="mt-1 text-[11px] tracking-wide text-muted">
          WAVE {wave}
          {combo > 1.1 ? ` · ×${combo.toFixed(2)}` : ""}
        </p>
        <div className="mt-2 flex gap-1">
          {Array.from({ length: 3 }, (_, i) => (
            <span
              key={i}
              className={"inline-block size-2 rounded-full " + (i < lives ? "bg-danger" : "bg-border")}
            />
          ))}
        </div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <button
          type="button"
          className="pointer-events-auto inline-flex size-11 items-center justify-center rounded-lg bg-surface/80 text-fg"
          onClick={() => game?.pause()}
          aria-label="Pause"
        >
          <Pause className="size-4" />
        </button>
        <div className="mt-1 flex gap-1">
          {spread > 1 && (
            <Chip icon={<Crosshair className="size-3" />} label={`×${spread}`} />
          )}
          {shield > 0 && <Chip icon={<Shield className="size-3" />} label={String(shield)} />}
          {speedT > 0 && <Chip icon={<Zap className="size-3" />} label={`${Math.ceil(speedT)}s`} />}
        </div>
      </div>
    </div>
  );
}

function Chip({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-surface/80 px-1.5 py-1 font-display text-[10px] text-primary">
      {icon}
      {label}
    </span>
  );
}
