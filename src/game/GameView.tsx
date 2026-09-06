import { useEffect, useRef, useState } from "react";
import { Game } from "./game";
import { AdBanner } from "./AdBanner";
import { GameOver, Hud, PauseMenu, Scores, TitleScreen } from "./overlays";
import { useHud } from "./store";

export function GameView() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [game, setGame] = useState<Game | null>(null);
  const phase = useHud((s) => s.phase);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const g = new Game(canvas);
    setGame(g);
    void g.start();
    return () => {
      g.destroy();
      setGame(null);
    };
  }, []);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bg text-fg">
      <div className="relative min-h-0 flex-1">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full touch-none select-none"
          style={{ touchAction: "none" }}
        />
        {phase === "playing" && <Hud game={game} />}
        {phase === "title" && <TitleScreen game={game} />}
        {phase === "paused" && <PauseMenu game={game} />}
        {phase === "over" && <GameOver game={game} />}
        {phase === "scores" && <Scores game={game} />}
      </div>
      <AdBanner />
    </div>
  );
}
