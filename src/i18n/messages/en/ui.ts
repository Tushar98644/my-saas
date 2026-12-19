// Shared controls the app draws everywhere: dialogs, labels, file drops, voice typing, feedback and the notifications bell.
export default {
  close: "Close",
  optional: "(optional)",
  dropOne: "Drop one file at a time.",
  fileCheck: {
    unsupported: "That file type isn't supported.",
    unsupportedKinds: "That file type isn't supported. Choose a {kinds} file.",
    kinds: "{first} or {last}",
    empty: "That file is empty. Choose another one.",
    tooBig: "That file is too big. The limit is {limit}.",
  },
  voice: {
    start: "Speak instead of typing",
    listening: "Stop listening",
    recording: "Stop recording",
    sending: "Turning speech into text…",
    fullTitle: "This box is full",
    full: "Some of what you said didn't fit. Cut a few words to add more.",
    problems: {
      micBlocked: {
        title: "Otto can't hear you",
        description: "Allow the microphone in your browser to talk to Otto.",
      },
      noMic: {
        title: "Otto can't reach your microphone",
        description: "Check it's plugged in and not used by another app, then try again.",
      },
      noSpeech: {
        title: "Otto didn't catch anything",
        description: "Try again a little closer to the mic.",
      },
      offline: {
        title: "Voice typing needs the internet",
        description: "Check your connection and try again, or type instead.",
      },
      signIn: { title: "Sign in first", description: "Sign in to talk to Otto." },
      tooMany: { title: "Take a short break", description: "Try again in a few minutes." },
      failed: {
        title: "Couldn't turn that into text",
        description: "Try again, or type instead.",
      },
    },
  },
  feedback: {
    button: "Send feedback",
    title: "Send feedback",
    description: "Tell us what broke or what would help. We also see which page you sent it from.",
    needHelp: "Need a hand? Email <link>{email}</link>.",
    cancel: "Cancel",
    send: "Send",
    about: "What is it about?",
    kinds: { bug: "Problem", idea: "Idea", other: "Other" },
    placeholders: {
      bug: "What did you do, and what happened?",
      idea: "What would make Otto more useful?",
      other: "What's on your mind?",
    },
    note: "Your note",
    tooShort: "Write a few more words.",
    sent: "Thanks. Your note was sent.",
  },
} as const;
