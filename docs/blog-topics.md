# Blog topics: the first 15 articles

Checked on 2026-12-01. For job seekers in the US, UK and Europe. Plain English, US spelling in titles.

The playbook: find what people really search for, write the page you would send a friend, put a usable template or a free Otto tool at the top, and keep it updated.

## How the research was done

- **Google autocomplete.** About 120 seed phrases sent to Google's public suggest endpoint (`suggestqueries.google.com`, `hl=en`, `gl=us`; 15 seeds also with `gl=gb`). The top 12 were checked again with DuckDuckGo suggestions, which come from Bing. Every "demand signal" below is what these returned.
- **Who ranks now.** One web search per target query (US results). Each article lists the pages on top and where they are weak.
- **Forums.** Reddit blocks our tools (403, and the search tool can't reach it). The forum signal is people adding "reddit" to their searches (autocomplete shows "... reddit" variants), plus Blind and Fishbowl threads that showed up in results.
- **"People also ask".** Our tools can't see these boxes. Question-shaped autocomplete stands in for them.
- **Google Trends.** Blocked (HTTP 429).
- **No search volumes anywhere in this doc.** We had no way to measure them, so demand shows only as signals.

## What is free (from `src/config/plans.ts` and the pricing copy)

| Plan                   | What you get                                                                                                                                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No account             | Resume checker (see what hiring software reads), resume bullet checker, job match check, job post checker, hiring signals, 2 resume templates (Classic, Compact) as PDFs, resume examples                                             |
| Free account           | 1 resume; 3 AI line fixes a month; PDF download in 2 formats; your 5 closest job matches; track 1 application with a follow-up reminder. Otto for Chrome: badge, skills match, work-rights check, Save                                |
| Pro, $19/mo or $180/yr | Every job match, Fill with Otto and Draft with Otto in Chrome, tailoring (150), cover letters, outreach and answers (150), line fixes (750), up to 25 resumes, all formats and Word, tracker up to 1,000 that updates from job emails |
| Max, $39/mo or $372/yr | The same with higher limits (300 tailoring, 300 letters, 2,000 fixes, 50 resumes, 2,000 tracked)                                                                                                                                      |
| Trial                  | Pro for 7 days for $1, with smaller limits                                                                                                                                                                                            |

So every job match, Fill with Otto, tailoring, cover letters and the email-reading tracker are **paid**. Every "useful thing at the top" below is either free or a template we write into the post.

## Don't compete with our own pages

The tool pages already go after the tool searches: "free resume checker", "ATS resume checker", "resume to job description match", "cover letter generator", "job application tracker", "resume templates", "resume examples", "[ATS name] resume", "[competitor] alternative". Blog posts go after the **question** searches and send readers on to those pages. Where the two come close, the article says so.

## The ranked list

Rank = demand x how winnable x how well Otto fits. 1 = write first.

| #   | Title (under 60 chars)                                     | Target query                                          | Demand signal                                                                                   | Who ranks now (weakness)                                                              | Useful thing at the top                                            |
| --- | ---------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1   | Workday Application Status Meanings, Decoded               | workday application status meanings                   | Autocomplete: 10+ variants on two engines; Blind/Fishbowl threads                               | LoopCV, Careery, Surety Systems, spam pages (thin, contradict each other, no sources) | Status decoder table + what to do next                             |
| 2   | Entry-Level Jobs Want Experience? We Counted 100,379 Posts | entry level jobs requiring years of experience        | Autocomplete + "reddit" variants; press coverage of older studies                               | Zippia, TalentWorks via Thrive, Dice, SHRM (old numbers)                              | Our fresh numbers by field + job post checker                      |
| 3   | Rejected Minutes After Applying? Blame Knockout Questions  | instant rejection job application                     | Autocomplete ("workday instant rejection", "knockout questions for applications"); HR Dive news | FindLaw, HR Dive, employer-side help pages (no guide written for job seekers)         | Must-have checklist + job match + Chrome work-rights check         |
| 4   | Workday Resume Autofill Not Working? 7 Fixes That Work     | workday autofill with resume not working              | Autocomplete on both engines ("not working", "upload error", "parser")                          | 1Password forum, Blind, small autofill vendors                                        | 7-step pre-submit checklist + resume checker                       |
| 5   | Can ATS Read PDF, Canva or Two-Column Resumes? Test Yours  | can ats read pdf                                      | Autocomplete: "can ats read" x10 variants; "pdf or word resume reddit"                          | Jobscan, Teal, Enhancv, Novoresume (template sellers, opposite answers)               | Test your own file free in 60 seconds                              |
| 6   | Free Job Application Tracker Template for Google Sheets    | job application tracker template google sheets        | Autocomplete: 10 variants + "spreadsheet reddit" + "keep track"                                 | ClickUp roundups, BeamJobs, Jobscan, SpreadsheetClass                                 | One-click Google Sheet copy + Excel/CSV                            |
| 7   | How to Tailor Your Resume With ChatGPT (Without Lying)     | how to tailor resume to job description using chatgpt | Autocomplete: "using ai / chatgpt / claude / for ai screening"                                  | Novoresume, Coursera, Tom's Guide, Jobright, Teal (generic prompts)                   | 3 copy-paste prompts + free match check                            |
| 8   | How to Quantify Your Resume When You Don't Have Numbers    | how to quantify resume without numbers                | Autocomplete: quantify / metrics / accomplishments, with "reddit"                               | The Muse, Vault, Hiration, university blogs (old, generic)                            | "Number finder" table by job + bullet checker                      |
| 9   | Not Getting Interviews? A 10-Minute Resume Diagnosis       | why am i not getting interviews                       | Autocomplete + "applied to 100 jobs no response reddit"; many Blind threads                     | The Muse, Monster, the same post syndicated on university blogs                       | 4 free checks in order                                             |
| 10  | Greenhouse, iCIMS and Taleo Status Meanings, Decoded       | icims application status meanings                     | Autocomplete for iCIMS, Taleo, SuccessFactors, Greenhouse, Ashby statuses                       | LoopCV, Leonstaff, Careery, JobWizard (thin)                                          | "Which system is this?" link guide + status table                  |
| 11  | How to Get Past ATS: What the Software's Own Docs Say      | how to get past ats                                   | Autocomplete incl. "reddit" variants; news on the 75% myth                                      | Jobscan, Enhancv, Hiration, Resume Genius (sell "ATS scores")                         | Myth vs fact table, each row sourced from the ATS maker's own docs |
| 12  | How to Write a Resume for AI Screening in 2026             | resume for ai screening                               | Autocomplete: new 2026 phrases ("for ai screening", "keywords for ai")                          | Fast Company, Novoresume, ORISE, Enhancv (vague)                                      | Must-have map worksheet + job match                                |
| 13  | XYZ Resume Formula: 30 Examples by Job, Plus a Checker     | xyz formula resume                                    | Autocomplete on both engines                                                                    | Teal, Resume.io, ResumeLab, CVWizard (same few tech examples)                         | Fill-in formula + bullet checker                                   |
| 14  | Is It a Ghost Job? How to Tell if a Company Is Hiring      | how to tell if a job posting is a ghost job           | Strong autocomplete incl. "uk", "reddit", "2026"                                                | Fortune, Fast Company, Indeed, SHRM (strong sites, can't check a company)             | Checklist + hiring signals tool                                    |
| 15  | Follow-Up Email After Applying: 3 Templates for No Reply   | follow up email after job application no response     | Strong autocomplete on both engines                                                             | Muse, Resume Genius, Glassdoor, Kickresume (strong, all alike)                        | 3 copy-paste emails + reminder                                     |

Why this order: 1 to 4 have weak pages on top and facts only Otto has (vendor-doc notes in `src/lib/ats/systems.ts`, our own job counts). 5 to 9 have bigger demand and stronger rivals, but the free tool on top is a real edge. 10 to 15 are harder fights or smaller searches, and they build on links from the first nine.

---

## The outlines

### 1. Workday Application Status Meanings, Decoded

- **Target:** workday application status meanings
- **Related:** workday application in process meaning · workday application under consideration · workday application status in process after interview
- **Demand signal:** Google autocomplete gave "meanings", "in process", "in progress meaning", "under consideration", "under review", "in process after interview", "reddit", "in process vs under review". Bing/DuckDuckGo added "stages", "blank", "pending". Blind and Fishbowl threads ask the same thing.
- **Who ranks:** [LoopCV](https://loopcv.pro/guides/workday-application-status), [Careery](https://careery.pro/blog/workday-application-status-in-progress-meaning), [Surety Systems](https://www.suretysystems.com/insights/understanding-workday-job-application-status-meanings/), [InterviewPal](https://www.interviewpal.com/blog/workday-application-status), [Refer.me](https://www.refer.me/blog/workday-application-status-meaning-and-what-to-do-next), plus spam pages on hijacked domains. **Weakness:** they disagree with each other about "In Process", and none cites Workday or an employer's own guide (for example the [UW HR Workday job aid](https://hr.uw.edu/talent/hiring-process/workday-recruiting-job-aids/job-application-business-process/)).
- **Useful thing at the top:** a decoder table: status, what it usually means, and what to do now (wait, follow up, or move on). It warns up front that each employer names its own steps.
- **Outline:**
  1. Short answer: most Workday statuses show where your application sits, not a decision.
  2. Decoder table: Submitted, In Process/In Progress, Under Review, Under Consideration, Interview, Offer, Process Complete, No Longer Under Consideration, Withdrawn, blank.
  3. "In Process" before an interview vs after one.
  4. Why a status can sit still for weeks (the job stays open, reviews happen in batches). Use employer job aids.
  5. "Process Complete": usually the job closed. How to read the email that comes with it.
  6. What to do on day 7, 14 and 30 (links to #15).
  7. How to find the recruiter for a Workday job.
  8. Each employer is a separate Workday account, so keep one list (links to #6).
  9. FAQ: can I see if someone opened it? Does a change mean rejection?
- **Link to:** `/ats/workday`, `/job-application-tracker` (free account tracks 1; Pro updates from job emails), `/resume-checker`, #4, #6, #15.

### 2. Entry-Level Jobs Want Experience? We Counted 100,379 Posts

- **Target:** entry level jobs requiring years of experience
- **Related:** entry level jobs requiring 3 years experience · entry level jobs are not entry level · should I apply if I don't meet the requirements
- **Demand signal:** autocomplete gave "years of experience", "3 years experience", "experience reddit", "years of experience reddit", "entry level jobs require 3 5 years experience". DuckDuckGo added "entry level jobs are not entry level". "should i apply if i don't meet the requirements" also showed up.
- **Who ranks:** [Dice](https://www.dice.com/career-advice/tips-for-landing-an-entry-level-job-that-requires-experience), [Zippia](https://www.zippia.com/advice/entry-level-jobs-pay-experience-by-industry) (38.4% need 3+ years), [TalentWorks via Thrive Global](https://community.thriveglobal.com/survey-61-of-entry-level-jobs-require-3-years-of-experience) (61%), [SHRM](https://www.shrm.org/mena/topics-tools/news/talent-acquisition/entry-level-experience-requirements-hurting-hiring), Rasmussen, Coursera. **Weakness:** the numbers are years old and don't match each other.
- **Why Otto wins:** fresh numbers that Google and ChatGPT can quote and that other sites will link to. Data: `otto-sensei-social/system/data/2026-11-27-entry-years-v2.json` (social post c33).
- **Useful thing at the top:** the headline numbers, a table by field, and a "check this post" link to the free job post checker.
- **Outline:**
  1. Answer first: 65% of junior posts list no years (3,881 of 5,943). 1 in 5 ask for 2+ years, 1 in 10 for 3+, and 195 for 5+.
  2. By field: Marketing 40%, HR 34%, Finance 28% of junior posts ask for 2+ years (full table from the data file).
  3. How we counted: 100,379 open posts, last 90 days, counted Nov 27, 2026, mostly employer career sites on Workday, Greenhouse and Ashby plus remote boards. Explain what counts as "junior" and as "years".
  4. Why older studies (Zippia, TalentWorks) found more.
  5. They ask for 2 years and you have 0 to 1: must-haves vs nice-to-haves. Warn that a years question on the form can reject you on its own (links to #3).
  6. What counts as experience: internships, projects, part-time work, volunteering (social post c29).
  7. How to show it in resume lines (links to #8).
  8. Check one post now with the job post checker.
  9. "Updated monthly" note with the next count date.
- **Link to:** `/job-post-checker`, `/job-match`, `/resume-examples`, `/resume-bullet-checker`, `/hiring-signals`.

### 3. Rejected Minutes After Applying? Blame Knockout Questions

- **Target:** instant rejection job application
- **Related:** knockout questions for applications · workday instant rejection · automated rejection email after application
- **Demand signal:** autocomplete gave "instant rejection job application (reddit, on indeed)", "workday instant rejection", "knockout questions (for applications, examples, reddit)", "workday knockout questions", "automated rejection email after application (reddit)". [HR Dive](https://www.hrdive.com/news/near-instant-rejections-may-have-changed-job-search-behavior/875085/) reports a JobAssist survey: 46% got at least one rejection within ten minutes.
- **Who ranks:** [FindLaw](https://www.findlaw.com/employment/hiring-process/job-application-rejected-within-minutes-when-its-legal-and-when-its-not.html) (legal angle), HR Dive (news), [atsverification](https://atsverification.com/blog/rejected-minutes-after-applying/), Blind threads, viral news. For "knockout questions" the top pages are help pages written for employers ([Workable](https://help.workable.com/hc/en-us/articles/115012238688), [Recruitee](https://support.recruitee.com/articles/6108676), [Gem](https://help.gem.com/databases/gem-help-center/gem-ats-knockout-questions)). The one guide for applicants is a single [Jobscan post](https://www.jobscan.co/blog/knockout-questions-answer-application/).
- **Why Otto wins:** `src/lib/ats/systems.ts` holds 12 sourced "screening" facts across the big systems: which ones auto-reject on form answers, and whether you're told (Workable doesn't tell you; Ashby can hold the email back for days). Nobody ranks with a table like this.
- **Useful thing at the top:** a "before you press Apply" checklist (work permit, location, years, licence, pay range, start date), plus the free job match check and the free work-rights check in Otto for Chrome.
- **Outline:**
  1. Short answer: most instant rejections come from your form answers, not your resume.
  2. What knockout questions look like (real-style examples).
  3. Table by system: can it auto-reject, and are you told? (sourced from `systems.ts`).
  4. Other reasons for a fast "no": the job was already filled, location or work rights, a repeat application.
  5. What is not happening: a robot scoring your resume and binning 75% of them (links to #11).
  6. Answer truthfully and the same way every time; your answers stay on record.
  7. Check the must-haves before the form (social post c26: read the post like a recruiter).
  8. Rejected anyway: what to do next.
- **Link to:** `/job-match`, `/ats` (and `/ats/workable`, `/ats/ashby`, `/ats/workday`), Otto for Chrome (`/free-tools`), #2, #11.

### 4. Workday Resume Autofill Not Working? 7 Fixes That Work

- **Target:** workday autofill with resume not working
- **Related:** workday resume upload error · workday resume parser · workday autofill extension
- **Demand signal:** autocomplete gave "workday autofill (with resume, extension, chrome extension, with resume not working, reddit, github, not working)" and "workday resume (checker, parser, upload, upload error, format)". DuckDuckGo agrees.
- **Who ranks:** [1Password community thread](https://www.1password.community/discussions/1password/autofill-forms--resum%C3%A9-autofill/168566), Blind threads, small vendors ([HireFlow](https://hireflow.net/blog/workday-resume-autofill-wrong-fields-fix-us), [FrogHire](https://www.froghire.ai/blog/workday-autofill-multi-page-job-applications)), a [University of Nevada IT notice](https://workday.nevada.edu/resume-parsing-on-the-career-site-is-not-functional/), and [Workday's admin guide](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html) (written for employers). **Weakness:** no checklist for applicants built on Workday's own docs.
- **Useful thing at the top:** a 7-step pre-submit checklist, then "see what a resume reader pulls from your file" with the free resume checker.
- **Outline:**
  1. Two different problems: Workday's resume reader vs browser or extension autofill.
  2. Fix 1: type Skills and Languages yourself; Workday never fills them (its admin guide says so).
  3. Fix 2: one column, no tables, text boxes or images ("files without images work best" is Workday's own advice).
  4. Fix 3: clear job headers and plain dates (a common fix, not a Workday rule; say so).
  5. Fix 4: a PDF with real text, or a DOCX. Test: can you highlight the text?
  6. Fix 5: check every filled page before Next (split jobs, wrong dates).
  7. Fix 6: keep a copy-paste block for the parts you retype (template in the post).
  8. Fix 7: an autofill extension that knows Workday. Otto for Chrome's Fill with Otto is Pro/Max and never presses Submit.
  9. Every employer is a new Workday account, so keep a list (links to #6).
- **Link to:** `/resume-checker`, `/ats/workday`, `/resume-templates` (2 free one-column formats), Otto for Chrome, #1, #6.

### 5. Can ATS Read PDF, Canva or Two-Column Resumes? Test Yours

- **Target:** can ats read pdf
- **Related:** can ats read two column resume · can ats read canva resumes · pdf or word resume for ats
- **Demand signal:** autocomplete gave "can ats read (2 column resume, pdf, bullet points, italics, tables, canva resumes, columns, hyperlinks)", "pdf or word resume (reddit, for ats)", "should my resume be (pdf or word, a pdf or docx)". DuckDuckGo agrees.
- **Who ranks:** [Jobscan](https://www.jobscan.co/blog/resume-pdf-vs-word/), [Teal](https://tealhq.com/post/pdf-or-word-for-resume), [The Muse](https://www.themuse.com/advice/the-answer-to-should-my-resume-be-submitted-as-a-word-doc-or-pdf), [Novoresume](https://novoresume.com/career-blog/pdf-word-resume), [Enhancv two-column test](https://enhancv.com/blog/two-column-resume-ats-test/), [Jobscan on tables/columns](https://www.jobscan.co/blog/resume-tables-columns-ats/). **Weakness:** most sell templates, and they give opposite answers on columns.
- **Why Otto wins:** the reader tests their own file right on the page with no account, and every claim quotes the ATS maker. From `systems.ts`: Greenhouse can't read files over 2.5 MB, and columns, tables and contact details in a header, footer or text box trip it up. Lever can't read images or text you can't highlight. Workday says files without images work best. Taleo reads PDF, Word, RTF, text and HTML. Workable takes PDF, DOC, DOCX, RTF, HTML or ODT up to 5 MB.
- **Useful thing at the top:** "Test your file in 60 seconds": the free resume checker, or by hand (select all, paste into a plain text editor).
- **Outline:**
  1. Short answer: a PDF with real text and a DOCX both work in the big systems. Images, text boxes and some columns are the risk.
  2. Table: files and layouts, system by system, with doc links.
  3. PDF or Word: if the post names one, use it.
  4. Canva: why sidebars and text frames get scrambled, and how to export a safer copy.
  5. Two columns: when they work and when the reading order breaks (show checker screenshots).
  6. Headers and footers, icons, tables, links, fonts.
  7. Scanned PDFs and image-only PDFs.
  8. The fix: a one-column template (2 are free).
  9. FAQ: LaTeX PDFs, Google Docs export, page count.
- **Link to:** `/resume-checker`, `/resume-templates`, `/resume-builder`, `/ats` and each system page, #11.
- **Overlap guard:** `/resume-checker` owns "ATS resume checker". This post owns the "can ATS read X" questions.

### 6. Free Job Application Tracker Template for Google Sheets

- **Target:** job application tracker template google sheets
- **Related:** job application tracker excel template · job search tracker template · how to keep track of job applications
- **Demand signal:** autocomplete gave "job application tracker (google sheets, template google sheets, excel, excel template free, spreadsheet, notion)", "job application spreadsheet (template, reddit)", "job search tracker (template, google sheets)", "how to keep track of job applications (excel, google sheets, reddit, for unemployment)". DuckDuckGo agrees.
- **Who ranks:** [ClickUp](https://clickup.com/blog/job-search-google-sheets-templates), [BeamJobs](https://www.beamjobs.com/career-blog/job-application-tracker-google-sheets), [Jobscan](https://www.jobscan.co/blog/7-tips-keep-job-applications-organized), [SpreadsheetClass](https://www.spreadsheetclass.com/?p=1460), [Warwick toolkit](https://warwick.ac.uk/fac/soc/ier/digitaltoolkit/digitaltoolkit-jordan/en-module-10-jo/m10-3/), paid sheets on Etsy. **Weakness:** mostly roundups or behind a sign-up. Few track the follow-up date, the hiring system, or which resume version you sent.
- **Useful thing at the top:** a one-click "Make a copy" Google Sheet plus Excel and CSV downloads. Columns: Company, Role, Link, Hiring system, Date applied, Resume version, Status (dropdown), Next step, Follow-up date (applied + 7 days, set by a formula), Contact, Pay range, Notes. **This sheet still has to be made.**
- **Outline:**
  1. The template and 3-step setup.
  2. What each column is for (why "Resume version" and "Hiring system" matter).
  3. One status list: Saved, Applied, Screen, Interview, Offer, Rejected, No reply.
  4. The follow-up formula and the color rules.
  5. A 15-minute weekly review.
  6. The numbers to watch: applications, then screens, then interviews.
  7. Using it as a job-search log (some US states and UK Universal Credit ask for one; tell readers to check their own rules).
  8. When a sheet stops working (many jobs, many emails): Otto's tracker. A free account tracks 1 application with a reminder; Pro tracks up to 1,000 and updates from job emails.
- **Link to:** `/job-application-tracker`, `/resume-checker`, #1, #10, #15.
- **Overlap guard:** `/job-application-tracker` owns "job application tracker". This post owns "template / spreadsheet / google sheets / excel". Link both ways.

### 7. How to Tailor Your Resume With ChatGPT (Without Lying)

- **Target:** how to tailor resume to job description using chatgpt
- **Related:** how to tailor resume to job description using ai · chatgpt prompt to tailor resume · how to tailor resume using claude
- **Demand signal:** autocomplete for "how to tailor resume" gave "to job description using ai", "using chatgpt", "using claude", "for ai screening". Also "chatgpt resume prompts" and "chatgpt cover letter prompt". DuckDuckGo gave "using chat gpt".
- **Who ranks:** [Novoresume](https://novoresume.com/career-blog/tailor-resume-to-job-with-chatgpt), [Coursera](https://coursera.org/articles/chatgpt-resume), [Tom's Guide](https://tomsguide.com/ai/how-to-use-chatgpt-to-write-a-resume), [Jobright](https://jobright.ai/blog/chatgpt-prompt-tailor-resume-job-description/), [Teal](https://tealhq.com/post/3-ways-to-use-chatgpt-ai-for-your-job-search), [Vault](https://vault.com/blogs/resumes-cover-letters/can-chatgpt-help-you-tailor-your-cover-letter-and-resume-to-a-job-description). **Weakness:** one-line prompts, few real before/after examples, no free way to check the result against the post.
- **Useful thing at the top:** 3 copy-paste prompts. (1) List the must-haves from this post. (2) Match each one to a line from my resume and mark the gaps; don't invent anything. (3) Rewrite only the matched lines and keep my real numbers. Then "check the result" with the free job match.
- **Outline:**
  1. The 3 prompts, ready to copy (they work in ChatGPT, Claude or Gemini).
  2. What to remove before you paste (phone, address, client names).
  3. A worked example: one realistic post, before and after.
  4. What AI gets wrong: it invents numbers and tools, and swaps exact words (K8s vs Kubernetes). Greenhouse and Taleo keyword search match exact words (`systems.ts`; social post c21).
  5. Check: run the job match on the post and the new resume. Every must-have needs a line.
  6. Save each version and note which one you sent (links to #6).
  7. Time per application, and when to stop tailoring (a bad fit, or a knockout must-have you don't meet).
  8. The shortcut: Otto tailors from the post and flags any line it can't back up (Pro).
- **Link to:** `/job-match`, `/resume-bullet-checker`, `/ats/greenhouse`, `/ats/taleo`, `/pricing`, #3, #12.

### 8. How to Quantify Your Resume When You Don't Have Numbers

- **Target:** how to quantify resume without numbers
- **Related:** quantify resume achievements examples · resume metrics examples · resume accomplishments examples
- **Demand signal:** autocomplete took "resume without numbers" straight to "how to quantify resume without numbers". Also "quantify resume (examples, bullets, reddit, generator)", "resume metrics (examples, reddit, no metrics reddit)", "resume accomplishments examples", "achievements on resume examples". DuckDuckGo agrees.
- **Who ranks:** [The Muse](https://www.themuse.com/advice/how-to-quantify-your-resume-bullets-when-you-dont-work-with-numbers), [Vault](https://legacy.vault.com/blogs/resumes-cover-letters/how-to-write-a-strong-resume-without-quantifiable-examples), [Hiration](https://www.hiration.com/blog/quantify-resume-achievements-without-numbers/), [Jobscan](https://www.jobscan.co/blog/dont-need-numbers-accomplishments-resume/), UMKC (2021) and Babson career blogs, [Ask a Manager (2014)](https://askamanager.org/2014/02/how-to-rewrite-your-resume-to-focus-on-accomplishments-not-just-job-duties.html). **Weakness:** old and generic, few examples by job, nothing to test a line with.
- **Useful thing at the top:** a "number finder" table for 6 jobs (retail, nursing, teaching, customer support, hospitality, software) listing what you can count: customers per shift, tickets a day, class size, beds, covers, users. Then a box: paste a line into the free bullet checker.
- **Outline:**
  1. Five kinds of numbers you already have: how many, how often, how big, how fast, rank.
  2. Ranges and honest estimates, plus the interview test: could you explain this number?
  3. Before and after lines by job (from social posts c02 to c08).
  4. When there really is no number: scope, who used it, before vs after, praise.
  5. Words that hide your part: "helped with", "assisted", "responsible for" (c09, c11, c12).
  6. Not every line needs a number.
  7. Test 3 lines now (bullet checker). A free account gets 3 AI line fixes a month.
- **Link to:** `/resume-bullet-checker`, `/resume-examples` and role pages, `/resume-checker`, #13.

### 9. Not Getting Interviews? A 10-Minute Resume Diagnosis

- **Target:** why am i not getting interviews
- **Related:** applied to 100 jobs no response · why am i not getting interviews for jobs i'm qualified for · no response after job application
- **Demand signal:** autocomplete gave "why am i not getting interviews (for jobs, for internships, for jobs i'm qualified for, ... reddit, for entry level jobs, on indeed)", "applied to 100 jobs (no response, no response reddit, over 100 jobs no interview)", "no response after applying for a job". Many Blind and Fishbowl threads ("200 apps, no interviews", "600 applications, 0 interviews").
- **Who ranks:** [The Muse](https://www.themuse.com/advice/why-am-i-not-getting-interviews), [Monster](https://www.monster.com/career-advice/job-search/reasons-youre-not-getting-interviews), one post copied across university blogs ([Rochester](https://careereducation.rochester.edu/blog/2025/02/13/why-am-i-not-getting-interviews-heres-what-might-be-going-wrong/), DU, OU), [VisualCV](https://www.visualcv.com/10-reasons-you-are-not-getting-interviews). **Weakness:** lists of reasons, nothing you can test, the same text on several sites.
- **Useful thing at the top:** 4 free checks, in order: (1) can software read your file (resume checker), (2) do your lines show results (bullet checker), (3) does your resume show this post's must-haves (job match), (4) is the post asking for something unusual, or are you at the wrong level (job post checker).
- **Outline:**
  1. Look at your numbers first: applications vs replies.
  2. Check 1: reading (60 seconds).
  3. Check 2: lines.
  4. Check 3: must-haves, and your form answers (links to #3).
  5. Check 4: level and post (links to #2).
  6. Aim: fewer, better-matched jobs. Otto ranks jobs for your resume; a free account sees the top 5.
  7. Timing: Greenhouse says most recruiters review applications in the order they arrive (`systems.ts`).
  8. Referrals and messaging the hiring manager.
  9. Track it and adjust each week (links to #6).
- **Link to:** `/resume-checker`, `/resume-bullet-checker`, `/job-match`, `/job-post-checker`, `/ats/greenhouse`, #2, #3, #6.

### 10. Greenhouse, iCIMS and Taleo Status Meanings, Decoded

- **Target:** icims application status meanings
- **Related:** greenhouse application status · taleo submission status completed · successfactors application status meanings
- **Demand signal:** autocomplete gave "icims application status (meanings, under review, hidden, meanings reddit, under consideration)", "taleo submission status completed (meaning, reddit)", "successfactors application status (meanings, in progress, reddit)", "greenhouse application status (tracker, reddit, login)", "ashby application (status, flagged as spam)", "lever job application status".
- **Who ranks:** [LoopCV](https://www.loopcv.pro/guides/greenhouse-application-status/), [Leonstaff](https://leonstaff.com/blogs/greenhouse-application-status-meaning/), [Careery](https://careery.pro/blog/greenhouse-application-status-meaning), [JobWizard](https://jobwizard.ai/blog/greenhouse-application-status-meaning-decoding-each-stage), [Refer.me](https://www.refer.me/blog/application-status-dictionary-for-greenhouse-lever-icims-taleo). Greenhouse's own [support page](https://support.greenhouse.io/hc/en-us/articles/360037854231-Candidate-inquiries-about-application-status) says it won't share an applicant's status. **Weakness:** thin, unsourced.
- **Useful thing at the top:** "Which system is this job on?" Read it from the link (boards.greenhouse.io, jobs.lever.co, jobs.ashbyhq.com, myworkdayjobs.com, icims.com, taleo.net; social post c18). Then a status table for each system.
- **Outline:**
  1. Find the system from the job link.
  2. Greenhouse: "Application Review" is the first stage. You see little, and Greenhouse sends you to the employer.
  3. iCIMS: Under Review, Under Consideration, "hidden" (check iCIMS docs before stating what each means).
  4. Taleo: what "Submission status: Completed" does and doesn't mean (check Oracle's docs first).
  5. SuccessFactors, Lever, Ashby (including "flagged as spam"; check Ashby's docs before writing that part).
  6. Rejection emails can be delayed or never sent (from `systems.ts`).
  7. What to do at each status (links to #15).
  8. Keep all statuses in one place (links to #6; Pro reads job emails).
- **Link to:** `/ats` and each system page, `/job-application-tracker`, #1, #15.
- **Note:** start as one hub page. If Search Console shows one system pulling traffic, split it into its own post.

### 11. How to Get Past ATS: What the Software's Own Docs Say

- **Target:** how to get past ats
- **Related:** do ats automatically reject resumes · how to beat ats reddit · 75 percent of resumes rejected by ats myth
- **Demand signal:** autocomplete gave "how to get past ats (resume, filters, systems, reddit, resume reddit, screening)" and "how to beat ats (system, resume, resume reddit)". News: [Rolling Stone UK](https://www.rollingstone.co.uk/culture/your-resume-is-not-being-rejected-by-bots-heres-whats-actually-happening-57351/), [ClearanceJobs](https://news.clearancejobs.com/2026/07/29/recruiters-reveal-ats-doesnt-kill-your-resume-its-overwhelming-volume/).
- **Who ranks:** [Enhancv](https://enhancv.com/blog/does-ats-reject-resumes/) (its "92% of 25 recruiters" study is [disputed by Hiration](https://www.hiration.com/blog/ats-auto-reject-resume-myth/)), [Lever's myths post](https://www.lever.co/?p=47895), [Resume Genius](https://resumegenius.com/blog/resume-help/ats-resume), [Simplify](https://simplify.jobs/blog/debunking-applicant-tracking-system-ats-myths), Jobscan. **Weakness:** many sell an "ATS score". The 75% claim has no traceable source, and few cite the ATS makers' docs.
- **Useful thing at the top:** a myth vs fact table, each row linked to the maker's own doc (13 systems in `systems.ts`), plus the free resume checker.
- **Outline:**
  1. What an ATS does: stores, searches, sorts, runs forms.
  2. The 75% myth and why it has no source.
  3. Where automatic rejection is real: knockout answers and minimum scores on rated questions (links to #3).
  4. Search: exact-word filters (Greenhouse; Taleo unless the recruiter turns on Related Terms).
  5. Sorting: by share of criteria met, and per-requirement AI grades where the employer turns on Workday HiredScore.
  6. Reading: files and layouts (links to #5).
  7. What you control: a readable file, the exact words for skills you really have, a line for each must-have, honest form answers.
  8. "ATS score" tools: what they measure and what they don't.
- **Link to:** `/ats`, `/resume-checker`, `/job-match`, `/compare/jobscan`, #3, #5, #12.
- **Overlap guard:** `/ats` is the hub of system guides. This post answers the "how do I get past it" question and links each claim to a system page.

### 12. How to Write a Resume for AI Screening in 2026

- **Target:** resume for ai screening
- **Related:** how to tailor resume for ai screening · resume keywords for ai · can recruiters tell when you use ai for resume
- **Demand signal:** autocomplete gave "resume for ai screening (format, tips, optimize, best, writing)", "how to tailor resume for ai screening", "resume keywords for ai", "resume buzzwords for ai", "does ai read resumes (now)", "how to make your resume stand out to ai", "can recruiters tell when you use ai for resume". These are new phrases, so rivals are still thin.
- **Who ranks:** [Fast Company](https://www.fastcompany.com/91503556/make-your-resume-stand-out-in-an-ai-first-job-market), [Novoresume](https://novoresume.com/career-blog/optimize-resume-for-ai-scanners), [ORISE](https://orise.orau.gov/internships-Fellowships/blog/how-to-format-your-resume-for-ai-screening.html), [Money.com template](https://money.com/free-ai-optimized-resume-template/), [Enhancv](https://enhancv.com/blog/optimize-resume-for-ai/), [Built In](https://builtin.com/articles/ai-resume-screening-writing-advice), [MyPerfectCV (UK)](https://www.myperfectcv.co.uk/blog/ai-friendly-resume-guide). **Weakness:** vague ("AI uses semantic matching"), and none names a real product's documented AI feature.
- **Useful thing at the top:** a "must-have map" worksheet: each requirement in the post, the line that proves it, and the gaps. The free job match fills it in.
- **Outline:**
  1. What "AI screening" means in real products: Workday HiredScore's newer grading checks each listed qualification against your resume; meeting every basic one earns an A or B (opt-in; [Workday release notes](https://doc.workday.com/hiredscore/en-us/workday-hiredscore/hiredscore-release-notes/2026/august/wednesday--5th-august.html)). There are 15 sourced "ai" notes in `systems.ts`.
  2. Requirements are checked one by one, so each must-have needs a line.
  3. Exact words still matter for recruiter search.
  4. A skills list isn't proof (social post c27).
  5. No keyword stuffing, no white text.
  6. Can recruiters tell you used AI? Edit it so it's true; Otto flags lines it can't back up.
  7. Layout still matters (links to #5).
  8. Check it with the job match.
- **Link to:** `/job-match`, `/ats/workday`, `/ats`, `/resume-checker`, #7, #11.

### 13. XYZ Resume Formula: 30 Examples by Job, Plus a Checker

- **Target:** xyz formula resume
- **Related:** google xyz resume formula examples · xyz format resume examples · xyz formula cv
- **Demand signal:** autocomplete gave "xyz formula (resume, examples, google, cv, resume example)". DuckDuckGo gave "xyz format resume examples", "google's xyz formula for resume writing".
- **Who ranks:** [Teal](https://www.tealhq.com/post/xyz-resume), [Resume.io](https://resume.io/blog/xyz-resume-format), [ResumeLab](https://resumelab.com/resume-examples/google-resume), [CVWizard](https://www.cvwizard.com/en/articles/google-xyz-resume), [Simplify](https://simplify.jobs/blog/how-to-use-the-xyz-resume-format), [Inc.](https://www.inc.com/bill-murphy-jr/google-recruiters-say-these-5-resume-tips-including-x-y-z-formula-will-improve-your-odds-of-getting-hired-at-google.html). **Weakness:** the same few tech and sales examples, almost none for frontline jobs, and no checker.
- **Useful thing at the top:** a fill-in template, "Accomplished [X] as measured by [Y], by doing [Z]", with a shorter results-first version, plus the free bullet checker.
- **Outline:**
  1. The formula and where it came from (Laszlo Bock, Google's former head of people; cite Inc.).
  2. The fill-in template and versions in a different order.
  3. 30 examples, 5 each: retail, nursing, teaching, customer support, hospitality, software/data.
  4. When XYZ runs too long: the short form.
  5. XYZ vs STAR vs CAR.
  6. No number to use? (links to #8).
  7. Test your lines (bullet checker; 3 free AI line fixes a month).
- **Link to:** `/resume-bullet-checker`, `/resume-examples` role pages, #8.

### 14. Is It a Ghost Job? How to Tell if a Company Is Hiring

- **Target:** how to tell if a job posting is a ghost job
- **Related:** ghost jobs · how to know if a company is actually hiring · how to tell if a job posting is real
- **Demand signal:** autocomplete gave "ghost jobs (should be illegal, meaning, on indeed, on linkedin, reddit, 2026, percentage)" and, in UK results, "ghost jobs uk". Also "how to tell if a job posting is (fake, a scam, real, a ghost job, legitimate)" and "how to tell if a company is actually/really hiring".
- **Who ranks:** [Fortune](https://fortune.com/2025/01/28/how-to-spot-ghost-job-listings/), [Fast Company](https://www.fastcompany.com/91183465/3-ways-to-spot-a-ghost-job-listing), [Indeed](https://www.indeed.com/news/releases/ghost-jobs-explained), [SHRM](https://www.shrm.org/in/topics-tools/news/blogs/why--ghost-jobs--are-on-the-rise-and-how-to-spot-them), [Built In](https://builtin.com/articles/ghost-jobs), [Mondo](https://mondo.com/insights/identifying-ghost-jobs-signs-a-job-posting-may-not-be-real/). **Weakness:** strong sites but generic tips, and none lets you check a real company. That is why it ranks 14: the demand is high, but so is the competition.
- **Useful thing at the top:** a 6-point checklist plus the free hiring signals tool (open roles counted from the company's own careers pages) and the job post checker.
- **Outline:**
  1. Ghost job vs scam: different risks.
  2. Check 1: is the job on the company's own careers page? (Otto's jobs come from employer career sites.)
  3. Check 2: how old is the post, and has it been reposted?
  4. Check 3: is the company hiring for anything right now? (hiring signals)
  5. Check 4: is the post vague, or asking for things similar jobs don't? (job post checker)
  6. Check 5: is there a named recruiter? Ask them.
  7. Should you apply anyway? A low-effort apply with a strong standard resume.
- **Link to:** `/hiring-signals`, `/job-post-checker`, `/job-match`, #2.
- **Check before writing:** any law or rule on ghost jobs (US states, UK, EU). We have not verified any, so leave them out until a primary source is checked.

### 15. Follow-Up Email After Applying: 3 Templates for No Reply

- **Target:** follow up email after job application no response
- **Related:** how long does it take to hear back from a job application · how to follow up on a job application · follow up email after application template
- **Demand signal:** autocomplete gave "follow up email after (interview, no response, application, applying for a job)", "how to follow up on a job application (after no response, via email, reddit)", "how long does it take to hear back from a job application", "no response after applying for a job". DuckDuckGo agrees.
- **Who ranks:** [Kickresume](https://www.kickresume.com/en/blog/follow-up-email-after-application/), [The Muse](https://www.themuse.com/advice/how-to-follow-up-on-a-job-application-an-email-template), [Resume Genius](https://resumegenius.com/blog/job-hunting/how-to-follow-up-on-a-job-application), [Toptal](https://www.toptal.com/resume/career-center/follow-up-email-after-applying-templates-and-tips), [Glassdoor](https://www.glassdoor.com/blog/follow-up-template/), [SEEK](https://nz.seek.com/career-advice/article/how-to-write-a-follow-up-email-for-a-job-application-templates-and-tips). **Weakness:** strong but all alike, and none ties follow-ups to the hiring system or a reminder.
- **Useful thing at the top:** 3 copy-paste emails with subject lines (day 7 to 10, day 14 to 21, a final close-out) and 1 LinkedIn note. Then "set a reminder": a free account tracks 1 application with a reminder; Pro tracks up to 1,000.
- **Outline:**
  1. The templates, with copy buttons.
  2. When to send: about 1 week after a referral, about 2 weeks after a cold application (where the sources above agree).
  3. Who gets it: the recruiter named on the post, then the hiring manager, then the general inbox.
  4. What never to write.
  5. Why silence is normal, and typical wait times by employer type.
  6. Read the status page first (links to #1 and #10).
  7. After an interview: a thank-you note (a later article).
  8. Keep follow-ups on one list (links to #6).
- **Link to:** `/job-application-tracker`, #1, #6, #10.

---

## Not now, and why

| Topic                                                                                                                            | Why it waits                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Tell me about yourself", "Why should we hire you", "Biggest weakness", "Salary expectations", "Thank-you email after interview" | Huge demand, but the top spots belong to The Muse, Built In, Monster, NerdWallet, Payscale and Credit Karma, and Otto's interview prep is Pro only. Social posts c23, c31, c32, c35 and c24 are ready to expand once the first 15 have earned some authority. |
| How many jobs to apply to a day                                                                                                  | Good demand, but the top pages are vendors (Kickresume, Jobscan, Resume Worded, LoopCV) and Otto has no reply-rate data yet. Come back when the tracker can show private, combined numbers.                                                                   |
| Can recruiters tell you used ChatGPT                                                                                             | Folded into #12.                                                                                                                                                                                                                                              |
| Teacher career change, new grad resume, resume summary                                                                           | Crowded with template sellers (Enhancv, BeamJobs, Teal).                                                                                                                                                                                                      |
| CV vs resume (UK/EU)                                                                                                             | Useful for UK and EU readers, but Prospects and Indeed UK own it. Revisit with UK "CV" wording.                                                                                                                                                               |
| LinkedIn "Open to Work"                                                                                                          | No Otto tool to put at the top.                                                                                                                                                                                                                               |
| "ATS score checker", "resume keyword scanner", "free resume checker"                                                             | These are tool searches. The tool pages own them, so don't write blog posts against them.                                                                                                                                                                     |

## Keep them fresh

- Put "Checked on [date]" under each title. Re-check the vendor doc links in `src/lib/ats/systems.ts` every quarter.
- #2 and any post that uses Otto numbers: re-run the stats workflow every month and update the numbers and the date.
- After 6 to 8 weeks, read each post's queries in Search Console and add FAQ items for the questions people actually typed.

## Side notes

- There is no `/blog` route yet. Before building one, read `node_modules/next/dist/docs/` (see `AGENTS.md`).
- `/resume-examples/fresher` is now `/resume-examples/new-grad`, since "fresher" is a word only used in India. The old address redirects there for good, so link the new one.
