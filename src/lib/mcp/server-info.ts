export const OTTO_JOBS_SERVER = {
  name: "otto-jobs",
  title: "Otto Jobs",
  version: "1.1.0",
  description:
    "Search open jobs listed on Otto Sensei and see which companies are hiring for a role or skill.",
};

export const OTTO_JOBS_PATH = "/api/mcp";

export const COMPANIES_HIRING_TOOL = "companies_hiring";

export function claudeCodeCommand(url: string): string {
  return `claude mcp add --transport http ${OTTO_JOBS_SERVER.name} ${url}`;
}
