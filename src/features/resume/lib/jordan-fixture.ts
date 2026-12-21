import JORDAN from "@/data/resume/jordan.json";
import { emptyResume, type Resume } from "./schema";

export function jordanV2Resume(): Resume {
  return { ...emptyResume(Date.UTC(2026, 10, 8)), ...(structuredClone(JORDAN) as Partial<Resume>) };
}
