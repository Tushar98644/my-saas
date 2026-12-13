# Otto for Chrome

A Manifest V3 extension that meets job seekers on the pages where they read job posts. On a job post it shows a small Otto badge: the role and company, how many of the post's skills the person's resume has and which are missing, and whether they can take the job (place and work rights). Save puts the job in To apply on the Applications board with a copy of the post. The Tailor and Letter buttons were removed in 0.2.5. Since 0.2.6 the badge can also open by itself on job posts and application forms on any site, once the person allows it (see Every job site).

On a Greenhouse, Lever, Ashby or Workday application form, **Fill with Otto** (Pro and Max) fills the form from the resume the person picked and their saved answers, attaches the resume's PDF, and puts a **Draft with Otto** button beside each question to write. The person checks everything and presses Submit themselves: Otto never sends a form, never answers self-identification (gender, race, veteran, disability) or consent questions, and never touches LinkedIn's or Naukri's own Easy Apply. Once the company's page thanks them, the application is added to their board, with an Undo.

## Build

```bash
bun run extension:build        # extension/dist/dev, extension/dist/prod and the store zips
bun extension/build.ts dev     # only the dev build
bun extension/build.ts prod    # only the store build and its Chrome and Edge zips
bun run extension:icons        # redraws extension/store/icons from src/app/icon.svg (commit the PNGs)
```

- **Dev** (`extension/dist/dev`) talks to `http://localhost:3314` (or `OTTO_DEV_ORIGIN=http://localhost:<port>`), keeps a source map and opens its shadow root so browser tests can reach the badge. Its manifest carries a public `key`, which pins the id to `noofbknlfdjpiihgeghjeoalkjlfafeb`; the dev server lets that id call `/api/extension/*`.
- **Store** (`extension/dist/prod`, zipped to `extension/dist/otto-for-chrome-<version>.zip` and `extension/dist/otto-for-edge-<version>.zip`) talks to `https://www.ottosensei.com`, is minified and keeps its shadow root closed. The version comes from `extension/version.json`.

The build is Bun's own bundler: five IIFE bundles (`background.js`, `content.js`, `bridge.js`, `scout.js`, `permission.js`) plus `permission.html`, with the app's pure modules from `extension/src/lib` bundled in. Next never compiles `extension/` (the root `tsconfig.json` excludes it and `.vercelignore` leaves it out of deploys).

## Languages

The extension speaks the browser's language when Otto has it: English, Spanish, Portuguese–Brazil, French and German, everything else English. Its words live in `extension/_locales/<en|es|pt_BR|fr|de>/messages.json` (the build copies the folder) and come through `chrome.i18n`; the manifest's name, description and toolbar title are `__MSG_…__` with `default_locale: "en"`. Code calls `t(key, ...values)` from `extension/src/i18n.ts`, typed by the English file. Chrome has no plurals, so a counted message has `…One` and `…Other` keys and `pluralKey(count, one, other)` picks with the words' own language (the `lang` message). Without `chrome.i18n` (tests), `t` reads the English file the way Chrome does. `extension/src/i18n.test.ts` keeps every locale's keys and placeholders equal to English, the store's length limits, and no markup in any message (they go straight into the badge's HTML); `extension/src/ui/english-golden.test.ts` keeps the English badge byte-identical. Still English: eligibility notes and the place names inside them (from `src/lib/eligibility`), error messages the API sends, and the dev build's name.

## Load it unpacked

1. Run the app on port 3314: `OTTO_PGLITE_DIR=<a scratch copy> node_modules/.bin/next dev -p 3314`.
2. `bun extension/build.ts dev`.
3. Open `chrome://extensions`, turn on **Developer mode** (top right), press **Load unpacked** and pick `extension/dist/dev`.
4. Chrome opens `/extension/connect`. Sign in there and it connects at once.
5. Open a job post (for example a LinkedIn job, a Greenhouse board or a Lever post). After a rebuild, press the reload arrow on the extension's card in `chrome://extensions`.

