// Otto's first-run tips in the studio and on the dashboard (P3).
export default {
  tip: {
    position: "{position} of {total}",
    skip: "Skip tips",
    back: "Back",
    next: "Next",
    done: "Got it",
  },
  studio: {
    "read-text": {
      title: "What hiring software reads",
      body: "This is your file as hiring software reads it. Anything missing here is missing for recruiters too.",
    },
    "fix-with-otto": {
      title: "Fix a line with Otto",
      body: "Tags show lines that need work. I ask for the facts, then rewrite. I never invent numbers.",
    },
    tailor: {
      title: "Tailor to a job",
      body: "Paste a job link. I'll show what it asks for and help add what you really have.",
    },
    download: {
      title: "Download, free",
      body: "Your PDF is free, always. Then I check it again to show what changed.",
    },
  },
  dashboard: {
    setup: {
      title: "Up next",
      none: "What to do next, most important first. Each row goes once it's done.",
      steps: {
        one: "Resume, role and place, the extension, then your matches. The {count} step ticks itself off.",
        other:
          "Resume, role and place, the extension, then your matches. The {count} steps tick themselves off.",
      },
    },
    matches: {
      title: "Your new matches",
      body: "Jobs that fit your resume, best first. Otto looks for new ones every day.",
    },
    extension: {
      title: "The Chrome extension",
      body: "It shows your match on any job post. Fill with Otto then fills the application.",
    },
    jobs: {
      title: "Jobs for you",
      body: "Open jobs from company boards, ordered by how closely each one matches your resume.",
    },
    applications: {
      title: "Applications",
      body: "Your board fills itself from Jobs and the extension. Move each job along as you hear back.",
    },
    ask: {
      title: "Ask Otto",
      body: "Your personal assistant. Ask Otto anything about jobs, your resume or your applications.",
    },
  },
} as const;
