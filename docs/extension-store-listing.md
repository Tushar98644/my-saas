# Chrome Web Store listing (draft)

**Name:** Otto: Resume Match & Job Application Autofill

The name says the free match first, then "autofill", the word people type into the store and into Google (owner's decision, 2026-12-24, for 0.2.9). Fill with Otto is part of Otto Pro, and the summary says so in the same breath. No site names (see the 2026-11-24 rejection below) and no keyword lists. Every rename goes back through review. Otto for Chrome stays the product's name on the site.

**Summary** (132 characters at most): See how your resume matches a job post and whether you can take the job. Save jobs, and autofill job applications with Otto Pro.

The extension has no tailoring of its own (tailoring is on the site; Fill attaches the tailored copy), so the name and summary never promise it. Changed 2026-12-16 for 0.2.8: the summary names Save and Fill, and the description lists every feature, free and Pro. Changed 2026-12-24 for 0.2.9: the name and the summary say "autofill". Not used: "Workday" in the summary, which people also search for, because one refused listing costs days of review; the full list of hiring systems is on /chrome-extension. The store went from 0.2.7 to 0.2.9: 0.2.8 was built but never published, so 0.2.9 also brings its four languages (Italian, Japanese, Korean, Dutch) and every description has to be pasted again. The 0.2.9 package is the 0.2.8 package with only the name, the summary and the version changed, because a build from that day's source had a page script twice the size. That is fixed in the source for 0.2.10: the match no longer imports the role code (job-title lists of eight languages) or the resume schema check.

**Category:** Productivity › Workflow & Planning. **Language:** English. Translated listings: [Spanish](extension-store-listing.es.md), [Portuguese–Brazil](extension-store-listing.pt-BR.md), [French](extension-store-listing.fr.md), [German](extension-store-listing.de.md); the name and summary in each come from `extension/_locales`. The same text fills the Microsoft Edge Add-ons listing.

**Homepage:** https://www.ottosensei.com · **Support:** https://www.ottosensei.com (support email in the footer) · **Privacy policy:** https://www.ottosensei.com/privacy

## Description

No lists of job site or company names: the first version listed hiring systems by name and the store rejected it as keyword spam (2026-11-24).

Otto shows how your resume matches a job post while you read it. With Otto Pro it also autofills the application form, and you check it and press Submit.

Open a job post on a job site or a company's careers page. A small Otto badge appears in the corner, with no click:

- The role and the company.
- How many of the post's skills your resume shows, such as "7 of 9 skills found", and the ones it's missing.
- Whether you can take the job, or a warning such as "Needs US work authorization".

Then one click: Save adds the job to your Otto board, with a copy of the post, because posts get taken down.

Fill with Otto (Pro) fills in application forms from your resume and the answers you saved, and attaches your resume: the copy you tailored for that job in Otto, if you made one. Draft with Otto writes a first answer to each written question from your resume and the post, for you to edit. Your saved answers live in your account, so every browser has them. You check everything and press Submit yourself: Otto never sends an application and never answers self-identification or consent questions. When the company's page thanks you, Otto adds the application to your board.

To have Otto open by itself on job posts and application forms on any site, press "Let Otto open on every job site" once and allow it. Otto reads a page only to see whether it's a job post. On a page where Otto doesn't open, press its button in the toolbar and select the job post's text.

The match runs on your computer. Checking a post sends nothing anywhere; only Save and Fill talk to your Otto account.

Free: the badge, the match, the work-rights line and Save. Otto Pro adds Fill with Otto, Draft with Otto and saved answers.

Needs a free Otto Sensei account: the extension opens the connect page when you add it.

## Images

| Asset                                         | File                                                                                                                                                                                                                                                  |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Store icon, 128×128 (96×96 art, 16 px margin) | `icons/128.png`                                                                                                                                                                                                                                       |
| Small promo tile, 440×280                     | `icons/promo-440x280.png`                                                                                                                                                                                                                             |
| Marquee promo tile, 1400×560 (optional)       | `icons/promo-1400x560.png`                                                                                                                                                                                                                            |
| Screenshots, 1280×800                         | `screenshots/1-fill.png`, `2-match.png`, `3-rights.png`, `4-connect.png`, in that order (4K masters in `screenshots/4k/`). Raw shots come from `bun extension/scripts/store-shots.ts`, then each sits under a short headline on the paper background. |
