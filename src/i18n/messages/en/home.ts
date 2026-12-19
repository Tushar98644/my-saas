// The buyer questions llms-full.txt answers for the home page.
export default {
  faq: {
    items: {
      matches: {
        question: "Does Otto find jobs that match my resume?",
        answer:
          "Yes. Every day Otto reads open jobs from companies' careers pages and public job feeds and matches them to your resume. They come one card at a time: swipe right to save a job, left to pass, and Otto asks why so he learns what you don't want. Free shows your closest {matches} a day; {pro} shows every match.",
      },
      apply: {
        question: "Does Otto apply to jobs for me?",
        answer:
          "No, on purpose. On {pro}, Otto fills in the application from your resume on the job's own form and drafts answers to its questions. You check everything and press Submit yourself, so nothing is sent that you haven't read.",
      },
      free: {
        question: "Is it really free to download?",
        answer:
          "Yes. Editing, recruiter checks and PDF downloads are free, with no paywall at the last step, and Free includes {fixes} line fixes and {tailors} tailored versions a month with Otto. Pro adds every apply link, the rest of Otto's AI help, more formats, more resumes and Word downloads on top.",
      },
      ats: {
        question: "What is an ATS?",
        answer:
          "An applicant tracking system: the software most employers use to collect and sort applications. It reads the text in your file, and fancy layouts can scramble it. Otto shows you exactly what it reads.",
      },
      invent: {
        question: "Will Otto invent things on my resume?",
        answer:
          "No. Otto asks you for facts, like numbers and results, and only uses what you tell him. You review every change before it goes on your resume.",
      },
      talk: {
        question: "Can I talk instead of typing?",
        answer:
          "Yes. The boxes where you write for Otto have a microphone, including Otto's questions when he fixes a line. Press it and speak, then press it again when you're done. It works in any modern browser. In some browsers, like Brave and Firefox, you'll need to be signed in. Otto keeps only the text.",
      },
      account: {
        question: "Do I need an account?",
        answer:
          "Not to check, edit or download. Backups, Otto's {fixes} line fixes and {tailors} tailored versions a month need a free account: sign in with Google or an emailed 6-digit code, no password. The rest of Otto's AI help and the full list of job matches (Free shows your closest {matches}) come with {pro}. {trialHeadline}: {trialSentence}",
      },
      data: {
        question: "Where is my data stored?",
        answer:
          "Your resumes are saved in your browser. If you sign in, we also keep a backup so you can open them on any device. We read uploaded files to get the text, then let them go. Details are in our <link>privacy policy</link>.",
      },
      cancel: {
        question: "Can I cancel anytime?",
        answer:
          "Yes. Cancel your plan from your account page whenever you like. You keep it until the end of the period you paid for, and you aren't charged again.",
      },
      anyJob: {
        question: "Does it work for any job?",
        answer:
          "Yes, from your first job to senior roles, in any field. Tailoring works with any job post you paste in. Otto reads resumes written in English best. The <link>resume examples</link> show {count} jobs, from new grads to sales.",
      },
    },
  },
} as const;
