// The about page (/about): who makes Otto, what it does and doesn't do, and how it's paid for. Only facts: no story,
// numbers, users or press. {pro} is the plan name from src/config/plans.ts; in paid.text the first
// <link> goes to the pricing page and the second to the privacy policy.
export default {
  meta: {
    title: "About Otto Sensei: who makes it and how it's paid for",
    description:
      "Otto Sensei is made by Tushar, its founder. What Otto does, what it never does, how it's paid for with {pro} plans, and how to reach the person behind it.",
  },
  crumb: "About",
  eyebrow: "About",
  title: "Who makes",
  titleEm: "{brand}",
  intro:
    "Otto Sensei is made by Tushar, its founder. Otto matches jobs to your resume, shows what hiring software will miss, and tailors your resume for each job. You always press Submit.",
  does: {
    title: "What Otto does",
    items: {
      jobs: "Matches open jobs from company career sites and public job feeds to your resume, every day.",
      check:
        "Shows the text hiring software pulls from your resume, and which file checks pass or fail.",
      tailor: "Tailors your resume to a job post, and drafts the cover letter for it.",
      fill: "On {pro}, Otto for Chrome fills in the application form from your resume, for you to check.",
    },
  },
  doesnt: {
    title: "What Otto never does",
    items: {
      apply:
        "It never applies for you. Otto fills forms and drafts notes; nothing goes out until you press Submit.",
      numbers: "It doesn't make up numbers. When a line needs one, Otto asks you for the real one.",
      keep: "It doesn't keep the file from a free check. The check reads your file, then deletes it. Your resume is kept only when you save it to an account.",
    },
  },
  free: {
    title: "Free checks, with no account",
    text: "The resume check and the job-match check are free and need no account, no email and no card.",
  },
  paid: {
    title: "How Otto is paid for",
    text: "By the people who choose {pro}. There are no ads, and we don't sell your data or share it for advertising. <link>See the plans</link> or read <link>the privacy policy</link>.",
  },
  contact: {
    title: "Contact",
    text: "Questions, bugs or ideas: write to <link>{email}</link>.",
  },
  founderAlt: "Tushar, the founder of Otto Sensei",
  action: "Add my resume",
  closing: {
    title: "See how hiring software reads your resume",
    otto: "Otto reading a resume",
    note: "Free, with no account.",
  },
} as const;
