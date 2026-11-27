# Data Analytics and Business Intelligence with AI: brief for module writers (2026-11-19)

**Course:** `data-analytics-bi`, "Data Analytics and Business Intelligence with AI" (beginner, 103 lessons in 12 modules, about 21 hours, 9 projects). Design:
`docs/superpowers/specs/2026-11-19-data-analytics-bi-course-design.md` (read it: what is simulated, why no prices, why English only). Syllabus:
`src/features/courses/content/catalog/syllabus-data-analytics.ts` (**lesson titles copied exactly, one lesson per topic, in order**). Datasets and every answer you may quote:
`docs/content/DATA_ANALYTICS_FACTS.md` (generated) and `src/features/courses/content/catalog/courses/data-analytics-bi/datasets.ts` + `dataset-helpers.ts`.

**Subtitle:** Turn raw data into decisions, and check what AI tells you. Learners: students and graduates, business owners, business and marketing and finance people, managers, office workers, freelancers,
aspiring analysts, career changers. **Nobody needs to code or to know statistics.** Many are in the Philippines and some work for clients abroad, in English. Examples span those lives (the Mayon Mart datasets
are Philippine; also use a sari-sari store, a coffee shop in Naga City, an online seller, a clinic, a school office, a BPO team, a freelance bookkeeper, a small UK consultancy, a US online shop). Use names and
places naturally and without stereotypes. No real or famous people, companies' private data or real customers.

You write ONE module (your number is in your instructions). **Read first, in this order:** `docs/content/WRITING_BRIEF.md` (the lesson contract, activity rules, accuracy rules; its "DIRECTION" part about
code does not apply here), `docs/content/ADAPTATION_BRIEF.md` (the five learner levels and the `audience` pieces every lesson carries), `src/features/courses/content/types.ts` (note the `chart` block and
`LessonChart`), `src/features/courses/lib/lesson-structure.ts`, `lib/standard-rules.ts`, `lib/demo-block.ts`, `src/features/activities/types.ts`, `src/features/activities/lib/validate.ts`, and **two
finished modules as models of depth and shape**: `src/features/courses/content/catalog/courses/ai-automation-business/module-04.ts` (spreadsheets, reports, `csv` blocks, `demo` blocks) and
`module-03.ts`. The data-analytics lesson shape below differs slightly from theirs (read it carefully); their activities, quizzes, tasks and level pieces are the model.

## What you create (and nothing else)
`src/features/courses/content/catalog/courses/data-analytics-bi/module-NN.ts` exporting `lessons: Lesson[]` and `project: Project | null`. Replace the stub. Edit no other file. Do not run git. Scratch files go
in your scratchpad directory. Write the file in pieces (header and lesson 1, then add each lesson, e.g. with Edit), each lesson complete before the next. Other writers work in the same tree at the same time:
an error in a file you did not write is not yours. Lesson ids `data-analytics-bi-NN` (NN = 2-digit day across the whole course), `day` the same number, `skills` = your module's skill id from `skills.ts`.

| Module | Days | Lessons | Skill id | Project (`unlockAfterDay`) |
|---|---|---|---|---|
| 1 Introduction to Data Analytics and Business Intelligence | 1-8 | 8 | analytics-basics | none |
| 2 Understanding and Working With Data | 9-16 | 8 | data-literacy | none |
| 3 Data Cleaning and Preparation | 17-24 | 8 | data-cleaning | **P1 Clean a Sales Dataset** (24) |
| 4 Spreadsheet Analytics With Excel and Google Sheets | 25-33 | 9 | spreadsheet-analysis | **P2 Analyse a Sales Spreadsheet** (33) |
| 5 Introduction to Statistics for Business Analytics | 34-41 | 8 | business-statistics | none |
| 6 AI-Powered Data Analytics | 42-50 | 9 | ai-analysis | **P3 Analyse a Dataset With an AI Assistant** (50) |
| 7 Data Visualization and Storytelling | 51-58 | 8 | data-visualization | **P4 Sales Performance Report** (58) |
| 8 Business Intelligence and Dashboard Development | 59-68 | 10 | dashboards-kpis | **P5 Business Performance Dashboard** (68) |
| 9 Predictive Analytics and Forecasting With AI | 69-78 | 10 | forecasting | **P6 Sales Forecast** (78) |
| 10 AI for Business Decision-Making | 79-87 | 9 | business-decisions | **P7 Business Recommendations** (87) |
| 11 Automated Analytics and Reporting | 88-96 | 9 | automated-reporting | **P8 Automated Weekly Reporting Workflow** (96) |
| 12 Final Assessment and Capstone Project | 97-103 | 7 | the module skills it reviews | **P9 Capstone: A Business Intelligence Report** (103) |

Project ids are `data-analytics-bi-p<n>` (P1 module 3, P2 module 4, P3 module 6, P4 module 7, P5 module 8, P6 module 9, P7 module 10, P8 module 11, P9 module 12).

## Check as you go
`CHECK_DA_MODULE=<n> npx jest --no-watchman src/features/courses/content/catalog/data-analytics-module` runs the shared course rules on your lessons, the lesson shape below, the csv-block rule, and what your
module must hold (`MODULE_REQUIREMENTS` in that file: diagram blocks, chart blocks, csv blocks, workflow-builders, project). Make it pass. Also run `npx tsc --noEmit` (ignore errors in files you did not write)
and `npx eslint <your file>`. Also run `npx jest --no-watchman src/features/courses/content/catalog/courses/data-analytics-bi` (the dataset test).

