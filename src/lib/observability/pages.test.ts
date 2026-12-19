import { describe, expect, it } from "vitest";
import { ROUTES } from "@/components/site/routes";
import { BOARD_PATHS, SEO_PATHS } from "@/lib/seo-pages/paths";
import { isAppPage } from "./pages";

describe("isAppPage", () => {
  it.each([
    ROUTES.studio,
    ROUTES.dashboard,
    ROUTES.dashboardJobs,
    ROUTES.dashboardApplications,
    "/dashboard/applications/abc/prep",
    ROUTES.account,
    ROUTES.login,
  ])("counts %s as the app", (path) => {
    expect(isAppPage(path)).toBe(true);
  });

  it.each([
    ...Object.values(BOARD_PATHS).filter((path) => path !== BOARD_PATHS.signIn),
    ...Object.values(SEO_PATHS),
    ROUTES.privacy,
    ROUTES.terms,
    "/reminder",
    "/p/jane-doe",
    "/s/abc123",
    "/studio-tips",
    "/logins",
  ])("leaves %s out", (path) => {
    expect(isAppPage(path)).toBe(false);
  });
});
