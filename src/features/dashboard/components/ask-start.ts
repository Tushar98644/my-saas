import { SESSION_HINT_COOKIE } from "@/features/account/components/sign-in/session-hint";
import { DAY_KEY, NOTES_KEY, VISITOR_KEY } from "@/lib/analytics/keys";
import { SYNC_LEDGER_KEY } from "@/features/resume/lib/sync/ledger";

// POST /api/start, asked beside the page's scripts, so the answer is on its way before the page is the browser's
// (start.ts). It says which version of each resume is here already and what the analytics keep in this browser;
// ottoOpened is the page whose visit it counts (lib/analytics/client.ts).
// Without the hint cookie nobody is signed in here (session-hint.ts), so sign-in comes at once and no function runs.
const ask = (
  otherwise: string,
) => `{const get=k=>{try{return JSON.parse(localStorage.getItem(k))??undefined}catch{}};
if(/(^|; )${SESSION_HINT_COOKIE}=/.test(document.cookie)){
const ask={at:Date.now(),path:location.pathname,search:location.search,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,synced:get("${SYNC_LEDGER_KEY}")?.synced,day:get("${DAY_KEY}"),visitor:get("${VISITOR_KEY}"),notes:get("${NOTES_KEY}")};
if(ask.notes)localStorage.removeItem("${NOTES_KEY}");
window.ottoOpened=location.pathname;
window.ottoStart=fetch("/api/start",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(ask)}).then(r=>r.ok?r.json():null).catch(()=>null)
}else{${otherwise}}}`;
export const ASK_START = ask(
  `window.ottoStart=new Promise(()=>{});location.replace("/login?next="+encodeURIComponent(location.pathname+location.search)+location.hash)`,
);
// The studio is open to everybody: without an account it takes the answer everybody signed out gets, unasked.
export const askStartOr = (signedOut: object) =>
  ask(`window.lightSignedOut=${JSON.stringify(signedOut).replaceAll("<", "\\u003c")}`);
