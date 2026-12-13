import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath, comparePath } from "../../../paths";

const GREENHOUSE_MATCHING =
  "https://support.greenhouse.io/hc/en-us/articles/41396009937307-Talent-Matching";
const GREENHOUSE_AUTO_REJECT =
  "https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject";
const GREENHOUSE_FILTERING =
  "https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering";
const GREENHOUSE_PARSE =
  "https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse";
const TALEO_SEARCH =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html";
const SAP_PARSING = "https://userapps.support.sap.com/sap/support/knowledge/en/2081576";
const SAP_DISQUALIFIER = "https://userapps.support.sap.com/sap/support/knowledge/en/2204476";
const WORKDAY_PARSING =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html";
const HIRATION_MYTH = "https://www.hiration.com/blog/ats-auto-reject-resume-myth/";
const WORKABLE_KNOCKOUT = "https://help.workable.com/hc/en-us/articles/115012238688";
const ASHBY_AUTO_REJECT = "https://docs.ashbyhq.com/auto-reject-applications";
const HIREDSCORE_GRADING =
  "https://doc.workday.com/hiredscore/en-us/workday-hiredscore/hiredscore-release-notes/2026/august/wednesday--5th-august.html";
const ASHBY_AI_REVIEW = "https://docs.ashbyhq.com/ai-assisted-application-review";
const WORKABLE_AGENT =
  "https://help.workable.com/hc/en-us/articles/38381544828695-Using-the-Workable-Agent";

