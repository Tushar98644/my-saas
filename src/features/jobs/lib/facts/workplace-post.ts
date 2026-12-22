import type { Workplace } from "./workplace";

// What a post's own text says of where the work is done. Only wordings that name this job's arrangement count: a post
// also tells of hybrid clouds, remote sites, a benefit for "eligible roles" and offices the company has.

// Most posts have none of these, and only the words round each are read: a post is 5,000 characters.
const GATE =
  /remote|h[yíi]br[iy]d|ibrid|hybryd|telework|telecommut|work(?:ing)?[ -](?:from|at)[ -]home|\bwfh|home ?-?office|mobile[sn]? arbeit|t[ée]l[ée]travail|teletraba[jl]|remot[oa]|smart working|thuis|distans|hemifrån|zdaln|on-?site|in[- ]office|etätyö|hjemmearbejde|hjemmekontor|リモート|在宅|テレワーク|ハイブリッド|days?(?: (?:a|per|each|every) week)? (?:in|at|from|on) /gi;
const AROUND = 130;
const MOST_HITS = 24;

const ROLE = "(?:role|position|job|opportunity|post|vacancy|assignment|contract)";
// Never over a "not": "this role is not a hybrid one".
const UP_TO_3 = "(?:(?!(?:not?|non|never|isn['’]t|neither|nor)\\b)[\\w'’/%+-]+,? ){0,3}";
const N = "(?:[1-4]|one|two|three|four)";
const DAYS = `\\b${N}(?: ?(?:-|–|to|or) ?${N})?(?: (?:full|set|fixed|core))? days?`;
const A_WEEK = "(?: ?(?:a|per|each|every|\\/) ?week| weekly)?";
// "Work arrangement: Hybrid", "Location: Berlin (hybrid)", "Remote status: …".
const LABEL =
  "\\b(?:work(?:place|ing)?(?: (?:type|model|mode|arrangement|style|location|set-?up|policy|pattern|option|schedule|format))?|(?:job |primary |office )?locations?|remote (?:type|status|work)|telecommut\\w* options?|telework options?|(?:location|position|job) type|on-?site\\/remote|schedule|arbeitsort|standort|lieu|ubicación|modalidad|modalidade|locatie|plats)\\*{0,2} ?[:–—]\\*{0,2} ?";
const NOT_A_TOOL =
  "(?![ -](?:cloud|search|environments?|infra\\w*|vehicles?|electric|apps?|applications?|mobile|identity|it\\b|integration|systems?|power|energy|cars?|powertrain|networks?|data|deployments?|architectures?|solutions?|platforms?|retrieval|meetings?|events?|agm|threat|warfare|seeds?|corn|crops?|rice|mail|storage|training|class\\w*|learning|teaching|courses?|teams?|workforce|bonding|plan|profile|skill|or on-prem))";
// The same with the value right after it, or alone on the next line: "Working Arrangement\nHybrid".
const LABELS =
  "(?:work(?:ing|place)?(?: location)? (?:arrangement|model|type|mode|style|location|environment|options?)s?|workplace|remote (?:type|status)|location (?:type|specifics)|telecommut\\w* options?|telework options?)";
const valueOf = (word: string) =>
  `(?:(?:^|\\n)\\W{0,3}${LABELS} ?[:?]? ?\\n+\\W{0,3}(?:(?:fully|100%) )?${word}(?= ?(?:$|[\\n:,.;(–-]|(?:role|position|work\\w*|set-?up|in|at)\\b))|\\b${LABELS}\\*{0,2} ?[:–—]\\*{0,2} ?(?:-\\s)?(?:(?:fully|100%|work) )?${word}\\b${NOT_A_TOOL})`;
const i = (...parts: string[]) => new RegExp(parts.join("|"), "i");

