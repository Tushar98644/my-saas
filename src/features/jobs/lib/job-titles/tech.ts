import TECH from "@/data/job-titles/tech.json";

export type CustomOccupation = {
  code: string;
  name: string;
  zone: number | null;
  close: readonly string[];
  related: readonly string[];
};

export const PRODUCT_MANAGER = "11-X101.00";
export const CUSTOMER_SUCCESS = "41-X101.00";
export const PARTNERSHIPS = "41-X102.00";

export const CUSTOM_OCCUPATIONS: readonly CustomOccupation[] = [
  {
    code: PRODUCT_MANAGER,
    name: "Product Manager",
    zone: 4,
    close: [],
    related: ["15-1299.09", "13-1082.00"],
  },
  {
    code: CUSTOMER_SUCCESS,
    name: "Customer Success Manager",
    zone: 4,
    close: [],
    related: ["43-4051.00", "41-4011.00", "41-3091.00", "15-1232.00"],
  },
  {
    code: PARTNERSHIPS,
    name: "Partnerships Manager",
    zone: 4,
    close: [],
    related: ["41-4011.00", "11-2022.00"],
  },
];

const PROJECT = "13-1082.00";
const TECH_SALES = "41-4011.00";
const SALES_MANAGER = "11-2022.00";
const USER_SUPPORT = "15-1232.00";
const CUSTOMER_SERVICE = "43-4051.00";
const UX = "15-1255.00";
const HR = "13-1071.00";
const HR_MANAGER = "11-3121.00";
const BIZ_OPS = "13-1111.00";
const GENERAL_MANAGER = "11-1021.00";

// Titles people write that O*NET does not list, each with its code; the first code listed for a title wins.
export const TECH_NAMES: readonly (readonly [string, string])[] = TECH.flatMap(({ code, names }) =>
  names.map((name) => [name, code] as const),
);

// Names O*NET lists for one job ("assistant director" of a film) that posts use for any.
export const UNCLEAR_NAMES: ReadonlySet<string> = new Set([
  "assistant manager",
  "assistant director",
  "program director",
  "technical manager",
  "shift supervisor",
  "brainer",
  "content quality specialist",
  "content quality analyst",
  "support coordinator",
  "planning specialist",
  "development technician",
  "tech assistant",
  "surface manager",
  "product consultant",
  "industry consultant",
  "assistant technician",
  "service officer",
  "retention specialist",
  "technical supervisor",
  "technical director",
  "director of technical",
  "activation manager",
  "division director",
  "registration specialist",
  "collection manager",
  "control analyst",
  "business representative",
  "market specialist",
  "relation specialist",
  "site technician",
  "system technician",
  "operation technician",
  "production director",
  "director of production",
  "station manager",
  "information manager",
  "quality analyst",
  "quality control specialist",
  "acquisition manager",
  "product developer",
  "program officer",
  "prep technician",
  "preparation technician",
  "monitoring technician",
  "communication analyst",
  "information specialist",
  "test operator",
  "service clerk",
  "service associate",
  "technical assistant",
  "service worker",
  "scheduling manager",
  "energy consultant",
  "energy advisor",
  "energy specialist",
  "energy manager",
  "field specialist",
  "service operator",
  "control specialist",
  "technical designer",
  "service provider",
  "operator engineer",
  "unit manager",
  "communication assistant",
  "supply technician",
  "service coordinator",
  "commercial technician",
  "field manager",
  "crew leader",
  "shift leader",
  "shift lead",
  "health specialist",
  "para",
  "shift manager",
  "service assistant",
  "business advisor",
  "crime specialist",
  "program administrator",
  "material specialist",
  "transition specialist",
  "project supervisor",
  "technology manager",
  "network manager",
  "network coordinator",
  "system specialist",
  "digital solution manager",
  "technical service specialist",
  "intelligence specialist",
  "optimization analyst",
  "content analyst",
  "field officer",
  // Halves of longer names ("bus driver, school"), or words that say something else than the job.
  ..."airborne,anchor,archer,area,brigadier,buffer,carver,chandler,chemical,children,circulator,collier,commando,connector,consumer,cooler,copilot,cutting,deputy,double,education,evaluator,extra,factor,freezer,governor,helicopter,housing,justice,lander,life,liner,machinery,major,marine,mechanical,medium,missile,model,modeller,monk,navigator,opener,police,pressing,product,register,responder,river,roper,school,scout,seal,sewer,shader,sponsor,springer,starter,superior,surface,surfer,textile,tier,timer,trailer,turner,vendor,webber,wicker,wood,wrangler".split(
    ",",
  ),
]);

