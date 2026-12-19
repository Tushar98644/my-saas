import type { ContentLang } from "@/lib/i18n/languages";

// Signs that consumer agencies (FTC, Action Fraud and others) list for fake job posts and offers.
export const SCAM_FLAGS = [
  "money",
  "personal",
  "chat",
  "freeEmail",
  "pay",
  "urgency",
  "noInterview",
  "riskyRole",
] as const;
export type ScamFlag = (typeof SCAM_FLAGS)[number];

type Phrases = Partial<Record<ScamFlag, readonly string[]>>;

// Lowercase whole words or phrases; a trailing s is allowed, so "fee" also finds "fees".
const PHRASES: Record<ContentLang, Phrases> = {
  en: {
    money: [
      "training fee",
      "registration fee",
      "processing fee",
      "starter kit",
      "pay for equipment",
      "purchase equipment",
      "buy equipment",
      "gift card",
      "wire transfer",
      "western union",
      "moneygram",
      "bitcoin",
      "crypto",
      "cryptocurrency",
      "deposit the check",
      "deposit a check",
      "send you a check",
      "cashier's check",
      "refundable fee",
      "pay a fee",
      "upfront fee",
      "small fee",
    ],
    personal: [
      "social security number",
      "ssn",
      "bank account details",
      "bank account number",
      "routing number",
      "copy of your passport",
      "copy of your id",
      "credit card details",
      "date of birth and",
    ],
    chat: ["telegram", "whatsapp", "signal app", "text us at", "google hangouts", "wickr", "kik"],
    pay: [
      "guaranteed income",
      "earn up to",
      "unlimited earning",
      "make money from home",
      "get paid daily",
      "per day from home",
      "easy money",
      "no experience needed",
      "no experience required",
    ],
    urgency: [
      "immediate start",
      "hiring immediately",
      "limited spots",
      "limited positions",
      "act now",
      "respond within 24 hours",
      "positions fill fast",
      "start today",
    ],
    noInterview: [
      "no interview",
      "hired immediately",
      "hired on the spot",
      "no resume needed",
      "no resume required",
    ],
    riskyRole: [
      "reshipping",
      "package forwarding",
      "receive packages",
      "mystery shopper",
      "secret shopper",
      "payment processing agent",
      "financial agent",
      "money transfer agent",
    ],
  },
  es: {
    money: [
      "cuota de formación",
      "cuota de inscripción",
      "kit de inicio",
      "comprar el equipo",
      "tarjeta regalo",
      "western union",
      "bitcoin",
      "criptomoneda",
      "criptomonedas",
      "depositar el cheque",
      "te enviaremos un cheque",
      "pago por adelantado",
      "pequeña cuota",
    ],
    personal: [
      "número de la seguridad social",
      "dni",
      "datos bancarios",
      "número de cuenta",
      "copia del pasaporte",
      "tarjeta de crédito",
    ],
    chat: ["telegram", "whatsapp", "signal"],
    pay: [
      "ingresos garantizados",
      "gana hasta",
      "ganancias ilimitadas",
      "dinero fácil",
      "cobra cada día",
      "sin experiencia",
    ],
    urgency: ["incorporación inmediata", "plazas limitadas", "responde en 24 horas", "empieza hoy"],
    noInterview: ["sin entrevista", "contratación inmediata", "sin currículum"],
    riskyRole: [
      "reenvío de paquetes",
      "recibir paquetes",
      "cliente misterioso",
      "agente de pagos",
      "agente financiero",
    ],
  },
  pt: {
    money: [
      "taxa de treinamento",
      "taxa de inscrição",
      "taxa de cadastro",
      "kit inicial",
      "comprar o equipamento",
      "cartão-presente",
      "western union",
      "bitcoin",
      "criptomoeda",
      "criptomoedas",
      "depositar o cheque",
      "pagamento antecipado",
      "pequena taxa",
    ],
    personal: [
      "cpf",
      "dados bancários",
      "número da conta",
      "cópia do rg",
      "cópia do passaporte",
      "cartão de crédito",
    ],
    chat: ["telegram", "whatsapp", "signal"],
    pay: [
      "renda garantida",
      "ganhe até",
      "ganhos ilimitados",
      "dinheiro fácil",
      "receba por dia",
      "sem experiência",
    ],
    urgency: ["início imediato", "vagas limitadas", "responda em 24 horas", "comece hoje"],
    noInterview: ["sem entrevista", "contratação imediata", "sem currículo"],
    riskyRole: [
      "reenvio de pacotes",
      "receber encomendas",
      "cliente oculto",
      "agente de pagamentos",
      "agente financeiro",
    ],
  },
  fr: {
    money: [
      "frais de formation",
      "frais d'inscription",
      "frais de dossier",
      "kit de démarrage",
      "acheter le matériel",
      "carte cadeau",
      "western union",
      "bitcoin",
      "cryptomonnaie",
      "cryptomonnaies",
      "encaisser le chèque",
      "nous vous enverrons un chèque",
      "paiement à l'avance",
      "petits frais",
    ],
    personal: [
      "numéro de sécurité sociale",
      "coordonnées bancaires",
      "rib",
      "copie du passeport",
      "copie de votre pièce d'identité",
      "carte bancaire",
    ],
    chat: ["telegram", "whatsapp", "signal"],
    pay: [
      "revenu garanti",
      "gagnez jusqu'à",
      "gains illimités",
      "argent facile",
      "payé chaque jour",
      "sans expérience",
    ],
    urgency: [
      "démarrage immédiat",
      "places limitées",
      "répondez sous 24 heures",
      "commencez aujourd'hui",
    ],
    noInterview: ["sans entretien", "embauche immédiate", "sans cv"],
    riskyRole: [
      "réexpédition de colis",
      "recevoir des colis",
      "client mystère",
      "agent de paiement",
      "agent financier",
    ],
  },
  de: {
    money: [
      "schulungsgebühr",
      "anmeldegebühr",
      "bearbeitungsgebühr",
      "starterpaket",
      "ausrüstung kaufen",
      "geschenkkarte",
      "gutscheinkarte",
      "western union",
      "bitcoin",
      "kryptowährung",
      "scheck einlösen",
      "scheck zusenden",
      "scheck schicken",
      "scheck senden",
      "vorauszahlung",
      "kleine gebühr",
    ],
    personal: [
      "sozialversicherungsnummer",
      "steuer-id",
      "bankdaten",
      "kontonummer",
      "iban",
      "kopie ihres ausweises",
      "kopie deines ausweises",
      "reisepass",
      "kreditkarte",
    ],
    chat: ["telegram", "whatsapp", "signal"],
    pay: [
      "garantiertes einkommen",
      "verdiene bis zu",
      "unbegrenzter verdienst",
      "leicht verdientes geld",
      "tägliche auszahlung",
      "keine erfahrung",
    ],
    urgency: [
      "sofortiger start",
      "begrenzte plätze",
      "antworte innerhalb von 24 stunden",
      "heute starten",
    ],
    noInterview: ["ohne vorstellungsgespräch", "sofort eingestellt", "kein lebenslauf"],
    riskyRole: [
      "paketweiterleitung",
      "pakete annehmen",
      "testkäufer",
      "zahlungsagent",
      "finanzagent",
    ],
  },
};

// Free mail on a company's job post or offer; the address itself is found, not guessed.
const FREE_EMAIL =
  /[\w.+-]+@(?:gmail|googlemail|yahoo|ymail|hotmail|outlook|live|aol|icloud|proton|protonmail|gmx|web|mail|yandex)\.[a-z]{2,}(?:\.[a-z]{2,})?/gi;

export const SCAM_MAX_CHARS = 20_000;

export type ScamHit = { flag: ScamFlag; found: string[] };

export function checkScamFlags(text: string, lang: ContentLang): ScamHit[] {
  const body = text.slice(0, SCAM_MAX_CHARS);
  const lower = body.toLowerCase();
  const phrases = PHRASES[lang];
  const hits: ScamHit[] = [];
  for (const flag of SCAM_FLAGS) {
    const found =
      flag === "freeEmail"
        ? [...new Set(body.match(FREE_EMAIL) ?? [])]
        : (phrases[flag] ?? []).filter((phrase) =>
            new RegExp(
              `(?<![\\p{L}\\p{N}])${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}s?(?![\\p{L}\\p{N}])`,
              "u",
            ).test(lower),
          );
    if (found.length) hits.push({ flag, found });
  }
  return hits;
}
