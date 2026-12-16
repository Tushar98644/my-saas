# Paid users plan (2026-12-16)

## Our data
- 6 users, 0 paying (the one Pro account has no payment; likely the owner's).
- The last 4 signups (Nov 16 to Dec 16) each added 1 resume and never opened job matches or set country and preferences; 2 used 2 of 3 free resume fixes. Drop-off is the first minutes after signup.
- Signup source (landing page, referrer) is not recorded, so SEO's effect on signups is unknown.
- Search Console clicks, 28 days: US 14, Brazil 6, India 5, UK 2, Germany 2, Mexico 2.
- Open startup jobs (public report): US 47.6%, UK 5.6%, India 3%, Brazil 0.4%, Mexico <0.4%, remote 38%.

## Market (sources in the research report, summarized)
- Pro at $15/month is half the market: Teal $29, Simplify $39.99, Jobright $39.99, Huntr $40, Rezi $29 a month; weekly passes $13-20.
- People pay for tailoring, cover letters and auto-apply credits; tracking and autofill are free nearly everywhere (Teal unlimited tracking, Huntr 100).
- Searches are short (US median unemployment about 11 weeks): short passes fit; churn after hire is normal.
- January is the year's search peak (Indeed: up to 31% above early December), high through May.
- SEO can pay: StandOut CV reached £40K MRR on SEO alone (free build, pay to download).
- US first (visa holders pay in USD; Jobright: about 30% foreign workers), then UK/Canada, then Brazil (Catho R$80-110/month); India pays little.

## Actions, ranked
1. Fix the first minutes: after the resume, show matched jobs at once; record signup source.
2. Company pages: "Tailor my resume for a [Company] job", first one free, pay to download or autofill.
3. Free plan: unlimited tracking, 1-2 free tailorings, then the paywall (now: 1 tracked application, 0 tailoring).
4. A 7-day pass (about $9.99) and a monthly price test above $15.
5. All of it live before January 5.
6. In-app assistant (Ask Otto) with a free taste, then Pro.
7. Visa segment: sponsor filter and OPT unemployment-days notes. Later: regional prices for India and Brazil.

## Growth and AI search research (2026-12-16)

Two web research passes. Numbers are founder-reported or from the linked studies; channel estimates are judgement.

### Growth: 0 to first paid users (Dec 16 to Feb 10)
- Thousands of signups in 60-90 days is unlikely (needs one viral post or launch). Base case by Feb 10: 300-600 signups, 5-15 paid, only if activation is fixed first.
- Warning case: TryApplyNow, a near twin, had 1,011 users, 745 resumes, 3 tailorings and $0 MRR in 30 days ([HackerNoon](https://hackernoon.com/i-had-1011-saas-users-but-only-3-core-actions-and-$0-mrr)). Our last 4 signups follow that pattern.
- How others started: Simplify (founder's LinkedIn post, 50K views, 2,000 waitlist; GitHub internship list ~44K stars), Huntr (Product Hunt, ~5K users), AIApply (viral X/TikTok demos), Resume Worded (HN + PH + a free checklist), WahResume (30K programmatic pages, 5K users, traffic fell after ~6 weeks). Fast first thousands come from one social hit or launch; SEO is slow and lasting.
- Benchmarks: activation median 25-30% ([Lenny](https://www.lennysnewsletter.com/p/what-is-a-good-activation-rate)); freemium free-to-paid 3-5% good, 8-12% great ([ChartMogul](https://chartmogul.com/reports/saas-conversion-report/)); hard paywall 10.7% vs freemium 2.1% ([RevenueCat](https://www.revenuecat.com/blog/growth/free-trial-length)). Keep the free tier tight.
- The "aha" is seeing ~10 matches with reasons in the first session, then one free tailoring. Day 1 and day 3 emails with new matches.
- January peak: first or second Monday (Jan 4 and Jan 11, 2027). Holiday weeks drop ~32%: build stock then.
- Top actions by expected signups in 60 days: 1) personal LinkedIn job-list posts (100-500); 2) daily short demo videos (0-500); 3) Product Hunt + Show HN week, Tue Jan 12 (50-300); 4) "Tailor for [Company]" + title fixes (50-200); 5) disclosed Reddit answers (30-200); 6) free no-signup match-score tool (30-150); 7) visa/OPT sponsor filter + communities (20-150); 8) GitHub auto-updated jobs repo (10-150); 9) Chrome Web Store listing + reviews (10-60); 10) career centers (0-50).
- Won't work now: X build-in-public (founder audience), referrals (no active base), layoff-list cold outreach.
- Watch: weekly signups by source; activation within 24 h (viewed matches + one action); paid within 14 days.