// The job itself is hybrid. These alone speak against a board that says remote.
const HYBRID_JOB = [
  /#li[- ]?hybrid\b/i,
  i(
    `\\b(?:this|the|our|your) ${UP_TO_3}${ROLE} (?:is|will be|is expected to be|follows|offers|operates|has been designated as|works|requires|involves) ${UP_TO_3}['‘"“]?hybrid\\b${NOT_A_TOOL}`,
  ),
  i(`\\b(?:this is|it is|it's) an? ${UP_TO_3}hybrid[ -](?:[\\w-]+ ){0,2}${ROLE}\\b`),
  // Not "Flexible work: we support a hybrid culture", which is the company's line.
  i(`${LABEL}(?:(?!\\b(?:we|our|cultur\\w*)\\b)[^\\n:.]){0,45}\\bhybrid\\b${NOT_A_TOOL}`),
  i(valueOf("hybrid")),
  i(
    `${DAYS}${A_WEEK} (?:in-office|(?:in|at|from|on-?site (?:in|at)|working (?:in|from)) (?:the |our |your )?(?:[\\w&'’.-]+ ){0,3}offices?)\\b`,
  ),
];
const EITHER =
  /\b(?:remote|work from home|home office)(?: work)? ?(?:\/|or|ou|oder|o) ?(?:a )?hybrid\b|\bhybrid ?(?:\/|or) ?(?:fully |100% )?remote\b/i;
