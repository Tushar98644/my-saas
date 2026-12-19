// The upgrade and add-credit dialogs, their plan cards and billing notes, wherever the app opens them (P3).
export default {
  otto: {
    pitch:
      "Every job match, Fill with Otto on application forms, and more help from Otto each month.",
    billingOff: "Payments aren't switched on yet, but you can still email us about a plan.",
    biggest: "You're on {plan}, the biggest plan on sale here. Email us if you need more.",
    hasMore: "{line} {plan} has more.",
  },
  title: {
    reached: {
      month: "You've reached this month's limit",
      trial: "You've reached this trial's limit",
    },
    onPlan: "You're on {plan}",
    updateCard: "Update your card",
    upgradeTo: "Upgrade to {plan}",
    choose: "Choose your plan",
    trial: "Try {plan} for {days} days",
  },
  resets: "It resets {when}. Need more before then? Email us.",
  resetsCredit: "It resets {when}. Need more before then? Add credit, or email us.",
  cancelAnytime: "Cancel anytime from your account.",
  inPlace: "Your subscription changes in place: you pay only the difference, never twice.",
  creditFrom: "Or add credit from {min}: {buys}.",
  balance: "Your balance: {balance}.",
  replace:
    "Or replace “{title}” with the new one. The old one waits in Recently deleted for {days} days, in this browser only.",
  buttons: {
    addCredit: "Add credit",
    replace: "Replace it",
    notNow: "Not now",
    close: "Close",
    emailUs: "Email us",
    back: "Back",
    manageBilling: "Manage billing",
  },
  toast: {
    alreadyOn: "You're already on {plan}.",
    backOn: "You're on {plan}. Let's pick up where you left off.",
  },
  // src/components/account/trial-upgrade.ts
  trial: {
    notice: "{plan} starts now and your {trialPlan} trial ends. {charge}",
    charge:
      "You pay {price} (plus any tax) right away, charged to your card on file. The {trial} trial charge isn't taken off.",
    paymentIssue:
      "Your last payment didn't go through, so you're on Free for now. Update your card in Manage billing to get your plan back.",
    resumeTrial: "Your trial is set to end. Resume it in Manage billing, then start {plan}.",
    resumePlan: "Your plan is set to end. Resume it in Manage billing to change plans.",
  },
  // The plan cards (plan-offer.tsx) and how often to pay.
  offer: {
    howOften: "How often to pay",
    intervals: { "2week": "2 weeks", month: "1 month", "3month": "3 months" },
    spoken: { "2week": "every 2 weeks", month: "per month", "3month": "every 3 months" },
    per: { "2week": "/2 weeks", month: "/month", "3month": "/3 months" },
    current: "Current plan",
    popular: "Most chosen",
    save: "Save {amount}",
    // Under the plan picker's button.
    noCommitment: {
      trial: "No commitment. Cancel anytime before the trial ends.",
      plan: "No commitment. Cancel anytime from your account.",
    },
    monthlyOnly: "Sold monthly only, for now.",
    aboutMonth: "About {price} a month.",
    highlight: {
      month: "{count} {label} a month",
      trial: "{count} {label} during the trial",
    },
    labels: {
      fix: "line fixes",
      tailor: "tailored versions",
      letter: "cover letters and answers",
      import: "AI reads of an uploaded resume",
      draft: "Build with Otto drafts",
    },
    // Pro's card, in the pricing page's words.
    // The plan picker: each plan's one line, and the side panel's heading.
    summary: {
      pro: "Every job match, and applications filled for you.",
    },
    gets: "What {plan} gives you",
    proPoints: {
      tailor: "Otto tailors your resume to each job and writes cover letters",
      apply: "Fill with Otto fills in application forms, and Draft with Otto writes the answers",
      jobs: "Open jobs matched to your resume, with filters and saved jobs",
      links: "The apply link on every job",
    },
    tryPlan: "Try {plan} for {price} for {days} days",
    upgradeTo: "Upgrade to {plan}",
    startNow: "Start {plan} now",
    // The trial card's price, big, then its terms under it.
    trialFor: "for {days} days",
    trialThen: "Then {planPrice} {perInterval}.",
    trialSentence:
      "{price} for {days} days, then {planPrice} {perInterval}. Cancel anytime before the trial ends.",
    perInterval: { "2week": "every 2 weeks", month: "a month", "3month": "every 3 months" },
    endsTrial: "Ends your {trialPlan} trial today and starts {plan} at {priceLabel}.",
    monthly: "{price} a month. Cancel anytime.",
    twoWeeks: "{price} every 2 weeks. Cancel anytime.",
    threeMonths:
      "{price} every 3 months, about {perMonth} a month. {saved} less than paying monthly.",
    threeMonthsFlat: "{price} every 3 months. Cancel anytime.",
  },
  billing: {
    testMode: "Test mode",
    mockPlan: "No real payment. Your plan switches right away.",
    offTitle: "Payments aren't live yet",
    off: "Want a paid plan now? Email <link>{email}</link> and we'll set you up.",
  },
  // The add-credit dialog; amounts are US dollars.
  credit: {
    title: "Add credit",
    description:
      "Used only once a month's allowance runs out. It never expires while your account exists.",
    amount: "Amount",
    other: "Other",
    amountLabel: "Amount in dollars",
    hint: "Whole dollars, {min} to {max}.",
    add: "Add {amount}",
    pick: "Pick a whole-dollar amount from {min} to {max}.",
    room: "Your balance holds up to {cap}, so you can add up to {room} now.",
    full: "Your balance holds up to {cap}. Use some, then add more.",
    failed: "Couldn't add credit",
    balanceNow: "Your balance now: {balance}.",
    mock: "No real payment. The credit is added right away.",
    tax: "Plus any tax at checkout. Prepaid, and not refundable once used.",
    buys: "{usd} = {list}",
    item: "{count} {label}",
    labels: {
      tailor: "tailored versions",
      letter: "letters",
      fix: "line fixes",
      import: "AI resume reads",
      draft: "Build with Otto drafts",
    },
  },
} as const;
