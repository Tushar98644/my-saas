import { SESSION_HINT_COOKIE } from "@/features/account/components/sign-in/session-hint";
import { DAY_KEY, NOTES_KEY, VISITOR_KEY } from "@/lib/analytics/keys";
import { ASKS_KEY, FACTS_KEY, MATCHES_KEY } from "@/lib/queries/keys";
import { SYNC_LEDGER_KEY } from "@/features/resume/lib/sync/ledger";

// How long a try's first line may take, and the pause before the only other one (SEED_WAIT_MS outlasts both).
const TRY_MS = 6_000;
const PAUSE_MS = 500;
// A Jobs list younger than this is shown as it is (lib/queries/options.ts JOB_MATCHES_STALE_MS).
const FRESH_MS = 5 * 60_000;

// POST /api/start, asked beside the page's scripts, so the answer is on its way before the page is the browser's
// (start.ts). It says which version of each resume is here already and what the analytics keep in this browser;
// ottoOpened is the page whose visit it counts (lib/analytics/client.ts); with ottoBack nothing was opened, only looked at
// again.
// `later` is what the page asks beside its lists: its last question for matches, unless their answer is still fresh here,
// and the jobs' facts. They come on a second line of the answer, which ottoLater waits for.
// A try that failed or took too long is made once more, before each list asks for itself. One that may have reached the
// server counts no second visit.
// Without the hint cookie nobody is signed in here (session-hint.ts), so sign-in comes at once and no function runs.
const ask = (
  otherwise: string,
) => `{const get=(k,tab)=>{try{return JSON.parse((tab?sessionStorage:localStorage).getItem(k))??undefined}catch{}};
if(/(^|; )${SESSION_HINT_COOKIE}=/.test(document.cookie)){
const shown=get("${MATCHES_KEY}"),mine=(get("${ASKS_KEY}")||{})[location.pathname.split("/").pop()],text=JSON.stringify;
const fresh=mine&&shown&&Date.now()-shown.at<${FRESH_MS}&&!shown.data?.locked&&text(shown.queryKey?.[2])===text(mine);
const ask={back:window.ottoBack,at:Date.now(),path:location.pathname,search:location.search,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,synced:get("${SYNC_LEDGER_KEY}")?.synced,day:get("${DAY_KEY}"),visitor:get("${VISITOR_KEY}"),notes:get("${NOTES_KEY}"),later:{jobs:fresh?false:mine||true,facts:!get("${FACTS_KEY}",1)}};
if(ask.notes)localStorage.removeItem("${NOTES_KEY}");
if(!ask.back)window.ottoOpened=location.pathname;
const lines=r=>{const read=r.body.getReader(),words=new TextDecoder;let had="";
return async()=>{for(let from=0;;){const end=had.indexOf("\\n",from);if(end>=0){const one=had.slice(0,end);had=had.slice(end+1);return JSON.parse(one)}
from=had.length;const{done,value}=await read.read();if(done){const one=had;had="";return one?JSON.parse(one):null}had+=words.decode(value,{stream:true})}}};
const go=(body,again)=>{const stop=new AbortController,late=setTimeout(()=>stop.abort(),${TRY_MS});return fetch("/api/start",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:text(body),signal:stop.signal}).then(r=>{
if(!r.ok){if(r.status<500)return null;throw 0}
const next=lines(r);return next().then(first=>{clearTimeout(late);window.ottoLater=next().catch(()=>null);return first})
}).catch(e=>again?new Promise(r=>setTimeout(r,${PAUSE_MS})).then(()=>go(e&&e.name!=="TypeError"?{...body,back:true,notes:undefined}:body)):null)};
window.ottoLater=undefined;window.ottoStart=go(ask,1)
}else{${otherwise}}}`;
export const ASK_START = ask(
  `window.ottoStart=new Promise(()=>{});location.replace("/login?next="+encodeURIComponent(location.pathname+location.search)+location.hash)`,
);
// The studio is open to everybody: without an account it takes the answer everybody signed out gets, unasked.
export const askStartOr = (signedOut: object) =>
  ask(`window.lightSignedOut=${JSON.stringify(signedOut).replaceAll("<", "\\u003c")}`);