const article: BlogArticle = {
  slug: "how-to-get-past-ats",
  title: "CV et ATS : ce que disent vraiment les éditeurs",
  crumb: "CV et ATS",
  description:
    "CV et ATS d'après la doc des éditeurs : ce que Greenhouse, Workday et Taleo filtrent vraiment, ce qui relève du mythe, et les 4 points que tu maîtrises.",
  topic: "ATS",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Un logiciel de recrutement (ATS, pour applicant tracking system) sert surtout à stocker, chercher et trier les candidatures ; ce sont encore des personnes qui prennent la plupart des décisions. Les refus automatiques qui existent viennent surtout des réponses au formulaire. Pour être lu, donne-lui un fichier lisible, les mots exacts des compétences que tu as vraiment, et des réponses honnêtes.",
  top: {
    kind: "tool",
    tool: "resumeChecker",
    title: "D'abord, vois ce que lit le logiciel",
    intro:
      "Importe ton CV dans le vérificateur de CV gratuit pour voir le texte qu'en tire un logiciel de recrutement et quelles vérifications du fichier il passe. Sans compte.",
  },
  sections: [
    {
      id: "what-an-ats-does",
      title: "Ce que fait vraiment un ATS",
      blocks: [
        {
          type: "p",
          text: "Un ATS est la base de données des candidats de l'employeur. À lire les pages d'aide des éditeurs, il a quatre rôles :",
        },
        {
          type: "ol",
          items: [
            "**Stocker** ta candidature : il copie le texte de ton CV dans des champs et garde le fichier.",
            "**Gérer le formulaire :** les questions de la candidature, dont certaines peuvent écarter automatiquement certaines réponses.",
            "**Chercher :** les recruteurs filtrent les candidats par mots-clés, lieu et réponses.",
            "**Trier :** certains logiciels classent ou notent les candidats par rapport au poste, souvent avec une IA que l'employeur active.",
          ],
        },
        {
          type: "p",
          text: "Seul le deuxième rôle, le formulaire, dit couramment non sans intervention humaine. Les autres décident qui est lu en premier et qui apparaît dans une recherche.",
        },
      ],
    },
    {
      id: "myth-vs-fact",
      title: "Mythes et réalité, d'après la doc des éditeurs",
      blocks: [
        {
          type: "table",
          caption:
            "Des idées reçues sur les ATS, comparées à la documentation des éditeurs (en anglais)",
          head: ["Idée reçue", "Ce que dit la documentation", "Source"],
          rows: [
            [
              "L'ATS lit ton CV et jette la plupart des candidatures",
              "L'IA de Greenhouse classe les candidats de Strong match à Limited match et, selon Greenhouse, ne fait jamais avancer ni ne rejette personne d'elle-même.",
              `[Greenhouse](${GREENHOUSE_MATCHING})`,
            ],
            [
              "Rien n'est jamais rejeté automatiquement",
              "L'employeur peut régler le formulaire pour rejeter automatiquement certaines réponses aux questions oui/non et aux listes de choix.",
              `[Greenhouse](${GREENHOUSE_AUTO_REJECT})`,
            ],
            [
              "Un mot approchant compte quand même",
              "Dans le filtre par mots-clés de Greenhouse, un mot ne compte que s'il correspond exactement au mot cherché par le recruteur. Taleo cherche les mots exacts, sauf si le recruteur active Related Terms.",
              `[Greenhouse](${GREENHOUSE_FILTERING}), [Oracle](${TALEO_SEARCH})`,
            ],
            [
              "Les PDF sont illisibles",
              "La recherche par mots-clés de Taleo lit les fichiers PDF, Word, RTF, texte et HTML. Le problème vient des scans et des images, pas du PDF en soi.",
              `[Oracle](${TALEO_SEARCH}), [SAP](${SAP_PARSING})`,
            ],
            [
              "Toutes les mises en page passent désormais",
              "Greenhouse indique que les colonnes, les tableaux et les coordonnées placées dans un en-tête, un pied de page ou une zone de texte gênent sa lecture des CV.",
              `[Greenhouse](${GREENHOUSE_PARSE})`,
            ],
            [
              "Une rubrique Compétences suffit",
              "La lecture de CV de Workday ne remplit jamais le champ Compétences à partir de ton CV.",
              `[Workday](${WORKDAY_PARSING})`,
            ],
          ],
        },
        {
          type: "note",
          text: `**À propos de la fameuse statistique sur les refus.** On lit souvent que la plupart des CV sont rejetés par un logiciel avant qu'une personne ne les voie. Hiration a remonté ce chiffre jusqu'à une étude jamais publiée, attribuée à une entreprise de rédaction de CV qui n'existe plus, vers 2012 ([Hiration](${HIRATION_MYTH}), en anglais). Nous n'avons trouvé aucune documentation d'éditeur qui l'appuie non plus.`,
        },
      ],
    },
    {
      id: "where-rejection-is-automatic",
      title: "Là où le refus automatique existe : le formulaire",
      blocks: [
        {
          type: "p",
          text: `Presque tous les éditeurs documentent les questions éliminatoires. Une mauvaise réponse à une question éliminatoire te rejette dans SAP SuccessFactors, et l'employeur peut fixer un score minimum sur les questions notées ([SAP](${SAP_DISQUALIFIER}), en anglais). Les réponses éliminatoires de Workable t'écartent sans te prévenir ([Workable](${WORKABLE_KNOCKOUT}), en anglais). Ashby peut rejeter une candidature dès son envoi, selon ses réponses ([Ashby](${ASHBY_AUTO_REJECT}), en anglais). Plus de détails dans [refusé quelques minutes après avoir postulé](${blogPath("instant-rejection-knockout-questions")}).`,
        },
        {
          type: "ul",
          items: [
            "Lis chaque question oui/non deux fois. « Aurez-vous besoin, maintenant ou plus tard, d'un parrainage de visa ? » n'est pas la même question que « Êtes-vous autorisé(e) à travailler ? »",
            "Réponds honnêtement. Un faux « oui » pour franchir une question éliminatoire peut ressortir plus tard, au moment de l'offre ou d'une vérification, ce qui est pire.",
            "Garde des réponses cohérentes d'une offre à l'autre dans la même entreprise. Beaucoup de logiciels gardent un seul profil par candidat chez chaque employeur.",
          ],
        },
      ],
    },
    {
      id: "search",
      title: "La recherche : les mots exacts comptent toujours",
      blocks: [
        {
          type: "p",
          text: "Quand un recruteur filtre une pile de candidats par mot-clé, le logiciel cherche le mot tapé. Si l'offre dit « Salesforce » et que ton CV dit « CRM », tu risques de ne pas apparaître. Reprends les mots de l'offre pour les compétences que tu as vraiment, avec la même orthographe, et mets la forme courte et la forme longue quand c'est naturel (« référencement naturel (SEO) »).",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Colle l'offre et ton CV dans l'outil gratuit de compatibilité avec l'offre pour voir quelles compétences l'offre cite et lesquelles ton CV montre.",
        },
      ],
    },
    {
      id: "sorting-and-ai",
      title: "Tri et notes par IA : une ligne par exigence clé",
      blocks: [
        {
          type: "p",
          text: "Les fonctions d'IA plus récentes te comparent aux exigences du poste une par une, et c'est en général à l'employeur de les activer :",
        },
        {
          type: "ul",
          items: [
            `Quand un employeur active la nouvelle notation de Workday HiredScore, elle compare chaque qualification listée à ton CV ; remplir toutes les qualifications de base vaut un A ou un B ([Workday](${HIREDSCORE_GRADING}), en anglais).`,
            `L'analyse par IA d'Ashby marque chaque critère de l'équipe comme rempli, non rempli ou indéterminé, et les recruteurs peuvent trier selon la part de critères remplis ([Ashby](${ASHBY_AI_REVIEW}), en anglais).`,
            `Le Workable Agent te note par rapport aux exigences de l'équipe, et les exigences indispensables comptent double ([Workable](${WORKABLE_AGENT}), en anglais).`,
          ],
        },
        {
          type: "p",
          text: `La leçon est partout la même : si tu remplis une exigence, donne-lui une ligne de ton CV qui le prouve. Plus de détails dans [comment écrire un CV pour le tri par IA](${blogPath("resume-for-ai-screening")}).`,
        },
      ],
    },
    {
      id: "what-you-control",
      title: "Ce que tu maîtrises",
      blocks: [
        {
          type: "ol",
          items: [
            `**Un fichier lisible par un logiciel.** Une colonne, les coordonnées dans le corps du CV, du vrai texte plutôt que des images. Vérifie-le avec le [vérificateur de CV](${SEO_PATHS.resumeChecker}) gratuit, et vois [si un ATS peut lire un CV PDF ou en deux colonnes](${blogPath("can-ats-read-pdf")}).`,
            "**Les mots exacts** de l'offre pour les compétences que tu as vraiment.",
            "**Une ligne pour chaque exigence clé**, avec ce que tu as fait et ce que ça a donné.",
            "**Des réponses au formulaire honnêtes et soignées**, puisque c'est là que se produisent la plupart des refus automatiques.",
          ],
        },
        {
          type: "p",
          text: `Chaque logiciel fonctionne un peu différemment. Notre [page des logiciels de recrutement](${SEO_PATHS.ats}) rassemble ce que documente chaque éditeur, par exemple [Greenhouse](${atsPath("greenhouse")}), [Workday](${atsPath("workday")}) et [Taleo](${atsPath("taleo")}).`,
        },
      ],
    },
    {
      id: "ats-score-tools",
      title: "Ce que mesurent les outils de « score ATS », et ce qu'ils ne mesurent pas",
      blocks: [
        {
          type: "p",
          text: "Beaucoup de sites de CV vendent un « score ATS ». Aucun des éditeurs ci-dessus ne publie de score que tu pourrais vérifier toi-même : ces outils mesurent donc leur propre idée de la correspondance, en général le nombre de mots de l'offre présents dans ton CV, plus quelques vérifications de format. Ça peut t'aider à repérer une compétence oubliée. Ça ne peut pas te dire comment un employeur donné a réglé son logiciel, quelles fonctions d'IA il a activées, ni ce que cherchera un recruteur.",
        },
        {
          type: "p",
          text: `Prends tout score comme une liste de choses à faire, pas comme une note de passage. Pour comparer un outil de score connu avec Otto, vois [notre comparaison avec Jobscan](${comparePath("jobscan")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Les ATS rejettent-ils automatiquement les CV ?",
      answer:
        "Rarement pour le CV seul. Les refus automatiques documentés viennent des réponses au formulaire, comme des questions éliminatoires sur l'autorisation de travail ou un diplôme exigé. Le CV est surtout stocké, recherché et, quand l'employeur l'active, noté pour un recruteur.",
    },
    {
      question: "Est-il vrai que la plupart des CV n'arrivent jamais à un humain ?",
      answer:
        "Nous n'avons trouvé aucune source. La statistique populaire remonte à une affirmation jamais publiée d'une entreprise qui n'existe plus, et la documentation des éditeurs décrit des recruteurs qui cherchent et trient les candidatures, pas un logiciel qui les supprime.",
    },
    {
      question: "Faut-il copier l'offre d'emploi dans mon CV ?",
      answer:
        "Non. Reprends les mots exacts de l'offre pour les compétences et outils que tu as vraiment, dans des lignes qui montrent comment tu les as utilisés. Coller l'offre, ou la cacher en texte blanc, ne prouve rien à la personne qui lit ton CV.",
    },
    {
      question: "Un PDF ou un fichier Word, c'est mieux pour un ATS ?",
      answer:
        "Les deux marchent dans la plupart des logiciels s'ils contiennent du vrai texte. La recherche de Taleo lit les deux. Évite les PDF scannés et les fichiers faits d'images, que SAP dit mal lire.",
    },
    {
      question: "Un ATS peut-il lire un CV en deux colonnes ?",
      answer:
        "Souvent mal. Greenhouse range les colonnes et les tableaux parmi ce qui gêne sa lecture des CV. Une seule colonne est le choix le plus sûr.",
    },
  ],
  tools: ["resumeChecker", "jobMatch", "bulletChecker"],
  related: ["instant-rejection-knockout-questions", "can-ats-read-pdf", "resume-for-ai-screening"],
};

export default article;
