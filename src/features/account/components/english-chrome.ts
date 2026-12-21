import type { APP_CHROME_NAMESPACES } from "@/i18n/app-namespaces";
import type { Messages } from "@/i18n/messages";
import app from "@/data/texts/en/app.json";
import otto from "@/data/texts/en/otto.json";
import signIn from "@/data/texts/en/sign-in.json";
import ui from "@/data/texts/en/ui.json";
import upgrade from "@/data/texts/en/upgrade.json";

// The account dialogs' words in English for pages without a provider; ./lazy-dialogs loads them with the dialog.
export const ENGLISH_CHROME: Pick<Messages, (typeof APP_CHROME_NAMESPACES)[number]> = {
  app,
  otto,
  signIn,
  ui,
  upgrade,
};
