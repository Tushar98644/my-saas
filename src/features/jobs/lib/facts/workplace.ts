import { postSays } from "./workplace-post";

// Null is "nobody says": the board keeps those jobs with the on-site ones, never calls them so.
export type Workplace = "remote" | "hybrid" | "onsite";

const oneOf = (...words: RegExp[]) => new RegExp(words.map((word) => word.source).join("|"));

const NOT_WORKPLACE = new RegExp(
  oneOf(
    /\bremote(?:ly)?[- ](?:sensing|pilot(?:ed|s)?|operat(?:ed|ors?|ions? (?:cent(?:er|re)|control)s?)|control(?:led)?|vehicles?|systems? engineer|access|monitoring|patient monitoring|maintenance|sites?|areas?|towers?|weapons?|communit(?:y|ies)|assistance|support(?= ?(?:$|[-–|,()/]))|(?:field )?(?:support|services?) (?:engineer|technician|delivery)|projects?(?= ?(?:$|[-–|,(])))\b|\brural (?:and|&) remote\b/,
    /\bhome[- ]based (?:\w+ )?(?:care|services?|visitors?|treatment|health ?care|therap\w+|hospice|rehab\w*)\b|\bcenter (?:and|&) home[- ]based\b/,
    /\bhybrid[- ](?:(?:and |& )?(?:multi-?)?cloud|vehicles?|(?:& )?electric|apps?|applications?|mobile|it\b|infra|integration|systems?|power|energy|cars?|work(?:force)? management|bonding|seeds?|wheat|corn|rice|quantum|implicit|data ?cent|networks?|deployments?|enterprise|platforms?|administrator|developer|events?|threat|manufacturing|operating|tele\b|rn\b(?! \w)|(?:certified )?medical assistant|(?:ccu|icu|pcu|cath)\b|riders?\b|learning|courses?\b|classroom|or\b(?! (?:remote|on|in|office|home)\b)|op\b|unit|casual|boxing|floor|shift|sales manager|breast|body)/,
    /\b(?:controle?|sensoriamento|assistenza|supporto|acceso|soporte|monitoreo) remot[oa]\b/,
    /リモート(?:センシング|デスクトップ|アクセス|コントロール|制御|監視|保守|メンテ|サポート|診療|営業|セールス|ディテール)/,
    /ハイブリッド(?:クラウド|車|カー|・マルチ|it|型|アルミ|材)/,
  ),
  "g",
);

const FROM_HOME =
  "(?:home ?-?office|mobiles? arbeit(?:en)?|remote|t[ée]l[ée]travail|teletrabajo|teletrabalho|distans)";
const HYBRID = oneOf(
  /\bhybrid\b|\bh[íi]brid[oa]s?\b|\bhybryd(?:a|ow\w+)(?!\w)|хибридно|гибридн/,
  /(?:^|[|(,;·•–-] ?)hybride?s?(?= ?(?:$|[|),;·•–-]))|\bhybrides? (?:arbeit|werk|homeoffice)/,
  /\b(?:part(?:ial)?ly|semi|teilweise|deels|delvis)[- ](?:remote|home ?office|thuis|på distans)/,
  new RegExp(`(?<!\\d)[1-9]\\d ?% ${FROM_HOME}`),
  new RegExp(`(?<!\\d)[1-4] (?:days?|tage?|jours?|d[íi]as|dagen|dagar) (?:de |en )?${FROM_HOME}`),
  /home ?-?office[- ]?(?:möglich|option|anteil|tage)|distans(?:möjlighet|arbete)|thuiswerken mogelijk/,
  /t[ée]l[ée]travail (?:partiel|hybride|possible|occasionnel)/,
  // Japanese titles say "remote" for some days a week and "full remote" for all of them (WHOLLY).
  /ハイブリッド|(?:リモート|テレワーク|在宅(?:勤務|ワーク|メイン|可|ok|[・/&＆+＋×](?:フル)?(?:フレックス|リモート|出社)))(?!.{0,4}(?:不可|なし|無))/,
  /재택 ?병행|하이브리드|部分[远遠]端|混合[办辦]公/,
);
const WHOLLY =
  /(?:フル|完全)(?:リモート|テレワーク|在宅)(?!.{0,4}(?:不可|なし))|t[ée]l[ée]travail complet|\b100 ?% (?:home ?-?office|remot[eo]|teletrabajo|teletrabalho|t[ée]l[ée]travail|zdaln)/;
const REMOTE = oneOf(
  WHOLLY,
  /\bremote(?:ly)?\b|\bwork(?:ing)?[ -](?:from|at)[ -]home\b|\bwork[ -]from[ -]anywhere\b|\bwfh\b|\bhome[- ]?based\b/,
  /\btelecommut(?:e|ing)\b|\btelework\b|\bt[ée]l[ée]travail|\bremot[oa]\b|\bteletraba(?:jo|lho)\b/,
  /\bim home ?-?office\b|på distans|\bzdalnie\b|\bprac[aęy] zdaln|\bthuiswerk(?:en)?\b|etätyö/,
  /재택 ?근무|원격 ?근무|[远遠]程[办辦]公|[远遠]端工作|居家[办辦]公|удал[её]нно|дистанц[иі]йно|дистанционно/,
);
const ONSITE =
  /\bon[- ]?site\b|\bin[- ](?:office|person)\b|\bvor ort\b|\bsur site\b|\bpresencial\b/;
const NOT_REMOTE =
  /\b(?:not|no|non|sans|pas de|kein|sin|sem)[- ](?:remot[eoa]|t[ée]l[ée]travail|telework|teletrabajo|teletrabalho|home ?office)\b|\bnonremote\b/g;
const ONSITE_OWN =
  /[-–,|(/[] ?(?:\d+ ?% )?(?:on[- ]?site|in[- ](?:office|person))(?= ?(?:$|[-–,|)/\]:]|in\b|at\b))/;
// Only in a place: titles have a "Virtual Assistant", and "Home Office" is often a head office.
const REMOTE_PLACE =
  /\b(?:anywhere|distributed)\b|(?:^|[|·;] ?)virtual\b(?! (?:office|prep|academy|school)|, virginia)|^(?:100 ?% )?home-?office(?:,? ?\(?(?:de|deutschland|germany|bundesweit)\)?)?$/;

// A driver's or a wind technician's "Remote" is a region without a depot.
const HANDS =
  /\b(?:(?:truck|cdl|delivery|bus|van|shuttle|forklift|taxi|route|hybrid)(?: [\w-]+)? drivers?|drivers?$|(?:field|wind|turbine|hvac|service|maintenance|installation|solar|elevator|diesel|refrigeration|equipment|repair)(?: \w+)? tech(?:nician)?s?|(?:field service|gas) engineers?|foreman|(?:(?<!document )controls?|mobile support) technician|electrical supervisor|(?:asset|land|gas) surveyors?|mechanic|electricians?|welders?|plumbers?|installers?|carpenters?|roofers?|machinists?|janitors?|housekeepers?|cleaners?|merchandisers?|crew (?:chief|lead(?:er)?|member)s?|warehouse (?:worker|associate|operative)|service ?techniker|\w*monteure?|\w*elektriker|mechatroniker|anlagenmechaniker|kraftfahrer|technicien(?:ne|\(ne\))? (?:de|sav|service|itin[ée]rant)|chauffeurs?|t[ée]cnico de (?:campo|servicio|mantenimiento)|servisní technik|inżynier(?:\/inżynierka)? serwisu|serwisant|kierowca)\b/;
const DESK =
  /\b(?:recruit\w*|dispatch\w*|manager|supervisor|coordinator|sales|support|\w*desk|train(?:er|ing)|instructor|teacher|tutor|estimator|planner|schedul\w*|designer|analyst|writer|specialist|consultant|advis[eo]r|software|virtual|telehealth|claims|adjuster|inspector|expert|ai)\b/;

const lower = (text: string | undefined) =>
  (text || "")
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(NOT_WORKPLACE, " ")
    .replace(NOT_REMOTE, "onsite");

function nameSays(name: string, place: boolean): Workplace | null {
  if (HYBRID.test(name) && (!WHOLLY.test(name) || /hybrid|ハイブリッド/.test(name)))
    return "hybrid";
  const remote = REMOTE.test(name) || (place && REMOTE_PLACE.test(name));
  if (ONSITE.test(name)) return remote ? null : "onsite";
  return remote ? "remote" : null;
}

export function workplaceLabel(field: string | null | undefined): string | null {
  const text = (field ?? "").toLowerCase().replaceAll("_", " ");
  if (/hybrid|partial/.test(text)) return "Hybrid";
  const onsite =
    /on[- ]?site|\bin[- ]?(?:office|person)|office[- ]based|from (?:the )?office|på plats/.test(
      text,
    );
  const remote =
    /remote|distans|telework|telecommut|from home|^fully$/.test(text) &&
    !/\b(?:no|not|non)\b|nonremote/.test(text);
  return onsite === remote ? null : onsite ? "Onsite" : "Remote";
}

type Names = { title: string; location: string };
const handsOn = (title: string) => HANDS.test(title) && !DESK.test(title);

export function namesSay(job: Names): Workplace | null {
  const title = lower(job.title);
  const place = nameSays(lower(job.location), true);
  if (handsOn(title)) return ONSITE_OWN.test(title) ? "onsite" : place === "remote" ? null : place;
  const own = nameSays(title, false);
  if (own === "onsite" && place === "remote") return ONSITE_OWN.test(title) ? "onsite" : null;
  const said = [own, place];
  return (["hybrid", "remote", "onsite"] as const).find((at) => said.includes(at)) ?? null;
}

// The post isn't kept, so a stored mark is judged again by the title and the place alone.
export function remoteNow(job: Names, stored: boolean): boolean {
  const said = namesSay(job);
  if (said) return said === "remote" && (stored || !/^Onsite · /.test(job.location));
  return stored && !handsOn(lower(job.title));
}

// O*NET's groups for work done where the thing is: a ward, a kitchen, a shop, a building site.
const HANDS_GROUPS = /^(?:29|3[1357]|39|4[579]|5[13])/;

export function workplaceOf(
  job: Names & { remote: boolean; text: string; occupation: string | null },
): Workplace | null {
  const named = namesSay(job);
  const title = lower(job.title);
  if (named === "hybrid" || handsOn(title) || nameSays(title, false) === "onsite") return named;
  const hands = HANDS_GROUPS.test(job.occupation ?? "");
  const board = named ?? (job.remote ? "remote" : null);
  return postSays(job.text, { board, hands })?.[0] ?? board;
}
