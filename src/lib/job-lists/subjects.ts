// What the job list pages (/jobs/<subject>, /jobs/<subject>/<place>) are about: kinds of job first, then roles, each
// with the board's own filters, so a page counts and lists exactly what the board shows for the same choice.
// No imports: next.config.ts reads the slugs.

export type Subject = {
  slug: string;
  // "Registered nurse" in "Registered nurse jobs in Canada"; a kind's own words are in lists.ts.
  name: string;
  params: Readonly<Record<string, string>>;
  field: Field | "kind";
};

export const FIELDS = [
  "Software and data",
  "Health and care",
  "Sales and marketing",
  "Business and finance",
  "Office and support",
  "Engineering and trades",
  "Shops, food and driving",
  "Teaching, science and design",
] as const;
export type Field = (typeof FIELDS)[number];

// One role a line: the name people search for. The board reads it as the occupation, so close titles count too.
const ROLES: Record<Field, string> = {
  "Software and data": `Software engineer
Frontend engineer
Backend engineer
Full stack engineer
DevOps engineer
Data engineer
Data scientist
Data analyst
Machine learning engineer
AI engineer
Cloud engineer
Platform engineer
Site reliability engineer
Security engineer
Systems engineer
Network engineer
QA engineer
Android engineer
iOS engineer
Embedded software engineer
Solutions architect
Engineering manager
IT support specialist
Business intelligence analyst
Salesforce developer`,
  "Health and care": `Registered nurse
Nurse practitioner
Nursing assistant
Medical assistant
Physical therapist
Occupational therapist
Speech-language pathologist
Respiratory therapist
Physician
Physician assistant
Pharmacist
Pharmacy technician
Dental assistant
Dental hygienist
Dentist
Phlebotomist
Radiologic technologist
Surgical technologist
Caregiver
Home health aide
Social worker
Counselor
Psychologist
Veterinarian
Dietitian
Paramedic`,
  "Sales and marketing": `Sales manager
Sales representative
Account executive
Account manager
Sales development representative
Business development manager
Sales engineer
Customer success manager
Marketing manager
Product marketing manager
Marketing specialist
Content marketing manager
SEO specialist
Social media manager
Growth manager`,
  "Business and finance": `Project manager
Program manager
Product manager
Product owner
Business analyst
Accountant
Financial analyst
Auditor
Controller
Finance manager
Payroll specialist
Recruiter
HR manager
HR business partner
Compliance officer
Legal counsel
Paralegal
Operations manager
Supply chain manager
Consultant
Buyer`,
  "Office and support": `Administrative assistant
Executive assistant
Receptionist
Office manager
Customer support specialist
Technical support engineer
Data entry clerk
Project coordinator`,
  "Engineering and trades": `Mechanical engineer
Electrical engineer
Civil engineer
Manufacturing engineer
Industrial engineer
Process engineer
Electrician
Maintenance technician
Machinist
Welder
Carpenter
Plumber
HVAC technician
Construction manager
Production supervisor
Automotive technician`,
  "Shops, food and driving": `Truck driver
Delivery driver
Warehouse associate
Forklift operator
Cashier
Store manager
Retail associate
Chef
Cook
Barista
Bartender
Housekeeper
Janitor
Security guard`,
  "Teaching, science and design": `Teacher
Tutor
Research scientist
Research associate
Laboratory technician
Chemist
Product designer
UX designer
Graphic designer
Technical writer
Editor
Interpreter`,
};

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const ROLE_SUBJECTS: readonly Subject[] = FIELDS.flatMap((field) =>
  ROLES[field].split("\n").map((name) => ({
    slug: slugify(name),
    name,
    params: { q: name.toLowerCase() },
    field,
  })),
);

// Every job in a place (/jobs/in/germany), and the kinds of job people ask for by name.
export const KIND_SUBJECTS: readonly Subject[] = [
  { slug: "in", name: "", params: {}, field: "kind" },
  { slug: "remote", name: "Remote", params: { workplace: "remote" }, field: "kind" },
  { slug: "visa-sponsorship", name: "Visa sponsorship", params: { visa: "1" }, field: "kind" },
  { slug: "entry-level", name: "Entry-level", params: { level: "junior" }, field: "kind" },
  { slug: "internships", name: "Internships", params: { level: "intern" }, field: "kind" },
  { slug: "part-time", name: "Part-time", params: { type: "part_time" }, field: "kind" },
];

export const REMOTE_PREFIX = "remote-";
// The first part of every list page's address.
export const LIST_SUBJECT_SLUGS: readonly string[] = [
  ...KIND_SUBJECTS.map(({ slug }) => slug),
  ...ROLE_SUBJECTS.flatMap(({ slug }) => [slug, `${REMOTE_PREFIX}${slug}`]),
];
