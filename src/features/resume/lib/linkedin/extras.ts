import { clip, oneLine } from "@/lib/ai/text";
import {
  EXTRA_KIND_LABELS,
  LIMITS,
  newId,
  type ExtraItem,
  type ExtraSection,
} from "@/features/resume/lib/schema";

export function extraItem(
  title: string,
  subtitle: string,
  date: string,
  detail: string,
): ExtraItem {
  return {
    id: newId(),
    title: clip(oneLine(title), LIMITS.text),
    subtitle: clip(oneLine(subtitle), LIMITS.text),
    date: clip(oneLine(date), LIMITS.date),
    detail: clip(oneLine(detail), LIMITS.extraDetail),
    bullets: [],
  };
}

export function extraSection(kind: ExtraSection["kind"], items: ExtraItem[]): ExtraSection | null {
  return items.length ? { id: newId(), kind, title: EXTRA_KIND_LABELS[kind], items } : null;
}