const HYBRID = [
  EITHER,
  i(`\\b(?:this|the) ${ROLE} can be (?:either )?hybrid\\b${NOT_A_TOOL}`),
  i(`\\bhybrid (?:(?:remote|working|full-time|part-time|in-office) )?${ROLE}\\b`),
  // "Hybrid working" as a line of its own: a benefit of this job as much as "hybrid working model".
  /(?:^|\n|[•·✔✅;] ?)[^\w\n]{0,4}(?:flexible )?hybrid work(?:ing)?(?= ?(?:$|[\n:;•·(–-]))/i,
  /\bwork(?:ing)? in an? (?:flexible )?hybrid (?:environment|setting|set-?up|capacity)\b/i,
  /\bhybrid (?:schedule|work(?:ing)? (?:schedule|model|arrangement|pattern|set-?up|policy)|model(?! of\b))s?\b/i,
  // Not "(Agile, Waterfall, or hybrid)", "(cloud, on-premise, hybrid)", "(agentic/hybrid search)".
  /\((?![^()\n]*(?:agile|scrum|waterfall|search|architect|environments|cloud|premis|liquid|online|classroom|elbil|electric|retrieval|manager))(?:[^()\n]{0,30}[ ,/-])?(?<!\b(?:and|or|oder|und|ou|et|och) )hybrid(?!\/native)(?:[ ,/;:–-][^()\n]{0,45})?\)/i,
  i(
    `${DAYS}${A_WEEK} (?:of )?(?:remote(?:ly)?|(?:working |work )?from home|telework(?:ing)?|wfh|home ?office)\\b`,
    `${DAYS.replace(" days?", "")} (?:home ?office|remote|wfh|work[ -]from[ -]home) days?\\b`,
    `\\bwork(?:ing)? (?:from home|remotely) (?:up to |for |a maximum of )?${N}(?: ?(?:-|–|to|or) ?${N})? days?\\b`,
  ),
  // German.
  /\bhybride[nsm]? (?:arbeiten|arbeitsmodell|arbeits(?:weise|platz|form|umgebung)|arbeitszeitmodell)s?\b/i,
  /\b(?:[1-4]|ein|zwei|drei|vier|bis zu \d)(?: ?(?:-|–|bis) ?[2-4])? tage?n?(?: (?:pro|in der|die|\/) ?woche)? (?:im |mobiles? |aus dem |von )?(?:home ?-?office|zu ?hause|mobil(?:es)? arbeiten|remote)\b/i,
  /(?<!\d)[1-9]\d ?% (?:(?:deiner|ihrer|der) (?:arbeits)?zeit )?(?:(?:im|aus dem|von) )?(?:home ?-?office|mobiles arbeiten|remote|zu ?hause)|\b(?:mobiles arbeiten|home ?-?office) \(bis zu [1-9]\d ?%|\bteilweises? (?:im )?home ?-?office|\bhome ?-?office[ -](?:möglich|option|anteil|tage?|regelung)\w*|\bmöglichkeit (?:zum|zu|für|auf) (?:mobile[mn]? |mobiles )?(?:home ?-?office|arbeiten)\b/i,
  // French.
  /\b(?:un|deux|trois|[1-4])(?: ?(?:à|ou|-) ?[2-4])? jours?(?: (?:par semaine|\/ ?semaine|hebdomadaires?))? (?:de |en )?t[ée]l[ée]travail\b|\bt[ée]l[ée]travail (?:partiel|hybride|possible|occasionnel|jusqu|(?:à raison )?(?:de )?[1-4] ?(?:j|à|ou)|: ?[1-4] ?j)|\bt[ée]l[ée]travail ?:? ?\n+ ?(?:partiel|oui|régulier|occasionnel)\b|\b(?:mode|rythme|organisation) (?:de travail )?hybride\b|\b(?:travail|poste) hybride\b/i,
  // Spanish, Portuguese and Italian.
  /\b(?:modalidad|modelo|trabajo|esquema|formato|puesto|modalidade|regime|trabalho|atua[cç][aã]o|contrato)(?: de trab\w+)?:? (?:de |en |es |ser[aá] )?h[íi]brid[oa]\b|\b(?:un|dos|tres|cuatro|dois|três|quatro|[1-4]) d[íi]as?(?: (?:a la|por|na|\/) ?semana)? (?:de |en |em )?(?:teletrabajo|remoto|home office|casa|teletrabalho)\b|\b(?:remoto|teletrabajo|teletrabalho|home office):? (?:de |por )?(?:un|dos|tres|dois|três|[1-4]) d[íi]as?\b|\((?:[^()\n]{0,25}[ ,/])?h[íi]brido(?:[ ,/][^()\n]{0,30})?\)/i,
  /\b(?:lavoro|modalità|smart working|contratto) (?:in modalità )?ibrid[ao]\b|\b(?:[1-4]|uno|due|tre) giorn[oi](?: (?:a|alla) settimana)? (?:di |in )?(?:smart ?working|da remoto|lavoro agile)\b|\bpossibilità di (?:lavorare (?:in )?|usufruire dello )?(?:smart ?working|da casa)\b/i,
  // Dutch, Swedish and Polish.
  /\bhybride? werk(?:en|plek|model|omgeving)\w*\b|\b(?:[1-4]|een|één|twee|drie) (?:dagen|dag)(?: per week)? (?:thuis(?:werken)?|vanuit huis|op afstand)\b|\bdeels thuis\b|\bthuiswerk(?:en|dag\w*) (?:is )?mogelijk\b|\bmogelijkheid (?:tot|om) (?:deels |ook |gedeeltelijk )?thuis ?(?:te )?werk\w*/i,
  /\b(?:delvis|deltid|[1-9]\d ?%) (?:på distans|hemifrån)\b|\b(?:arbeta|jobba|arbete) (?:delvis )?(?:på distans|hemifrån)[^.\n]{0,40}\b(?:dag|dagar|procent|%|överenskommelse|tillåter|delar)\b|\bhybrid(?:arbete|modell|arbetsplats)\b|\bmöjlighet(?:er)? (?:till |att )(?:visst |delvis )?(?:distansarbete|(?:arbeta|jobba) (?:delvis )?(?:på distans|hemifrån))/i,
  /\b(?:prac[ay]|tryb|model)(?: prac[ay])? hybrydow\w+|\bhybrydow\w+ (?:model|tryb|system|form)\w*|\b[1-4] dni zdaln\w+/i,
  // Danish, Norwegian, Finnish and Lithuanian.
  /\b(?:mulighed for|mulighet for|delvis) (?:hjemmearbejde|hjemmekontor)\b|\bhybridityö\w*|\bhibridin\w* (?:darbo|darbas)/i,
  // Japanese: "full remote too" is a choice.
  /フルリモート(?:ワーク|勤務)?も|ハイブリッド(?:勤務|ワーク|出社)|週\s*に?\s*[1-4１-４](?:[~〜～-][2-4２-４])?\s*(?:日|回)?\s*(?:程度)?\s*(?:リモート|在宅|出社|テレワーク)|(?:リモート|在宅|テレワーク)[^\s、。]{0,8}週\s*に?\s*[1-4１-４]|一部(?:リモート|在宅|テレワーク)|(?:リモート|在宅)(?:勤務|ワーク)?(?:の?併用|と出社)|出社\s*[×＋+&＆とや]\s*(?:リモート|在宅|テレワーク)/,
];

// "Benefits: Fully remote", "a leave-coverage role, fully remote from anywhere in the US".
const REMOTE_ALONE =
  /\b(?:fully|100 ?%|completely|entirely)[ -]remote\b(?! (?:incumbents?|candidates?|employees?|colleagues|clients?|companies|roles|positions|friendly|options?|arrangements? (?:may|can|for)|weeks?|days?|operations|commitment))/i;
const REMOTE = [
  /#li[- ]?remote\b/i,
  i(
    `\\bthis (?:is an? )?${UP_TO_3}(?:remote|work[ -]from[ -]home|home-based|telework)(?:,? [\\w-]+){0,2} ${ROLE}\\b`,
    `\\b(?:this|the) (?:[\\w'’/-]+ ){0,2}${ROLE} (?:is|will be|has been designated as) (?:an? )?['‘"“]?(?:(?:fully|100 ?%|completely|entirely|permanently|full-time) )?(?:remote|work[ -]from[ -]home|home-based|virtual and remote)\\b`,
  ),
  i(
    `\\b(?:fully|100%|completely|entirely|permanent(?:ly)?)[ -]remote (?:and [\\w-]+ )?${ROLE}\\b(?!s)`,
  ),
  i(
    `${LABEL}(?:(?!mostly|primarily|part|occasion|some|limited|no[nt]?\\b|hybrid|\\d{1,2} )[\\w%,.-]+ ){0,3}\\(?remote\\b(?![ -](?:sensing|site|area|location|communit|days?\\b|optional|flexible|(?:working |work )?(?:possible|options?)))`,
    valueOf("remote"),
  ),
  REMOTE_ALONE,
  /\b100 ?(?:%|prozent) (?:home ?-?office|remote|mobiles arbeiten)\b|\b(?:vollständig|komplett|ausschließlich) (?:remote|im home ?-?office|von zu ?hause)\b|\bdeutschlandweit(?:es)? (?:remote|home ?-?office)\b|\bstelle ist (?:\w+ )?remote (?:ausübbar|möglich)\b/i,
  /\b100 ?% (?:en )?t[ée]l[ée]travail|\bt[ée]l[ée]travail (?:complet|total|à 100|100|intégral)|\bposte (?:en )?full[ -]remote|\bposte (?:entièrement |totalement )?(?:en )?(?:t[ée]l[ée]travail (?:complet|total)|à distance)/i,
  /\b100 ?% (?:en )?(?:remoto|remota|teletrabajo|teletrabalho|home office)|\b(?:totalmente|completamente) remot[oa]|\b(?:puesto|modalidad|modalidade|vaga|modelo|esquema|regime)(?: de trab\w+)?:? (?:100% )?remot[oa]\b(?! (?:o|ou|e|y|parcial|\d)\b)/i,
  /\b(?:completamente da remoto|100 ?% da remoto|volledig (?:remote|thuis|op afstand)|helt på distans|100 ?% (?:på )?distans|100 ?% zdaln\w+|w pełni zdaln\w+)\b/i,
  /(?:フルリモート|完全リモート|完全在宅|フルテレワーク|フル在宅)(?!.{0,12}(?:不可|ではな|ではあり|NG|できません|対象外|予定なし|ありません))/,
];

const ONSITE_JOB = [
  /#li[- ]?on-?site\b/i,
  i(
    `\\b(?:this|the) (?:[\\w'’/-]+ ){0,2}${ROLE} (?:is|will be|requires) (?:an? )?(?:(?:fully|100%|completely|entirely|strictly|full-time) )?(?:on-?site|in-office|in-person)\\b`,
    `\\bthis is an? ${UP_TO_3}(?:on-?site|in-office|in-person) (?:[\\w-]+ )?${ROLE}\\b`,
    `${LABEL}(?:(?!primarily|mostly)[\\w%,.-]+ ){0,2}(?:on-?site|in-office|in-person)\\b`,
    valueOf("(?:on-?site|in[- ]office|in[- ]person)"),
  ),
];
const ONSITE = [
  ...ONSITE_JOB,
  // "Remote or hybrid work will not be considered"; not "fully remote work is not available", nor "… not available in Texas".
  /(?<!(?:fully|100%|full|permanent|completely) )\b(?:remote|hybrid|telework)(?:(?: ?\/ ?| and | or | and\/or )(?:remote|hybrid))?(?: (?:work(?:ing)?|arrangements?|options?|schedules?)){0,2} (?:(?:is|are) not|will not be|not|isn['’]t|aren['’]t) (?:available|eligible|considered|permitted|allowed|offered|supported|possible|an option)\b(?! (?:in|from|outside|to|during|until|for (?:all|some|certain|positions|roles|jobs))\b)/i,
  // Not "5 days per week at 7.25 hours per day".
  /\b(?:5|five) days (?:a|per|each) week (?:on-?site\b|(?:in|at) (?!\d|an? (?:\w+ )?(?:rate|pace)|the rate))|\bno remote\b|\b(?:remote work|telework(?:ing)?) (?:is )?not\b(?! (?:available |possible |permitted |allowed )?(?:in|from|outside|during|until)\b)|\b(?:telework|remote work)(?: opportunity| eligible)?: not?\b|(?:^|\n)\W{0,3}remote: no\b|\bt[ée]l[ée]travail(?: possible)? ?[:?]? ?\n* ?non\b(?! ?(?:applicable|précis|rens))/i,
  i(
    `\\b(?:(?:this|it) is|${ROLE} is|\\() ?not (?:an? |eligible for |open to |available for )?(?:fully )?(?:remote|telework|hybrid)\\b(?!-)`,
  ),
];

// "not a hybrid role", "kein Homeoffice": said before the words, or "remote: no" after them, or alone on the next line.
const NOT_BEFORE =
  /\b(?:not|no|isn['’]?t|never|without|nicht|kein\w*|pas(?: de)?|sans|aucun|sin|não|inte|ej|geen|niet)\b[^.\n]{0,28}$/i;
const NOT_AFTER =
  /^ ?[:?-]? ?(?:non|not?|nein|nee|nej|não|(?:fully )?on-?site)\b|^[ :?]*\n+ ?(?:non?|nein|nee|nej|não)(?= ?(?:$|[\n.,;(]))|^[ :：]?(?:なし|不可)|^(?: [\w-]+){0,3} (?:(?:is|are) not|will not be|not|isn['’]t|aren['’]t) (?:currently )?(?:available|eligible|offered|possible|an option|permitted|allowed|considered|provided|supported|suitable)\b/i;
const NOT_IN = /\b(?:not?|non(?!-)|never|isn['’]t|nicht|kein\w*|pas|sans)\b(?!\.)/i;
// "Remote or hybrid", "remote and in-person": not remote alone.
const NOT_ALONE =
  /^\W{0,3}(?:(?:or|and|oder|und|ou|et|o|y) )?(?:hybrid|on-?site|in[- ](?:office|person))/i;
// Not sure: "whether this role is remote", "may become remote", "hybrid work might be possible".
const MAYBE =
  /\b(?:may (?:be|become|vary|offer|work)|might|(?:could|can|will) become|possibility of|whether|specify|different)\b/i;
// Not of this job: "for eligible roles", "depending on the team".
const UNSURE = i(
  "\\b(?:(?:where|when|if) (?:possible|applicable|eligible)|eligible (?:positions|roles|employees)|depend(?:ing|ent) (?:up)?on (?:(?:the|your|our) )?(?:[\\w-]+ )?(?:roles?|positions?|jobs?|teams?|functions?|business|locations?|regions?|projects?|clients?|departments?|needs|nature|requirements?|office|manager)|(?:some|certain|many|most|(?:the )?majority of|select|other|all) (?:of our )?(?:roles|positions|jobs|employees|projects|teams|locations)|other (?:\\w+ )?locations|nature of|if (?:you are )?applying|if your role|based on (?:your |the )?(?:role|position|job)|role[- ]dependent|varies|vary (?:by|depending))\\b",
  "\\b(?:als (?:je|de) (?:rol|functie)|je nach (?:tätigkeit|position|stelle|rolle|aufgabe|funktion|projekt|einsatz|(?:arbeits)?bereich|abteilung)|sofern|für positionen|bei denen|selon (?:la|les|le|votre|vos) (?:missions?|postes?|fonctions?|projets?|métiers?|profil)|según (?:el|la|tu) (?:puesto|rol|función|posición|proyecto)|posibilidad|opciones de|llegar a|a seconda d\\w+)\\b",
  "案件によ|案件に応|案件の状況|業務によ|部署によ|プロジェクトによ",
);
// Of others than who gets this job: "experience in a hybrid environment", "customers are remote or hybrid".
const OF_OTHERS =
  /\b(?:experienced?|comfortable|comfortably|interested in|come from|you need|proven|skills?|thriv\w*|familiar\w*|companies|customers|clients|students|lectures?|lehre|courses?)\b[^\n]{0,45}$/i;
const OTHERS_AFTER =
  /^ (?:\w+ )?(?:compan\w+|organi[sz]ations?|candidates?|opportunities|teams)\b|^[^\n]{0,40}\b(?:aws|azure|cloud|on-prem\w*)\b/i;
// "Training runs 8 hours a day, with two days a week in the office".
const TRAINING =
  /(?<!\bafter\b[^\n]{0,40})\b(?:training (?:runs|is|will|takes|lasts|period|weeks?)|during (?:\w+ ){0,3}(?:training|onboarding)|onboarding (?:is|will|period|weeks?))\b/i;
const FOR_A_WHILE =
  /\b(?:initially|to start|at first|then on-?site|during|until|for the first|temporar(?:y|ily)|occasional(?:ly)? remote|joining|looking for an?|(?:who|you) wants?)\b|最初|当初|入社後/i;
// "On-site 3 days, the rest from home": not on-site alone. "Feel good at work: on-site doctor, gym" is no workplace.
const SOME_DAYS = i(
  `hybrid|remote|telework|home|first|prefer|doctor|gym\\b|\\b${N}(?:\\+| ?(?:-|–|to|or) ?\\w+)? days`,
);
// "Almost 100% remote", "some are fully remote", "ranging from fully remote to …": not this job, or not all of it.
const NOT_WHOLLY =
  /\b(?:almost|nearly|fast|nahezu|or|some|others?|option\w*|possib\w*|consider\w*|unless|if|ranging|between|experience|not required|many|roles are|world['’]s|largest|\d+)\b[^\n]{0,40}$/i;
const HYBRID_LATER = /currently|hybrid|on-?site|in[- ](?:office|person)|weeks per/i;
// "A hybrid role combining sales and support" is about duties; one with an office, days or a place is not.
const HYBRID_ROLE = i(`\\bhybrid (?:[\\w-]+ ){0,2}${ROLE}$`);
const THIS_IS = /^(?:this|the|our|your|it is|it's)\b.*\bhybrid\b/i;
const DUTIES =
  /^[^.\n]{0,40}(?:\b(?:split|combin\w*|bridg\w*|blend\w*|mix of|both|player[- ]coach|between|intersection|meani\w*|who|that (?:will|sits))\b|\d ?%)|^ of\b/i;
const DESK_WORK = /\b(?:front|back|middle)[- ]office|\boffice (?:manag|admin|assist)\w*/gi;
const WHERE =
  /office|on-?site|remote|home|\bdays?\b|week|in[- ]person|based (?:in|out|from|at)|located|\bhub\b|headquarter|campus|schedule|commut|\(|^ (?:at|in) our\b/i;
// Said of the company more than of the job: not enough for work done with the hands.
const COMPANY_WIDE =
  /policy|environment|arbeiten$|regelung|möglich|option|tage?$|working|work model|model$|smart/i;
const TAG = /^#li/i;

// The words of the same sentence or line only: the next one may speak of another thing.
const lastClause = (text: string) => text.split(/\n|[.!?;] |。/).at(-1) ?? "";
const firstClause = (text: string) =>
  text.split(/(?<=\S)\n(?! ?(?:non?|nein|nee|nej|não)\b)|[.!?;] |。/i, 1)[0] ?? "";

type Words = readonly RegExp[];

function refused(words: Words, word: RegExp, hit: string, wide: [string, string]): boolean {
  const before = lastClause(wide[0]);
  const after = firstClause(wide[1]);
  if (NOT_BEFORE.test(before) || NOT_AFTER.test(after)) return true;
  if (UNSURE.test(before + hit + after) || MAYBE.test(before.slice(-60) + hit + after.slice(0, 25)))
    return true;
  if (words !== ONSITE && words !== ONSITE_JOB && NOT_IN.test(hit)) return true;
  if (words === REMOTE) {
    if (NOT_ALONE.test(after) || FOR_A_WHILE.test(before.slice(-30) + hit + after)) return true;
    if (/currently/i.test(hit)) return true;
    return word === REMOTE_ALONE && (NOT_WHOLLY.test(before) || HYBRID_LATER.test(before + after));
  }
  if (words === ONSITE || words === ONSITE_JOB) {
    // "Not remote" names it only to say no.
    const own = hit.replace(
      /\bnot? .*|^(?:remote|hybrid|telework).*? not?\b.*|^\W*remote: no/i,
      "",
    );
    return SOME_DAYS.test(wide[0].slice(-45) + own + wide[1].slice(0, 60));
  }
  if (TRAINING.test(before + hit + after)) return true;
  if (!HYBRID_JOB.includes(word) && (OF_OTHERS.test(before) || OTHERS_AFTER.test(after)))
    return true;
  if (word === EITHER) return false;
  if (THIS_IS.test(hit)) return DUTIES.test(after) && !WHERE.test(after.replace(DESK_WORK, ""));
  const near = (before.slice(-40) + after).replace(DESK_WORK, "");
  return HYBRID_ROLE.test(hit) && (DUTIES.test(after) || !WHERE.test(near));
}

function find(text: string, words: Words, hands = false): string | null {
  for (const word of words) {
    const match = word.exec(text);
    if (!match) continue;
    const hit = match[0];
    const end = match.index + hit.length;
    // The recruiter's own tag for the job needs no more: "#LI-Remote", but not "#LI-Remote or Hybrid".
    if (TAG.test(hit)) {
      if (words === REMOTE && NOT_ALONE.test(text.slice(end, end + 20))) continue;
      return hit;
    }
    if (hands && words === HYBRID && COMPANY_WIDE.test(hit)) continue;
    const wide: [string, string] = [
      text.slice(Math.max(0, match.index - 100), match.index),
      text.slice(end, end + 110),
    ];
    if (!refused(words, word, hit, wide)) return hit;
  }
  return null;
}

function nearby(post: string): string {
  let text = "";
  let end = -1;
  let hits = 0;
  for (const { 0: word, index } of post.matchAll(GATE)) {
    if (++hits > MOST_HITS) break;
    const from = Math.max(end, 0, index - AROUND);
    if (from > end && end >= 0) text += "\n.\n";
    end = Math.min(post.length, index + word.length + AROUND);
    text += post.slice(from, end);
  }
  return text.replace(/\*\*|__|\\/g, "").replace(/[ \t\u00a0]+/g, " ");
}

// What the post says, with the words it was read from. `board`: the board's own word for it, which only a post that
// plainly says otherwise beats. `hands`: the work is done with the hands (workplace.ts).
export function postSays(
  post: string,
  { board = null, hands = false }: { board?: "remote" | "onsite" | null; hands?: boolean } = {},
): [Workplace, string] | null {
  const text = nearby(post);
  if (!text) return null;
  const own = find(text, HYBRID_JOB, hands);
  if (board === "onsite") return own ? ["hybrid", own] : null;
  const remote = find(text, REMOTE);
  if (board && (remote || EITHER.test(text) || /remote/i.test(own ?? ""))) return null;
  const hybrid = own ?? (board ? null : find(text, HYBRID, hands));
  // A field technician's remote tag says only that no office is near, and one against the company's line on hybrid work
  // is not sure.
  if (TAG.test(remote ?? "") && !own && (hybrid ? !EITHER.test(hybrid) : hands)) return null;
  if (hybrid) return ["hybrid", hybrid];
  const onsite = find(text, board ? ONSITE_JOB : ONSITE);
  if (onsite) return remote ? null : ["onsite", onsite];
  return remote ? ["remote", remote] : null;
}
