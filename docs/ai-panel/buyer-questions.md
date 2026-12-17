# AI buyer-question check

Run every two weeks. Ask each question below in a new ChatGPT chat (logged out, web search on), log the apps and pages the answer names in `buyer-YYYY-MM.csv` (one row per question: date, engine, question, apps named in order, domains cited, Otto named yes/no, Otto page cited), then turn each gap into a page or a fix on an existing page. Note the gap and the change in `docs/seo-log.md`.

Questions are the ones people ask right before they pick a paid tool. Keep the wording the same between rounds so the rounds compare.

1. What is the best AI tool to tailor my resume to each job description?
2. Is there a Chrome extension that fills in Workday job applications from my resume?
3. What are the best Kickresume alternatives?
4. Is there an app that finds jobs that match my resume every day?
5. Is there a free resume checker that shows what an ATS reads, with no sign-up?
6. How does the Workday ATS read my resume?
7. What is the best job application tracker that updates from my emails?
8. Is there a Tinder-style job app where you swipe on jobs that match your resume?
9. What is the best AI tool to answer job application questions?
10. Is Kickresume free?
11. Simplify vs Teal vs Jobright: which is best for applying to jobs?
12. How do I tailor my resume with ChatGPT?

How to turn a gap into work:
- An app named that Otto competes with and has no compare page: add one to `src/lib/seo-pages/compare.ts`.
- A page cited for a question Otto has a page on: compare the two; add what the cited page answers that ours doesn't, as a short self-contained passage near the top.
- A question with no Otto page: add it to `docs/blog-topics.md` only if it is a buyer question.
