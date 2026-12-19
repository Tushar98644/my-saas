import s from "../../my-jobs.module.css";
import type { BoardColumn } from "./board";

// Each stage's paint, the same on the board, the list, the phone's tabs and an application's own page.
const PAINT: Record<BoardColumn, string | undefined> = {
  to_apply: s.sky,
  applied: s.blue,
  interview: s.yellow,
  offer: s.pink,
  closed: s.plain,
};

export const stagePaint = (stage: BoardColumn): string => PAINT[stage] ?? "";
