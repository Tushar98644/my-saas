// Product and tool pages: resume builder and tracker (P2).
export default {
  common: {
    breadcrumb: "Breadcrumb",
    home: "Home",
    howItWorks: "How it works",
    questions: "Questions",
    keepReading: "Keep reading",
    seePlan: "See what {pro} includes",
    trialFor: "{headline} for {price}.",
    checkButtons: { match: "Match my resume to a job", check: "Check my resume" },
  },
  // RELATED in src/lib/seo-pages/pages.ts, for the links these pages show.
  related: {
    examples: {
      title: "Resume examples",
      text: "{count} full examples by job, each with stronger lines, skills and common mistakes.",
    },
    templates: {
      title: "Resume templates",
      text: "{count} formats, each one column of real text. {free} are free.",
    },
    jobMatch: {
      title: "Job match check",
      text: "Paste your resume and a job post to see which of its skills you show. Free, no sign-in.",
    },
    ats: {
      title: "ATS guides",
      text: "Sourced notes on {count} hiring systems: how they read files, screen applicants and rank them with AI.",
    },
    compare: {
      title: "Compare Otto Sensei",
      text: "How Otto differs from {names}, from each product's own pages.",
    },
    tracker: {
      title: "Job application tracker",
      text: "Your applications on one board, with the resume you sent, follow-up reminders and interview dates.",
    },
  },
  builder: {
    meta: {
      title: "Free resume builder with AI and ATS checks",
      description:
        "Build your resume free: start from scratch or a file, see the text hiring software reads, fix weak lines with Otto's AI help and download a clean PDF.",
    },
    crumb: "Resume builder",
    eyebrow: "Free resume builder",
    title: "A resume builder",
    titleEm: "that shows what software reads.",
    intro:
      "Start from a file, a blank page or an example. Otto checks every line, shows the text hiring software pulls from your file, and the PDF is free to download.",
    action: "Build my resume",
    seeExamples: "See resume examples",
    stepsTitle: "How Otto builds and checks a resume",
    stepsIntro:
      "Five steps in the studio. Stop after any of them; your resume is saved in your browser as you go.",
    steps: {
      start: {
        title: "Start from what you have",
        text: "Upload a PDF or Word file, import your LinkedIn data export or a JSON Resume file, start from a blank page, or open one of the <link>resume examples</link>. With {pro}, Build with Otto writes a first draft from a few answers about your jobs.",
      },
      read: {
        title: "See what hiring software reads",
        text: "The recruiter view shows the text a hiring system pulls from your file, in order, with plain checks for contact details, headings, columns, tables, icons, dates and length. Each problem comes with the reason.",
      },
      fix: {
        title: "Fix weak lines with Otto",
        text: "Otto's line check marks lines that read like duties, miss a result or lean on stock phrases. Ask him to fix one and he asks for the missing fact first, then writes the line from your answer. You keep, edit or skip every suggestion. {free} includes {fixes} line fixes a month.",
      },
      match: {
        title: "Match it to a job",
        text: "Paste a job post or its link to see which skills it names, which your resume shows and which are missing. The <link>job match check</link> works without signing in. Sign in and Otto tailors a copy of your resume to the post.",
      },
      download: {
        title: "Download a clean PDF",
        text: "Pick a format and Letter or A4 paper, then download. Every format is one column of real text, tested by reading the PDF back. {freeFormats} are free with no download cap; the other {proFormats} formats and Word downloads come with {pro}.",
      },
    },
    plans: {
      title: "What's free, and what {pro} adds",
      intro:
        "Prices in US dollars. Taxes may apply. {max} is {price} a month for more of Otto's help each month.",
      freeCta: "Build my resume",
      freeNote: "No card needed",
      paidCta: "See {pro} and {max}",
      cancelAnytime: "Cancel anytime",
    },
    audiencesTitle: "Who it's for",
    audiences: {
      newGrads: {
        title: "New grads and students",
        text: "Put Education first, write projects like jobs, and keep it to one page. The <link>new grad example</link> shows the shape for a B.Tech or any other graduate, and checking and PDFs cost nothing.",
      },
      changing: {
        title: "Changing jobs",
        text: "Upload the resume you have. The recruiter view shows what to fix first, and the job match check shows which skills the next job asks for that your resume doesn't show yet.",
      },
      abroad: {
        title: "Applying abroad",
        text: "Pick Letter paper for the US and Canada, and A4 for most other places. Leave off a photo, date of birth and marital status, and write money in the employer's currency.",
      },
      many: {
        title: "Applying to many jobs",
        text: "{pro} keeps a tailored copy for each job, writes cover letters and answers to application questions, and tracks up to {tracked} applications with follow-up reminders.",
      },
    },
    indiaTitle: "Resumes for jobs in India",
    indiaIntro:
      "CTC, notice period, Naukri and the biodata habits of old templates: where each one goes, and what to leave off.",
    india: {
      ctc: {
        title: "Keep CTC off the resume",
        text: "Recruiters ask for current and expected CTC in the application form, on your Naukri profile or on the first call. Leave it off the page, so one resume works for every application. With {pro}, when Otto drafts an answer to a question about salary, he leaves a blank for you to fill in.",
      },
      notice: {
        title: "Give your notice period where it's asked",
        text: "Put it in the application form or your cover note, not under your name. Otto never guesses it: with {pro}, a drafted answer that needs your notice period gets a blank in brackets for you to fill in.",
      },
      naukri: {
        title: "Use the same story on Naukri",
        text: "Upload the PDF you download here to your Naukri profile, and use the same job title and key skills in the profile as on the resume. A recruiter who finds you there then sees the same story twice.",
      },
      biodata: {
        title: "Drop the old biodata details",
        text: "Photo, date of birth, marital status, father's name and a signed declaration come from old templates. Most employers don't ask for them, and Otto's formats have no place for a photo.",
      },
      marks: {
        title: "Show marks while they matter",
        text: "For new grads, CGPA and Class XII marks still count, because many campus and trainee posts set a cut-off. After a few years of work, the degree and college are enough.",
      },
    },
    examplesTitle: "Start from an example",
    examplesIntro:
      "Each one is a complete resume you can open in the studio and make your own. <link>See all {count} examples</link>.",
    faq: {
      free: {
        question: "Is this resume builder really free?",
        answer:
          "Yes. Building, checking and downloading one resume as a PDF is free, in {freeFormats}, with no cap on downloads and no card. {free} also includes {fixes} line fixes and {tailors} tailored versions a month from Otto. {pro} is {price} a month for more tailoring, cover letters, every format and Word downloads.",
      },
      ai: {
        question: "Is it an AI resume builder?",
        answer:
          "Yes, with limits on purpose. Otto's AI fixes lines, tailors resumes and writes cover letters, but only from facts you give him: he asks for numbers instead of making them up, and you approve every change. The recruiter view and the line check are plain rules, not AI.",
      },
      ats: {
        question: "Will my resume get through an ATS?",
        answer:
          "Nobody can promise that, because every employer sets up its hiring system differently. Otto shows you the text a system pulls from your file and flags what often goes wrong, like columns, tables, icons and text boxes. The <link>ATS guides</link> show what common systems are known to do.",
      },
      newGrads: {
        question: "Is it good for new grads?",
        answer:
          "Yes. Start from the new grad example or a blank page, put Education first, and keep it to one page. {freeFormats} are both free and suit a first resume.",
      },
      ctc: {
        question: "Should I put my CTC and notice period on my resume?",
        answer:
          "No. Give them when an application form, a recruiter or your Naukri profile asks. A resume without them works for every application, and the numbers change more often than your work does.",
      },
      signUp: {
        question: "Do I need to sign up?",
        answer:
          "Not to build, check or download: your resume is saved in your browser. A free account backs it up and turns on Otto's {fixes} line fixes a month. Sign in with Google or an emailed code, no password.",
      },
      paper: {
        question: "Letter or A4?",
        answer:
          "Both are there. Pick Letter for jobs in the US and Canada, and A4 for India, the UK, Europe and most other places. Your words stay the same either way.",
      },
      word: {
        question: "Can I download my resume in Word?",
        answer:
          "Word (.docx) downloads come with {pro}. On {free}, downloads are PDFs, as many as you like. <link>See pricing</link>.",
      },
    },
    closing: {
      otto: "Otto the otter, reading a resume",
      title: "Build it, check it, download it.",
      cta: "Build my resume",
      note: "Free, and no account needed.",
    },
  },
  tracker: {
    meta: {
      title: "Job application tracker with email updates",
      description:
        "Track every job application on one board, with the resume you sent, follow-up reminders and interview dates. On {pro}, it updates from your job emails.",
    },
    crumb: "Job application tracker",
    eyebrow: "Application tracker",
    title: "A job application tracker",
    titleEm: "that keeps up with your inbox.",
    action: "Track my applications",
    planNote:
      "{free} tracks up to {freeApplications}, {pro} adds updates from your job emails, and {max} tracks up to {maxApplications}.",
    applications: { one: "{count} application", other: "{count} applications" },
    check: {
      title: "Send a resume that reads well",
      text: "Before you log the next application, see which of the post's skills your resume shows and what hiring software reads from your file. Both checks are free.",
    },
    closing: {
      title: "Every application, on one board.",
      art: "Otto the otter, reading a job application",
    },
    intro:
      "Log every job you apply to on one board, with the resume you sent, a reminder to follow up and the interview date. On {pro}, your job emails move each card for you.",
    featuresTitle: "What the tracker keeps for you",
    features: {
      board: {
        title: "One board, from To apply to Offer",
        text: "Jobs you save wait in To apply. Drag each card to Applied, Interviewing and Offer as you hear back, and to Closed when it ends.",
      },
      resume: {
        title: "The resume you sent",
        text: "Each application keeps the resume or tailored copy you sent, so you know what they read. Once you've sent a few, see which version gets you interviews.",
      },
      reminders: {
        title: "Reminders to follow up",
        text: "Otto reminds you to follow up {followUp} days after you apply, or after the days you pick. Snooze one for {snooze} days or clear it. After an interview, he sets one for {afterInterview} business days later.",
      },
      interviews: {
        title: "Interview dates",
        text: "Add the interview day and time, and Otto reminds you in the bell on the morning of it.",
      },
      emails: {
        title: "Updates from your job emails ({pro})",
        text: "Get your own Otto address and add one Gmail filter that forwards job emails to it. A “thanks for applying” email adds the job to Applied, and an interview invite moves it to Interviewing with the date.",
      },
      rules: {
        title: "Read by rules, kept small",
        text: "Otto reads each forwarded email with fixed rules, not AI. He keeps the sender's domain, the subject and what he found, and drops the rest. Mail he can't verify waits for you to check.",
      },
    },
    steps: {
      add: {
        title: "Add an application",
        text: "Type the company, job title and link, or mark a saved job as applied. Pick the resume you sent.",
      },
      move: {
        title: "Move it along",
        text: "Drag the card as you hear back, and add the interview date and notes. On {pro}, your job emails do this for you.",
      },
      followUp: {
        title: "Follow up on time",
        text: "When a reminder comes due, follow up, snooze it or mark the job as no reply. On {pro}, Otto writes the follow-up message from your resume and the job.",
      },
    },
    faq: {
      free: {
        question: "Is the job application tracker free?",
        answer:
          "Yes. {free} tracks up to {freeApplications} with follow-up reminders. {pro} adds updates from your job emails, and {max} tracks up to {maxApplications}. {pro} is {price} a month.",
      },
      email: {
        question: "How does it update from my email?",
        answer:
          "On {pro}, you pick a handle for your own Otto address, add it to Gmail's forwarding settings, confirm it's your Gmail, then add one filter for job emails. It takes a few minutes and ends with a test email. After that, each job email moves its card, or waits for you to check it.",
      },
      privacy: {
        question: "Does Otto read all my email?",
        answer:
          "No. Only the emails your Gmail filter forwards reach Otto. He reads each one with fixed rules, not AI, keeps the sender's domain, the subject and what he found in it, such as the company, job title and interview date, and drops the rest. These records are deleted after six months. The <link>privacy policy</link> has the details.",
      },
      wrong: {
        question: "What if Otto reads an email wrong?",
        answer:
          "Undo any change from the list of emails Otto read. When he can't verify who sent an email, nothing moves until you check it.",
      },
      versions: {
        question: "Can I see which resume gets interviews?",
        answer:
          "Yes. Each application keeps the resume you sent, so the board counts the interviews and offers each version got. Once two versions have {minForRate} or more applications each, Otto compares their interview rates.",
      },
    },
  },
} as const;
