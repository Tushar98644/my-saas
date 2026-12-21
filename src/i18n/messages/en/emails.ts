// Emails Resend sends, the unsubscribe page, the bell notes crons write and the sign-in code email (P4).
export default {
  signOff: "{mascot}, from {brand}",
  linkLine: "{label}: {url}",
  unsubscribe: "Unsubscribe",
  unsubscribeLine: "Unsubscribe in one click: {url}",
  emailSettings: "Email settings",
  signInCode: {
    subject: "Your Otto Sensei code: {token}",
    lead: "Your Otto Sensei code is",
    expires: "It expires in 10 minutes.",
    ignore: "If you didn't ask for this, you can ignore this email.",
  },
  trialEnding: {
    subject: "Your {plan} trial ends on {day}",
    at: "{day} at {time}",
    price: { week: "{price}/week", month: "{price}/month", "3month": "{price}/3 months" },
    lead: "A quick heads-up: your {plan} trial ends on {when}.",
    charge:
      "After that, {plan} costs {price} (in US dollars, plus any sales tax or VAT where you live) until you cancel. If you'd like to keep {plan}, there's nothing to do.",
    cancel:
      "If you don't want to continue, you can cancel anytime before then from your account page, and you won't be charged anything more.",
    account: "Your account",
    button: "Go to your account",
    footer:
      "You're getting this because your {plan} trial is about to end. It's a billing notice, so it comes even if reminder emails are off.",
  },
  processorNotice: {
    subject: "Dodo Payments takes live payments for {brand} from {day}",
    intro:
      "A short notice about payments: Dodo Payments now handles checkout for {brand} in place of Paddle, and takes live payments from {day}.",
    reseller:
      "Dodo Payments is our online reseller and merchant of record. It takes the payment when you buy a plan, and handles receipts, sales tax or VAT, refunds and billing support.",
    data: "When you start a checkout, we send Dodo Payments your account email, our random id for your account and the plan you pick, the same details Paddle used to get. Dodo Payments handles your payment details under its own privacy policy.",
    nothing:
      "There's nothing you need to do. Everything you've made in {brand} stays as it is, and our prices don't change.",
    updated: "We've updated our terms, privacy policy and refund page to match:",
    terms: "Terms",
    privacy: "Privacy policy",
    refunds: "Refunds",
    questions: "Questions? Email {email}.",
    footer:
      "You're getting this because you have a {brand} account. It's a one-time notice about a change to our terms and privacy policy, so it comes even if other emails are off.",
  },
  unsubscribePage: {
    title: "Unsubscribe",
    invalid: "That link isn't valid any more. Otto no longer sends these emails.",
    failed: "Couldn't turn those emails off. Please try again.",
    lists: {
      reminders: {
        name: "Follow-up reminder emails",
        ask: "Turn off follow-up reminder emails? Your follow-up dates stay on your applications board.",
        press: "Turn off reminder emails",
        done: "Done. You won't get follow-up reminder emails any more. Your follow-up dates stay on your applications board.",
      },
      jobs: {
        name: "The weekly jobs email",
        ask: "Stop the weekly email about new jobs that match your resume? The Jobs tab still shows them.",
        press: "Stop the weekly email",
        done: "Done. You won't get the weekly jobs email any more. New matches show in the Jobs tab.",
      },
      tips: {
        name: "Tips and reminders",
        ask: "Stop tips and reminder emails, like the note when Free's line fixes come back? Billing notices about a trial still come.",
        press: "Stop tips and reminders",
        done: "Done. You won't get tips and reminder emails any more.",
      },
      views: {
        name: "Views emails",
        ask: "Stop views emails? Otto no longer sends them.",
        press: "Stop views emails",
        done: "Done. You won't get views emails any more.",
      },
      career: {
        name: "Career log emails",
        ask: "Stop career log emails? Otto no longer sends them.",
        press: "Stop career log emails",
        done: "Done. You won't get career log emails.",
      },
      updates: {
        name: "Job match emails",
        ask: "Stop the weekly matches email and Otto's occasional notes? Your matches stay on the Jobs tab.",
        press: "Stop these emails",
        done: "Done. You won't get these emails any more. You can turn them back on in your account settings.",
      },
    },
  },
  // The optional emails, only for accounts that opted in (features/notifications/lib/updates-emails.ts).
  updates: {
    reason: "You get this because you asked {brand} to email you new matches.",
    trial: "Try Pro for {price} for {days} days",
    weekly: {
      subject: {
        one: "A new job matches you this week",
        other: "{count} new jobs match you this week",
      },
      lead: {
        one: "One job posted this past week fits your resume.",
        other: "{count} jobs posted this past week fit your resume.",
      },
      closest: { one: "Here's the closest one.", other: "Here are the closest {count}." },
      more: { one: "+{count} more match on Pro.", other: "+{count} more matches on Pro." },
      tailor: "Tailor your resume",
      post: "View the post",
      remote: "Remote",
      button: "See your matches",
    },
    january: {
      subject: "January is the busiest week for job searches",
      lead: "Hiring picks up after the holidays, and this is the week most people start looking.",
      here: "Here are your closest matches right now.",
      none: "Open Jobs to see what fits your resume today.",
      button: "See your matches",
    },
  },
  jobs: {
    title: { one: "{count} new match this week", other: "{count} new matches this week" },
    job: "{title} at {company}",
    andMore: "{names} and {count} more.",
    pair: "{first} and {second}.",
    single: "{name}.",
    free: "On Free, Jobs shows your closest few.",
    alert: { one: "{count} new job for “{name}”", other: "{count} new jobs for “{name}”" },
  },
  // New jobs at one company for a visitor with no account (src/features/companies/lib/alerts): the confirmation, the digest and
  // the confirm and unsubscribe pages.
  companyAlerts: {
    confirm: {
      subject: "Confirm your {company} job emails",
      lead: "Press the button and we'll email you when {company} posts new jobs, at most once a day.",
      ignore: "Didn't ask for this? Ignore this email and nothing more will be sent.",
      button: "Confirm",
      reason:
        "You got this because this address was entered on the {company} jobs page of {brand}.",
    },
    digest: {
      subject: {
        one: "{count} new job at {company}",
        other: "{count} new jobs at {company}",
      },
      subjectMany: {
        one: "{count} new job at companies you follow",
        other: "{count} new jobs at companies you follow",
      },
      lead: "New since the last email. Check how well your resume fits before you apply.",
      match: "See your match",
      post: "View the post",
      remote: "Remote",
      button: "See all {company} jobs",
      reason: "You get this because you asked {brand} to email you new jobs at these companies.",
    },
    page: {
      confirmTitle: "Confirm job emails",
      confirmAsk: "Get an email when {company} posts new jobs, at most once a day?",
      confirmPress: "Yes, email me",
      confirmDone: "Done. We'll email you when {company} posts new jobs.",
      stopTitle: "Stop job emails",
      stopAsk: "Stop every company job email to this address?",
      stopPress: "Unsubscribe",
      stopDone: "Done. You won't get any more company job emails from us.",
      invalid: "That link isn't valid anymore.",
      failed: "Something went wrong. Please try again.",
    },
  },
} as const;
