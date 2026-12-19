// Otto's first-run tips in the studio (P3).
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
} as const;
