import { englishTitle } from "../job-titles/translate";
import type { Seniority } from "../types";

// A job's level, only where its title, its board or its post says one.

const DIRECTOR =
  /\b(?:director|dir|head of|vp|svp|evp|vice president|chief|cto|ceo|coo|cfo|cmo|cpo|founding (?:lead|head))\b/;
// "Head - Finance", "Functional Head", "Sales Head": the head of it. The original title, for its marks.
const HEAD =
  /^head\s*(?:[-–—,:|(]|$)|\b(?:functional|country|global|regional|business(?: unit)?|sales|marketing|finance|hr|product|technology|operations|engineering|design|quality|practice|category|industry|vertical)\s+head\s*(?:[-–—,:|(]|$)/i;
const DIRECTOR_CJK = /(?<!副|助理)(?:总监|總監)(?!助理)/u;
// "Assistant Director", "Deputy Head": a step below director.
const UNDER_DIRECTOR = /\b(?:assistant|deputy) (?:director|dir|vp|vice president|head)\b/;
const PEOPLE_MANAGER =
  /\b(?:engineering|design|sales|support|recruiting|people|team|group|qa|security|sales development|customer success) manager\b|\bmanager(?: i{1,3})?,? (?:engineering|software|design|sales|sales development|commercial sales|customer success|support|solutions engineering)\b/;
// Not sales leads or the metal, nor an architect of buildings or ships. "Fellow" is mostly a research or training post.
const LEAD_WORD = String.raw`lead(?! (?:gen|generation|generator|scoring|qualif\w*|nurtur\w*|conversion|sourcing|paint|abatement|time|development (?:rep|specialist)\w*)\b)`;
const LEAD = new RegExp(
  String.raw`\b(?:principal|${LEAD_WORD}|distinguished|group product manager|(?:technical|principal|software|hardware) fellow|fellow (?:engineer|architect|software|silicon|solution|hardware)|(?<!^|\b(?:landscape|project|naval|interior|registered|licensed|intermediate|graduate|healthcare|residential|building|staff|bim) )architect|(?:solutions?|data|cloud|enterprise|security|software|systems?|technical|network) architect)\b`,
);
// Who runs a shift, a crew or a shop. Left out as often untrue: "Area Manager" (sales), "Operations Manager" and an
// "Assistant Manager" of anything but a shop.
const RUNS =
  /\b(?:(?<!\b(?:lunch|lunchtime|mid-?day|recess|playground|exam|bus|student|pupil|child|pool|account) )supervisors?|superintendent|fore(?:man|woman|person)|(?:team|shift|crew) ?leaders?|shift ?lead|(?:store|shop|branch|restaurant|kitchen|bar|salon|hotel|plant|warehouse|nurse|clinic|shift|floor|housekeeping|front office|depot|general|bakery|deli|grocery|department) managers?|charge nurse|(?:head|executive) (?:chef|cook)|sous ?chef|chef de cuisine|head (?:cashier|waiter|waitress|nurse|(?:registered )?veterinary nurse|butcher|baker|bartender|housekeeper|lifeguard|teller)|(?:department|section|team|group|branch|shift|cluster) head)\b(?! (?:assistant|trainee|candidate|in training|support|office))/;
// The same in other languages: a ward, a shift, a crew, a site. "Chef de projet" and "Produktchef" lead no people.
const RUNS_OWN =
  /(?:wohnbereichs?|stations|pflegedienst|schicht|gruppen|filial|markt|werkstatt|küchen|restaurant|produktions|einrichtungs|residenz)-?leit(?:er|ung)|(?<!\p{L})(?:plats|team|grupp|sektions|enhets|verksamhets|avdelnings|afdelings|butiks|verkstads|werkplaats|produktions|affärsområdes|restaurang)chef(?!\p{L}*(?:assist|trainee))|(?<!\b(?:assistant|assistante|assistant e|aide)[ -])(?:responsables? d['’]\s?[ée]quipe|chef(?:\s?[·.-]?\s?fe)? (?:d['’]\s?[ée]quipe|de chantier|de cuisine|d['’]atelier|d[eu] (?:centre|magasin|rayon)))(?!\p{L})/u;
const RUNS_CJK =
  /(?:店長|課長|部長|係長|工場長|팀장|점장)(?!候補|補佐|代理|代行|후보)|(?<!储备|儲備)店长(?!助理)|(?<!储备|儲備)(?:物[业業]|[车車][间間]|生[产產]|[门門]店|店[铺鋪]|[仓倉][库庫储儲]|客房|餐[饮飲]|班[组組])主管|副(?:总监|總監)/u;
// "Staff" is a level ("Staff Engineer", "Staff Account Executive"), but not for accountants, nurses, lawyers or
// writers: a "Staff Accountant" is an early-career accountant, a "Staff Nurse" a nurse.
const STAFF_LEVEL =
  /(?<!\b(?:kitchen|wait|support|medical|office|retail|warehouse|event|events|seasonal|general|clinical|nursing|teaching|crew|team|hotel|store|floor|bar|cleaning|catering)\s)\bstaff\s?\+?\s+[a-z]/;
// The first years of an engineer or a scientist who surveys or builds ("Staff Geotechnical Engineer").
const STAFF_FIELD =
  /\bstaff (?:(?!engineer|software|machine|data|ai|ml|product|manager)\S+ ){0,2}?(?:civil|environmental|geotechnical|geolog\w*|structural|transportation|traffic|wastewater|surveyor|archaeologist|minister|chaplain|fellow|associate|officer|professional|physicist|perfusionist|biologist|pathologist|radiologist|technologist|veterinarian|dentist|advocate|educator|interpreter)\b/;
// A level even beside a word for one's own work ("Staff Software Engineer, Agents").
const STAFF_MAKER =
  /\bstaff\s?\+?\s+(?:[^\s]+ ){0,4}?(?:engineer|scientist|developer|designer|researcher|manager)\b/;
const STAFF_ROLE =
  /\b(?:accountants?|accounting|auditors?|tax|bookkeepers?|assistants?|nurses?|rn|lpn|nursing|pharmacists?|physicians?|psychiatr\w*|psychologists?|therapists?|clinicians?|attorneys?|counsel|lawyers?|paralegals?|writers?|reporters?|photographers?|members?)\b/;
const STAFF_JUNIOR = /\bstaff (?:accountant|auditor|accounting|tax|assistant|bookkeeper)s?\b/;
// Not care for old people ("Senior Living", "Amada Senior Care") or their centre.
const SENIOR =
  /\b(?:senior(?! (?:living|citizens?|housing|helpers?|cent(?:er|re)|adults?|communit(?:y|ies)(?! (?:manager|relations|engagement))|care(?! (?:assistant|worker|support|coordinator|manager|specialist|associate|navigator|practitioner))|services?(?=$| -)|residen(?:ce|ces|tial))\b)|sr\.?|snr|level 3)\b|(?<!\p{L})s[êé]nior(?!\p{L})|(?<!\p{L})senior(?:berater|consultant|konsult|manager|entwickler|ingenieur|ingenjör|projektleiter|utvecklare|projektledare)/u;
// "Technician III", not a ward's or a trial's grade, a drip ("IV Infusion Nurse") or a span of grades.
const THIRD_GRADE =
  /(?<!\b(?:phase|type|class|war|title|stage|schedule|category|part) )\b(?:iii|iv)\b(?! (?:infusion|therapy|therapist|nurse|room|admix\w*|tech\w*|team|access|rn|hydration|pharm\w*|compound\w*|start\w*|cert\w*|push|clinic|drip|certified|nicu|trauma)\b)/;
const WARD = /\b(?:nicu|picu|icu|neonat\w+|trauma|iv (?:infusion|clinic|cert\w*))\b/;
const GRADES =
  /\b(?:I|II|III|1|2|3)\s?(?:[/&,–-]|or|and|to)\s?(?:(?:I|II|III)\s?(?:[/&,–-]|or|and|to|,\s?(?:or|and))\s?)?(?:II|III|IV|V)\b/;
// "Junior/Senior Developer": both.
const BOTH_ENDS =
  /\b(?:junior|jr\.?|entry(?:[ -]level)?)[\s/.&,–-]+(?:(?:and|or|to|til|bis|y|e|a|und|oder|mid|medior|middle|level)[\s/.&,–-]+)*(?:senior|sr)\b|\b(?:senior|sr\.?)[\s/.&,–-]+(?:(?:and|or|y|e|und|oder|mid)[\s/.&,–-]+)*(?:junior|jr)\b/i;
// Not "senior citizens" (シニア向け), a luxury inn (高級旅館) or a span of levels (ミドル～シニア).
const SENIOR_CJK =
  /(?<![～〜~・、]|ベネッセ)シニア(?!サポート|ライフ|向け|歓迎|大歓迎|の方|施設|住宅|ケア|ホーム|世代|活躍|事業|サービス|領域|層|マーケ)|[资資]深|高级|高級(?=[^ぁ-ヿ]*$)(?!主管|餐|飯|酒|車|住|日|旅|料|和)/u;
// Junior even in a manager's title ("Junior Sales Manager").
const JUNIOR_WORD =
  /\b(?:junior(?! (?:high(?! voltage)|school|varsity|achievement)\b)|jr\.?|entry[- ]level|(?<!no )new[- ](?:college[- ])?grad(?:uate)?s?\b(?! (?:welcome|encouraged|considered|accepted|may|can))|trainee|apprentice)\b/;
// First in the title, it beats any other word: "Trainee Residenzleitung", "Junior Creative Director".
const STARTS_JUNIOR =
  /^(?:(?:junior|jr\.?)(?= (?:art|creative|marketing|account|sales|design) )|(?:trainee|apprentice)(?![ -]?(?:program|manager|coordinator|recruit|supervisor))|ausbildung(?: \d{4})? (?:zum|zur|als)|graduate(?= (?:[\w&]+ ){0,3}?(?:supervisor|manager|architect|teamleiter)\b))(?!\p{L})/u;
// "Associate" is a rank, not a first job, for who is licensed, who teaches at a university or who manages.
const JUNIOR =
  /\b(?:junior(?! (?:high(?! voltage)|school|varsity|achievement)\b)|jr\.?|entry[- ]level|graduate(?! (?:& |(?:and|faculty|school|studies|education|medical|admissions?|students?|college|housing)\b))|grad|associate(?! (?:professor|dean|(?:general |corporate |legal )?counsel|attorney|lawyer|partner|veterinarian|vet|dentist|optometrist|orthodontist|physician|provost|chair|pastor|minister|head|manager|superintendent|vice)\b)|apprentice|trainee|level 1)\b/;
// "Technician I", "Planner I, Subdivision", not a span ("Engineer I-IV"), a kind ("Phase I") or who manages.
const FIRST_GRADE =
  /(?<!\b(?:phase|type|class|war|title|stage|schedule|category|part|manager|supervisor))\sI(?=\s*(?:$|[,(|]|[–—-](?!\s*[IV]{1,3}\b)))/i;
// A chief in a language the tables lack: "Riaditeľ pobočky RP I".
const CHIEF = /riaditeľ|ředitel|dyrektor|kierownik|vedúc|vedouc|igazgató|vezető/u;
const APPRENTICE =
  /(?<!\p{L})(?:apprenticeships?|apprentices|trainees|traineeship|ausbildung|auszubildende[rn]?|azubis?|lehrlinge?|lehrstelle|abiturientenprogramm|quereinsteiger(?:in)?|berufseinsteiger(?:in)?|apprenti(?:e|ssage)?|l[äa]rling|leerling|early[- ]careers?|no experience|will train)(?!\p{L})|第二新卒|新卒(?=[）)】]|$)|(?:(?<!\p{L})(?:完全)?|職種)未経験(?!者?(?:不可|NG))|[应應][届屆]|校招|신입/u;
// Who teaches or hires them, a post open to people of any age in work, and the French for machine learning.
const TEACHES =
  /中途|キャリア採用|\bapprentissage (?:par|auto|profond)|\b(?:ausbilder|trainer|tutor|teacher|referent|manager|director|coordinator|leiter|instructor|supervisor|assessor|recruiter|advisor|specialist|consultant|head|lead)/;
// Work beside school under a contract of its own, no internship: "Alternance", "Duales Studium".
const DUAL =
  /(?<!\p{L})(?:alternan(?:ce|te?s?)|dual(?:es?|er)? stud(?:ium|ent\w*|iengang)|apprentis?)(?!\p{L})/u;
const INTERN_OWN =
  /(?<!\p{L})(?:stages?|stagiaires?|praktik\p{L}*|intern(?:ship)?s?|werkstud\p{L}*)(?!\p{L})/u;
// The post's years overrule it: "Associate" is a rank in some firms and the first job in others.
const WEAK_JUNIOR = /\b(?:associate|graduate|grad)\b/;
const INTERN =
  /\b(?:interns?|internships?|co-op|(?<=engineering )coop|coop(?= (?:student|program|position|term|engineer)\b)|working student|placement student|werkstudent\w*|praktik(?:um|ant\w*)|harjoittelija|sta[żz]yst(?:a|ka))\b|^stage (?:-|en |in |pfe|bac|assistant|commercial|marketing|ing[ée]nieur)|インターン|实习|實習|인턴|стаж[её]р/u;
const NOT_INTERN =
  /\b(?:intern(?:ship)?s? (?:and \w+ )?(?:program(?:me)? )?(?:manager|coordinator|lead|director|supervisor|recruiter|specialist|advisor))\b|實習(?:指導|老師|教師)/u;
const MID =
  /\b(?:level 2|mid[- ]level|midweight|intermediate(?! (?:care|school|teacher|unit|medical))|confirmée?|pleno|semi[- ]?se?n?ior)\b/;
const SECOND_GRADE = /(?<!\b(?:phase|type|class|war|title|stage|schedule|category|part) )\bii\b/;
// Individual contributors: never lead or director unless the title also says lead, head or principal.
const INDIVIDUAL =
  /\b(?:representative|rep|specialist|analyst|coordinator|assistant|administrator|agent|clerk|technician|advisor|consultant)s?\b/;
const SAYS_LEAD = new RegExp(String.raw`\b(?:${LEAD_WORD}|head|principal)\b`);
// "Executive Assistant to the CEO", "Analyst, Office of the CFO": the boss named is not the job.
const SUPPORTING = /\s(?:to|for|supporting|reporting to|office of)\s.*$/;
// Managers of accounts, partners, a product or a community, not of people ("Partner Development Manager").
const ACCOUNT_MANAGER =
  /\b(?:account|accounts|territory|channel|partner|partnerships?|affiliate|community|social media|content|case|relationship|client|customer success|success|property|office|events?|campaigns?|product|program|project)(?:\s+[a-z&]+)?\s+manager\b/;
const MANAGES_CJK =
  /[经經]理|主任|主管|店[长長]|襄理|[总總][监監]|[课課][长長]|[组組][长長]|[领領]班|マネー?ジャー/u;
// Past a first job by the title's own word: "Experienced Cook, 1-2 years", "Journeyman Framer, 1 year as one".
const EXPERIENCED =
  /(?<!\p{L})(?:experienced|journey(?:man|men|worker)|(?:berufs)?erfahrene?[rn]?|confirmée?|con experiencia)(?!\p{L})/u;
const MANAGES = /\b(?:manager|supervisor|lead|leader|head|teamlead|leiter|leiterin|leitung)\b/;

// Hired at any level: "Avionics Engineer (All Levels)".
const ANY_LEVEL = /\b(?:all|any|multiple|various)[ -]levels\b/i;
// "Assistant, Associate or Full Professor": open to more than one rank.
const OPEN_RANK =
  /\bopen[- ]rank\b|\b(?:assistant|associate)(?: professor)?\s*(?:\/|,|&|\bor\b|\band\b)[^–(-]{0,40}\bprofessor\b/i;

const flat = (title: string) =>
  title
    .toLowerCase()
    .replace(/\s*[(),|/]\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const titleText = (title: string) => flat(englishTitle(title));

// The level a title names, null when it names none or a span of them ("Technician I - III").
export function titleLevel(title: string): Seniority | null {
  const text = titleText(title);
  // Words the English reading drops or doesn't know.
  const own = flat(title);
  if (DUAL.test(own) && !INTERN_OWN.test(own)) return "junior";
  if ((INTERN.test(text) || INTERN.test(own)) && !NOT_INTERN.test(text)) return "intern";
  if (STARTS_JUNIOR.test(own)) return "junior";
  const individual = INDIVIDUAL.test(text);
  const core = individual ? text.replace(SUPPORTING, "") : text;
  // Before "director": the German for a ward's or a shift's leader reads as "head of".
  const runs = !JUNIOR_WORD.test(text) && RUNS_OWN.test(own);
  if (runs) return "lead";
  if (DIRECTOR.test(core) || HEAD.test(title) || DIRECTOR_CJK.test(own))
    return UNDER_DIRECTOR.test(core) ? "lead" : "director";
  if (BOTH_ENDS.test(own)) return null;
  if (JUNIOR_WORD.test(text) || (APPRENTICE.test(own) && !TEACHES.test(own))) return "junior";
  if (STAFF_JUNIOR.test(text)) return SENIOR.test(text) ? "mid" : "junior";
  const staff = STAFF_LEVEL.test(core) && !STAFF_ROLE.test(core) && !STAFF_FIELD.test(core);
  const lead = LEAD.test(core) || staff || PEOPLE_MANAGER.test(core);
  if (lead && (!individual || SAYS_LEAD.test(core) || (staff && STAFF_MAKER.test(core))))
    return "lead";
  // A German "Meister" is a trade's degree, not always a foreman.
  if (RUNS.test(/meister/.test(own) ? own : core) || RUNS_CJK.test(own)) return "lead";
  const graded = !GRADES.test(title);
  if (SENIOR.test(text) || SENIOR_CJK.test(own)) return "senior";
  if (graded && THIRD_GRADE.test(text) && !WARD.test(text)) return "senior";
  if (JUNIOR.test(text) || (graded && FIRST_GRADE.test(title) && !CHIEF.test(own))) return "junior";
  return MID.test(own) || (graded && SECOND_GRADE.test(own)) ? "mid" : null;
}

// A person's level, or a title's where one is needed: "mid" when nothing says otherwise.
export const seniorityOf = (title: string): Seniority => titleLevel(title) ?? "mid";

export type LevelFacts = {
  board?: Seniority | null;
  // The board files the job as an internship.
  internship?: boolean;
  years?: YearsAsked | null;
  // The post says no experience is needed (saysNoExperience).
  open?: boolean;
};

// A job's level: its title's, else the one its board gives, else the years its post asks for, else none.
// A board's "director" or "manager" counts only for a title that manages (boards file sales representatives and
// analysts as directors), and its "intern" only for a job it also files as an internship (boards file any entry-level
// job as one).
export function jobSeniority(
  title: string,
  { board = null, internship = false, years = null, open = false }: LevelFacts = {},
): Seniority | null {
  if (ANY_LEVEL.test(title)) return null;
  const said = titleLevel(title);
  const text = said === null || said === "junior" ? titleText(title) : "";
  const weak = said === "junior" && WEAK_JUNIOR.test(text) && !JUNIOR_WORD.test(text);
  if (said !== "director" && said !== "lead" && OPEN_RANK.test(title)) return null;
  if (said && !weak) return said;
  const given = boardLevel(text, board, internship);
  const level = given ?? (years ? levelOfYears(years) : open || weak ? "junior" : null);
  // A head of something, at a level the title doesn't say: "Head Thermal Generation Italy, 15 years".
  if (years && said === null && given === null && /\bhead\b(?! (?:start|&|and)\b)/.test(text))
    return null;
  // Neither a first job nor a rank: "Kitchen Manager, 1 year of experience", "Research Associate, 5+ years".
  if (level === "junior" && !weak && (EXPERIENCED.test(text) || managesPeople(title, text)))
    return null;
  return weak && level === "senior" ? null : level;
}

const managesPeople = (title: string, text: string) =>
  (MANAGES.test(text) && !/\baccount manager\b/.test(text)) || MANAGES_CJK.test(title);

function boardLevel(text: string, board: Seniority | null, internship: boolean): Seniority | null {
  if (board === "intern") return internship ? "intern" : "junior";
  if (board !== "lead" && board !== "director") return board;
  return MANAGES.test(text) && !INDIVIDUAL.test(text) && !ACCOUNT_MANAGER.test(text)
    ? "lead"
    : null;
}

export const SENIORITY_RANK: Record<Seniority, number> = {
  intern: 0,
  junior: 1,
  mid: 2,
  senior: 3,
  lead: 4,
  director: 5,
};

export function seniorityForYears(years: number): Seniority {
  if (years < 2) return "junior";
  if (years < 5) return "mid";
  return "senior";
}

// The years a post asks for, over all its lines: "5-10 years in sales, 1 year with AI tools" is 1 and 5. most is the
// highest first figure, top the highest figure of a range. either: the figures are choices ("Bachelor's and 6 years, or
// Master's and 4"), not one overall and one for a part of it.
export type YearsAsked = { least: number; most: number; top: number; either: boolean };

// The years overall decide, which is the highest figure. None where the choices or the range span levels.
function levelOfYears({ least, most, top, either }: YearsAsked): Seniority | null {
  if (most >= 5) return least < 5 && either ? null : "senior";
  // "1 year with a degree or 3 without".
  if (top >= 8 || (least < 2 && most >= 2 && either)) return null;
  return most < 2 && top <= 3 ? "junior" : "mid";
}

const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const NUMBER = NUMBERS.join("|");
const YEARS_WORD = String.raw`(?:years?|yrs?)(?:\(s\))?['’]?`;
// "Two (2) years", "five or more years", "3 (three) years" as figures.
const SPELLED = new RegExp(
  String.raw`\b(${NUMBER})\b(?:\s*\((\d{1,2})\)|(?=\s?(?:\+|plus |or more |to (?:${NUMBER}|\d{1,2}) |full )?\s?(?:years?|yrs?)\b))|\b(\d{1,2})\s*\((?:${NUMBER})\)`,
  "gi",
);
// "två års erfarenhet", "drei Jahre Berufserfahrung", "cinco años de experiencia".
const OTHER_NUMBERS: Readonly<Record<string, number>> = {
  ...{ två: 2, tre: 3, fyra: 4, fem: 5, zwei: 2, drei: 3, vier: 4, fünf: 5, deux: 2, trois: 3 },
  ...{ quatre: 4, cinq: 5, dos: 2, tres: 3, cuatro: 4, cinco: 5, dois: 2, três: 3, twee: 2 },
};
const OTHER_SPELLED = new RegExp(
  String.raw`(?<!\p{L})(${Object.keys(OTHER_NUMBERS).join("|")})(?=\s(?:\(\d\)\s)?(?:års?|jahren?|ans|años|anos|jaar)(?!\p{L}))`,
  "giu",
);
// Most posts are in English: a quick look first saves them the slower search.
const OTHER_YEARS = /\s(?:[åÅ]r|[jJ]ahr|ans\s|a[nñ]os|jaar)/;
function figures(post: string): string {
  const text = post.replace(
    SPELLED,
    (_, word: string, digits?: string, first?: string) =>
      first ?? digits ?? String(NUMBERS.indexOf(word.toLowerCase()) + 1),
  );
  if (!OTHER_YEARS.test(text)) return text;
  return text.replace(OTHER_SPELLED, (word) => String(OTHER_NUMBERS[word.toLowerCase()]));
}

const COUNT = String.raw`(?<![\d.,$€£-])\(?(\d{1,2})\)?\s*(?:\+|plus|\(s\)|or more)?\s*(?:(?:-|–|—|to|or|a|à|bis|ou|o|e|y|até)\s*(\d{1,2})\)?\s*)?\+?\s*`;
const YEARS_THEN = new RegExp(
  String.raw`${COUNT}${YEARS_WORD}(?=(?:\s+of)?(?:\s+[\w/&+,'’()-]+){0,6}?\s+(?:experience|exp\b))`,
  "gi",
);
const THEN_YEARS = new RegExp(
  String.raw`\bexperience(?: required| needed| level)?\s*[:–-]\s*(?:minimum |min\.? |at least )?(?:of )?${COUNT}(?:years?|yrs?)\b`,
  "gi",
);
// A line of its own that says what in, not "experience": "- 5+ years in B2B sales", "At least 3 years as a nurse".
const LINE_YEARS = new RegExp(
  String.raw`(?<=^[^\p{L}\d\n]*(?:(?:at least|(?:a )?minimum(?: of)?|min\.?|you have|you['’]ve|typically|approximately|around|required|experience|exp)[:.]? (?:- )?){0,3}~?)${COUNT}(?:years?|yrs?)['’]?\s+(?:in(?! (?:a row|business(?! [a-z])|operation\b|the making|the market|total))|as an?|with|building|working|leading|managing|designing|developing|running|of (?:hands[- ]on|proven|progressive|professional|full|software|work|sales|product|direct))\b`,
  "gimu",
);
// "5+ años de experiencia", "3 anos de experiência", "5 ans d'expérience", "mindestens 5 Jahre Berufserfahrung",
// and the other way round: "experiencia mínima de 3 años", "Erfahrung von mindestens 3 Jahren".
const EXPERIENCE = String.raw`(?:experiencias?|experi[eê]ncia|exp[ée]riences?|\p{L}*erfahrung(?:en)?|esperienza|ervaring|erfarenhet|erfaring|do[śs]wiadczeni[ae])`;
const YEAR = String.raw`(?:años?|anos?|ans?|ann[ée]es?|jahre?n?|ann[io]|jaar|års?|lata?)`;
const FOREIGN_YEARS_THEN = new RegExp(
  String.raw`${COUNT}${YEAR}(?!\p{L})(?=(?:[\s'’]+[\p{L}\p{N}/&+'’-]+){0,6}?[\s'’]+${EXPERIENCE}(?!\p{L}))`,
  "giu",
);
const FOREIGN_THEN_YEARS = new RegExp(
  String.raw`(?<!\p{L})${EXPERIENCE}(?:\s+\p{L}+){0,4}?\s*[(:]?\s*${COUNT}${YEAR}(?!\p{L})`,
  "giu",
);
// "実務経験3年以上", "3年以上の経験", "1-3年工作经验", "경력 3년 이상".
const CJK_COUNT = String.raw`(?<!\d)(\d{1,2})\s*(?:[~〜～-]\s*(\d{1,2})\s*)?(?:年|년)`;
const CJK_LEAST = String.raw`\s*(?:以上|程度|ほど|이상)`;
const CJK_YEARS = [
  new RegExp(
    String.raw`(?:経験|经验|經驗|경력|경험)[^\n。、\d]{0,8}${CJK_COUNT}${CJK_LEAST}`,
    "gu",
  ),
  new RegExp(
    String.raw`${CJK_COUNT}(?:${CJK_LEAST})?[^\n。、\d]{0,12}(?:経験|经验|經驗|경력|경험)`,
    "gu",
  ),
];
const HAS_CJK = /[年년]/;
const HAS_FOREIGN = new RegExp(String.raw`\d\)?\s*\+?\s*${YEAR}(?!\p{L})`, "iu");
const FULL_WIDTH = /[０-９]/g;
// Not asked of the person: the employer's own age ("With over 10 years of experience, we ..."), a pay scale ("starting
// salary for 0 years of experience"), years in place of a degree ("Diploma or 10 years of experience"), a child's age, and
// years that are only welcome ("5 years of critical care experience preferred").
const OWN_AGE =
  /(?:with|over|our|than|for|has|have|combined|más de|mais de|plus de|über|mehr als|seit|depuis|avec|met|con|med|oltre)\s*(?:over|more than|nearly|almost|m[aá]s de|plus de)?\s*$/i;
const NOT_ASKED =
  /\b(?:salary|pay|rate|wage|stipend|bonus)s?\b[^.\n]*(?:\bfor\s+)?$|\b(?:degree|diploma|ged|bachelor['’]?s?|master['’]?s?)\b[^.;\n]{0,40}\bor(?: at least| a? ?minimum(?: of)?)?[\s–-]*$|\b(?:less than|fewer than|up to(?: and including)?)\s*$|\bsubstitut\w*\b[^.;\n]{0,50}$|(?:^|\s)(?:aged?|ages|åldrarna|alter von|âgée?s? de)\s*$|\b(?:within|after|every)(?: the)?(?: first| last)?\s*$|(?:\b(?:preferred(?! (?:with|and)\b)(?<!\b(?!(?:is|are|with|and|or|a)\b)[\w)]+ preferred(?= $))|preferably|ideally|bevorzugt|idealerweise|gerne|idéalement|idealmente|desirable|desired)|歓迎|尚可)[^.,;•)\n-]{0,30}$|\b(?:preferably|ideally|idealerweise|idéalement|idealmente),[^.,;•)\n-]{0,30}$/i;
// Said of the years themselves: "5+ years of sales experience, SaaS preferred" asks for five.
const WISH = String.raw`(?:preferred|preferable|a plus|desired|desirable|nice to have|an asset|a bonus|advantageous|an advantage|von vorteil|wünschenswert|bevorzugt|souhaitée?s?|appréciée?s?|deseable|desejável|meriterande|in lieu of (?:a |the )?(?:degree|education))`;
const WISHED = new RegExp(
  String.raw`^(?:(?!experience\b)[^\n.;•]){0,90}(?:\bexperience\b(?:[^\n.;•,(]{0,60}|\s*\(\s*))?\b${WISH}(?!\p{L})|^[^\n。・■●◆【]{0,40}(?:歓迎|尚可|あれば|优先|優先|우대)`,
  "iu",
);
// The lines under "Preferred Qualifications" or "歓迎スキル", up to the next heading. A post whose only list is its
// "Desired skills" asks for them.
const WISH_HEADING =
  /\b(?:preferred|desired|desirable|additional|bonus|optional|nice[- ]to[- ]have|good[- ]to[- ]have)\s+(?:qualifications?|skills?|experiences?|requirements?|attributes|criteria)(?:\s*(?:&|and|\/|or|,)\s*\w+)*\s*(?::|\n)|(?:^|\n)[^\p{L}\n]*(?:nice[- ]to[- ]haves?|good[- ]to[- ]haves?|bonus(?: points)?(?: if you(?: have)?)?|preferred|desired|desirable|(?:it['’]s |would be )?a plus(?: if)?|pluses)[^\p{L}\n]*(?:\n|$)|歓迎[^\n。]{0,10}(?:\n|】|＞|>|：|:)|尚可】|あると良い|우대\s?(?:사항|조건)/giu;
const NEED_HEADING =
  /\b(?:required|minimum|basic|must[- ]haves?|mandatory|essential|requirements|responsibilities|(?<!(?:preferred|desired|additional|bonus|optional) )qualifications)\b[^\n.:]{0,40}(?::|\n)|(?:^|\n)[^\p{L}\n]*(?:(?:work|professional|relevant|years of) )?(?:experience|education|competencies|certifications?)\b[^\n.,:]{0,12}(?::|\n)|必須|応募資格|応募条件|자격\s?요건|필수/iu;
const SECTION_CHARS = 900;

function underWish(text: string, at: number): boolean {
  const from = Math.max(0, at - SECTION_CHARS);
  const before = text.slice(from, at);
  let start = -1;
  let end = -1;
  for (const match of before.matchAll(WISH_HEADING)) {
    start = match.index;
    end = start + match[0].length;
  }
  if (end < 0 || NEED_HEADING.test(before.slice(end))) return false;
  return NEED_HEADING.test(text.slice(0, from + start));
}

const CHOICE = /(?:\bor\b|\boder\b|\bou\b|\/)[^\n.;]{0,140}$/i;
const CHOICE_OF_DEGREE = /\bor (?:an? )?[^\n.;,]{0,40}\b(?:degree|diploma|bachelor|master|ph\.?d)/i;
const PART_OF_IT = /\b(?:including|plus|of which|with|and)\b(?: at least| a minimum of)?\s*$/i;
const DEGREE =
  /\b(?:degree|diploma|bachelor\w*|master\w*|ph\.?d|doctorate|ged|bsn|msn|adn|b\.?[as]\.?|m\.?s\.?)\b/i;
const NAMED_LEVEL =
  /\b(?:junior|entry|mid|intermediate|senior|principal|level \d|associate)(?:[- ]level)?\s*[:(–-]?\s*$/i;
const IN_LIEU = /\b(?:in lieu|absence|instead|in place) of\b/i;

type Asked = { at: number; end: number; years: number };

// Whether figures on both sides of five are choices: joined by "or", one for each degree or level, or wished for.
function areChoices(text: string, asked: Asked[]): boolean {
  let degrees = 0;
  let levels = 0;
  for (const [i, { at }] of asked.entries()) {
    const before = text.slice(Math.max(0, at - 70), at);
    if (IN_LIEU.test(before)) return true;
    if (DEGREE.test(before)) degrees++;
    if (NAMED_LEVEL.test(before)) levels++;
    if (i === 0) continue;
    const between = text.slice(asked[i - 1]!.end, at);
    if (between.length < 260 && CHOICE.test(between) && !PART_OF_IT.test(between)) return true;
    if (between.length < 500 && /\bOR\b/.test(between)) return true;
    if (between.length < 160 && CHOICE_OF_DEGREE.test(between)) return true;
    // "3+ years in sales. Ideally you have 7+".
    if (asked[i]!.years >= 5 && /\b(?:prefer|ideal|desir|bonus|nice to)/i.test(before)) return true;
  }
  return degrees > 1 || levels > 0;
}
const YEARS_MOST = 15;
// "2 years of direct care experience OR an Associate's degree": a graduate needs none.
const OR_DEGREE =
  /^[^\n.;•\d]{0,90}\bor (?:an? |the )?(?:(?:equivalent|relevant|related|completed|accredited|university|college|graduate) )?(?:(?:associate|bachelor|master)['’]?s?(?: or (?:bachelor|master)['’]?s?)? )?(?:degree|diploma)\b(?![^\n.;•]{0,80}\d)/i;
// "We welcome candidates at various experience levels for this role."
const OPEN_LEVELS =
  /\b(?:of|at|from|with) (?:all|any|various|multiple) (?:experience levels|levels of experience)\b/i;

export function yearsAsked(post: string): YearsAsked | null {
  const cjk = HAS_CJK.test(post);
  const text = figures(
    cjk ? post.replace(FULL_WIDTH, (digit) => String(digit.charCodeAt(0) - 0xff10)) : post,
  );
  const asked: Asked[] = [];
  let top = 0;
  for (const pattern of [
    YEARS_THEN,
    THEN_YEARS,
    LINE_YEARS,
    ...(HAS_FOREIGN.test(text) ? [FOREIGN_YEARS_THEN, FOREIGN_THEN_YEARS] : []),
    ...(cjk ? CJK_YEARS : []),
  ]) {
    for (const match of text.matchAll(pattern)) {
      const years = Number(match[1]);
      if (years > YEARS_MOST) continue;
      const at = match.index;
      const end = at + match[0].length;
      const before = text.slice(Math.max(0, at - 60), at);
      if (NOT_ASKED.test(before) || (years >= 8 && OWN_AGE.test(before))) continue;
      const after = text.slice(end, end + 200);
      if (WISHED.test(after.slice(0, 120)) || OR_DEGREE.test(after) || underWish(text, at))
        continue;
      asked.push({ at, end, years });
      top = Math.max(top, years, Number(match[2] ?? 0));
    }
  }
  if (asked.length === 0 || OPEN_LEVELS.test(text)) return null;
  const least = Math.min(...asked.map((ask) => ask.years));
  const most = Math.max(...asked.map((ask) => ask.years));
  const either =
    ((least < 5 && most >= 5) || (least < 2 && most >= 2)) &&
    areChoices(
      text,
      asked.sort((a, b) => a.at - b.at),
    );
  return { least, most, top, either };
}

export const minYearsOf = (text: string): number | null => yearsAsked(text)?.least || null;

// Said of the job as a whole: "cannabis experience is not required" names one field and says nothing about the rest.
const NO_EXPERIENCE =
  /\bno (?:(?:prior|previous|past|work|professional|formal|relevant) )*experience (?:is |are )?(?:needed|required|necessary)\b(?! (?:in|with|of)\b| for (?:all|our|the \w+ (?:interns|students))\b)|(?<=^|[.!?;:•*\n–-]\s*)(?:(?:prior|previous|work) )*experience (?:is )?not (?:required|necessary|needed)\b(?! (?:in|with|of)\b)|\b(?<!\b(?:not|isn['’]t|beyond|than|above) )(?:this is an|for an|seeking an|hiring an) entry[- ]level (?:position|role|job|opportunity)\b|\bkeine (?:vorkenntnisse|berufserfahrung|erfahrung) (?:erforderlich|notwendig|nötig)|\bd[ée]butant(?:s|e|\(e\))? accept[ée]|\bexperience(?: required)?: less than (?:1|one) year\b|\baucune exp[ée]rience (?:(?:pr[ée]alable|professionnelle|ant[ée]rieure) )*(?:n['’]est )?(?:requise|n[ée]cessaire|exig[ée]e|demand[ée]e)|\bexp[ée]rience non (?:requise|exig[ée]e|n[ée]cessaire)|\bno (?:se (?:requiere|necesita)|es necesaria?) (?:tener |contar con )?experiencia\b|\bn[ãa]o (?:[ée] necess[áa]ri[oa]|exige|requer)(?: ter)? experi[êe]ncia|\bingen erfarenhet krävs|\bgeen ervaring (?:nodig|vereist)|\bnessuna esperienza richiesta|(?:(?<!\p{L})(?:完全)?|職種)未経験者?(?:歓迎|OK|可)/imu;

// A quick look for its words first: the rule itself is slow on a long post.
const OPENING =
  /experience (?:is |are )?(?:not )?(?:needed|required|necessary)|entry.level|(?:erforderlich|notwendig|nötig)|accept[ée]|less than (?:1|one) year|aucune exp|exp[ée]rience non|no (?:se|es) (?:requiere|neces)|n[ãa]o (?:[ée] neces|exige|requer)|erfarenhet krävs|geen ervaring|nessuna esperienza|未経験/i;
// "1年以上" (a year or more): a Japanese post then opens one task to beginners, not the job.
export const saysNoExperience = (text: string): boolean =>
  OPENING.test(text) && NO_EXPERIENCE.test(text) && !/[1-9１-９]\s?年以上/.test(text);
