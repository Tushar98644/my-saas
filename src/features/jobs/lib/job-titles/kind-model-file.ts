import { readFileSync } from "node:fs";
import { setKindModel } from "../store/settle";
import { kindModelFrom } from "./kind-model";

// For the scripts that settle jobs: imported, the title model speaks for titles nothing else reads (settle.ts).
setKindModel(
  kindModelFrom(
    readFileSync(new URL("../../../../data/job-titles/kind-model.br", import.meta.url)),
  ),
);
