# Otto Sensei docs

Every document about the project lives in this folder. The repo root keeps only [README.md](../README.md) (run it locally) and `AGENTS.md` (written by `next dev`).

## Start here

| Doc                                | What it covers                                                                                 |
| ---------------------------------- | ---------------------------------------------------------------------------------------------- |
| [handoff.md](handoff.md)           | New laptop, the gate to run before every push, deploys, house rules and open to-dos            |
| [setup.md](setup.md)               | Every outside service, step by step: Supabase, Google, Resend, Dodo, OpenRouter, Vercel, crons |
| [architecture.md](architecture.md) | How the code fits: stack, contracts, folder structure, security, scale                         |
| [design.md](design.md)             | How every screen looks: colours, type, cards, buttons and drawings                             |
| [database.md](database.md)         | Every table, one line each, and how long rows are kept                                         |

## Features

| Doc                                                                  | What it covers                                                                                                                           |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| [job-sources.md](job-sources.md)                                     | Where jobs come from, per source and country, and the ingest limits                                                                      |
| [job-files.md](job-files.md)                                         | Serving jobs and company pages from files in Cloudflare R2                                                                               |
| [static-files.md](static-files.md)                                   | The app's scripts, styles, fonts and pictures from the same R2 bucket                                                                    |
| [matching.md](matching.md)                                           | How Otto picks and orders openings for a resume: role gate, title vectors, weights, scores                                               |
| [page-weight/architecture.md](page-weight/architecture.md)           | The lean pages: prebuilt HTML without React, and how they are served                                                                     |
| [light-pages.md](light-pages.md)                                     | The public app pages: written in React, sent with Preact, under 200 KB each                                                              |
| [guard.md](guard.md)                                                 | The guard at Cloudflare: watches traffic every 5 minutes and every service's limits once a day, and how to switch it on                  |
| [pay-rules-sources.md](pay-rules-sources.md)                         | The laws and tax tables behind the salary calculators, to check each January                                                             |
| [mcp.md](mcp.md)                                                     | Otto Jobs, the public MCP server that lets Claude and ChatGPT search open jobs; [mcp/server.json](mcp/server.json) is its registry entry |
| [i18n.md](i18n.md)                                                   | Serving Otto in Spanish, Portuguese, French and German: decisions, phases, guardrails                                                    |
| [blog.md](blog.md)                                                   | The English-only blog: where articles live, how to add one, writing rules and SEO                                                        |
| [extension.md](extension.md)                                         | Otto for Chrome: build, Chrome and Edge store upload, rating ask, scripts, security                                                      |
| [extension-store-listing.md](extension-store-listing.md)             | Chrome Web Store listing text (draft)                                                                                                    |
| [extension-store-listing.es.md](extension-store-listing.es.md)       | The store listing in Spanish (draft)                                                                                                     |
| [extension-store-listing.pt-BR.md](extension-store-listing.pt-BR.md) | The store listing in Portuguese–Brazil (draft)                                                                                           |
| [extension-store-listing.fr.md](extension-store-listing.fr.md)       | The store listing in French (draft)                                                                                                      |
| [extension-store-listing.de.md](extension-store-listing.de.md)       | The store listing in German (draft)                                                                                                      |
| [extension-store-privacy.md](extension-store-privacy.md)             | Chrome Web Store privacy tab (draft)                                                                                                     |
| [google-calendar.md](google-calendar.md)                             | Shelved plan for writing interviews into Google Calendar                                                                                 |

## Marketing

| Doc                              | What it covers                                                                |
| -------------------------------- | ----------------------------------------------------------------------------- |
| [blog-topics.md](blog-topics.md) | The first 15 blog articles, ranked, with target searches, rivals and outlines |

## Legal

| Doc                                              | What it covers                                                           |
| ------------------------------------------------ | ------------------------------------------------------------------------ |
| [third-party-notices.md](third-party-notices.md) | Code, designs, fonts and models from other projects, with their licences |
