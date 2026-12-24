import {
  IN_LABOUR_FORM_ID,
  IN_LABOUR_KINDS,
  inLabourResult,
} from "@/features/salaries/lib/in-labour";
import { parseCtc } from "@/features/salaries/lib/in-tax";
import { runForm } from "./answer";

for (const kind of IN_LABOUR_KINDS) {
  const form = document.querySelector<HTMLFormElement>(`form#${IN_LABOUR_FORM_ID[kind]}`);
  if (form)
    runForm(
      form,
      (fields) => inLabourResult(kind, fields as Record<string, string>),
      kind === "hike" ? parseCtc : undefined,
    );
}