## Every teaching lesson (modules 1 to 11; all checked)
- `intro` (2 to 4 verb-first objectives, a one-to-two-sentence `why`), `summary` (one sentence, the lesson's short description), `minutes` **10 to 14**, `skills`.
- `body`: about **450 to 700 words of shared teaching** (blocks with no `audience`; at least 250 are needed, aim for real teaching). It opens with a **paragraph**, then these exact headings, in this order:
  1. **A real situation**: a concrete moment (named people, a few lines, what the missing or misread number cost). Mix Philippine and international settings across the module.
  2. **How it works**: the idea for a beginner: why before how, one honest analogy if it helps, then a method the learner can use tomorrow. Define every unfamiliar word the first time and put key terms in
     **bold** (they become key terms in the app). Separate **what the data says** (an observation) from **what it means** (an interpretation) and **what to do** (a decision).
  3. **Worked example**: a practical example with **real practice data** (see Data below): the CSV excerpt or table, the steps (a numbered `list` or `diagram`), the formula in a `code` block (language `text`), and
     the **expected result** quoted from the facts file. A `chart` block where a chart explains it. Use the shared running datasets.
  4. **Level pieces** (blocks with `audience`; see ADAPTATION_BRIEF): a gentler walk-through for newcomers (`{ max: 'beginner' }`) and an "at work / at scale / edge cases" variation for experienced learners
     (`{ min: 'advanced' }`). Place near the part they extend (before "Ask AI, then check it").
  5. **Ask AI, then check it**: one `demo` block (`{ type: 'demo', title, prompt, output, notice }`; prompt at most 1,200 characters, output 2,000, notice 800), a **hand-written illustration**, never
     presented as a real model's answer (the app badges it "Illustration"). Many demos should let the AI be **wrong in a realistic way** (an arithmetic slip, a trend the data does not support, an invented
     column, certainty it has not earned) and `notice` says exactly what to check and how (a formula, a pivot, a count). Do not write "ChatGPT replied" or "real output" in `title` or `notice`. Add a short
     paragraph or list after it, **"the check"**: the formula or step that verifies the AI's answer against the data.
  6. **Try it yourself**: a `prompt` block the learner can paste into their own AI assistant (with the dataset or their own non-personal data in [brackets]) in a way that makes them think first (they predict or
     compute, then compare with AI); then the same thing done by hand in a spreadsheet they can reach (optional, never required); a **troubleshooting** line ("if you get X, do Y").
  7. **Next steps**: a `list` of two to four small things to do in the next day or week.
  8. exactly one `takeaways` block (2 to 6 items), last.
  Optional: `tip`, `warning`, `details`, `list`, `table`, `visual` (existing visual ids only), `diagram`, `chart`.
- **Activities** (`activity` blocks after the takeaways; the app draws them after the quiz), **at least one per lesson and a mix across the module**, ids `<lesson-id>-<kind>-<n>`, each with 3 progressive hints, an
  explanation and a concept. Kinds: `scenario` (a decision with consequences: exactly one `best`, one or two `acceptable`, `poor` ones that are tempting and explained), `match` (use `labels`; for
  **chart identification** match a question to the chart that answers it; for **data interpretation** match a statement to the number), `arrange` (put the steps of a method in order; `language: 'text'`),
  `fill-blank` (`language: 'text'`, a `bank` including distractors; ideal for **spreadsheet exercises**: fill the missing function, range or result), `tap-reveal` (reflection or predict-then-reveal cards), and
  `workflow-builder` (Module 11 and where noted). **Not used in this course:** `predict-output`, `fix-bug`, `code-challenge`, `sql-challenge`, `roleplay`, `message-review`, `prompt-lab`, `planning` (the test rejects
  them). A **data interpretation** exercise puts a table or `chart` block before it in the lesson and asks which statement the data supports (and which only sounds right).
- `quiz`: **3 shared questions** (no `audience`) plus **one for newcomers** (`audience: { max: 'beginner' }`) **and one for experienced learners** (`audience: { min: 'advanced' }`): scenario questions that test
  judgement and interpretation ("which conclusion does this table support?", "what is wrong with this chart?", "what is the next check?"), 3 or 4 choices, varied correct slot, an `explanation` that says why,
  never trivia, never "all of the above", never a question the lesson did not teach. **The right answer must not always be the longest.** Ids `<lesson-id>-q<n>`. Numbers in questions come from the facts file.
- `task`: a short real thing to do with the practice data or the learner's own (non-personal) data, 2+ steps, 5 to 20 minutes, then a short reflection. `taskExtra` (`{ audience, steps }[]`): a scaffold for
  newcomers and a harder variation for experienced learners.

## Data: how to use the datasets (the heart of this course)
- Import: `import { DATASETS } from './datasets';` and `import { csvExcerpt, csvHead, fullCsv, csvFile } from './dataset-helpers';` (relative to `courses/data-analytics-bi/`; your module file sits in that folder).
  Put data in lessons as `{ type: 'code', language: 'csv', label: csvFile('retail-sales'), code: csvExcerpt('retail-sales', [1, 2, 3, 5, 8]) }` or `fullCsv('retail-sales')`. **The first lesson in the course that
  uses a dataset shows it whole; later lessons show excerpts** and say which file. The csv blocks are copyable in the app, so a learner can paste them into a spreadsheet. The course test rejects any csv block
  whose lines are not in a dataset; a small made-up illustration must be labelled "Example: ..." (use sparingly, e.g. a 4-row demo of duplicates or a price lookup table).
- Datasets (id, file, rows): `retail-sales` 40 orders (Mayon Mart, Jan to Jun 2026); `raw-sales` 30 messy rows (to clean); `customer-orders` 36; `product-inventory` 24; `marketing-campaigns` 16;
  `customer-feedback` 30; `employee-performance` 18; `monthly-revenue` 24 months. Column meanings are in the facts file; describe them to the learner the first time (a "data dictionary" table).