## Publish to the Chrome Web Store

1. Bump `extension/version.json`, then `bun run extension:build`.
2. In the [Chrome Web Store developer dashboard](https://chrome.google.com/webstore/devconsole), add a new item (first time) or a new package, and upload `extension/dist/otto-for-chrome-<version>.zip`.
3. Fill the listing from `extension-store-listing.md`, the privacy tab from `extension-store-privacy.md` (single purpose, permission justifications, data use) and the images from `extension/store/icons/` plus screenshots at 1280×800.
4. After the first upload the dashboard shows the extension's id. Add it to `STORE_EXTENSION_IDS` in `src/lib/extension/route.ts` (or set `OTTO_EXTENSION_IDS` in Vercel, comma-separated) and deploy, or the API refuses the published extension. Then submit for review.
5. Optional: copy the dashboard's public key (Package → View public key) into the dev manifest's `key` in `extension/manifest.ts`, so unpacked builds share the store id.

## Publish to Microsoft Edge Add-ons

Edge runs the same Manifest V3 package. `edgeManifest()` in `extension/manifest.ts` drops the keys that tie a package to Chrome (`key`, `update_url`); the store build has neither, so both zips hold the same files.

1. In [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/overview), create a new extension (first time) or a new package, and upload `extension/dist/otto-for-edge-<version>.zip`.
2. Fill the listing from the same `extension-store-listing*.md` files and the privacy answers from `extension-store-privacy.md`; the images are the same.
3. After the first upload Partner Center shows the extension's id. Add it to `STORE_EXTENSION_IDS` in `src/lib/extension/route.ts` (or `OTTO_EXTENSION_IDS` in Vercel) and deploy before submitting, or the API refuses the Edge build.

Edge's [developer policies](https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies) say an extension must not reference other browsers (1.1.2), and its privacy policy should mostly speak of Edge (1.5.2). So what Edge shows names no browser: the badge says "Otto" (`panelLabel`, `savedAnswersRegion`; `extension/src/i18n.test.ts` checks every locale), the connect page says "Connect the Otto extension", and the privacy page's extension section covers Chrome and Edge. The only browser name left in `_locales` is the rating link ("Rate it on the Chrome Web Store"), which Edge never shows. Before submitting:

- Build the zips fresh with `bun run extension:build`. A zip built before 2026-11-28 still says "Otto for Chrome".
- Use screenshots with no "Chrome" in them. Retake any taken before 2026-11-28 that shows the connect page's old title, "Connect Otto for Chrome".
- If certification still objects, the rating link is the next string to make neutral.

## Store rating

`saveCount` in `chrome.storage.local` counts the jobs saved from the badge, on the device only. The save that brings it to 3 shows one quiet line under "Saved": "Like Otto? Rate it on the Chrome Web Store", which opens `CHROME_STORE_URL/reviews` (`src/lib/extension/store.ts`) from the worker, and a close button. It goes away when the person answers, closes it or moves to another post, and never comes back. Nothing is offered for a rating. Edge shows no line until it has its own listing.

## What runs where

| File                          | Where                                                                                                                                         | What                                                                                                                                  |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `extension/src/content.ts`    | Job pages listed in `extension/manifest.ts` (`JOB_MATCHES`), any page the scout finds a job on, and any page the toolbar button is pressed on | Reads the post, runs the match in the page, draws the badge in a shadow root                                                          |
| `extension/src/scout.ts`      | Every https page and frame, only after the person allows every site (registered by `all-sites.ts`)                                            | Looks for a job post or application form (`page/detect.ts`); on one, asks the worker to bring in `content.js`; otherwise does nothing |
| `extension/src/permission.ts` | `permission.html`, a small extension window                                                                                                   | The one button that asks for the optional every-site permission                                                                       |
| `extension/src/bridge.ts`     | Otto's own site                                                                                                                               | Hands the connect page's token to the worker; asks for fresh match data after a visit to Otto                                         |
| `extension/src/background.ts` | Service worker                                                                                                                                | Keeps the token and match data in `chrome.storage.local`, calls `/api/extension/*`, opens Otto tabs                                   |
| `extension/src/page/`         | Content script                                                                                                                                | One reader per site (`sites/`), falling back from JSON-LD to the site's selectors to the page's largest block of text                 |
| `extension/src/match.ts`      | Content script                                                                                                                                | `src/lib/match-check` and `src/lib/eligibility`, run locally: the badge never sends the post anywhere                                 |
| `extension/src/forms/`        | Content script, on Greenhouse, Lever, Ashby and Workday forms                                                                                 | Finds the questions, maps each to what fills it, fills with real input events, drafts, and watches for the thank-you page             |

Supported sites: LinkedIn (`/jobs/view/*` and the search pane, `currentJobId`), Naukri, Indeed, Greenhouse (boards and the embed frame on company sites), Lever, Ashby, Workday, SmartRecruiters and Workable. On any other page the toolbar button reads a schema.org JobPosting, or asks the person to select the post's text; `activeTab` plus `scripting` covers that one tab.

## Every job site (optional, 0.2.6)

- The manifest asks for the job sites above at install, and for `https://*/*` only as `optional_host_permissions`. The person grants it with **Let Otto open on every job site**: under the toolbar card on a page Otto didn't open on, in the badge's panel (See everything), or from the connect page.
- `chrome.permissions.request` needs a press inside the extension, so each of those opens `permission.html` in a small window (the worker's `all-sites` message); its one button makes the request. The connect page asks through the bridge: it posts `{ source: "otto-sensei", type: "all-sites" }` on the person's press. `ready` carries `allSites` (`null` from extensions before 0.2.6), and the bridge posts `{ source: "otto-for-chrome", type: "all-sites", granted }` whenever the permission changes (read it with `readAllSitesMessage`, apart from `readExtensionMessage`).
- While granted, `all-sites.ts` keeps one registered content script, `scout.js` (`chrome.scripting.registerContentScripts`, every frame, kept across restarts), and removes it when the permission is removed. The worker re-checks on install, update, start-up and every permission change, and mirrors the answer into `chrome.storage.local` (`allSites`).
- `page/detect.ts` decides, in this order: one schema.org JobPosting (JSON-LD or microdata; several is a list of jobs, not a job), an application form (a resume upload with name and email fields, never a page with a password field), a hiring system's job page or markup (Greenhouse, Lever, Ashby, Workday, SmartRecruiters, Workable, iCIMS, Taleo, SuccessFactors, BambooHR, Recruitee, Teamtailor, Personio, JazzHR, Breezy, Jobvite, Rippling, Gem, Pinpoint, Oracle Cloud, UKG, Paylocity, Dayforce, ADP, Eightfold), then the careful last resort: a job's address (`/jobs/<something>`, `/careers/<something>`, a `jobs.` host), one to four Apply (or "Submit resume") buttons, a title and at least three of a job post's usual sections in the words a person reads (inline scripts don't count). `og:type` article (every WordPress page) needs five sections. News, product and other declared types, `og:type` product, and pages with many job links never count. A page that shows one job in a hiring system's frame (a Greenhouse embed with its `token`) leaves the badge to the frame.
- The scout leaves alone exactly the pages the manifest's own content script runs on (`manifestCovers` in `all-sites.ts`), so a job site's other pages (`jobs.workable.com`, a SmartRecruiters company page) are scouted like any site. On job sites other than LinkedIn, Naukri and Indeed, a page the site's own reader doesn't know is looked at by `detect.ts` too, so their application forms get Fill with Otto.
- A form whose post can't be found anywhere still shows the badge: the job's own page behind the apply step is read first (`jobPageUrl`: the address without `/apply`, `/application(s)/new` and the like), and until then the form's heading or the tab's title and its questions stand in (`readFormPost`, source `form`). A hiring system's form framed in a company's page reads the job from that page (the worker's `top-page`, with the every-site permission).
- The scout checks once at load, then watches for late-drawn content and in-page navigation (debounced, for 20 seconds after each load or navigation), then goes quiet. The badge, once in, follows the page's own navigation.
- Split-view boards (0.2.7, `page/boards.ts`): a board whose search page shows the picked job in a panel beside the list, like LinkedIn's and Indeed's search. foundit (foundit.in, .sg, .my, .id, .hk, .com.ph) is the first: the panel (`#jdSection`) is the post, saved under the job's own address (`/seeker/job-details?id=<id>`, the id from the picked card), and a new pick is a new post. The badge watches these boards for picks like a job site (text changes and the address too), and keeps the last job while the panel loads the next.

## Keeping the job through applying

Apply steps often don't show the post (Workday's sign-in and steps, Lever's and Ashby's forms) and some are full reloads (Workday's Apply Manually, a security check, a sign-in redirect). The badge keeps the job it found while the address is the same job (`page/job-key.ts`: Workday's site and job part, as Workday rewrites the location part once applying starts and sign-in pages carry it in `redirect`; the canonical address without `/apply…`, `/application`, `/confirmation` or `/thanks` elsewhere). The worker remembers each tab's last job in `chrome.storage.session` (`job:<tabId>`, gone with the tab), so a reloaded step gets it back at once.

Before 0.2.6, every Workday `/apply` address dropped the post at once (the steps don't show it) and the badge disappeared; it came back only if a form was found and a cookie-less re-read of the job's page worked, which the sign-in step and Workday's bot check stopped.

## Fill with Otto

- `forms/platforms.ts`: where each platform's form lives, what holds one question, its submit buttons and thank-you pages. `formPlatformOf()` answers only for Greenhouse (boards and the embed frame), Lever, Ashby and Workday; on any other site a form `detect.ts` finds is filled as `generic` (labels, fieldsets and common field wrappers). Account pages (a password field) are never offered Fill, and on Workday neither is a page without a real step (its security check).
- `extension/src/forms/scan.ts` reads every control into a question (label, hints, options, required, section, which repeated block); `extension/src/forms/classify.ts` decides what answers it: a contact field, the current job, a line of work history or education, a saved answer, work rights for a country, the resume file, a question to write (Draft with Otto), a question to ask once, or one Otto must leave alone (self-identification and consent, never filled). `extension/src/forms/plan.ts` turns that and the fill data into a value; all three are pure and tested on the saved forms in `extension/fixtures/forms/`.
- Answers from where the person lives: "Are you located in the US?" is yes or no from the profile's country when the question names a country (a city or state is asked once instead), sponsorship "to remain in your current location" is the home country's, and Workday's phone number goes in without the country code its own list asks for. A list of dialling codes beside the phone ("Country code", 0.2.7; SmartRecruiters has one) gets the option with the phone's own code, the person's country first where several share it (the US for +1); a code the list lacks is left for the person. "Who referred you" is never filled with the person's own name.
- Web components (0.2.7): fields inside open shadow roots count everywhere a form is looked at (detection, questions, labels, filling), nested ones too, a few levels deep; SmartRecruiters' apply form is built this way. Only elements that host a shadow root are entered, so a page without them costs one look at its elements. A field's label is looked up in its own shadow root (`for`, `aria-labelledby`, the component's one label, words passed in through a slot), then on its component (`label` attribute, `aria-label`, a label for the component's id); the component's id and name are hints. Events from inside a shadow root are `composed`, so the component and the page's form code hear them. Closed shadow roots stay out of reach, and Otto's own card is never read.
- `forms/apply.ts` fills in the page: the element's own value setter plus `input`, `change` and key events (Greenhouse opens its lists on key-up), list options picked by meaning, checkboxes only for "I currently work here", the PDF put on a `DataTransfer` on the file input. It never overwrites what the person typed and outlines what it filled.
- `forms/session.ts` runs a fill: `GET /api/extension/fill` (contacts and history from the resume to send: the copy tailored for this job if there is one, else the one picked in the badge), `GET /api/extension/resume-file` (that resume's PDF, drawn on the server by the app's own renderer and template), then the form. Questions with no saved answer are asked once in the card and saved (`POST /api/extension/answers`). On Workday it fills each next step as it appears, and never presses Next or Submit. On My Experience it presses each list's own Add (Work Experience, Education, and Websites where the step has it) until there is a panel per job, school and link on the resume, waits for each panel to show, then fills them; panels already there count, and what is typed in them stays (`forms/workday.ts`). The card's "Fill these yourself" names each required field still empty, the ones the resume has nothing for included.
- Lever's and Ashby's forms and Workday's steps don't show the post, so the content script reads it from the job's own page (same site) for the badge, drafts and the application.
- After a fill the tab is armed (`chrome.storage.session`, 6 hours). A press on the form's Submit and then its thank-you page (Greenhouse `/confirmation`, Lever `/thanks`, Ashby's and Workday's confirmation in the page) add the application (`POST /api/extension/applications`, idempotent by its id); Undo (`DELETE /api/extension/applications/<id>`) works for 30 minutes.

## Server side

- `/extension/connect` (page): signed in, it mints a token with `POST /api/account/extension` (session cookie, JSON only, same-site) and posts it to the bridge script with `window.postMessage`, checked against the page's own origin on both ends.
- Tokens (`src/lib/extension/tokens.ts`, table `extension_tokens`): 32 random bytes, stored as SHA-256 only, scope `extension`, 90-day sliding expiry (moved at most once a day), 10 browsers per account; the cleanup cron deletes expired ones. Disconnect from the Account page (`DELETE /api/account/extension`, every browser) or from the panel (`DELETE /api/extension/session`, this browser).
- Token routes (`src/lib/extension/route.ts`): `Authorization: Bearer` only, never cookies; an `Origin` that isn't an allowed extension is refused, and CORS answers only the extension's origin; rate-limited per account.
  - `GET /api/extension/profile[?known=<version>]`: resume text without contacts (up to 10, newest first, tailored copies left out), work profile, where they look, plan access, saved post keys. An unchanged version answers without reading any resume.
  - `POST /api/extension/posts`: saves a post (table `saved_posts`, one row per account and canonical link).
  - Fill with Otto, Pro and Max only (`fillRequired`, 402 `upgrade_required` otherwise): `GET /api/extension/fill?url=&resume=`, `GET /api/extension/resume-file?id=&size=A4|LETTER` (the server PDF needs `public/fonts/pdf`, traced into that function in `next.config.ts`), `GET`/`POST /api/extension/answers` (`user_settings.apply_answers`, one JSON object per account, a partial update per call, in the data export), `POST /api/extension/answer` (Draft with Otto: the app's own metered answer flow, `runMetered` with the token's account, so the same plan rule, allowance, burst limit and replay by request id apply), `POST /api/extension/applications` and `DELETE /api/extension/applications/<id>`.
- Saved posts show in To apply (`GET /api/saved-posts`).
- Plan rules live in `src/lib/extension/plan.ts`: badge and Save for everyone, Fill with Otto and Draft with Otto Pro and Max only (Free gets the app's own upgrade path).

## Tests

`bunx vitest run extension src/lib/extension src/app/api/extension`. The readers run on saved pages in `fixtures/` through a small test-only DOM (`extension/src/testing/mini-dom.ts`). Greenhouse, Lever, Ashby, Workday, SmartRecruiters, Workable and the LinkedIn guest page are real public pages, trimmed. Signed-in LinkedIn, Naukri and Indeed can't be saved by a script, so those fixtures are written by hand from their current markup: try them signed in before each release.
