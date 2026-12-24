import { ALL_SITES } from "./all-sites";
import { chrome } from "./chrome";
import { t, type MessageKey } from "./i18n";

// chrome.permissions.request needs a press inside the extension, so this window has one button.

const asked = Number(new URLSearchParams(location.search).get("tab"));
const tab = Number.isInteger(asked) && asked > 0 ? asked : null;

function text(id: string, key: MessageKey) {
  const node = document.getElementById(id);
  if (node) node.textContent = t(key);
}

const button = document.getElementById("allow") as HTMLButtonElement;
const status = document.getElementById("status") as HTMLParagraphElement;

function done() {
  button.hidden = true;
  status.textContent = t("allSitesDone");
  void chrome.runtime.sendMessage({ type: "all-sites-ready", tab });
  window.setTimeout(() => window.close(), 2_500);
}

document.documentElement.lang = t("lang");
document.title = t("allSitesTitle");
text("title", "allSitesTitle");
text("body", "allSitesBody");
text("ask", "allSitesAsk");
text("allow", "allSitesButton");

button.addEventListener("click", () => {
  button.disabled = true;
  chrome.permissions.request({ origins: ALL_SITES }).then(
    (granted) => {
      if (granted) return done();
      button.disabled = false;
      status.textContent = t("allSitesDenied");
    },
    () => {
      button.disabled = false;
      status.textContent = t("allSitesDenied");
    },
  );
});

void chrome.permissions.contains({ origins: ALL_SITES }).then((granted) => {
  if (granted) done();
});
