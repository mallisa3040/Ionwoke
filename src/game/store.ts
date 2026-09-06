import { create } from "zustand";
import { type ScoreRow, loadScores } from "./scores";

export type Phase = "title" | "playing" | "paused" | "over" | "scores";

export type HudState = {
  phase: Phase;
  score: number;
  lives: number;
  wave: number;
  combo: number;
  spread: number;
  shield: number;
  speedT: number;
  muted: boolean;
  shake: boolean;
  scores: ScoreRow[];
  banner: string;
};

export const useHud = create<HudState>(() => ({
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
  banner: "",
}));

export function hydrateScores() {
  useHud.setState({ scores: loadScores() });
}