- **Every number you state about a dataset must come from `DATA_ANALYTICS_FACTS.md`** (or be simple arithmetic on rows you show, which you must check). **Do not compute totals, averages or growth in
  your head and do not round differently from the facts.** If the facts file lacks a number you need, work it out carefully from the CSV (show the rows or the arithmetic), and say so in your report so it can be
  audited. Where a fact is a long list, you may quote the top few. The checkers recompute only a few; an independent reviewer will audit the rest, so a wrong number is a defect.
- Write money in **prose as words**: "64,125 pesos" (not "₱64,125"); the symbol is read badly by the narrator. Use "₱" and "$" **only inside tables, csv and code blocks and chart labels** (those are not read
  aloud). Write dates in prose as words ("the first week of April 2026"), not "2026-04". Write percentages as "12.5 percent" in prose. Write "1.6 times" not "1.6x". Never put formulas, cell references or
  long strings of letters and numbers in running prose; formulas live in `code` blocks (language `text`), and prose says "the SUM function" or "a formula that adds the column". Spell out a term and its short form
  the first time ("return on ad spend, or ROAS"). Avoid "e.g." and "i.e." (write "for example", "that is"). Avoid slashes between words.
- **Formulas** are written to work in both Microsoft Excel and Google Sheets unless you say otherwise (SUM, AVERAGE, MEDIAN, COUNT, COUNTA, COUNTIF, COUNTIFS, SUMIF, SUMIFS, AVERAGEIF, IF, AND, OR, ROUND,
  VLOOKUP, XLOOKUP, INDEX, MATCH, MIN, MAX, TRIM, UPPER, LOWER, PROPER, DATE, TEXT, VAR.S, STDEV.S, CORREL, QUARTILE.INC, SLOPE, INTERCEPT, FORECAST.LINEAR; use `MODE` in Sheets and say Excel also accepts
  `MODE.SNGL`). Say "check that your version has XLOOKUP". Do not describe menus, ribbons, shortcuts or button positions (they change): describe the **idea and the result** ("insert a pivot table with region in
  the rows and the sum of line total in the values"). Do not claim a function limit, a row limit, a price or a feature that you have not verified; teach what a function does.
- **Charts** are `chart` blocks (below), drawn in the app from numbers **you copy from the facts file**. Every chart has a `title`, a stand-alone `summary` (one or two sentences saying what it shows and the
  takeaway: it is the screen-reader label and is **read aloud** in the narration, so write it as speech: no symbols, words for money) and, when useful, a `caption`. Read the schema and edge rules in
  `types.ts` (`LessonChart`) and `lib/chart-rules.ts`; the test fails a malformed chart. Use the right chart for the question (that is the course's own lesson): bar for comparing categories, line for change
  over time, scatter for relationships, pie only for a few parts of one whole (2 to 7 slices).

## Honesty rules (structural)
- Everything is fictional and labelled as practice data. No real person, customer, company result or statistic. **No invented studies, surveys, market sizes, salaries, job counts or "typical" benchmarks**:
  describe techniques and give the learner's own data a method for comparison; if a benchmark would help, say "compare with your own past months".
- **AI is a helper, never the authority.** Every lesson that shows AI makes the learner verify; never present an AI answer as correct without the check; never let AI be the source of a number. "The sheet calculates,
  the AI explains, you check." Say plainly that Talino does not run a spreadsheet or an AI on the learner's data; the practice is on the learner's own copy.
- **Statistics must be correct.** Sample vs population (spreadsheets' `.S` functions use the sample); the median is the middle value of the sorted list; standard deviation is in the data's own units; correlation
  is between -1 and 1 and **does not show cause**; a percentage change is (new - old) / old; percentage points are a different thing; do not describe a forecast as certain; do not describe an outlier as an error
  before checking. Use the facts file's values, e.g. sample standard deviation and quartiles (QUARTILE.INC method).
- **No tool prices, plan limits, feature lists, version numbers or button tours.** Tool facts (Excel, Google Sheets, Power BI, Tableau, Looker Studio, ChatGPT, Claude) are general and hedged ("a spreadsheet
  program", "commonly used for", "check the tool's own page and your own plan"); do not claim one is best; do not claim what a free plan includes.
- Never share or ask for real personal or customer data; teach redaction and aggregation before sending data to any AI service the learner has not approved; name the Philippines' Data Privacy Act and the EU's
  GDPR only as examples with "read the official text, this is not legal advice". Nothing medical, legal or financial advice.
- Never promise a job, income or "predict the future". Never write dialogue or lines for Tali or Tala. **English only** (owner's standing rule): write no Filipino or Tagalog. Plain, warm, short sentences an
  ESL learner can follow; define idioms.
- Philippine context where natural (peso amounts, Bicol and Metro Manila places, GCash and cash on delivery) alongside international examples.

## The `chart` block (new in this course; see `types.ts` for the exact type)
`{ type: 'chart', kind: 'bar' | 'line', title, summary, caption?, xLabel?, yLabel?, unit?, categories: string[], series: { name: string; values: number[] }[] }` (1 to 3 series, 2 to 14 categories, one value per
category); `{ ..., kind: 'scatter', points: { x: number; y: number; label?: string }[] }` (3 to 60 points); `{ ..., kind: 'pie', slices: { label: string; value: number }[] }` (2 to 7 slices, values above 0).
`unit` (1 to 12 characters) formats ticks and value labels: a currency symbol ('₱', '$') goes before the number, '%' after it, a word such as 'orders' after a space; large ticks show as K, M, B from 10,000 (so give values in full pesos, not thousands). **Limits the test enforces:** `title` required, at most 80 characters; `summary` 20 to 400 characters; neither may contain `**` or a backtick (both are read aloud as written); `caption`, `xLabel`, `yLabel` (at most 40 characters) are optional but never empty; bar and line need 2 to 14 non-empty categories, 1 to 3 series with unique non-empty names, and exactly one finite value per category; scatter 3 to 60 points with finite x and y; pie 2 to 7 slices with values above 0. Bars start at zero; a line axis includes zero unless every value is far from it; bar value labels show when there are 8 bars or fewer; a pie's legend shows each slice's value and its percentage (rounded so they sum to 100). Narration reads `title. summary` for every chart, so make the pair read well aloud. **Drawing guidance:** a bar chart of revenue by product with 8 bars is fine; a line of 24 months is fine (use short
categories like 'Jan 24'); keep scatter to the points in a dataset (e.g. items vs order total from `customer-orders`). Tables are still good for exact numbers beside a chart.

## Diagrams
`{ type: 'diagram', format: 'mermaid', source: 'flowchart LR\n  A[...] --> B[...]', caption }`. Mermaid subset only (flowchart TD or LR, sequenceDiagram, classDiagram, erDiagram; **no `subgraph`, `style`,
`classDef`**; node ids without hyphens; labels short; at most about 10 nodes). A diagram must show the real mechanism (the analytics lifecycle, the cleaning workflow, the BI architecture of sources to model to
dashboard, a dashboard layout as boxes, the forecast workflow, a reporting pipeline with human approval), not decorate. A `{decision}` node shows conditions.

## Module notes: what each lesson must teach (the titles are the contract)
**Module 1 (days 1-8, activity-based, no project).** Plain definitions and everyday examples, all around Mayon Mart and other businesses. L1 data analytics (turning data into answers; question first; the difference between data, information and insight). L2 business intelligence (the
tools, practices and reports that put analytics in front of decision-makers regularly; analytics vs BI, in a table). L3 why data matters (decisions by habit vs by evidence; the cost of a wrong guess; small
businesses too; data does not replace judgement). L4 types of data (structured, semi-structured, unstructured; numbers vs categories; discrete vs continuous; time series; first-party vs other sources; a table of
Mayon Mart examples). L5 descriptive, diagnostic, predictive, prescriptive analytics (four questions: what happened, why, what will probably happen, what should we do; one Mayon Mart example each from the
facts: totals, why April was higher, a forecast later in the course, a recommendation; a diagram). L6 how businesses use data to decide (**the module's practical activity**: explore how sales, customer,
inventory and financial data drive decisions: a table of four data families to the decisions each supports, a `match` and a `scenario`; real-life examples from a retailer, a coffee shop, a clinic). L7 the analytics
process (ask, collect, clean, analyse, visualise, share, act; a lifecycle diagram; the loop back; where AI helps at each step and where it must be checked). L8 careers (roles such as data analyst, business
intelligence analyst, business analyst and where analytics skills help marketers, finance people and owners; skills; a portfolio built from this course's projects; no salary or demand figures; how learners
in the Philippines and abroad can work with international clients). Charts: at least one (monthly revenue from `retail-sales` facts). Diagrams: at least three (types of analytics, process lifecycle, and one more).

**Module 2 (days 9-16, activity-based, no project).** L9 structured vs unstructured (a table; where each lives; customer comments in `customer-feedback` as unstructured text turned into a rating and a topic).
L10 sources and collection (internal systems, forms, exports, surveys, public data; permission and purpose; a data-collection checklist; the source of each Mayon Mart dataset). L11 CSV, Excel and database files
(what each is, when to use which; plain text vs workbook vs database table; a CSV opened as text, then as a table; **show `retail-sales` whole** here). L12 rows, columns, fields, records (anatomy of a table, with
`customer-orders`; a data dictionary table). L13 data types and formats (text, whole number, decimal, date, true/false; why a number typed as text breaks a total; `raw-sales` excerpt shows "₱1,890" and "1 pcs").
L14 missing and inconsistent data (blank vs zero vs "N/A"; three spellings of one region; `raw-sales` excerpts; what each costs the analysis). L15 data quality and accuracy (completeness, consistency, accuracy,
validity, uniqueness, timeliness; a checklist; **accurate vs precise**; how to spot-check). L16 organising business data (one row one record, one column one field, a header row, no merged cells, no totals mixed
into the data, clear names, a raw copy kept, a data dictionary; **the module's practical activity: inspect a sample business dataset and list its columns, data types, missing values and likely quality problems**,
using `raw-sales` whole, with the answer key from the facts: 30 rows, 27 unique orders, 3 repeated rows, which blanks, four date styles, spelling variants, peso signs, "1 pcs"). Diagrams: two.

**Module 3 (days 17-24, project P1).** Cleaning, all on `raw-sales` and its answer key in the facts file (`cleanedRows`, `cleaningRules`, `dateRule`: **x/y/yyyy dates are day/month/year**, 04/02/2026 is 4 February).
L17 why cleaning matters (garbage in, garbage out; the same question answered on raw and cleaned data; keep the raw file untouched; the cleaning log). L18 duplicates (exact vs near duplicates; find with a
count formula or a remove-duplicates idea; **do not delete a real repeat purchase**: same order id twice vs same customer twice; the 3 repeated rows; before/after count). L19 missing values (delete, fill with
a constant like "Unknown", fill with a typical value, or flag; the rule depends on the column; RS-2005 and RS-2018 region, RS-2010 quantity, RS-2022 salesperson; never silently invent a number). L20
inconsistent data (case, spaces, spelling variants; TRIM, PROPER, a mapping table; region variants; product casing). L21 standardising formats (dates in four styles and the day/month trap; text-numbers with
"₱" and commas; "1 pcs"; a consistent unit; one format per column). L22 filtering and sorting (filter by region/month, sort by total, why filters hide rows without deleting them; use cleaned `retail-sales`
columns). L23 transformation (new columns: line total = quantity times unit price, month, category buckets; splitting and joining text; a simple lookup; keep the originals). L24 preparing data for analysis
(a pre-analysis checklist; a data dictionary; row and total counts reconciled: 30 rows, 27 orders, 26 with a known quantity, total sales from the facts; the cleaned file). **P1 Clean a Sales Dataset**: the learner
cleans `raw-sales` (or their own non-personal data) and submits: before/after counts, a list of every issue found and the fix chosen (with reasons), the total sales after cleaning compared with the facts, and
what they refused to guess. Diagrams: at least two (the cleaning workflow; a decision flow for missing values).

**Module 4 (days 25-33, project P2).** Spreadsheet analysis on `retail-sales` (the learner adds a `line_total` column first; the facts give totals, AOV, best sellers by units and by revenue, monthly revenue, by
region, by salesperson, by channel and by category). Formulas in `code` blocks, results from the facts. L25 spreadsheet analytics intro (what a spreadsheet is good for, its limits, a clean data table, a clear
layout). L26 formulas (cell references, relative vs absolute `$`, operators and order, ranges, copying down). L27 SUM, AVERAGE, COUNT and IF (plus SUMIF, COUNTIF, AVERAGEIF as the natural next step; worked on
`retail-sales`). L28 VLOOKUP and XLOOKUP (a lookup table, exact match, "not found", the trap of approximate match, XLOOKUP's advantages in general terms; check your version; an "Example:" price table). L29
conditional formatting (rules by value, top 3, colour scales; accessibility: do not rely on colour alone). L30 sorting and filtering (multi-level sort, filters, why sorting a single column breaks a table). L31
pivot tables (rows, columns, values, filters; revenue by region and month; refresh; how to read a pivot; compare with the facts). L32 charts and graphs (pick from the pivot; bar of revenue by product, line of monthly
revenue; labels and titles). L33 basic business reports (a one-page sales report: headline numbers, two or three charts, insights, next steps). Charts: at least three. **P2 Analyse a Sales Spreadsheet**: the learner
calculates and submits total sales, average order value, best-selling products (by units and by revenue, and says why they differ), monthly revenue, sales by region and the top-performing salespeople, with
formulas used and a short insight each, checked against the facts.

**Module 5 (days 34-41, practical activity, no project).** All plain, with `customer-orders` and others. L34 descriptive statistics (what they summarise: centre, spread, shape; why a summary beats staring at 36
rows). L35 mean, median, mode (`order_total` and `items`; the facts give mean, median, mode; when the mean misleads: the two large orders; which to report). L36 min, max, range (and why range is fragile; use
the facts). L37 variance and standard deviation (intuition first: typical distance from the mean; sample vs population; STDEV.S; reading the facts' SD; no heavy algebra; show the idea of deviations in a tiny
"Example:" with 5 numbers you check). L38 percentages and ratios (share of total, percent change, percentage points, ratios such as click-through rate, conversion rate and return on ad spend from
`marketing-campaigns` facts; the base-rate trap). L39 correlation (scatter of `items` vs `order_total`; the facts give the coefficient; weak/strong; **correlation is not cause**; spurious examples in words;
CORREL). L40 trends and outliers (trend line, seasonality, the IQR fences and the outlier orders in the facts, what to do with an outlier: look at the row, do not delete automatically; use
`monthly-revenue`). L41 interpreting results (say what the number means in business words, the sample size, limits, a one-sentence conclusion; **the module's practical activity: analyse customer purchasing
behaviour with these methods**, a guided sequence in the lesson body and in activities, using the facts for first orders, repeat customers, payment method mix and average delivery days). Charts: at least three.

**Module 6 (days 42-50, project P3).** AI as an analytics helper. **Verification is the lesson in every one of them.** L42 how AI transforms analytics (what it does well: explain, write formulas, summarise,
suggest checks, draft narrative; what it does badly: reliable arithmetic on big tables, knowing your business, honesty about uncertainty; the "sheet calculates, AI explains" principle). L43 using ChatGPT for
data analysis (a kind of AI assistant; how people commonly use it with data: paste a small table, describe columns, ask for formulas and steps; where file upload is available "check your own plan"; privacy; a
reusable prompt pattern: context, columns, question, output format, "show how I can verify"). L44 using Claude (the same pattern; do not rank tools; stress that the habits transfer; working with long text and
tables "where your plan supports it"). L45 AI-assisted interpretation (turn a pivot or table into plain words; ask for alternative explanations; separate observation from cause; ask the AI what would change its
mind; a demo where it states a cause the data cannot show). L46 generating formulas with AI (describe the sheet precisely: sheet, columns, ranges; test the formula on three rows you computed by hand; common
errors: wrong range, comma vs semicolon separators in some regions, missing `$`, a function your version lacks). L47 finding trends and patterns (ask for candidate patterns, then test each with a pivot or a
chart; seasonality; beware spurious patterns in small data: 40 orders). L48 detecting anomalies (ask for candidates; each one looked at in the row; real event, data-entry error or genuine outlier; the outlier
orders in the facts). L49 generating insights (insight = observation + why it matters + a suggested action; ask AI for options, you choose with the data; tie each insight to a number you verified). L50
limitations and risks (hallucinated columns, wrong arithmetic, overconfident causes, bias in the data, privacy, stale data, prompt wording changing the answer; **a verification checklist**; **why AI-generated
calculations and conclusions must be independently verified**). **P3 Analyse a Dataset With an AI Assistant**: the learner takes `retail-sales` (or `customer-orders`, or `customer-feedback`), asks an AI assistant (or,
if they have none, follows the guided demo and answers on paper) to summarise it, name important trends, find unusual patterns and propose recommendations; then **verifies every number and claim against the
data** and submits the prompts used, what the AI claimed, the check done for each claim, what was wrong or unsupported, and their own corrected conclusions and recommendations.

**Module 7 (days 51-58, project P4).** Charts and stories, the module with the most `chart` blocks (at least eight: bar, line, pie, scatter, and pairs that show a better and a poorer choice for the same question,
explained in words because a block cannot be a "bad chart"). L51 what visualisation is (why the eye finds patterns; the purpose is a decision; the grammar: data, mark, axis, label; `monthly-revenue`). L52 choosing
the right chart (a table of question to chart: compare, change over time, parts of a whole, relationship, distribution; a decision `diagram`). L53 bar and column charts (compare categories; order the bars; start at zero;
labels; `retail-sales` revenue by product and region). L54 line charts (time on the x axis; 24 months of `monthly-revenue`; seasonality; too many lines; smoothing in words). L55 pie charts and their limitations (2
to 7 slices, sums to a whole, hard to compare similar slices; revenue by category pie, then the same data as a bar and why the bar is easier; the facts give the percentages). L56 scatter plots and relationships (`customer-orders` items vs total; `marketing-campaigns` spend vs revenue; outliers; correlation again in words). L57 data
storytelling (context, conflict, resolution; headline = the takeaway; one message per chart; annotate; remove clutter; a before/after of a chart title). L58 communicating insights through visuals (audience,
the one-page report, colour and accessibility, honest axes, sources and dates). **P4 Sales Performance Report**: the learner builds a sales performance report from `retail-sales` and `monthly-revenue` (the headline
numbers, at least three well-chosen charts with a reason for each chart type, titles that state the takeaway, a short narrative and a recommendation) and submits the design with the numbers (a drawn or
spreadsheet report is fine).

**Module 8 (days 59-68, project P5).** BI and dashboards. L59 dashboards (what a BI dashboard is vs a report, refresh, interactivity, audiences; a `diagram` of data sources to model to dashboard). L60 KPIs (what makes a
good KPI: tied to a goal, measurable, owned, with a target and a time frame; metric vs KPI; leading and lagging; too many KPIs). L61 revenue and sales metrics (revenue, units, average order value, growth, sales by
product, region and channel, conversion rate; facts from `retail-sales` and `monthly-revenue`). L62 customer and marketing metrics (new vs repeat customers, acquisition cost idea, click-through rate, conversion
rate, return on ad spend, satisfaction rating from `customer-feedback`, repeat rate from `customer-orders`; `marketing-campaigns` facts; caveats about attribution). L63 financial and operational metrics (gross
profit and margin using `product-inventory` price and cost; ad spend as a share of revenue from `monthly-revenue`; inventory value, days of cover, stockout risk and reorder levels from `product-inventory` facts;
delivery days). L64 Power BI, L65 Tableau, L66 Looker Studio: **what kind of tool, who tends to use it, how work is structured (data connection, model or data source, visuals, a report or dashboard, sharing), where each
tends to fit (for example a company already on Microsoft tools, a team exploring data visually, a team that lives in Google's tools), how such tools are usually priced in general words (free tiers or trials,
per-user licences, check each tool's own page); never a price, plan limit, feature list or button tour; a general comparison table across the three in L66 (or L65); say which skills transfer and that the learner
can design a dashboard before choosing a tool**. L67 designing effective dashboards (start with the audience and the questions; KPI tiles on top; trend in the middle; breakdowns below; filters; consistent colours;
limits on charts per page; accessibility and contrast; a dashboard-layout `diagram` of boxes; a bad-vs-better list). L68 building an interactive dashboard (platform-independent steps: prepare the data, define the KPIs, build
the tiles, add charts, add filters such as region and month, test with questions, share; how to do it with a spreadsheet and charts if no BI tool is available; a dashboard spec table; a "mock" dashboard made of a
KPI table plus several `chart` blocks using `monthly-revenue` and `retail-sales` facts). **P5 Business Performance Dashboard**: design (and build if they can) a dashboard showing **total revenue, monthly sales, sales
growth, best-selling products, customer acquisition, regional performance and revenue trends**, from the practice data; submit the layout, the KPI definitions with targets, the chart choices with reasons, the
interactions, and the numbers the dashboard would show for the practice data (from the facts). A free spreadsheet or paper design is acceptable. Charts: at least six. Diagrams: at least three.

**Module 9 (days 69-78, project P6).** Prediction honestly, on `monthly-revenue` (24 months; the facts give year totals, growth, the trend line, three forecasting methods for January to March 2026, and a **hold-out
test** that measures each method's error on October to December 2025). L69 what predictive analytics is (probable, not certain; inputs, method, output, a range; a workflow `diagram`). L70 historical data (how much
history, quality, structural changes, seasonality needs full cycles; Mayon Mart's two Decembers). L71 identifying trends (trend, seasonality, noise; a line chart of 24 months; moving average from the facts). L72 forecasting
introduction (naive, average of recent months, trend line, same month last year times growth; **test a method on months you hide**, then use it). L73 sales forecasting (**the practical**: the three methods for January to
March 2026 from the facts, the hold-out errors, which method won and why (it respects the December seasonality), and a range rather than a point; how to do it with SLOPE, INTERCEPT or FORECAST.LINEAR). L74 customer
behaviour prediction (who will order again; simple rules from `customer-orders` first, then what a model could add; fairness and privacy; a prediction is a score, not a verdict). L75 machine learning in analytics (learning patterns
from past examples; training data vs test data; inputs and outputs; overfitting in plain words; not magic; "AI" vs "machine learning" briefly; no maths). L76 classification and regression (classification predicts a category,
regression predicts a number; Mayon Mart examples; a small "Example:" table of predicted vs actual to explain a right/wrong count). L77 prediction accuracy (error measures MAE and MAPE with the facts' numbers; compare with a simple
baseline; accuracy on past data vs new data; bias; a model you cannot beat a baseline with is not useful). L78 limitations (shocks, small data, changing conditions, hidden assumptions, one number as a promise; scenarios and ranges;
how to word a forecast to a manager). **P6 Sales Forecast**: create a simple forecast of the next three months from the history, test a method on held-back months, report the error, show the forecast as a range and list the
assumptions; no guarantee wording allowed. Charts: at least five (history, trend, forecast vs actual, error comparison). Diagrams: at least two.

**Module 10 (days 79-87, project P7).** Decisions, using several datasets together (a "Mayon Mart board pack"). L79 turning data into business insights (observation, interpretation, so-what, action; ranking insights by impact and
evidence). L80 understanding business performance (targets vs actual, growth, margin; `retail-sales`, `monthly-revenue` and `employee-performance` facts for attainment). L81 identifying revenue opportunities (concentration in one
product, a weak region, online vs store, repeat customers; turn each into a testable idea with a cheap test and a measure). L82 customer segmentation (rule-based groups from `customer-orders`: first-time vs repeat, high and low spend,
payment method; recency, frequency and monetary value in plain words; a segment must lead to a different action). L83 inventory and demand (`product-inventory` facts: items at or below the reorder level, days of cover, stockout risk
versus supplier lead time, slow movers; a reorder rule; overstock vs stockout costs). L84 marketing campaign performance (`marketing-campaigns` facts: return on ad spend by channel and campaign, cost per click, why a high
click rate may not pay; attribution caveats; what to cut, keep and test). L85 financial performance (gross profit by category from `product-inventory`, revenue vs ad spend over time, a simple income-statement structure in words,
cash vs profit; no financial advice). L86 AI-powered business recommendations (ask the AI for options with a stated goal, constraints and data; score each by impact, effort, risk and evidence; verify the assumptions; the final
decision is a person's). L87 communicating findings to decision-makers (answer first; one page; a recommendation, the evidence, the risk, the ask; for a busy owner, a finance head, a marketing lead; avoid jargon; a worked
one-page memo from the facts). **P7 Business Recommendations**: given the Mayon Mart scenario (an owner with 100,000 pesos to spend on stock, advertising or staff training and a board meeting on Friday), the learner analyses the
datasets and submits recommendations with the evidence for each, the risks, what data is missing, and how they would measure success. Charts: at least three.

**Module 11 (days 88-96, project P8).** Automated reporting, conceptual and workflow-based (no live platform). L88 automated reporting (what is worth automating; manual, semi-automated and automated; the risk of a
silent wrong report; a pipeline `diagram`). L89 automating data collection (sources, exports, forms, schedules; consistent file names; validation at the door; the minimum pipeline). L90 connecting data sources (tables
joined by a shared key such as product or order number, explained plainly; combining files; connections and refresh in spreadsheets and BI tools in general; mismatched keys). L91 generating reports with AI (numbers by
formula or BI, narrative by AI from the finished table; template; a prompt that forbids new numbers; check every figure; a `workflow-builder`). L92 automating spreadsheet updates (formulas that update themselves, imports,
scheduled refresh, protected ranges, version history, what breaks). L93 scheduled business reports (cadence, owner, recipients, approval before sending, failure alerts; weekly report timeline; `workflow-builder`). L94 AI-powered executive
summaries (headline, three numbers, why, risk, the ask; length; a person edits and owns it; an "Example:" summary built only from the facts). L95 monitoring business KPIs (thresholds, trend alerts, alert fatigue, a daily check vs
a weekly review, who acts; examples of rules from `monthly-revenue` and `product-inventory`). L96 data privacy and responsible AI analytics (personal data, minimise and aggregate, access rules, approved tools only, bias in data and in
AI, transparency, an audit trail of who changed a number; the Philippines' Data Privacy Act and the EU's GDPR as examples, not legal advice). **P8 Automated Weekly Reporting Workflow**: design a weekly business report workflow
that **collects data, analyses performance and generates an executive summary for management review**: sources, schedule, checks, calculations, the AI step and its limits, the human approval, delivery, failure handling and
privacy; submitted as a diagram plus a written plan (a real build is optional and never required). Diagrams: at least three. `workflow-builder` activities: at least two (rule-checked; see the shape below).

**Module 12 (days 97-103).** Assessment parts and the capstone guide (shapes below).

## Module 12: the assessment (days 97-102) and the capstone guide (day 103)
**Assessment lessons** (one per part; shape checked by `assessmentShapeProblems`): `minutes` 10 to 15; opening paragraph; heading **"What this part covers"** followed by a recap that actually teaches before it tests (300
to 500 words): a `table` or `diagram` of the key ideas of the modules covered (concept, the idea in a sentence, the most common mistake); a newcomer piece and an experienced piece (`audience`); a `tip` list "Before you
answer"; `takeaways`; **at least one activity** (`scenario` or `match`, plus a `fill-blank` or data-interpretation on a table where it fits); a `task` and `taskExtra`.
- **Quiz: nine questions per part, all four-choice with one correct answer and an `explanation` of why it is right and why the tempting one is not:** **3 shared** (no `audience`), **2 for newcomers** (`audience: { max:
  'beginner' }`), **2 for intermediate** (`{ min: 'intermediate', max: 'intermediate' }`), **2 for experienced learners** (`{ min: 'advanced' }`). Every learner is asked exactly five (3 shared + the 2 of their level),
  **30 across the six parts**. Same topics, different pitch (newcomers: plain scenarios; intermediate: design and analysis choices; experienced: trade-offs, failure modes, judgement). Practical business scenarios with small tables
  from the facts. Judgement and interpretation, not trivia. Never "all of the above". Use all four answer slots in each part and do not make the right answer the longest.
- Parts: **Part 1 (day 97)** modules 1 and 2: analytics vs BI, the four kinds of analytics, the process, data types, sources, files, data quality and organisation. **Part 2 (day 98)** modules 3 and 4: cleaning decisions
  (duplicates, missing, inconsistent, formats), formulas, lookups, pivots, spreadsheet reports. **Part 3 (day 99)** modules 5 and 6: mean/median/mode, spread, percentages, correlation, outliers, and AI-assisted analysis
  with verification and its limits. **Part 4 (day 100)** modules 7 and 8: chart choice, storytelling, KPIs, dashboard design, tool differences in general terms. **Part 5 (day 101)** modules 9 and 10: trends, forecasting methods and
  accuracy, classification vs regression, limits; segmentation, inventory, campaign and financial decisions, recommendations. **Part 6 (day 102)** module 11 plus mixed scenarios across the course: automated reporting, scheduled
  reports, executive summaries, KPI monitoring, privacy and responsible AI analytics.
- Skills: part 1 `['analytics-basics', 'data-literacy']`; part 2 `['data-cleaning', 'spreadsheet-analysis']`; part 3 `['business-statistics', 'ai-analysis']`; part 4 `['data-visualization', 'dashboards-kpis']`; part 5 `['forecasting',
  'business-decisions']`; part 6 `['automated-reporting', 'ai-analysis']`; the capstone lesson `['dashboards-kpis', 'business-decisions']`.

**The capstone lesson (day 103), "Capstone Project: Build a Business Intelligence Dashboard"** (shape checked by `projectLessonProblems`): `minutes` 20 to 30; an opening paragraph; the exact headings, in this order: **"Define
the business problem"**, **"Prepare and explore the data"**, **"Choose your KPIs and charts"**, **"Design the dashboard"**, **"Write insights and recommendations"**, **"If you cannot use paid software"**; at least one `diagram` (a
blank template of the capstone report: problem, data, cleaning, exploration, KPIs, charts, dashboard, insights, AI-assisted recommendations, executive summary), a **short guided walkthrough** on Mayon Mart using facts (a worked
mini example), a `prompt` block that asks an AI assistant to *critique* the learner's draft report (they write it first, and verify its comments), a `scenario` or `fill-blank` activity, `takeaways`, a task and `taskExtra`.
The ten things the learner documents (the project's steps, in this order): business problem definition; dataset description; data cleaning and preparation; exploratory data analysis; important KPIs; charts and visualisations;
dashboard design; key business insights; AI-assisted recommendations (with what was verified); final executive summary. Say clearly that **a report with charts built in a free spreadsheet, or on paper, is a complete
submission**, and that paid BI software is never required. Offer the eight practice datasets as the choice of data (Retail Sales and Monthly Revenue for a sales dashboard; Marketing Campaigns for a campaign review; Product
Inventory for a stock dashboard; Customer Orders and Customer Feedback for a customer view) or the learner's own **non-personal** data.

## Projects (`Project` shape; modules 3, 4, 6, 7, 8, 9, 10, 11, 12)
`Project` in `types.ts`: `id`, `title`, `summary`, `outcome` (the proof it gives a client or employer), `unlockAfterDay`, `steps` (6 to 10, ids `<project-id>-s<n>`, each a clear instruction; **at least one step with an
`audience`**: a scaffolded one for newcomers (`{ max: 'beginner' }`) and a harder one for experienced learners (`{ min: 'advanced' }`)), `submission` (`kind: 'text'`; `label`, `placeholder`, a `hint` saying what a good
submission contains and that the coach reviews it against the rubric), `rubric` (3 to 6 criteria that read like what a reviewer checks), `rubricExtra` (`[{ audience, items }]`). **Never ask the learner to submit what AI
wrote as their own work**: reward their own calculations, checks, decisions and reflection (what they changed after checking, and why), correct numbers (the coach can compare with the facts), honest limits, and clear
business language. A learner without a spreadsheet may complete a project on paper using the data in the lessons. The project text says plainly: **the app does not run a spreadsheet, a BI tool or an AI; the work is done
in the learner's own tools or on paper.** The nine projects are described in each module's note above.

## The `workflow-builder` activity (used in Module 11, optional elsewhere)
Shape (see `activities/types.ts` and a finished model near line 970 of `courses/generative-ai-applications/module-05.ts` and the ones in `ai-automation-business/module-03.ts`): `{ id, kind: 'workflow-builder', title, prompt,
concept, situation, parts, rules, solution, minSteps, maxSteps, simulation: { input, steps, output }, hints (3), explanation }`. Palette 8 to 12 parts across the lanes `input`, `ai`, `tool`, `human`, `output` (an `ai` and a
`human` part are needed; 5+ parts; 2+ rules with at least one `require` and one `forbid`). Include **2 to 4 tempting wrong parts** (send the AI's numbers straight to the manager, paste the customer list into a chat,
publish without a check, no log). Rules: `require`, `forbid`, `before`; every `message` explains why. `solution` satisfies all rules (`validateActivity` runs it); `simulation.steps` has a hand-written line for each solution part
id; the reporting workflows put **numbers from calculation, words from AI, and a human approval before anything is sent**.

## Level pieces
Follow `ADAPTATION_BRIEF.md`: every lesson has a block for newcomers (`audience: { max: 'beginner' }`), a block for experienced learners (`audience: { min: 'advanced' }`), a quiz question for each, a `taskExtra`, and the
projects have `rubricExtra` and steps with an `audience`. The shared blocks still teach every concept. The five levels describe **programming experience, not analytics experience**: a complete beginner can already use a spreadsheet.

## Report at the end
Lessons written (ids), activities by kind, charts and diagrams and csv blocks counted, the project, **every number you stated that did not come straight from the facts file (with the arithmetic)**, anything you were unsure
about, and the check output. Do not claim to have run any live AI, a spreadsheet or a BI tool, and do not claim a screen was seen.
