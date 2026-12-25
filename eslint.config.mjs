import { defineConfig, globalIgnores } from "eslint/config";
import { builtinRules } from "eslint/use-at-your-own-risk";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import pluginQuery from "@tanstack/eslint-plugin-query";
import drizzle from "eslint-plugin-drizzle";

const restrictedImports = builtinRules.get("no-restricted-imports");

const CLIENT_PATHS =
  /\/src\/(components|features\/[^/]+\/components|features\/resume\/lib\/(store|sync)|lib\/queries)\/|\/src\/(lib\/api\/(client|tools)|instrumentation-client)\.ts$/;

const COPY_PROPS = new Set(["aria-label", "title", "placeholder", "alt"]);
const CODE_ELEMENTS = new Set(["style", "script"]);
const LOCALE_METHODS = new Set([
  "toLocaleString",
  "toLocaleDateString",
  "toLocaleTimeString",
  "localeCompare",
]);

const DIRECTIVE =
  /^[\s*!/]*(eslint|prettier-|webpack|turbopack|knip|istanbul|[cv]8 ignore|falls through|<reference|[@#]__|@(ts-|vitest|jsx|vite-|type\b|param\b|license|preserve|generated))/;

const otto = {
  meta: { name: "otto", version: "1.0.0" },
  rules: {
    "one-line-comments": {
      meta: { type: "suggestion", schema: [] },
      create(context) {
        const { sourceCode } = context;
        const message = "Say it in one line, or leave the comment out.";
        return {
          Program() {
            let last = null;
            let reported = false;
            for (const comment of sourceCode.getAllComments()) {
              const { start, end } = comment.loc;
              const alone = !sourceCode.lines[start.line - 1].slice(0, start.column).trim();
              if (DIRECTIVE.test(comment.value) || comment.type === "Shebang") {
                last = null;
              } else if (comment.type === "Block") {
                if (end.line > start.line) context.report({ loc: comment.loc, message });
                last = null;
              } else {
                const goesOn = alone && last?.loc.end.line === start.line - 1;
                if (goesOn && !reported) {
                  context.report({ loc: { start: last.loc.start, end }, message });
                }
                reported = goesOn;
                last = alone ? comment : null;
              }
            }
          },
        };
      },
    },
    "client-imports": {
      meta: restrictedImports.meta,
      create(context) {
        const client =
          CLIENT_PATHS.test(context.filename) ||
          context.sourceCode.ast.body.some((node) => node.directive === "use client");
        return client ? restrictedImports.create(context) : {};
      },
    },
    "no-literal-copy": {
      meta: {
        type: "problem",
        schema: [
          {
            type: "object",
            properties: { allow: { type: "array", items: { type: "string" } } },
            additionalProperties: false,
          },
        ],
      },
      create(context) {
        const allow = new Set(context.options[0]?.allow ?? []);
        const report = (node, text) => {
          const words = text.replace(/\s+/g, " ").trim();
          if ((words.match(/\p{L}/gu) ?? []).length < 2 || allow.has(words)) return;
          context.report({
            node,
            message: `"${words.slice(0, 60)}" is written into the markup: read it from the messages (src/i18n) or take it as a prop.`,
          });
        };
        const literalText = (node) => {
          if (node?.type === "Literal" && typeof node.value === "string") return node.value;
          if (node?.type === "TemplateLiteral")
            return node.quasis.map((q) => q.value.cooked).join(" ");
          return null;
        };
        return {
          JSXText(node) {
            if (CODE_ELEMENTS.has(node.parent.openingElement?.name?.name)) return;
            report(node, node.value);
          },
          JSXAttribute(node) {
            if (!COPY_PROPS.has(node.name.name)) return;
            const value =
              node.value?.type === "JSXExpressionContainer" ? node.value.expression : node.value;
            const text = literalText(value);
            if (text !== null) report(node, text);
          },
          "JSXElement > JSXExpressionContainer, JSXFragment > JSXExpressionContainer"(node) {
            if (CODE_ELEMENTS.has(node.parent.openingElement?.name?.name)) return;
            const text = literalText(node.expression);
            if (text !== null) report(node, text);
          },
        };
      },
    },
    "no-en-us-intl": {
      meta: { type: "problem", schema: [] },
      create(context) {
        const intl = (callee) =>
          callee?.type === "MemberExpression" && callee.object?.name === "Intl";
        const localeMethod = (callee) =>
          callee?.type === "MemberExpression" && LOCALE_METHODS.has(callee.property?.name);
        return {
          Literal(node) {
            if (node.value !== "en-US") return;
            const call = node.parent;
            if (call?.type !== "NewExpression" && call?.type !== "CallExpression") return;
            if (!call.arguments.includes(node)) return;
            if (intl(call.callee) || localeMethod(call.callee)) {
              context.report({
                node,
                message:
                  'A literal "en-US" pins this to English: use format.* from useFormat()/getFormat(), or formatFor(locale).',
              });
            }
          },
        };
      },
    },
  },
};

const LAZY_SDKS = {
  regex: "^(@sentry/|posthog-js($|/)|web-vitals($|/))|(^|/)sentry-browser$",
  allowTypeImports: true,
  message:
    "Load it with import() when it is needed, as src/lib/observability/browser.ts does: a static import puts the SDK in the chunk of every page that reaches this file.",
};

const SERVER_ONLY = [
  {
    regex: "^zod($|/)",
    allowTypeImports: true,
    message:
      "Browser code never loads zod: request schemas live in validation.ts files that only server code imports.",
  },
  {
    regex: "^@/lib/api/types$",
    allowTypeImports: true,
    message:
      "It loads zod and every request schema: use `import type` here, and keep plain constants in a module without zod.",
  },
  {
    regex: "^@/db($|/)",
    allowTypeImports: true,
    message: "Database code runs only on the server.",
  },
];

const COPY_ALLOW = [
  "Otto",
  "Otto Sensei",
  "Pro",
  "Max",
  "PDF",
  "Word",
  "GitHub",
  "LinkedIn",
  "Google",
  "Esc",
  "Enter",
  "https://",
  "Alex Morgan",
  "alex@example.com",
  "Google Data Analytics Certificate",
  "Northwind",
  "Contoso",
  "linkedin.com/in/alex-morgan",
  "github.com/alex/budget",
  "React, Node.js, PostgreSQL",
  "ledgerly.com",
  "manchester.ac.uk",
  "1.4M",
  "V5",
  "Designing Data-Intensive Applications",
  "Martin Kleppmann",
  "Maya Okafor",
];

const COPY_ELSEWHERE = [
  "src/components/marketing/guide-parts.tsx",
  "src/components/marketing/example-cards.tsx",
  "src/app/[[]lang]/(marketing)/resume-templates/**",
  "src/features/jobs/components/looking-for-card.tsx",
  "src/features/jobs/components/occupation-search.tsx",
  "src/features/applications/components/mark-applied.tsx",
  // Rendered to an image (Open Graph); no reader's language at that point.
  "src/app/opengraph-image.tsx",
];

const EN_US_ALLOWED = [
  "src/i18n/config.ts",
  "src/features/billing/lib/prices.ts",
  "src/config/topup.ts",
  "src/features/billing/lib/usage/usage-copy.ts",
  "src/features/billing/lib/usage/ai-budget-copy.ts",
  "src/features/applications/lib/stats.ts",
  "src/components/mascot/lines.ts",
  "src/features/applications/components/view.ts",
  "src/lib/analytics/**",
  // Time-zone math: the date parts of a moment in the person's zone.
  "src/lib/day-start.ts",
  "src/features/eligibility/lib/profile.ts",
  "src/features/eligibility/lib/time.ts",
  "src/features/onboarding/lib/guess.ts",
  "src/app/api/**",
  "src/features/notifications/lib/**",
  "src/features/jobs/lib/{read,store,match,companies,facts,job-titles}/**",
  "src/content/**",
];

const UNFILTERED = ":not(MemberExpression[property.name=/^(where|from)$/]) >";
const DB = "/^(db|tx)$/";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  ...pluginQuery.configs["flat/recommended"],
  {
    files: ["src/**/*.{ts,tsx}", "scripts/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}"],
    plugins: { drizzle },
    rules: {
      "drizzle/enforce-delete-with-where": ["error", { drizzleObjectName: ["db", "tx"] }],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}"],
    plugins: { otto },
    rules: {
      "no-restricted-imports": ["error", { patterns: [LAZY_SDKS] }],
      "otto/client-imports": ["error", { patterns: SERVER_ONLY }],
      "no-restricted-syntax": [
        "error",
        {
          selector: `${UNFILTERED} CallExpression[callee.property.name="set"][callee.object.callee.property.name="update"][callee.object.callee.object.name=${DB}]`,
          message: "An update without .where() rewrites every row in the table.",
        },
      ],
    },
  },
  {
    files: ["src/**/*.tsx"],
    ignores: ["**/*.test.tsx", ...COPY_ELSEWHERE],
    plugins: { otto },
    rules: { "otto/no-literal-copy": ["error", { allow: COPY_ALLOW }] },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}", ...EN_US_ALLOWED],
    plugins: { otto },
    rules: { "otto/no-en-us-intl": "error" },
  },
  {
    files: ["**/*.{ts,tsx,js,mjs}"],
    ignores: ["**/generated/**", "**/generated.*", "**/migrations/**"],
    plugins: { otto },
    rules: { "otto/one-line-comments": "warn" },
  },
  {
    files: ["src/lib/observability/sentry-browser.ts"],
    rules: { "no-restricted-imports": "off" },
  },
  // Lean templates render to plain HTML strings, not React, so its rules don't apply.
  {
    files: ["src/lean/**/*.tsx"],
    rules: {
      "react/jsx-key": "off",
      "@next/next/no-img-element": "off",
      "@next/next/no-html-link-for-pages": "off",
      "@next/next/no-sync-scripts": "off",
    },
  },
  // Playwright fixtures hand their value to a callback named use, which is not React's use().
  {
    files: ["e2e/**/*.ts"],
    rules: { "react-hooks/rules-of-hooks": "off" },
  },
  globalIgnores([
    ".next/**",
    ".next-e2e/**",
    "coverage/**",
    "test-results/**",
    "playwright-report/**",
    "blob-report/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "local.db*",
    "public/**",
    ".claude/**",
    "extension/dist/**",
    "generated/**",
  ]),
]);
