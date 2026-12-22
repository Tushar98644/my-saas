# Third-party notices

Code and designs from other projects that ship in this app, with their licences. Each portfolio
template folder also keeps the original copyright and licence text in its own `LICENSE.txt`.

## Portfolio templates

Each template rebuilds a real, MIT-licensed portfolio for our users' data. We reuse the
original's layout, styles and interaction code; never its owner's text, photos, project images,
logos or paid fonts. MIT asks for the notice to travel with the code, which this file and each
folder's `LICENSE.txt` do; published pages carry no credit line (owner, 2026-11-11).

| Template               | Based on                                                                                                                      | Copyright                                      | Licence                      | Source commit                  | Code here                                      | Font swaps                                                                                                                            |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ---------------------------- | ------------------------------ | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Navy (`navy`)          | [bchiang7/v4](https://github.com/bchiang7/v4)                                                                                 | (c) 2018 Brittany Chiang                       | MIT                          | `539cef0`                      | `src/components/portfolio/templates/navy/`     | Calibre → Inter, SF Mono → Fira Code                                                                                                  |
| Dock (`dock`)          | [dillionverma/portfolio](https://github.com/dillionverma/portfolio) (magicui)                                                 | (c) 2024 Dillion Verma                         | MIT                          | `5ef12e4`                      | `src/components/portfolio/templates/dock/`     | none (Geist, as the original)                                                                                                         |
| Reel (`reel`)          | [HamishMW/portfolio](https://github.com/HamishMW/portfolio)                                                                   | (c) 2020 Hamish Williams                       | MIT                          | `b7444bc`                      | `src/components/portfolio/templates/reel/`     | Gotham → Montserrat; IPA Gothic (decoder glyphs) → the system's Japanese face                                                         |
| Bento (`bento`)        | [Ladvace/astro-bento-portfolio](https://github.com/Ladvace/astro-bento-portfolio)                                             | (c) 2024 Gianmarco Cavallo and others          | MIT                          | `4b74318`                      | `src/components/portfolio/templates/bento/`    | Satoshi, Cabinet Grotesk → Figtree                                                                                                    |
| Blueprint (`cv`)       | [ncdai/chanhdai.com](https://github.com/ncdai/chanhdai.com)                                                                   | (c) 2026 Chánh Đại                             | MIT (name and logo excluded) | `e812f32`                      | `src/components/portfolio/templates/cv/`       | Paper Mono → Geist Mono; ChanhDai Notes (handwriting) → Caveat                                                                        |
| Prose (`prose`)        | [antfu/antfu.me](https://github.com/antfu/antfu.me)                                                                           | (c) 2020-2021 Anthony Fu                       | MIT (code only)              | `0be14a9`                      | `src/components/portfolio/templates/prose/`    | none (Inter, DM Mono, Roboto Condensed, as the original)                                                                              |
| Notes (`folio`)        | [alanagoyal/alanagoyal](https://github.com/alanagoyal/alanagoyal) (its Notes app)                                             | (c) 2024 Alana Goyal                           | MIT                          | `0ae715e`                      | `src/components/portfolio/templates/folio/`    | none (the system font, as the original; Inter where there is no San Francisco)                                                        |
| Sketchbook (`paper`)   | [umutxyp/Personal-Website](https://github.com/umutxyp/Personal-Website)                                                       | (c) 2026 umutxyp                               | MIT                          | `5f8f26a`                      | `src/components/portfolio/templates/paper/`    | none (Gochi Hand, Shantell Sans, as the original)                                                                                     |
| Gazette (`gazette`)    | [JoaccoG/portfolio-v2](https://github.com/JoaccoG/portfolio-v2) ("The Daily Godoy")                                           | (c) 2026 Joaquín Godoy                         | MIT                          | `3f9e968`                      | `src/components/portfolio/templates/gazette/`  | none (UnifrakturMaguntia, Abril Fatface, Old Standard TT, Caveat, as the original); its subset ornament font → small inline SVG marks |
| Terminal (`terminal`)  | [Cveinnt/LiveTerm](https://github.com/Cveinnt/LiveTerm)                                                                       | (c) 2022 Vincent Wu                            | MIT                          | `2e2c2d8`                      | `src/components/portfolio/templates/terminal/` | Hack Nerd Font → Fira Code                                                                                                            |
| Brutal (`brutal`)      | [ElianCodes/brutal](https://github.com/ElianCodes/brutal) and [ElianCodes/brutal-ui](https://github.com/ElianCodes/brutal-ui) | (c) 2023 Elian Van Cutsem                      | MIT                          | `fe01084`, brutal-ui `717d020` | `src/components/portfolio/templates/brutal/`   | none (Outfit, DM Serif Display, Sanchez, Poppins, Righteous, as the original)                                                         |
| Card (`card`)          | [codewithsadee/vcard-personal-portfolio](https://github.com/codewithsadee/vcard-personal-portfolio)                           | (c) 2022 codewithsadee                         | MIT                          | `927f09a`                      | `src/components/portfolio/templates/card/`     | none (Poppins, as the original)                                                                                                       |
| Retro (`retro`)        | [mirkoschubert/retro-os](https://github.com/mirkoschubert/retro-os)                                                           | (c) 2026 Mirko Schubert                        | MIT                          | `de99063`                      | `src/components/portfolio/templates/retro/`    | none (IBM Plex Mono, IBM Plex Sans, JetBrains Mono, Source Serif 4, Inter, as the original's three eras)                              |
| Headliner (`starring`) | [pipozzz/starring](https://github.com/pipozzz/starring) (its Acid theme)                                                      | (c) 2026 Peter Gonda and Starring contributors | MIT                          | `c051934`                      | `src/components/portfolio/templates/starring/` | none (Anton, Space Grotesk, JetBrains Mono, as the original)                                                                          |
| Bubblegum (`bubble`)   | [Nuu-maan/portfolio-template](https://github.com/Nuu-maan/portfolio-template)                                                 | (c) 2026 Numan Khan                            | MIT                          | `3fe06e3`                      | `src/components/portfolio/templates/bubble/`   | none (Lilita One, Sora, as the original)                                                                                              |

Some of these sites license only their code under MIT. antfu.me's words and pictures are CC
BY-NC-SA 4.0, and chanhdai.com's trademark policy keeps Chánh Đại's name and logo out of its MIT
grant. Prose and Blueprint take layout, styles and interaction code only; none of that content is
copied, and neither page uses either person's logo or mark (Blueprint draws the user's own initials
where the original draws its logo).

## Other code inside the templates

- **webgl-noise** (classic Perlin noise in `reel/gl/sphere-shaders.ts`, Hamish's shader as is):
  (c) 2011 Stefan Gustavson, (c) 2011 Ashima Arts, MIT. Text in `reel/LICENSE.txt`.
- **Reel's 3D assets** (`public/portfolio-templates/reel/`): Hamish's MacBook and iPhone models
  (`*.glb`, made in Blender, unchanged) and the still frames rendered from them and from his
  sphere (`*.webp`) are from HamishMW/portfolio `b7444bc`, under its MIT licence above. The
  katakana outlines and icons in `reel/sprites.tsx` are his SVG sprites, same licence.
- **three.js** r161 (`three@0.161.0`, the version the original pins; Reel's sphere and device
  models): (c) 2010-2024 three.js authors, MIT. Loaded only where Reel draws in 3D.
- **Draco decoder** (`public/portfolio-templates/reel/draco/`, copied from three.js
  `examples/jsm/libs/draco/gltf`; decodes the device models): (c) Google, Apache License 2.0, full
  text beside it in `LICENSE`.
- **Feather icons** (outline social marks in `templates/icons.tsx`, as bundled by bchiang7/v4):
  (c) 2013-2017 Cole Bemis, MIT.
- **Pixel icons** (`bento/pixel-icons.tsx`) and the nine-slice frame (`bento/frame.ts`) come from
  Ladvace/astro-bento-portfolio, under its MIT licence above.
- **ArtPlum** (`prose/islands.tsx`) is a port of code from antfu/antfu.me, under its MIT licence
  above.
- **Terminal's sumfetch globe** (`terminal/ascii.ts`): LiveTerm's own text-art logo, drawn as SVG
  cells, under its MIT licence above. The block-letter banner font is our own.
- **Gazette, Brutal and Card** draw no pictures from their originals: the Daily Godoy's engraved
  portrait and paper tiles, Brutal's sample images and vCard's memoji avatars, photographs and
  client logos are left out; initials, gradients and drawn tiles stand in.
- **Bubblegum's mascots** (`bubble/mascots.tsx`: the bean, daisy, globe, gloves, clouds, stars
  and flowers): Nuu-maan/portfolio-template `3fe06e3`'s own SVG drawings, under its MIT licence
  above, drawn once per page as symbols.
- **Retro and Headliner** draw no pictures and no marks from their originals: no portraits,
  covers or photos (Retro's placeholders show initials and monograms), no RetroOS name (the
  menubar shows the owner's first name), and no Starring logo or star mark (a plain five-point
  star stands in).
- **Sketchbook's fox world** (`public/portfolio-templates/paper/`): the scenes, strips, plants and
  ground that umutxyp/Personal-Website `5f8f26a` paints with its `scripts/paint.py`, under its MIT
  licence above; the fox, gulls and other animals in them are PhyloPic silhouettes under CC0 1.0 or
  the Public Domain Mark (listed in that repo's `scripts/silhouettes/CREDITS.md`). Each picture
  gains one rule that holds it still, and `world-0-still.svg` is the scene for still cards.

## PDF resume formats

Each PDF format (`src/features/resume/components/pdf/templates/`) rebuilds the look of a published resume layout
in our own React code, for the user's own content. No LaTeX, Typst or template code is copied,
and none of their sample text, names or images; the layouts are credited here because the designs
are followed closely.

| Format                  | Design followed                     | Copyright                                                   | Licence   | Source                                                        |
| ----------------------- | ----------------------------------- | ----------------------------------------------------------- | --------- | ------------------------------------------------------------- |
| Developer (`developer`) | Jake's Resume                       | (c) 2020 Jake Gutierrez                                     | MIT       | [jakegut/resume](https://github.com/jakegut/resume)           |
| Minimal (`minimal`)     | RenderCV "engineeringresumes" theme | (c) 2023 to present Sina Atalay and individual contributors | MIT       | [rendercv/rendercv](https://github.com/rendercv/rendercv)     |
| Modern (`modern`)       | Awesome-CV                          | Claud D. Park (Byungjin Park), author                       | LPPL 1.3c | [posquit0/Awesome-CV](https://github.com/posquit0/Awesome-CV) |
| Executive (`executive`) | moderncv, "banking" style           | (c) 2006-2015 Xavier Danaux, 2020-2026 moderncv maintainers | LPPL 1.3c | [moderncv/moderncv](https://github.com/moderncv/moderncv)     |

Classic follows the layout conventions in public university career-office resume guides, and
Compact the business-school "resume book" format; neither copies a document, and neither format's
name or copy mentions a school.

## PDF fonts

Bundled in `public/fonts/pdf/` with each project's licence file beside it, and embedded (as
subsets) in the PDFs users download. All files are unmodified upstream releases.

| Family                                    | Files                                                        | Copyright                                                                        | Licence                                                                      | Source                                                                          |
| ----------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Carlito 1.104                             | `carlito/Carlito-{Regular,Bold,Italic}.ttf`                  | (c) 2013 The Carlito Project Authors                                             | SIL OFL 1.1 (`OFL.txt`)                                                      | [google/fonts](https://github.com/google/fonts/tree/main/ofl/carlito)           |
| Tinos 1.340                               | `tinos/Tinos-{Regular,Bold,Italic}.ttf`                      | (c) 2026 The Tinos Project Authors                                               | SIL OFL 1.1 (`OFL.txt`)                                                      | [google/fonts](https://github.com/google/fonts/tree/main/ofl/tinos)             |
| CMU Serif 0.7.0 (Computer Modern Unicode) | `cmu-serif/cmun{rm,bx,ti}.ttf`                               | (c) 2003-2009 Andrey V. Panov, from Donald E. Knuth's Computer Modern and others | SIL OFL 1.1 (`OFL.txt`)                                                      | [cm-unicode on SourceForge](https://sourceforge.net/projects/cm-unicode/)       |
| TeX Gyre Pagella 2.501                    | `tex-gyre-pagella/texgyrepagella-{regular,bold,italic}.otf`  | (c) 2006-2018 B. Jackowski, J. M. Nowacki and others (GUST e-foundry)            | GUST Font License, i.e. LPPL 1.3c (`GUST-FONT-LICENSE.txt`, `LPPL-1.3c.txt`) | [CTAN tex-gyre](https://ctan.org/pkg/tex-gyre)                                  |
| Roboto 3.016                              | `roboto/Roboto-{Light,Regular,Bold,Italic}.ttf`              | (c) 2011 The Roboto Project Authors                                              | SIL OFL 1.1 (`OFL.txt`)                                                      | [googlefonts/roboto-3-classic](https://github.com/googlefonts/roboto-3-classic) |
| Source Sans 3 3.052                       | `source-sans-3/SourceSans3-{Light,LightIt,Regular,Bold}.ttf` | (c) 2010-2024 Adobe, Reserved Font Name "Source"                                 | SIL OFL 1.1 (`LICENSE.md`)                                                   | [adobe-fonts/source-sans](https://github.com/adobe-fonts/source-sans)           |
| Charis 7.000                              | `charis/Charis-{Regular,Bold,Italic}.ttf`                    | (c) 1997-2025 SIL Global, Reserved Font Names "Charis" and "SIL"                 | SIL OFL 1.1 (`OFL.txt`)                                                      | [software.sil.org/charis](https://software.sil.org/charis/)                     |

## Not-found page fonts

The latin subsets of Inter 4.001 and EB Garamond 1.003, as Google Fonts serves them, in
`src/app/fonts/` with the licence beside them (`OFL.txt`): (c) 2016 The Inter Project Authors and
(c) 2017 The EB Garamond Project Authors, SIL OFL 1.1. Unmodified.

## Lean page fonts

Latin subsets in `src/lean/fonts/`, all SIL OFL 1.1. The job board and the signed-in pages load the same
families from Google Fonts through `next/font`.

| Family           | File                                                                       | Copyright                               | Source                                                                    |
| ---------------- | -------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------- |
| Geist 1.800      | `geist-*.woff2`, cut down to weights 400 to 700, a file a group of letters | (c) 2024 The Geist Project Authors      | [vercel/geist-font](https://github.com/vercel/geist-font)                 |
| Geist Mono 1.701 | `geist-mono-latin.woff2`                                                   | (c) 2024 The Geist Project Authors      | [vercel/geist-font](https://github.com/vercel/geist-font)                 |
| Newsreader 1.003 | `newsreader-title-latin.woff2`, cut down to one weight and size            | (c) 2020 The Newsreader Project Authors | [productiontype/Newsreader](https://github.com/productiontype/Newsreader) |
| Kalam 2.001      | `kalam-latin.woff2`                                                        | (c) 2014 Indian Type Foundry            | [itfoundry/kalam](https://github.com/itfoundry/kalam)                     |

## Occupation data

The Jobs tab reads every job title (and the titles on a resume) as an occupation, using a lookup
built by `scripts/matching/occupations-build.ts` into `src/data/job-titles/occupations.json`. It ships
only in server code; the browser sees an occupation's name, never the lookup.

| Data                                                                                                    | Version                  | Owner                                                                         | Licence                                                                                    | Source                                                                                                |
| ------------------------------------------------------------------------------------------------------- | ------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| O*NET® Database: Occupation Data, Job Titles, Sample of Reported Titles, Related Occupations, Job Zones | 31.0 (August 2026)       | U.S. Department of Labor, Employment and Training Administration (USDOL/ETA)  | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)                                  | [onetcenter.org/database.html](https://www.onetcenter.org/database.html)                              |
| ESCO to O*NET-SOC 2019 crosswalk (`ESCO_to_ONET-SOC.xlsx`)                                              | As downloaded 2026-11-10 | USDOL/ETA ("Crosswalk Files"), built with the European Commission's ESCO team | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)                                  | [onetcenter.org/crosswalks.html](https://www.onetcenter.org/crosswalks.html#esco)                     |
| ESCO occupations (English preferred and alternative labels)                                             | v1.2.1                   | European Commission                                                           | Free reuse for any purpose under Commission Decision 2011/833/EU, with the statement below | [ESCO API](https://ec.europa.eu/esco/api), [reuse terms](https://esco.ec.europa.eu/en/about-esco/faq) |

Credit lines, as each licence asks (shown in the app under the occupation search on the Jobs tab):

> This page includes information from the O*NET 31.0 Database by the U.S. Department of Labor,
> Employment and Training Administration (USDOL/ETA). Used under the CC BY 4.0 license. O*NET® is
> a trademark of USDOL/ETA. Otto has modified all or some of this information. USDOL/ETA has not
> approved, endorsed, or tested these modifications.

> This service uses the ESCO classification of the European Commission.

What Otto changed (both licences ask for changes to be marked):

- Titles and labels are reduced to lookup keys: lower case, accents and punctuation removed,
  British spellings turned into US ones, plurals made singular.
- A name O*NET or ESCO gives to occupations in different fields is dropped ("Lab Technician"),
  or kept for the one that uses it most; single generic words ("Manager", "Engineer") and
  initials that are also places ("PA") are never keys; names that add nothing over a shorter one
  for the same occupation are left out.
- ESCO labels are attached to O*NET occupations through the crosswalk; ESCO's own occupations,
  skills and hierarchy are not used.
- Occupation names are shortened to one role in plain words ("Registered Nurse" for "Registered
  Nurses"; "Truck Driver (heavy goods)" for "Heavy and Tractor-Trailer Truck Drivers").
- Our own names for about 800 startup, office and frontline titles (`tech.ts`) are checked first,
  and two roles O*NET has no occupation for are added: Product Manager (`11-X101.00`) and
  Customer Success Manager (`41-X101.00`).
- Only O*NET's closest ten Related Occupations per occupation are kept ("Primary-Short" and
  "Primary-Long").

## Job title model

Job titles are compared by meaning with JobBERT-v2. The model runs only in the daily title vectors workflow
on GitHub's runner (`scripts/matching/title-vectors.py`), never in the app. The app ships two things derived
from it: `src/data/job-titles/vectors.json` (one vector per occupation, made from the
occupation names above) and `scripts/matching/title-vectors.basis` (the fixed 256-dimension basis the stored
vectors use).

| Model                                   | Version                                   | Owner          | Licence | Source                                                                                                 |
| --------------------------------------- | ----------------------------------------- | -------------- | ------- | ------------------------------------------------------------------------------------------------------ |
| JobBERT-v2                              | Revision `a480476` (dense "anchor" layer) | TechWolf       | MIT     | [huggingface.co/TechWolf/JobBERT-v2](https://huggingface.co/TechWolf/JobBERT-v2)                       |
| JobBERT-v2 ONNX build (int8, tokenizer) | Revision `c684fd6`                        | ONNX Community | MIT     | [huggingface.co/onnx-community/JobBERT-v2-ONNX](https://huggingface.co/onnx-community/JobBERT-v2-ONNX) |

## City data

The Jobs tab reads the city each job names, and measures distances between cities, with a table
kept in `src/data/places/cities.json` from GeoNames' `cities15000.zip`
(every place of 15,000 people or more). It ships only in server code; the browser gets a city's
name, country and rounded position in the answers that need one.

| Data                            | Version                                       | Owner    | Licence                                                   | Source                                                                          |
| ------------------------------- | --------------------------------------------- | -------- | --------------------------------------------------------- | ------------------------------------------------------------------------------- |
| GeoNames `cities15000`          | As downloaded 2026-11-25 (34,246 places)      | GeoNames | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [download.geonames.org/export/dump](https://download.geonames.org/export/dump/) |
| GeoNames `admin1CodesASCII.txt` | As downloaded 2026-11-30 (2,763 regions kept) | GeoNames | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [download.geonames.org/export/dump](https://download.geonames.org/export/dump/) |

Credit line (shown on the Jobs tab's map): "City data © GeoNames (CC BY 4.0)."

What Otto changed: only the id, name, ASCII name, country, first-level region, population and
position are kept (alternate names, time zones and the rest are dropped); positions are rounded to
two decimal places (about 1 km); places are ordered by population. English and local names job posts
use that GeoNames files under another ("Bangalore", "Cologne", "NYC") are added in
`src/features/jobs/lib/geo/geocode.ts`. The Jobs filter's states and regions come from `admin1CodesASCII.txt`,
kept in `src/data/places/areas.json`: only regions a listed city is in, with
their code, name and ASCII name, ordered by the people in their cities.

**Not used: the Y Combinator company list.** The public list at
[yc-oss/api](https://github.com/yc-oss/api) (checked 2026-11-25) has no licence: the repository
names none, and its README says it copies Y Combinator's own company search index. With no licence,
copying it isn't allowed, and Y Combinator's terms forbid copying its site content for commercial use
(job-sources.md, Hacker News). So Otto shows no YC batch, team size or "YC-backed" filter.

## Job board lists

`scripts/sources/discover-boards.ts` finds employers' public job boards to read (docs/job-sources.md,
"More boards"). Only each board's system, token and company name are used to ask that board's own
API; no job, count or other field from these lists is shown or stored.

| Data                                                                                                       | Version                              | Owner                 | Licence                                                       | Source                                                                                     |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------ | --------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| StoreSignal ATS job boards directory (`boards.csv`)                                                        | Verified 2026-12-04, read 2026-12-18 | StoreSignal           | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)     | [github.com/storesignalhq/ats-job-boards](https://github.com/storesignalhq/ats-job-boards) |
| Wikidata (companies founded 2010 or later, private, with a website), read through QLever's public endpoint | Read 2026-12-18                      | Wikidata contributors | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | [wikidata.org](https://www.wikidata.org), [qlever.dev](https://qlever.dev)                 |

Credit line, as StoreSignal asks: "Company board list: StoreSignal ATS job boards directory
(https://github.com/storesignalhq/ats-job-boards), CC BY 4.0." What Otto changed: kept only the
boards on the systems it reads that weren't already in its seed lists, dropped second boards and
staffing firms, and re-checked each board live.

## Company details

Facts on the company pages (`src/features/companies/lib/facts/bulk.ts`, docs/job-files.md "Company details").

| Data                                                                        | Version                                                     | Owner                 | Licence                                                       | Source                                                                                                                                                                                       |
| --------------------------------------------------------------------------- | ----------------------------------------------------------- | --------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Free Company Dataset: founding year, size, industry, city, country, website | Downloaded 2025-07-28 by the copy's keeper, read 2026-12-22 | People Data Labs      | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)     | [peopledatalabs.com](https://www.peopledatalabs.com/data-lab/dataset/company-dataset), read from [this copy](https://huggingface.co/datasets/andreaaltomani/company-dataset) on Hugging Face |
| Wikidata, through QLever's public endpoint                                  | Read by each run                                            | Wikidata contributors | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | [wikidata.org](https://www.wikidata.org), [qlever.dev](https://qlever.dev)                                                                                                                   |

Credit (shown on the terms page): "Some company details come from the free company data of People Data
Labs (CC BY 4.0), which we matched to the employers here and shortened." What Otto changed: kept only
rows that match an employer with open jobs, and only the fields above; LinkedIn addresses are dropped.

## Startup marks

Which employers are startups or funded companies (`scripts/sources/mark-startups.ts`, docs/job-sources.md "Startups by
proof"). The free company data above is used here too.

| Data                                                   | Version         | Owner                 | Licence                                                       | Source                                                                                           |
| ------------------------------------------------------ | --------------- | --------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Venture rounds: company, website, date, stage          | Read 2026-12-22 | Fundraising Fox       | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)     | [fundraisingfox/venture-capital](https://huggingface.co/datasets/fundraisingfox/venture-capital) |
| Wikidata (websites of owned companies), through QLever | Read 2026-12-22 | Wikidata contributors | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | [wikidata.org](https://www.wikidata.org), [qlever.dev](https://qlever.dev)                       |

What Otto changed: kept only companies whose website matches an employer it reads jobs from, and of their rounds only the
stage and the year ("Raised Series B 2021").

## Job registers and seed lists (worldwide round, 2026-12-18)

Read only by the daily workflow's own job database (`JOB_DB_IN_CI`; docs/job-sources.md, "Worldwide round").

| Data                                                                                    | Version                  | Owner                                                         | Licence                                                                                                    | Source                                                                                                    |
| --------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| JobSearch job ads (Sweden)                                                              | Live, read daily         | Arbetsförmedlingen (JobTech Development)                      | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) ("Ads are licensed under CC0")               | [jobtechdev.se](https://jobtechdev.se/en/components/jobsearch)                                            |
| Volná pracovní místa v ČR (Czech vacancy register)                                      | Nightly dump, read daily | Ministerstvo práce a sociálních věcí (MPSV)                   | Open data; the dataset states no copyright and no database right                                           | [data.mpsv.cz](https://data.mpsv.cz/web/data/vypis-datovych-sad)                                          |
| JazzHR job sitemaps (`app.jazz.co/feeds/google/xml/0..4`), for the employer list only   | Read 2026-12-18          | Employ Inc. (JazzHR)                                          | Listed in `robots.txt` for crawlers; no licence stated. Only each employer's subdomain is kept.            | [app.jazz.co/robots.txt](https://app.jazz.co/robots.txt)                                                  |
| Common Crawl URL index (Workday and Zoho Recruit career sites), for the site lists only | CC-MAIN-2026-17 to -47   | Common Crawl Foundation                                       | [Terms of use](https://commoncrawl.org/terms-of-use)                                                       | [commoncrawl.org](https://commoncrawl.org)                                                                |
| Teaching Vacancies job listings (England)                                               | Live, read daily         | Department for Education                                      | [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) | [teaching-vacancies.service.gov.uk](https://teaching-vacancies.service.gov.uk/pages/terms-and-conditions) |
| SeasonalJobs H-2A and H-2B job feeds (US)                                               | Daily files              | US Department of Labor, Office of Foreign Labor Certification | Feeds published for job search websites; a work of the US government                                       | [seasonaljobs.dol.gov/feeds](https://seasonaljobs.dol.gov/feeds)                                          |
| TaiwanJobs open jobs (dataset 44062)                                                    | Live, read daily         | Workforce Development Agency, Ministry of Labor (Taiwan)      | [Open Government Data License 1.0](https://data.gov.tw/license)                                            | [data.gov.tw](https://data.gov.tw/en/datasets/44062)                                                      |
| NHS Jobs adverts (England and Wales)                                                    | Live, read daily         | NHS Business Services Authority                               | [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) | [nhsbsa.nhs.uk](https://www.nhsbsa.nhs.uk/about-nhs-jobs/nhs-jobs-integration-and-benefits)               |
| Работа в России vacancies (Russia)                                                      | Daily file               | Federal Service for Labor and Employment (Rostrud)            | Open data for use without limits; a link to trudvsem.ru when copied                                        | [trudvsem.ru/opendata](https://trudvsem.ru/opendata)                                                      |

Teaching Vacancies, NHS Jobs and TaiwanJobs ask to be named: the terms page ("The service") does, with their licences. What Otto
changed: people's names kept in separate fields, e-mail addresses and phone numbers are never read or are cut out of
the text, and Taiwan's city names are written in English.

Credit on each job: "via Arbetsförmedlingen" and "via Úřad práce ČR" (`SOURCE_INFO` in
`src/features/jobs/lib/read/sources.ts`). Neither licence asks for one; it is shown so a job always names its source. What
Otto changed: the Czech register's contact people, e-mail addresses and phone numbers are never read or kept, and
its region codes are written as English region names.

## Map

The Jobs tab's map loads only when someone opens it.

| Part                                       | Version                            | Owner                                                          | Licence                                                                                                                                                        | Source                                                                           |
| ------------------------------------------ | ---------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| MapLibre GL JS (`maplibre-gl`)             | See `package.json`                 | MapLibre contributors (and Mapbox for the code before 2020-12) | BSD-3-Clause                                                                                                                                                   | [github.com/maplibre/maplibre-gl-js](https://github.com/maplibre/maplibre-gl-js) |
| OpenFreeMap tiles and the "Positron" style | Live, from `tiles.openfreemap.org` | OpenFreeMap (Zsolt Ero)                                        | Free to use, no key; the map data is © OpenStreetMap contributors under the [ODbL](https://opendatacommons.org/licenses/odbl/), the tile schema © OpenMapTiles | [openfreemap.org](https://openfreemap.org/)                                      |

The map shows the attribution the style carries ("OpenFreeMap © OpenMapTiles Data from
OpenStreetMap") in its corner, as the ODbL and OpenFreeMap ask.

The Map page (`/map`, `src/features/board/components/map/city-map.tsx`) uses the same two, on a globe, and loads them only there.
From far out it draws its own countries, and the country list shows flags. They are made from:

- `public/board/world.json`: country shapes from Natural Earth (public domain), by way of `world-atlas` 2.0.2 (ISC). `globe.json`, the map as the page opens, is cut from it (`scripts/assets/globe.mjs`).
- `public/board/flags.svg`: flags from `@iconify-json/circle-flags` 1.2.15 (MIT, HatScripts).

### City photos

`src/data/places/city-photos.json` (`scripts/assets/city-photos.ts`) names one photo per city on Wikimedia Commons, matched by
GeoNames id through Wikidata (CC0), or chosen by eye for the few cities listed in the script. Only free licences (CC0, CC BY, CC BY-SA, public domain, FAL) are kept, each with its photographer and licence.

- **Where they load from:** our own small copies, cropped and saved again as AVIF (`public/board/cities`, made by
  `scripts/assets/city-pictures.ts` for the cities on the map; `saved` in the list names them). Any other city's comes
  from `upload.wikimedia.org`, at widths Commons already makes (120, 330, 500).
- **Credit:** the large photo of a city shows "Photo: <author>, <licence>" with a link to its page on Commons; the list
  of cities says where the photos come from.
