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

export const FUNCTIONS: readonly (readonly [RegExp, string, string | null])[] = [
  [/\b(?:talent|recruit\w*|people|hr|human resource|workforce)\b/, HR_MANAGER, HR],
  [/\b(?:payroll)\b/, "11-3111.00", "43-3051.00"],
  [/\b(?:learning|training|enablement|instructional)\b/, "11-3131.00", "13-1151.00"],
  [
    /\b(?:customer success|client success|account management|renewal)\b/,
    CUSTOMER_SUCCESS,
    CUSTOMER_SUCCESS,
  ],
  [
    /\b(?:support|customer service|customer care|customer experience|cx|member service|player experience)\b/,
    "43-1011.00",
    CUSTOMER_SERVICE,
  ],
  [/\b(?:security|trust and safety|fraud|risk|dispute)\b/, "11-3021.00", "13-2054.00"],
  [
    /\b(?:legal|compliance|privacy|regulatory|kyc|aml|sanction|licensing)\b/,
    "11-9199.02",
    "13-1041.00",
  ],
  [
    /\b(?:tax|treasury|accounting|account payable|account receivable|revenue accounting|audit|controller)\b/,
    "11-3031.00",
    "13-2011.00",
  ],
  [
    /\b(?:finance|financial|fp and a|investor relation|corporate development|pricing)\b/,
    "11-3031.00",
    "13-2051.00",
  ],
  [/\b(?:procurement|purchasing|sourcing|vendor|supplier)\b/, "11-3061.00", "13-1023.00"],
  [
    /\b(?:supply chain|logistic|fulfillment|warehouse|transportation|fleet|shipping|freight|inventory|last mile|delivery)\b/,
    "11-3071.00",
    "13-1081.00",
  ],
  [/\b(?:facility|facilities|workplace|real estate)\b/, "11-3013.00", "11-3013.00"],
  [
    /\b(?:clinical|nursing|patient|medical|health|care|pharmacy|provider network|credentialing)\b/,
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
    /\b(?:marketing|brand|content|communication|comm|social media|community|pr|growth|demand|lifecycle|creative|copy|campaign|influencer|seo|ppc|paid media)\b/,
    "11-2021.00",
    "13-1161.00",
  ],
  [/\b(?:partnership|partner|alliance|channel|ecosystem)\b/, PARTNERSHIPS, PARTNERSHIPS],
  [
    /\b(?:sale|business development|commercial|account|revenue|gtm|go to market|enterprise|key account)\b/,
    SALES_MANAGER,
    TECH_SALES,
  ],
  [
    /\b(?:engineering|software|platform|infrastructure|technology|technical|it|developer|cloud|devops|systems|ai|machine learning)\b/,
    "11-3021.00",
    USER_SUPPORT,
  ],
  [
    /\b(?:data|analytic|insight|business intelligence|bi|measurement|research)\b/,
    "11-3021.00",
    "15-2051.01",
  ],
  [/\b(?:product)\b/, PRODUCT_MANAGER, PRODUCT_MANAGER],
  [/\b(?:design|ux|ui|user experience)\b/, "27-1011.00", UX],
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
