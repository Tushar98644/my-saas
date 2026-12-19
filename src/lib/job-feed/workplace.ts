// Remote, hybrid or on-site, from a job's title and location text when its board leaves the field empty or defaults
// it: "Lead Software Engineer (Remote)", "Data Analyst - Hybrid", "Remote · Germany".

// Remote work words; "Remote Sensing Scientist" and "Remote Pilot" name the work, not where it's done.
const REMOTE = /\b(?:remote(?:ly)?|work from home|wfh|home[- ]based|telecommute|telework)\b/;
const NOT_WORKPLACE =
  /\bremote(?:ly)?[- ](?:sensing|pilot(?:ed|s)?|operated|operations? center|control|vehicles?|systems? engineer)\b/g;
const NOT_REMOTE = /\b(?:not|no|non)[- ]remote\b|\bon[- ]?site\b|\bin[- ](?:office|person)\b/;
const HYBRID =
  /\bhybrid\b(?![- ](?:cloud|vehicles?|electric|apps?|applications?|mobile|it\b|infrastructure|integration|systems?|power|energy|cars?|powertrain|work(?:force)? management))/;

// Rows read back without their text (board/data.ts, from the database) have none.
const lower = (text: string | undefined) => (text || "").toLowerCase().replace(NOT_WORKPLACE, " ");

export function titleSaysHybrid(title: string): boolean {
  return HYBRID.test(lower(title));
}

// Remote in the title, unless it also says hybrid or on-site.
export function titleSaysRemote(title: string): boolean {
  const text = lower(title);
  return REMOTE.test(text) && !HYBRID.test(text) && !NOT_REMOTE.test(text);
}

const LOCATION_REMOTE =
  /\b(?:remote(?:ly)?|anywhere|work from home|wfh|home[- ]based|distributed)\b/;

export function locationSaysRemote(location: string): boolean {
  const text = lower(location);
  return LOCATION_REMOTE.test(text) && !HYBRID.test(text) && !NOT_REMOTE.test(text);
}
