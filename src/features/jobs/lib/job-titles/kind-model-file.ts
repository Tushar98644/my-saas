import { readFileSync } from "node:fs";
import { setKindModel } from "../store/settle";
import { kindModelFrom } from "./kind-model";

// Imported for its effect: the title model then speaks for titles nothing else reads.
setKindModel(
  kindModelFrom(
    readFileSync(new URL("../../../../data/job-titles/kind-model.br", import.meta.url)),
  ),
);
