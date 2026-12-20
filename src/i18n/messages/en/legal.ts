// Privacy policy, terms, refund policy and acceptable use (P2); English governs.
export default {
  page: {
    contents: "Contents",
    lastUpdated: "Last updated:",
    shortVersion: "The short version",
    englishGoverns:
      "This page is a translation. If it differs from the <link>English version</link>, the English version applies.",
  },
  // MERCHANT.disclosure in src/app/[lang]/(marketing)/_components/merchant.ts.
  disclosure:
    "Our order process is conducted by our online reseller {merchant}, the merchant of record for all our orders. {merchant} handles payment, receipts, sales tax or VAT, refunds and billing support.",
  privacy: {
    meta: {
      title: "Privacy policy: where your resume is stored",
      description:
        "What {brand} collects, where your resume is stored and who else processes it, in plain English. No ads, no tracking cookies, no selling your data.",
    },
    title: "Privacy policy",
    intro:
      "{brand} finds jobs that fit your resume, helps you fill in applications and helps you check and improve your resume. This page explains what we collect, why, and who else sees it.",
    summary: {
      noSelling:
        "We don't sell your data or share it for advertising, and we don't use ads or tracking cookies.",
      browser:
        "Your resumes are saved in your browser. If you sign in, we also keep a backup so you can open them on other devices.",
      ai: "Each AI feature sends only the text it needs, when you use it. We tell OpenRouter to use only providers that don't train on it.",
      payments: "Payments go through {merchant}. We never see your full card number.",
      deleting:
        "Deleting your account removes your account data right away. If you've had a trial or paid, only a one-way fingerprint of your email stays, so each person gets the Pro trial once.",
    },
    collect: {
      title: "What we collect",
      items: {
        email:
          "<b>Your email address,</b> if you sign in, either with Google or with a code we email you. We use it to sign you in and to send important notices about your account or billing. There are no passwords. If you use Google, it also shares your name and profile picture with our sign-in provider; we don't use them.",
        resumes:
          "<b>Your resumes.</b> They're saved in your browser's local storage, on your device. If you sign in, we also keep a backup copy in our database so you can open them on other devices.",
        applications:
          "<b>Applications you log.</b> If you track job applications, we store what you enter (company, job title, job link, date, status and notes) and which resume you sent, so you can see your own interview rate. Interview prep packs you made before we removed interview prep stay saved with their application. Nobody else sees it.",
        letters:
          "<b>Cover letters you keep.</b> When you write a cover letter while signed in, we store it with the company, job title and job link it was for and the title of the resume it came from, so you can find it again. Deleting one deletes it. Nobody else sees them.",
        reminders:
          "<b>Follow-up dates.</b> When you mark a job applied, we store a follow-up date (7 days later unless you pick another number), and your board shows it on that application. Otto doesn't send reminders. We store the date with the application, and the number of days you pick.",
        matches:
          "<b>Emails about new matches.</b> Otto emails you about new jobs that match your resume only if you turn it on with one tap in the app; it's off for everyone until then. To pick them, it uses your resume and work profile the way the Jobs tab does, and leaves out jobs you saved or applied to. Once on, you get new matches by email on Mondays and the odd tip, like in the first week of January: at most one of these every three days. We store when you turned them on and where (the dashboard card or your account), when the last one went out, and which ones we sent (the week or the campaign), never the email's text. Turn them off in your account settings or with the one-click unsubscribe link in every one. Otto no longer sends the old tips or views emails. We keep the email choices you made before and the record of which tips we sent you and when (never the email's text), but they no longer do anything. Emails sent before still have a working one-click unsubscribe link.",
        companyAlerts:
          "<b>Company job emails.</b> On a company's jobs page you can ask for an email when that company posts new jobs, with no account. We keep your email address, the company, your language, a random code for the confirm and unsubscribe links, when you signed up, when you confirmed and when the last email went out. Nothing is sent until you press Confirm in the first email; requests never confirmed are deleted after 7 days. You get at most one email a day. The one-click unsubscribe link in every email deletes all of it.",
        lastVisit:
          "<b>The last day you opened the app.</b> We keep only the date (never the time or the page), to count the days between visits. It's recorded only where usage events are allowed: if your browser sends Do Not Track or Global Privacy Control, we don't record it.",
        workProfile:
          "<b>Your work profile.</b> If you fill it in, we store the country you live in, your time zone, where you can work without a sponsored visa, whether you want full-time or contract work, and whether you only want remote jobs. Otto checks job posts against it in your browser, and on our server when ranking the Jobs tab. Nobody else sees it.",
        jobs: "<b>Jobs you match and save.</b> To rank open jobs for you, your browser sends the skills, job titles and years of experience it reads from your resume, never the resume itself or your contact details. We use them for that one request and don't store them or send them to an AI. If you save a job, we store which one and when. The jobs themselves come from companies' public careers pages and job feeds, each linked to its original post.",
        jobsNear:
          "<b>Jobs near you and the map.</b> If you search for jobs near your location, your browser asks you first, then sends us your position rounded to about 1 km for that one search. We don't store it: it isn't kept with your account, in our logs or in the day's saved lists. A city you pick to search near, and your other filters, are remembered in your browser only. What a job card says about the company (how many jobs it has open, where most of them are, whether it's hiring now) comes from the public job posts, not from you.",
        files:
          "<b>Files you upload.</b> We read them in memory to pull out the text and run the checks. We don't store the files.",
        usage:
          "<b>Usage counts.</b> For signed-in users, how many line fixes, tailored versions, cover letters and answers you've used this month (or during your trial), plus any extra left from an invite before we removed invites, so plan limits work.",
        billing:
          "<b>Plan and billing status.</b> If you subscribe or start a trial, we store your plan and the subscription details {merchant} sends us, such as whether it's active, when your trial ends and when it renews. We never see your full card number.",
        trial:
          "<b>Trial record.</b> So each person gets the Pro trial only once, we keep a one-way fingerprint (a SHA-256 hash) of the email of anyone who has started a trial or paid. It can't be turned back into your email, and we keep it after you delete your account, only to check whether that email has had a trial.",
        feedback:
          "<b>Feedback you send.</b> Your note, whether it's a problem or an idea, and the page you sent it from. If you're signed in, it's linked to your account.",
        removed:
          "<b>Features we removed.</b> Share links, portfolios, the career log, tracking from forwarded job emails, invites, writing style, outreach messages, application answers kept in the app, weekly recaps, points and the notes in the dashboard bell are gone, and we've deleted what they stored.",
        abuse:
          "<b>Abuse-prevention counters.</b> To stop abuse, we count requests per IP address, device and email address in short time windows. These counters are deleted after about two days.",
        logs: "<b>Technical logs.</b> Our servers log events such as errors. Logs never include your resume text, and email addresses in them are masked.",
        events:
          "<b>Usage events.</b> Which pages people open and which steps they take, such as uploading a resume, downloading a PDF or upgrading, with simple counts like how many checks failed. For a page, that's the kind of page, the name of the site that sent you, any campaign tags in the link, whether you're on a phone, tablet or computer, how long you stayed on it and, for some visits, how fast the page loaded. They never include your resume text, job posts, name or email address. If you're signed in, they're linked to your account's random id. If your browser sends Do Not Track or Global Privacy Control, we send none at all.",
      },
    },
    ai: {
      title: "How Otto uses AI",
      intro:
        "Otto uses AI models (by default Z.ai's GLM) through OpenRouter. Each feature sends only the text it needs, and only when you use it:",
      items: {
        importing: "<b>Importing a resume:</b> the text of the file, to sort it into sections.",
        fixing:
          "<b>Fixing a line:</b> the line, its job title and company, and your answers to Otto's questions.",
        summary:
          "<b>Writing your summary:</b> your resume without its contact details, or only the summary you asked Otto to tighten.",
        tailoring:
          "<b>Tailoring, cover letters and Draft with Otto:</b> your resume, the job post and, for an answer, the question.",
        build:
          '<b>"Build with Otto":</b> the job you want and what you wrote about each job, never your name.',
      },
      notes: {
        placeholders:
          "Before any of this goes to the AI, Otto replaces your name, email, phone number and links with placeholders, and puts them back afterwards. It spots them by their usual patterns, so an unusual format can slip through. OpenRouter passes the text to the model's provider and sends back the result. We tell OpenRouter to use only providers that don't train on this data. Providers may keep it for a limited time under their own policies, for example to detect abuse.",
        safety:
          "<b>Safety checks:</b> text Otto writes is checked by a safety model through OpenRouter, with data collection turned off, to block sexual or explicit content.",
        noAi: "The recruiter checks, the editor and PDF downloads don't use AI. Line checks and PDFs are made right in your browser.",
        inBrowser:
          "A LinkedIn data export or a JSON Resume file you import is read in your browser and never uploaded. The job post eligibility check also runs in your browser, with no AI.",
        voice:
          "<b>Voice typing:</b> when you press a microphone button, your browser listens only while it's on. In Chrome, Edge and Safari, the browser's own speech service (Google in Chrome, Microsoft in Edge, Apple in Safari) turns your speech into text, under that company's privacy policy. In other browsers, or when that service isn't available, the browser records a clip that goes to our speech-to-text provider through OpenRouter, with data collection turned off. We never store the audio, only the text you keep.",
      },
    },
    chrome: {
      title: "Otto browser extension",
      intro:
        "The Otto extension for Chrome and Edge shows how your resume matches a job post on the page where you read it. It works like this:",
      items: {
        reads:
          "<b>What it reads:</b> the title, company, location and text of a job post. It runs only on job posts on LinkedIn, Naukri, Indeed, Greenhouse, Lever, Ashby, Workday, SmartRecruiters and Workable, and on any other page only when you press its toolbar button. It doesn't read other pages or your browsing history, and it never sends an application for you.",
        fill: "<b>Fill with Otto (Pro):</b> when you press it on a Greenhouse, Lever, Ashby or Workday application form, the extension fetches your name, email, phone, location, links, work history, education and saved answers from your account, puts them into that form and attaches your resume's PDF; it doesn't keep them. It never answers self-identification or consent questions and never sends the form. Draft with Otto sends that question and the job post to us. After you send a form it filled, it adds the application to your board with the job's link, title and company.",
        device:
          "<b>The match runs on your device.</b> The extension keeps a copy of what the match needs in the browser's storage for extensions: the text of your resumes without your name, email, phone and links, your work profile, where you're looking for work, and which jobs you saved. It refreshes that copy every few hours. Checking a post sends nothing to us.",
        save: "<b>Save:</b> when you press Save, the extension sends us that job's link, title, company, location and post text. We keep them with your account, so the job waits on your board and Otto can still read the post if it's taken down.",
        connecting:
          "<b>Connecting:</b> the extension holds a random key for your account. We keep only a one-way fingerprint of it, with when it was made and last used. It stops working after 90 days unused, when you press Disconnect on your account page or in the extension, or when you delete your account.",
      },
      outro: "The extension shows no ads and sends no usage events.",
    },
    payments: {
      title: "Payments",
      checkout:
        "{disclosure} Checkout happens on the {merchant} site, not ours. There, {merchant} collects your payment details and billing address (also for the trial, so the plan can start when it ends) under its own <link>privacy policy</link>.",
      items: {
        send: "<b>What we send {merchant}:</b> when you start a checkout, your account email, our random id for your account and the plan you picked, so the payment is linked to your account. When you start a checkout or delete your account, we also look up that email at {merchant}, so you're never charged for a second subscription and every one is cancelled.",
        receive:
          "<b>What {merchant} sends us:</b> your subscription's plan and status, its billing period, when it renews or your trial ends, a pending cancellation, and the ids {merchant} uses for you, your subscription and your payments. Its notices also carry the name, email and billing address on the order and the card's network and last four digits. We use that email only to match a payment to your account, and we don't store any of these. {merchant} never sends us your full card number.",
      },
    },
    cookies: {
      title: "Cookies and local storage",
      intro: "We use only what the app needs to work:",
      items: {
        signIn:
          "<b>Sign-in cookies</b> keep you signed in. They renew while you use the app and are removed when you sign out.",
        device:
          "<b>A device cookie</b> holds a random id that limits free uploads and checks per device. It isn't linked to your name or email, and it lasts a year.",
        promo:
          "<b>A launch-code cookie</b> holds a discount code for {promoDays} days after you open a link with one, so the code can go on your checkout. It holds only the code.",
        language:
          "<b>A language cookie</b> remembers which language you chose for the app. It holds only that choice and lasts a year.",
        signupSource:
          "<b>A sign-up source cookie</b> notes which page you first opened and the site or campaign that sent you (the site name only, never the full address). It lasts 30 days, is saved with your account once if you sign up, and isn't set when your browser sends Do Not Track or Global Privacy Control.",
        localStorage:
          "<b>Local storage</b> (not a cookie) keeps your resumes, your progress and which tours you've seen on your device until you delete them or clear your browser data.",
        checkout:
          "<b>The {merchant} checkout</b> runs on its own site, which may set its own cookies there to run the payment and prevent fraud, under the {merchant} <link>privacy policy</link>. Our site sets no payment cookies.",
      },
      outro:
        "We don't use ads or tracking cookies. For the usage events above, a random id is kept in local storage so your steps can be counted together, across visits. It isn't linked to your name or email, and clearing your browser data removes it.",
    },
    sharing: {
      title: "Who we share data with",
      intro:
        "We don't sell your data or share it for advertising. We only use these providers to run {brand}:",
      items: {
        openRouter:
          "<b>OpenRouter</b> and the AI model provider it routes to process resume text for the AI features above.",
        merchant:
          "<b>{merchant}</b> processes payments as our merchant of record and online reseller.",
        supabase:
          "<b>Supabase</b> hosts our database and runs sign-in, including your sign-in sessions.",
        resend:
          "<b>Resend</b> delivers our sign-in codes and notices about your account, such as a trial ending.",
        google: "<b>Google</b>, only if you choose to sign in with your Google account.",
        vercel: "<b>Vercel</b> hosts the app itself.",
        cloudflare:
          "<b>Cloudflare</b> runs our domain names and stores the public job listings Otto collects. We store the names, roles and profile links of company founders (see “Company founders”) with it, and no other personal data.",
        sentry:
          "<b>Sentry</b> receives error reports when something breaks, with emails, phone numbers and resume text removed first.",
        posthog:
          "<b>PostHog</b> receives the usage events above, so we can see which steps help and where people get stuck.",
        openFreeMap:
          "<b>OpenFreeMap</b> serves the map's tiles when you open the Jobs map, so it receives your IP address and which areas you view, including the area around you if you use “Go to my location”. We send it nothing else.",
      },
      outro:
        "These providers may process data outside your country, including in the United States. We may also share information if the law requires it.",
    },
    founders: {
      title: "Company founders",
      intro:
        "Our company pages show who founded a company, so people applying there know who they may work for. If you founded a company with open jobs on {brand}, we may keep the following about you:",
      items: {
        what: "<b>What we keep:</b> your name, your role at the company and a link to your public professional profile, if there is one. We also note which page each came from and when we read it. We don't collect your email address, phone number, photo or home address for this.",
        where:
          "<b>Where it comes from:</b> public sources only: Wikidata and the company's own website. We read a website only where it allows automated reading. We don't collect it from LinkedIn; we only keep a profile link that Wikidata or the company's website already gives.",
        who: "<b>Who sees it:</b> signed-in members on a paid plan or trial. Everyone else sees only how many founders we list.",
        why: "<b>Why we may use it:</b> our legitimate interests, and those of people looking for work, in knowing who is behind a company that is hiring. You can object at any time.",
        long: "<b>How long:</b> we check companies again from time to time, and delete the details of a company that has had no open jobs with us for about 60 days.",
      },
      outro:
        "To have your details corrected or removed, or to object, email <link>{email}</link> with your name and the company. Once removed, you go on a private list that keeps you from being added again.",
    },
    retention: {
      title: "How long we keep data",
      items: {
        account:
          "Account data, resume backups, logged applications, interview prep from before we removed it, and your work profile: until you delete them or your account.",
        savedJobs: "Saved jobs: until you remove them, or 30 days after the job closes.",
        chromeJobs:
          "Jobs saved from the Otto extension: until you remove them or delete your account.",
        chromeKey:
          "The Otto extension's key: until you disconnect it, or 90 days after its last use.",
        lastVisit: "The last day you opened the app: until you delete your account.",
        codes: "Sign-in codes: they work once and expire after 10 minutes.",
        feedback:
          "Feedback: until your account is deleted. Feedback sent while signed out isn't linked to any account.",
        abuse: "Abuse-prevention counters: about two days.",
        uploads: "Uploaded files: not kept at all.",
        emailChoices:
          "Your email choices and the record of which tips we sent: until you delete your account.",
        trialEnd:
          "A copy of your trial's end date: 30 days after the trial ends, or until you turn tips off.",
        letters: "Cover letters you keep: until you delete them or your account.",
      },
    },
    choices: {
      title: "Your choices",
      items: {
        resumes:
          "Delete any resume in the studio whenever you like. Its backup goes right away; the copy in this browser waits in Recently deleted for 30 days, or until you sign out or empty it.",
        account:
          "Delete your account from your <link>account page</link>. This removes your email, sign-in record, resume backups, logged applications and their prep, work profile, cover letters, saved answers, saved jobs, the Otto extension's connection, email choices, feedback and usage records right away, and signs you out on every device. Deleting your account cancels your paid plan or trial right away, and you won't be charged again. Only the trial fingerprint above stays.",
        data: "Ask us for a copy of your data, or to correct or delete it, by emailing <link>{email}</link>. You can also complain to your local data protection authority.",
      },
    },
    children: {
      title: "Children",
      body: "{brand} isn't meant for anyone under 16, and we don't knowingly collect their data.",
    },
    changes: {
      title: "Changes to this policy",
      body: "If we change this policy, we'll update the date at the top. If a change affects how we use your data, we'll email signed-in users before it takes effect.",
    },
    contact: {
      title: "Contact",
      body: "Questions about privacy? Email <link>{email}</link>.",
    },
  },
  terms: {
    meta: {
      title: "Terms of service: plans, limits and cancelling",
      description:
        "The rules for using {brand}, in plain English: your content stays yours, what each plan includes and costs, its monthly limits and how to cancel.",
    },
    title: "Terms of service",
    intro:
      "These terms are the agreement between you and {brand} when you use this site. By using it, you agree to them. We kept them short and plain on purpose.",
    summary: {
      yours: "Your resumes and anything you write or upload stay yours.",
      guidance:
        "Otto's checks and suggestions are guidance, not a guarantee of an interview or a job.",
      price: "Pro costs {week} a week, {month} a month or {threeMonths} every 3 months.",
      cancel:
        "Cancel anytime from your account page, and you keep your plan until the end of the period you paid for.",
      kept: "If a paid plan ends, nothing you made is deleted.",
    },
    who: {
      title: "Who we are",
      body: "{brand} is the business that runs this site and sells its plans, and the party these terms are with. You can reach us at <link>{email}</link>.",
    },
    service: {
      title: "The service",
      asIs: "{brand} finds jobs that fit your resume, fills in application forms for you to check and send, and lets you check, edit and tailor your resume and download it as a PDF. We provide it as is. We work hard to keep it accurate and online, but we can't promise it will always be error-free or available.",
      guidance:
        "Otto's checks and suggestions are guidance, not a guarantee. Hiring software differs between employers, and no tool can promise you an interview or a job. You decide what goes on your resume, so read every suggestion before you keep it.",
      openData:
        "Some of the jobs come from official open data: <link>Teaching Vacancies</link> and <link>NHS Jobs</link> (contain public sector information licensed under the <link>Open Government Licence v3.0</link>), <link>TaiwanJobs</link> of Taiwan's Ministry of Labor (<link>Open Government Data License, version 1.0</link>) and <link>SeasonalJobs.dol.gov</link> of the US Department of Labor. These offices don't endorse {brand}.",
    },
    account: {
      title: "Your account",
      body: "You sign in with a code sent to your email. Keep your email account secure, since anyone who can read it can sign in as you. You must be at least 16 to use {brand}.",
    },
    content: {
      title: "Your content is yours",
      yours:
        "Your resumes and anything you write or upload stay yours. You give us permission to store and process them only to run the service for you, for example to check a file, back up your resumes, or send text to our AI provider when you ask Otto for help. Our <link>privacy policy</link> explains how.",
      rights: "Only upload content you have the right to use.",
    },
    misuse: {
      title: "Don't misuse it",
      items: {
        limits:
          "Don't try to break, overload or get around the service or its limits, for example with scripts, bots or many accounts.",
        copy: "Don't copy, resell or scrape the service.",
        harmful: "Don't upload anything illegal, harmful, or someone else's private data.",
        pretend: "Don't use it to pretend to be someone else.",
      },
      outro: "We may suspend or close accounts that break these rules.",
    },
    ai: {
      title: "The AI writing tools",
      intro:
        "The AI tools (line fixes, tailoring, summaries, cover letters, answers to application questions and Build with Otto) are for job-search writing only.",
      items: {
        explicit:
          "Don't use them to create sexual, sexually explicit or other NSFW (not safe for work) content of any kind.",
        hateful:
          "Don't use them to create hateful, harassing, violent, illegal or deceptive content.",
      },
      outro:
        "The AI is set up to refuse such requests and leave such material out. Automated safety checks also block sexual or explicit content in what Otto writes. We may remove content that breaks this rule and suspend or close the account that asked for it. Our <link>acceptable use policy</link> has the full list.",
    },
    plans: {
      title: "Plans and their limits",
      includes: {
        title: "What each plan includes",
        free: "<b>Free:</b> the basic reader for uploads, the recruiter view, editing by hand, {fixes} line fixes (summary help counts as one) and {tailors} tailored versions a month with Otto, {resumes} plus your tailored versions, the Classic and Compact formats, PDF downloads, the {matches} closest job matches, your match on job posts with Otto for Chrome, and up to {applications} with follow-up reminders.",
        paid: "<b>Pro</b> adds every job match with filters and saved jobs, every apply link, Fill with Otto and Draft with Otto on application forms, more line fixes and tailored versions, the rest of Otto's AI help (letters, answers, Build with Otto and AI reading of uploads), the other formats, Word downloads and the work-rights check. {pro} and the trial keep up to {proResumes} resumes and track up to {proApplications} applications. Tailored versions count as resumes.",
        ends: "<b>If a paid plan ends,</b> nothing you made is deleted. You can still open, edit and download it, but you can't add more past Free's limits until you upgrade again.",
      },
      resumes: { one: "{count} resume", other: "{count} resumes" },
      trackedApplications: {
        one: "{count} tracked application",
        other: "{count} tracked applications",
      },
      resets: {
        title: "When limits reset",
        intro: "Each plan has a limit for each thing Otto does with AI, shown in the table below.",
        items: {
          free: "<b>Free:</b> line fixes and tailored versions reset at the start of each calendar month (UTC).",
          monthly:
            "<b>Weekly and monthly plans:</b> limits run from one renewal to the next and reset when your plan renews.",
          threeMonth:
            "<b>3-month plans:</b> the same limits per month, reset on the day of the month the plan started. In a shorter month they reset on its last day: a plan started on the 31st resets on the 30th in a 30-day month.",
          trial: "<b>The Pro trial:</b> its own smaller limits for the whole trial.",
          unused: "Unused limits don't carry over.",
          invites:
            "<b>Extras left from invites,</b> from before we removed invites, add to the current month or trial. On Free, they count that calendar month, and extras you haven't used move with you when you start a trial or upgrade that month.",
        },
        next: "Your account page shows the date your limits next reset.",
      },
      table: {
        eachMonth: "Each month",
        // No-break spaces: on phones the header may break only after the comma.
        trial: "Pro trial, in total",
        none: "None",
        // FEATURE_LABELS in src/config/plans.ts, as row headings.
        features: {
          tailor: "Tailored versions",
          letter: "Cover letters and answers",
          fix: "Line fixes",
          import: "AI reads of an uploaded resume",
          draft: "Build with Otto drafts",
        },
      },
      atLimit: {
        title: "At a limit",
        pauses:
          "That feature pauses until your limits reset (on Free, at the start of the next month; on a weekly or monthly plan, at your next renewal; on a 3-month plan, on the next monthly reset day; on the trial, until Pro starts), or, on Free, until you move to Pro. Uploads never stop: past the AI reads, the basic reader reads your file instead. Editing, recruiter checks and PDF downloads have no limit on any plan.",
        budget:
          "Each paid plan also has an AI budget for each period its limits cover ({proTokens} tokens on {pro}, {trialTokens} on the trial) that covers full use of the limits above and only stops automated or abusive use.",
        halfMillion: "half a million",
      },
      voice: {
        title: "Voice typing",
        body: "Voice typing is free and unlimited in browsers with built-in speech (Chrome, Edge and Safari). In other browsers, like Brave and Firefox, it uses our speech service: up to {freeClips} clips a day on Free and {proClips} on {pro} and the trial, each up to 2 minutes.",
      },
    },
    payments: {
      title: "Payments and cancelling",
      prices:
        "Pro costs {week} a week, {month} a month or {threeMonths} every 3 months. Prices are in US dollars, plus any taxes where you live.",
      trial:
        "New accounts can have a {days}-day Pro trial for {price}, once per person. You add a card at checkout, and the {price} (plus any taxes) is charged when the trial starts. When the trial ends, Pro starts at {proMonth} a month unless you cancel before then.",
      merchant: "{disclosure} Its <link>buyer terms</link> also apply to the purchase.",
      renewal:
        "Pro renews at the end of every period you picked (1 week, 1 month or 3 months) until you cancel. Cancel anytime from your <link>account page</link>, and you keep it until the end of the period you paid for. A plan can't change length partway through: to pay for another length, cancel and pick it once your current period ends.",
      // Only while credit is on sale, like the pricing page's line about it.
      credit:
        "A paid {pro} plan past any trial can add prepaid credit, from {min} to {maxUsd} at a time in whole dollars, plus any taxes. It pays for AI help only once a month's allowance for that help, or the AI budget, runs out, at the prices shown at the time it's used. Credit is prepaid and isn't refundable once used. It doesn't expire while your account exists, can be used only while you're on a paid plan, and is removed when your account is deleted.",
      failed:
        "If a payment fails when your plan renews or your trial ends, you keep the plan for a few days while the payment is tried again. If it still fails, your account moves to Free until you update your card from your account page and the payment goes through.",
      changes:
        "Prices and limits may change. If your plan's price or limits change, we'll email you before the change applies to you, so you can cancel first if you prefer.",
      refunds:
        "Refund requests are handled by {merchant} under its <link>buyer terms</link>. Our <link>refund page</link> explains how to ask.",
    },
    ending: {
      title: "Ending things",
      body: "You can stop using {brand} and delete your account at any time. We may suspend or close an account that breaks these terms, and we'll tell you why when we can. We may also change or stop parts of the service over time.",
    },
    liability: {
      title: "Limits on our liability",
      body: "As far as the law allows, {brand} isn't liable for indirect losses, such as a missed job opportunity or lost income. Our total liability to you is limited to what you paid us in the 12 months before the claim. Nothing in these terms limits rights you have under consumer protection laws where you live.",
    },
    changes: {
      title: "Changes to these terms",
      body: "We may update these terms. When we do, we'll change the date at the top, and for important changes we'll email signed-in users before they take effect. Using {brand} after a change means you accept the new terms.",
    },
    contact: {
      title: "Contact",
      body: "Questions about these terms? Email <link>{email}</link>.",
    },
  },
  refunds: {
    meta: {
      title: "Refund policy: cancelling Pro",
      description:
        "Refunds for Pro plans are handled by {merchant}, our merchant of record, under its buyer terms. Cancel anytime and you won't be charged again.",
    },
    title: "Refund policy",
    intro:
      "{merchant} is our merchant of record, and your card statement shows the charge under their name, starting with <b>{prefix}</b>. Here's how payments, refunds and cancelling work on Pro.",
    summary: {
      cancel:
        "Cancel anytime from your account page. You keep your plan until the end of the period you've paid for.",
      trial:
        "The {days}-day Pro trial costs {price}, charged when it starts. Cancel before it ends and you won't pay anything more.",
      ask: "To ask for a refund, contact {merchant} through its <link>buyer help page</link>, or <link>email us</link> from the address you sign in with.",
    },
    manageBilling: "Manage billing",
    pay: {
      title: "Who you pay",
      receipt:
        "After each payment, {merchant} emails you a receipt with a link to download your invoice.",
    },
    refunds: {
      title: "Refunds",
      body: "Refund requests are handled by {merchant} under its <link>buyer terms</link>. To ask for one, contact {merchant} through its <link>buyer help page</link>, or email us from the address you sign in with and we'll pass your request on.",
    },
    cancel: {
      title: "Cancel anytime",
      anytime:
        "Cancel from your <link>account page</link> whenever you like. You keep your plan until the end of the period you've paid for, then your account moves to the Free plan. Your resumes stay yours either way.",
      trial:
        "The {days}-day Pro trial costs {price}, charged when it starts. Cancel before the trial ends and you won't pay anything more; otherwise your first Pro payment is taken when it ends.",
    },
    deleting: {
      title: "Deleting your account",
      body: "Deleting your account cancels your paid plan right away, and you won't be charged again. It ends at that moment rather than at the end of the period you've paid for.",
    },
    questions: {
      title: "Questions about a charge",
      email:
        "Email <link>{email}</link> from the address you sign in with. For a payment itself, you can also contact {merchant} through its <link>buyer help page</link>.",
      rights: "This policy doesn't affect any rights you have under consumer laws where you live.",
    },
  },
  acceptableUse: {
    meta: {
      title: "Acceptable use policy for the AI writing tools",
      description:
        "What {brand} and its AI writing tools may be used for: professional job-search text only. No explicit, hateful, illegal or deceptive content.",
    },
    title: "Acceptable use policy",
    intro:
      "{brand} helps people with their job search: finding jobs that fit their resume, filling in application forms, writing answers to application questions and cover letters, and checking, improving and tailoring resumes. This policy says what it may and may not be used for. It is part of our <link>terms of service</link>.",
    purpose: {
      title: "What the AI tools are for",
      body: "The AI writing tools write and improve job-search text from your own resume and the job posts you give them. Use them only for that.",
    },
    forbidden: {
      title: "Not allowed",
      items: {
        sexual:
          "Sexual, sexually explicit or sexually suggestive content, or any other NSFW (not safe for work) content.",
        hateful: "Hateful, harassing, threatening or violent content.",
        illegal: "Illegal content, or content that helps someone break the law.",
        deceptive:
          "Deceptive content: fake credentials, made-up employers or degrees, or pretending to be someone else.",
        privateData: "Someone else's private data uploaded without their permission.",
        limits:
          "Getting around the service's safeguards or limits, for example with scripts, bots or many accounts.",
      },
    },
    enforcement: {
      title: "How we enforce it",
      body: "The AI is instructed to write only professional job-search text and to refuse or leave out anything this policy forbids. Automated safety checks also block sexual or explicit content in what Otto writes. We may remove content that breaks this policy, and suspend or close the account that created it.",
    },
    models: {
      title: "The AI behind it",
      body: "{brand} is an independent product. Its AI features run on third-party AI models, reached through OpenRouter. We are not affiliated with or endorsed by the companies that make those models. Our <link>privacy policy</link> says what text is sent and how it is protected.",
    },
    report: {
      title: "Report a problem",
      body: "Seen something that breaks this policy? Email <link>{email}</link>. We reply within 3 business days.",
    },
  },
} as const;
