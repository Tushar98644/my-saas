import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const MONSTER_FOLLOW_UP =
  "https://www.monster.com/career-advice/article/job-application-process-following-up";
const GREENHOUSE_AFTER_APPLY =
  "https://my.greenhouse.com/blogs/what-really-happens-after-you-apply-for-a-job";
const INDEED_GHOST_JOBS = "https://www.indeed.com/news/releases/ghost-jobs-explained";

const article: BlogArticle = {
  slug: "follow-up-email-after-applying",
  title: "Nach der Bewerbung nachfragen: 3 E-Mail-Vorlagen",
  crumb: "Nachfass-E-Mail",
  description:
    "Drei Vorlagen, um per E-Mail nach einer Bewerbung ohne Antwort nachzufragen, dazu eine LinkedIn-Nachricht: wann du welche sendest, an wen und was nie.",
  topic: "Bewerbung",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Hast du nichts gehört, warte nach einer Bewerbung ohne Kontakt ins Unternehmen etwa zwei Wochen (nach einer Empfehlung etwa eine) und schreib dann eine kurze E-Mail an den Recruiter oder die Person, die die Stelle besetzt. Unten findest du drei E-Mails für die erste Nachfrage, die zweite und den Abschluss, dazu eine LinkedIn-Nachricht.",
  top: {
    kind: "template",
    title: "Drei Nachfass-E-Mails und eine LinkedIn-Nachricht",
    intro:
      "Kopiere die passende, fülle die Klammern aus und halte sie so kurz. Schick jede nur einmal. Die Vorlagen siezen; schreibt dich ein Startup mit du an, antworte ruhig mit du.",
    parts: [
      {
        label: "Betreff E-Mail 1",
        hint: "Etwa 1 bis 2 Wochen nach der Bewerbung",
        text: "Nachfrage: Bewerbung als [Stellentitel], [dein Name]",
      },
      {
        label: "E-Mail 1",
        hint: "Die erste Nachfrage",
        text: "Guten Tag [Frau/Herr Name], am [Datum] habe ich mich als [Stellentitel] beworben und wollte kurz nach dem Stand fragen. Die Stelle interessiert mich weiterhin sehr, vor allem [ein konkreter Punkt aus der Anzeige oder zum Team]. In meiner aktuellen Position habe ich [ein Ergebnis, das zur wichtigsten Anforderung der Stelle passt]. Wenn Ihnen noch etwas fehlt, schicke ich es gern. Viele Grüße [dein Name] [Telefon]",
      },
      {
        label: "Betreff E-Mail 2",
        hint: "Etwa 2 bis 3 Wochen nach der ersten",
        text: "AW: Bewerbung als [Stellentitel]",
      },
      {
        label: "E-Mail 2",
        hint: "Antwort im selben Verlauf, mit etwas Neuem",
        text: "Guten Tag [Frau/Herr Name], ich melde mich noch einmal kurz zu meiner Bewerbung als [Stellentitel]. Seit meiner letzten Nachricht habe ich [etwas Neues und Relevantes: ein abgeschlossenes Projekt, ein Zertifikat, ein Link zu einer Arbeit]. Wenn die Stelle noch offen ist, freue ich mich über ein kurzes Gespräch. Nochmals vielen Dank, [dein Name]",
      },
      {
        label: "Betreff E-Mail 3",
        hint: "Deine letzte Nachricht zu dieser Stelle",
        text: "Abschluss: [Stellentitel]",
      },
      {
        label: "E-Mail 3",
        hint: "Höflich, und die Tür bleibt offen",
        text: "Guten Tag [Frau/Herr Name], da ich zur Stelle als [Stellentitel] nichts mehr gehört habe, gehe ich davon aus, dass Sie sich anders entschieden haben. Für ähnliche Stellen in [Team oder Unternehmen] würde ich mich weiterhin freuen und behalte Ihre Karriereseite im Blick. Alles Gute, [dein Name]",
      },
      {
        label: "LinkedIn-Nachricht",
        hint: "Kurz, mit einer Kontaktanfrage gesendet",
        text: "Hallo [Name], ich habe mich vor Kurzem als [Stellentitel] in Ihrem Team beworben. Seit [Zeitraum] arbeite ich an [Kernkompetenz der Stelle], zuletzt mit [einem Ergebnis]. Ich würde mich freuen, mich mit Ihnen zu vernetzen. [dein Name]",
      },
    ],
  },
  sections: [
    {
      id: "when-to-send",
      title: "Wann du welche sendest",
      blocks: [
        {
          type: "p",
          text: `Karriereseiten sind sich beim Timing weitgehend einig. Monster rät, etwa eine Woche nach einer Bewerbung über eine Empfehlung und etwa zwei Wochen nach einer Bewerbung über eine Jobbörse nachzufragen und vor der nächsten Nachricht noch einmal ein bis zwei Wochen zu warten ([Monster](${MONSTER_FOLLOW_UP})). Nennt die Anzeige oder die Eingangsbestätigung einen Zeitplan, warte, bis er vorbei ist.`,
        },
        {
          type: "table",
          caption: "Ein einfacher Zeitplan zum Nachfassen",
          head: ["Wann", "Was du sendest", "Warum"],
          rows: [
            [
              "Tag 0",
              "Nichts, oder eine kurze Nachricht an die Führungskraft, falls du sie findest",
              "Früh bewerben bringt mehr als früh nachfragen",
            ],
            ["Etwa Tag 7 bis 14", "E-Mail 1", "Genug Zeit für eine erste Sichtung"],
            [
              "Etwa Tag 21 bis 30",
              "E-Mail 2, im selben Verlauf",
              "Bringt etwas Neues, statt dich zu wiederholen",
            ],
            ["Danach", "E-Mail 3, einmal", "Schließt höflich ab, dann geht es weiter"],
          ],
        },
        {
          type: "p",
          text: `Warum nicht früher? Laut Greenhouse sichten die meisten Recruiter Bewerbungen in der Reihenfolge, in der sie eingehen ([Greenhouse-Blog](${GREENHOUSE_AFTER_APPLY})). In der ersten Woche liegt deine Bewerbung also wahrscheinlich noch in der Warteschlange.`,
        },
      ],
    },
    {
      id: "who-to-send-it-to",
      title: "An wen du schreibst",
      blocks: [
        {
          type: "ol",
          items: [
            "**Die Person, die in der Anzeige** oder in deiner Eingangsbestätigung als Ansprechpartner genannt ist. Gibt es sie, ist sie die beste Wahl.",
            "**Die Führungskraft, die die Stelle besetzt**, wenn die Anzeige das Team nennt und du auf der Firmenseite oder bei LinkedIn findest, wer es leitet.",
            "**Ein allgemeines Bewerbungspostfach**, als letzte Möglichkeit. Schreib den Stellentitel und eine Kennziffer, falls vorhanden, in den Betreff.",
          ],
        },
        {
          type: "p",
          text: "Schreib immer nur einer Person. Dieselbe E-Mail an fünf Leute im Unternehmen wirkt wie Lärm, und sie reden womöglich miteinander.",
        },
      ],
    },
    {
      id: "what-never-to-write",
      title: "Was du nie schreiben solltest",
      blocks: [
        {
          type: "ul",
          items: [
            "**„Ich wollte nur fragen, ob meine Bewerbung angekommen ist.“** Sie ist angekommen. Sag lieber, warum du passt.",
            "**Schuldgefühle oder Druck:** „Ich warte schon seit drei Wochen“ oder „Ich brauche bis Freitag eine Antwort.“ Hast du eine echte Frist, etwa ein anderes Angebot, sag das klar und freundlich.",
            "**Noch einmal deinen ganzen Lebenslauf.** Ein Ergebnis, das zur Stelle passt, reicht.",
            "**Eine lange Nachricht.** Muss man auf dem Handy scrollen, kürze sie.",
            "**Tägliches oder wöchentliches Nachhaken.** Zwei Nachfragen und ein Abschluss sind genug.",
          ],
        },
      ],
    },
    {
      id: "why-silence-is-normal",
      title: "Warum Funkstille normal ist",
      blocks: [
        {
          type: "p",
          text:
            `Schweigen ist meist nichts Persönliches. Indeed nennt typische Gründe, warum Arbeitgeber sich nicht melden: zu viele Bewerbungen, verschobene Einstellungspläne, verzögerte Budgets und geänderte Pläne ([Indeed](${INDEED_GHOST_JOBS})). Manche Stellen werden gar nicht besetzt; lies dazu, [woran du einen Ghost Job erkennst](` +
            blogPath("is-it-a-ghost-job") +
            ").",
        },
        {
          type: "p",
          text: "Auch Absagen kommen spät oder nie. Manche Bewerbersoftware lässt Arbeitgeber Absage-E-Mails tagelang zurückhalten, und viele Arbeitgeber schicken nie eine.",
        },
      ],
    },
    {
      id: "check-the-status-first",
      title: "Sieh zuerst im Bewerberportal nach",
      blocks: [
        {
          type: "p",
          text: `Bevor du schreibst, sieh im Bewerberportal des Arbeitgebers nach, falls es eines gibt. Steht dort schon Inactive oder Not selected, sparst du dir die E-Mail. Was jeder Status bedeutet, erklären [Greenhouse, iCIMS und Taleo: Status erklärt](${blogPath("greenhouse-icims-taleo-application-status")}) und [Workday: was dein Bewerbungsstatus bedeutet](${blogPath("workday-application-status")}).`,
        },
      ],
    },
    {
      id: "after-an-interview",
      title: "Nach einem Vorstellungsgespräch ist es eine andere E-Mail",
      blocks: [
        {
          type: "p",
          text: `Diese Vorlagen sind für Bewerbungen ohne Antwort. Nach einem Vorstellungsgespräch schickst du stattdessen innerhalb eines Tages eine Dankes-E-Mail und fragst erst nach, wenn der genannte Zeitplan verstrichen ist. Das kostenlose Tool für die [Dankes-E-Mail nach dem Vorstellungsgespräch](${SEO_PATHS.interviewEmail}) schreibt die erste mit dir.`,
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Führe deine Nachfragen auf einer Liste",
      blocks: [
        {
          type: "p",
          text:
            "Nachfassen klappt nur, wenn du daran denkst. Notiere zu jeder Bewerbung das Datum, den Kontakt und den Tag der nächsten Nachfrage. Eine [Vorlage für Google Sheets](" +
            blogPath("job-application-tracker-google-sheets") +
            ") reicht dafür.",
        },
        {
          type: "p",
          text: `Ottos [Bewerbungs-Tracker](${SEO_PATHS.applicationTracker}) verfolgt mit einem kostenlosen Konto ${TRACKER_LIMITS.free} Bewerbung mit Erinnerung zum Nachfassen. ${PLANS.pro.name} verfolgt bis zu ${TRACKER_LIMITS.pro.toLocaleString("de")} und aktualisiert jede aus deinen Bewerbungs-E-Mails, sodass du siehst, wo noch eine Nachfrage fällig ist.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Wie lange sollte ich warten, bevor ich nach einer Bewerbung nachfrage?",
      answer:
        "Etwa zwei Wochen nach einer Bewerbung ohne Kontakt und etwa eine Woche nach einer Empfehlung, außer die Anzeige oder die Eingangsbestätigung nennt einen Zeitplan. Vor einer zweiten Nachfrage wartest du dann noch einmal ein bis zwei Wochen.",
    },
    {
      question: "Darf ich nachfragen, wenn in der Anzeige „keine Anrufe oder E-Mails“ steht?",
      answer:
        "Respektiere das. Halte dich bei Anrufen und dem allgemeinen Postfach daran; mehr als eine kurze LinkedIn-Nachricht an den Recruiter solltest du dann meist nicht schicken.",
    },
    {
      question: "Soll ich per E-Mail oder telefonisch nachfragen?",
      answer:
        "Per E-Mail. Sie lässt sich beantworten, wenn gerade Zeit ist, und dein Name und der Stellentitel stehen schriftlich da. Ruf nur an, wenn die Anzeige dazu einlädt.",
    },
    {
      question: "Wie oft sollte ich nachfragen?",
      answer:
        "Höchstens zweimal, dazu ein höflicher Abschluss. Danach steckst du deine Zeit besser in neuere Stellenanzeigen.",
    },
    {
      question: "Welchen Betreff sollte ich nehmen?",
      answer:
        "Einen, den ein Recruiter in einer Sekunde zuordnen kann: „Nachfrage: Bewerbung als [Stellentitel], [dein Name].“ Hat die Anzeige eine Kennziffer, schreib sie dazu.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: [
    "workday-application-status",
    "greenhouse-icims-taleo-application-status",
    "job-application-tracker-google-sheets",
  ],
};

export default article;
