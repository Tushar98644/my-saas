// The job board's made-up companies and jobs (e2e/seed.ts saves them). None is a marketing job, so the sample resume's
// matches stay the ones a spec adds itself (jobs-feed.ts).

export type BoardCompany = { token: string; name: string };
export type BoardSeed = {
  id: string;
  company: string;
  title: string;
  location: string;
  remote?: boolean;
  hoursAgo: number;
  text: string;
};

export const BOARD_COMPANIES: readonly BoardCompany[] = [
  { token: "harbourclinic", name: "Harbour Clinic" },
  { token: "lumenworks", name: "Lumenworks" },
  { token: "oakandrail", name: "Oak and Rail" },
];

const CLINIC =
  "Care for patients on a busy ward. You keep records, give medication and work with doctors. Needs patient care, a nursing licence and calm under pressure.";
const SOFTWARE =
  "Build and run our product. You write TypeScript, Go and PostgreSQL, review code and ship every week. Needs software engineering experience.";
const DEPOT =
  "Drive a set route, load and unload, and keep the van in order. Needs a clean driving licence.";

export const NURSE_BERLIN: BoardSeed = {
  id: "9001",
  company: "Harbour Clinic",
  title: "Registered Nurse",
  location: "Berlin, Germany",
  hoursAgo: 3,
  text: `${CLINIC}\nThis is an on-site job.\nSalary: €48,000 - €56,000 per year`,
};

export const ENGINEER_REMOTE: BoardSeed = {
  id: "9101",
  company: "Lumenworks",
  title: "Senior Backend Engineer",
  location: "Remote - Germany",
  remote: true,
  hoursAgo: 5,
  text: `${SOFTWARE}\nSalary: €85,000 - €105,000 per year`,
};

// Enough jobs for a second page of the list (20 to a page).
const DEPOTS = ["London, UK", "Manchester, UK", "Leeds, UK", "Bristol, UK"];

export const BOARD_JOBS: readonly BoardSeed[] = [
  NURSE_BERLIN,
  {
    id: "9002",
    company: "Harbour Clinic",
    title: "Senior Nurse, Night Shift",
    location: "Berlin, Germany",
    hoursAgo: 30,
    text: CLINIC,
  },
  {
    id: "9003",
    company: "Harbour Clinic",
    title: "Pediatric Nurse",
    location: "London, UK",
    hoursAgo: 52,
    text: CLINIC,
  },
  ENGINEER_REMOTE,
  {
    id: "9102",
    company: "Lumenworks",
    title: "Frontend Engineer",
    location: "Berlin, Germany",
    hoursAgo: 28,
    text: SOFTWARE,
  },
  {
    id: "9103",
    company: "Lumenworks",
    title: "Data Engineer",
    location: "New York, NY",
    hoursAgo: 76,
    text: `${SOFTWARE}\nSalary: $140,000 - $170,000 per year`,
  },
  ...Array.from({ length: 20 }, (_, index): BoardSeed => ({
    id: String(9201 + index),
    company: "Oak and Rail",
    title: `Delivery Driver, Route ${index + 1}`,
    location: DEPOTS[index % DEPOTS.length]!,
    hoursAgo: 100 + index * 7,
    text: DEPOT,
  })),
];