export const FUNCTIONS: readonly (readonly [RegExp, string, string | null])[] = [
  [/\b(?:talent|recruit\w*|people|hr|human resource|workforce)\b/, HR_MANAGER, HR],
  [/\b(?:payroll)\b/, "11-3111.00", "43-3051.00"],
  [/\b(?:learning|(?<!in )training|instructional)\b/, "11-3131.00", "13-1151.00"],
  [
    /\b(?:customer success|client success|account management|renewal)\b/,
    CUSTOMER_SUCCESS,
    CUSTOMER_SUCCESS,
  ],
  [
    /\b(?:support|customer advis[eo]r(?! (?:in )?insurance)|customer service|customer care|client care|customer experience|cx|member service|player experience)\b/,
    "43-1011.00",
    CUSTOMER_SERVICE,
  ],
  [/\b(?:fraud|risk|dispute)\b/, "11-3031.00", "13-2054.00"],
  [/\b(?:security|trust and safety)\b/, "11-3013.01", "13-1199.07"],
  [
    /\b(?:legal|compliance|privacy|data protection|regulatory|kyc|aml|sanction|licensing)\b/,
    "11-9199.02",
    "13-1041.00",
  ],
  [
    /\b(?:tax|treasury|accounting|account payable|account receivable|revenue accounting|audit|controller)\b/,
    "11-3031.00",
    "13-2011.00",
  ],
  [
    /\b(?:finance|financial|fp and a|credit (?:management|control|risk|portfolio)|investor relation|corporate development|pricing|revenue (?:cycle|recognition|control|assurance|integrity))\b/,
    "11-3031.00",
    "13-2051.00",
  ],
  [/\b(?:procurement|purchasing|sourcing|vendor|supplier)\b/, "11-3061.00", "13-1023.00"],
  [
    /\b(?:supply chain|logistic|fulfillment|warehouse|transportation|fleet|shipping|freight|inventory|last mile|(?:parcel|home|food|van|truck|route|package|grocery) delivery)\b/,
    "11-3071.00",
    "13-1081.00",
  ],
  [/\breal estate\b/, "11-9141.00", "41-9021.00"],
  [/\b(?:facility|facilities|workplace)\b/, "11-3013.00", "11-3013.00"],
  [/\b(?:health(?: and)? safety|hse|ehs|she manager)\b/, "19-5011.00", "19-5011.00"],
  [/\b(?:demand|supply) planning\b/, "13-1081.00", "13-1081.00"],
  [
    /\b(?:clinical|nursing|patient|medical|health(?! (?:and )?(?:safety|environment))|(?<!oral |hair |skin |personal |home |car |auto )care|pharmacy|provider network|credentialing)\b/,
    "11-9111.00",
    null,
  ],
  [/\b(?:quality|qa|qc)\b/, "11-3051.01", null],
  [/\b(?:production|manufacturing|plant|assembly)\b/, "11-3051.00", "51-1011.00"],
  [/\b(?:event|events|conference|experiential)\b/, "11-2021.00", "13-1121.00"],
  [
    /\b(?:policy|government affair|public affair|public sector|regulatory affair)\b/,
    "19-3094.00",
    "19-3094.00",
  ],
  [
    /\b(?:marketing|brand|content(?! (?:mgmt|management system|acquisition|abstraction))|communication(?! (?:platform|technolog|system|equipment|product|network|infrastructure))|social media|community (?:management|marketing|manager|lead|engagement|relation|event|growth|moderation|outreach|partner|director|specialist)|(?:media|digital|corporate) pr|pr (?:and|manager|executive|specialist|lead|director|influen\w+|account|consultant|coordinator|intern)|(?:head|vp|president|director) (?:of )?growth|growth (?:marketing|lead|associate|specialist|manager|partner|executive|analyst|advisor|strateg\w+|operation|performance|and performance|director|hacker)|demand gen\w*|customer lifecycle|creative(?! writing)|copy|campaign|influencer|seo|ppc|paid media)\b/,
    "11-2021.00",
    "13-1161.00",
  ],
  [
    /\b(?:partnership|partner (?:manage\w*|success|marketing|sale|development|relation\w*|program|account|engagement|operation|strategy|lead|director|specialist|solution|growth|gtm)|alliance|channel|ecosystem)\b/,
    PARTNERSHIPS,
    PARTNERSHIPS,
  ],
  [
    /\b(?:sale|business development|commercial|account|revenue|gtm|go to market|enterprise$|key account)\b/,
    SALES_MANAGER,
    TECH_SALES,
  ],
  [/\b(?:engineering|software|it|cloud|devops)\b/, "11-3021.00", USER_SUPPORT],
  [/\b(?:research)\b/, "11-9121.00", "19-4099.00"],
  [
    /\b(?:data(?! cent)|analytic|insight|business intelligence|bi|measurement|ai|machine learning)\b/,
    "15-2051.00",
    "15-2051.01",
  ],
  [
    /(?<!\b(?:industrial|consumer|drive|medical|food|combination|wood|chemical|finished|dairy|building|financial|retail|electrical|steel|paper|forest|beauty|fresh|drug|credit|alternative) )\bproduct\b(?! (?:quality|validation|specification|costing|qualification|compliance|safety|stewardship|integrity|supply|test|testing|assembly|interface|introduction))/,
    PRODUCT_MANAGER,
    PRODUCT_MANAGER,
  ],
  [
    /\b(?:(?<!solution |ic |signal |circuit |mechanical |electrical |hardware |engineering |silicon |physical |chip |electronics |antenna |pcb |board |power |structural |process |test |work |learning |utility )design|ux|ui|user experience)\b/,
    "27-1011.00",
    UX,
  ],
  [/\b(?:program|project|delivery|pmo|portfolio)\b/, PROJECT, PROJECT],
  [
    /\b(?:strategy|strategic|business operation|bizops|operation|operational|chief of staff|transformation|excellence)\b/,
    GENERAL_MANAGER,
    BIZ_OPS,
  ],
];

export const LEAD_HEADS: ReadonlySet<string> = new Set(
  "manager director head lead leader chief supervisor".split(" "),
);
export const WORK_HEADS: ReadonlySet<string> = new Set(
  "specialist associate analyst coordinator consultant partner advisor adviser strategist executive officer administrator generalist representative agent".split(
    " ",
  ),
);