### AI search and agents
- Ahrefs: AI Overview citations from Google's top 10 fell from 76% (2025) to 37.9% (2026); only 12% of AI-cited URLs rank top 10 for the prompt (fan-out queries matter).
- Brand web mentions correlate 0.664 with AI Overview visibility vs backlinks 0.218 ([Ahrefs](https://ahrefs.com/blog/ai-overview-brand-correlation/)). Schema and llms.txt showed no measured effect: don't re-add FAQPage, don't grow llms.txt.
- ChatGPT prefers fresh pages most; Copilot runs on Bing; Perplexity has its own index.
- Agents: ChatGPT job search uses Indeed/Upwork/Appcast; inside Claude only the Connectors Directory makes a server discoverable; the official MCP Registry has ~11 job servers, not us yet (docs/mcp/server.json is ready, needs the DNS TXT and publish).
- Gaps found: scripts/indexnow.ts only sends /sitemap.xml (companies.xml and startup-jobs.xml never sent); no Bing Webmaster Tools / AI Performance report; no visible "Updated" date or tax-table source on pay and company pages; company page says "from its own careers page" while some jobs come from Jobicy; Harvey 225 jobs vs 221 in the report.
- AI SEO score: 40 fixed prompts (10 pay, 10 take-home, 10 careers/jobs at X, 5 companies hiring, 5 resume examples) monthly in ChatGPT, Perplexity, AI Mode, Copilot, Claude; score = cited answers / 200; log who is cited instead.
- Top actions: 1) Bing Webmaster Tools + all sitemaps + IndexNow for all; 2) Claude Connectors Directory; 3) ChatGPT app; 4) monthly hiring-report press piece; 5) fan-out answers on company pages; 6) "Updated" date + sources; 7) MCP Registry; 8) fix the trust mismatches; 9) Reddit/YouTube; 10) server card + prompt panel.

## Emails to move Free users to paid (research 2026-12-16)
- On 2026-11-22 (commit d0459d8e) the optional emails were removed on purpose ("Emails stay minimal and notifications live in the bell"); the privacy page says so. Restarting them needs the owner's yes.
- Ranked: 1) trial-ending notice (built, transactional); 2) weekly "N new matches" (job alerts drove ~15% of applications, Madgex 2017); 3) limit hit "2 of 2 tailorings used" within 1 h, once a month (triggered beats batch, Blueshift vendor data); 4) no resume yet, day 2-7; 5) January push Mon Jan 4, 2027 (Indeed Hiring Lab: January searches up to +31%); 6) win-back (weak).
- Cap: one optional email per user every 3 days. Measure clicks, not opens (Apple MPP).
- Consent: transactional needs none. Marketing needs unsubscribe + postal address (CAN-SPAM). EU soft opt-in may apply to freemium (CJEU C-654/23) but needs an opt-out at signup, which we lacked: existing EU users opt in via an in-app card. Brazil: legitimate interest + opt-out. India DPDP from ~May 2027. Add List-Unsubscribe one-click headers.
- Repo: Resend sender, unsubscribe tokens, 25/day optional budget, weekly-jobs ranking and trial reminders exist; layout, tips, weekly email and crons can be restored from d0459d8e^. Missing: per-user email log, opt-in fields + card, limit-hit event, postal address, privacy text.
- Resend free tier: 100/day shared with sign-in codes; keep the digest weekly.
- Estimate: freemium 2-4% to paid; email maybe +10-30% relative (no independent data). At 6 users ~0 extra; at 1,000 free users +2-12 paid. The $1 trial converts ~30-49%, so emails should push people into the trial.
