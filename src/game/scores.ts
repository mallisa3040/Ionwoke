export type ScoreRow = { name: string; score: number; wave: number; at: number };

const KEY = "ion-wake-scores";
const VERSION = 1;
const MAX = 8;

type Blob = { version: number; rows: ScoreRow[] };

function empty(): ScoreRow[] {
  return [];
}

export function loadScores(): ScoreRow[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw) as Blob | ScoreRow[];
    const rows = Array.isArray(parsed) ? parsed : parsed.rows;
    if (!Array.isArray(rows)) return empty();
    return rows
      .filter((r) => r && typeof r.score === "number")
      .slice(0, MAX)
      .map((r) => ({
        name: String(r.name ?? "ACE").slice(0, 12),
        score: Math.max(0, Math.floor(r.score)),
        wave: Math.max(1, Math.floor(r.wave ?? 1)),
        at: typeof r.at === "number" ? r.at : Date.now(),
      }));
  } catch {
    return empty();
  }
}

export function saveScores(rows: ScoreRow[]) {
  try {
    const blob: Blob = { version: VERSION, rows: rows.slice(0, MAX) };
    localStorage.setItem(KEY, JSON.stringify(blob));
    localStorage.setItem(KEY + ":bak", JSON.stringify(blob));
  } catch {
    /* private mode / quota */
  }
}

export function qualifies(score: number, rows: ScoreRow[]): boolean {
  if (score <= 0) return false;
  if (rows.length < MAX) return true;
  return score > rows[rows.length - 1]!.score;
}

export function insertScore(rows: ScoreRow[], row: ScoreRow): ScoreRow[] {
  return [...rows, row].sort((a, b) => b.score - a.score || b.at - a.at).slice(0, MAX);
}
