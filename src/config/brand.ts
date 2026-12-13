export const BRAND = {
  name: "Otto Sensei",
  shortName: "Otto",
  mascotName: "Otto",
  tagline: "Your whole job hunt, in one place.",
  description:
    "Otto finds jobs that fit your resume every day. His Chrome extension shows your match on any job post and fills in the application for you to check and send.",
  supportEmail: "hello@ottosensei.com",
} as const;

// Otto Sensei's LinkedIn Page: the site footers link it, so visitors can follow it.
export const LINKEDIN_URL = "https://www.linkedin.com/company/ottosensei";

// Otto Sensei's own profiles, for the Organization's sameAs; X and YouTube join once the owner confirms their URLs.
export const BRAND_PROFILES: readonly string[] = [LINKEDIN_URL];
