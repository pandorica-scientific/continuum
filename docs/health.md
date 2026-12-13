# Health

Each person's lab results over time, the medicines they take, their conditions,
visits and vaccinations, and their X-rays, kept together for whoever asks next.
It is its own area in the navigation, with its own screens, and can be switched
off with the **Health** module like any other.

Everything stays on the instance. A lab report is read on the server, by the same
reader that searches the archive. No page or value is sent anywhere to be read.

It is a place to keep results together and see them over time and against each
other, **not a medical device**. Ranges, critical-value spans and the texts
under _Worth a look_ are context from published sources, for orientation: they
describe what a result is often seen with and what guidelines describe, and
never say what to do. A lab's own range and a doctor's judgement come first.

## Whose record it is

Every screen shows one person at a time, picked with the switch under the
summary tiles. The switch is hidden when the household has only one person. The
screen remembers who you last looked at.

There is no privacy between members. Anyone who can sign in can read everyone's
record, as they can the rest of the household. A record that has to stay private
does not belong on a shared instance.

**Profile** on the Overview holds a person's sex, birth date, blood type and
allergies. Sex and age choose which reference range a value is compared with.
When the profile has no birth date, the birth year from Household is used.

## Lab results

### In as paper

Drop a PDF, or a photo of the printout, on **Lab results**. Each file is filed
in Documents on the **Health** shelf as a medical record linked to the person,
so the original is never lost. Uploading the same file twice does not file it
twice.

A PDF with a text layer, which is what a lab's portal exports, is read at once.
A scan or a photo is OCRed in the background first. Its report shows _reading_
until that finishes, and then opens like any other.

### Checked by a person

A report is read into rows: test, value, unit and the range the lab printed.
**No row reaches a chart until somebody confirms the report.** The review page
shows the page next to the rows, and for each row:

- **which test it is**, with suggestions when the name on the page was not
  recognised. **+ new test** adds one the catalogue lacks, with its unit.
- **the value, unit and printed range**, corrected where the reader got them
  wrong. A value printed as `< 0.5` keeps its `<`, and is drawn as a hollow dot.
- **charted as**, the value in the test's own unit after conversion, as it will
  appear on the chart.
- **use**, cleared for lines that are not results, such as urine tests filed in
  the same report, or a stray header.

Confirming needs the day the sample was taken and at least one row that can be
charted. A confirmed report can be reopened, read again, or removed. **Type in
results** starts an empty report for values from a paper that was never scanned.

### Names in any language

The catalogue knows 100 common tests across blood count, metabolism, kidney,
liver, lipids, thyroid, iron, vitamins, inflammation, clotting, hormones,
cardiac markers and urine. It also knows antibodies to whooping cough,
parapertussis, _Mycoplasma_ and _Chlamydia pneumoniae_, and the haemolysis,
lipaemia and icterus indices a lab prints about the sample itself. It knows
them by 1,114 names in English, Czech, German, Polish and Spanish, with their
usual abbreviations:

- haemoglobin is also `Hb`, `HGB`, `Hämoglobin` and `Hemoglobina`
- TSH is also `Tyreotropin`, `hTSH` and `s-TSH`

Names are matched without regard to case, accents, punctuation or word order.
The five-digit code a Czech lab prints before each test is ignored.
Words such as _serum_, _plasma_, _basal_ or _nalačno_ (fasting) are ignored, and
a near miss is still found.

Urine and blood share names: glucose, protein, bilirubin, leukocytes. A name
printed with a urine code (`U-Glukóza`) is only ever a urine test. A name
printed without one is a blood test, unless its result is a word: blood
glucose is a figure, and urine glucose is usually `negat.`. Names only a urine
test has, such as _pH_, _urobilinogen_ or _ketolátky_, are urine either way.

A name the matcher did not know, chosen by hand at
review, is learned when the report is confirmed. The next report from the same
lab then matches itself.

### One unit per test

Each test is charted in one unit: the one most labs print it in. Whatever a lab
printed is converted to that unit:

- `µg/l` against `ng/ml`, or `U/l` against `µkat/l`
- `mg/dl` against `mmol/l` for glucose, cholesterol or creatinine, by molar mass
- HbA1c in `%` against `mmol/mol`

The value and unit as printed are kept beside the converted one. A unit that
cannot be converted for that test is shown at review and never charted.

Antibody tests are measured in units the test kit defines: `AU/ml`, `arb.j.`
(Czech for arbitrary units), `RU/ml`. These convert only into the same kind of
unit. `arb.j.` and `AU/ml` are one scale, but `RU/ml` or `IU/ml` from another
lab is a different number, so it is shown at review and not charted. A test of your
own can be kept in such a unit.

Some labs print one test in two ways that cannot be converted. White cells
come as a percentage or a count, and aPTT as seconds or, in Czech labs, as a
ratio to the lab's normal plasma. Each way is a test of its own, sharing its
names, and the printed unit decides which a line belongs to: `%` or `10^9/l`,
`s` or `ratio`, `R` or `1`. A line read with no unit beside the figure is the
ratio.

Czech labs also print `1`, or nothing, for a fraction and a percentage alike:
haematocrit as `0,45 1` and RDW as `12,6 1`. The printed range decides which.
A range up to `0,50` is a fraction, and a range up to `15,2` is a percentage.

### Ranges for this person

Every reading is compared with the range printed on its own report. A lab's
range is the one its method was calibrated against. When a report printed no
range, the catalogue's range for the person's sex and age on the day the sample
was taken is used instead. There are separate ranges for men, women and
children, where they differ. The test's own page shows that typical range, and
says when it had to assume an adult, or either sex, because the profile is
missing a birth date or sex.

The typical ranges live in `src/lib/health/reference.ts`: every test, by sex
and age from birth to old age, in its canonical unit. They come from Czech and
European laboratory tables (the Czech Haematology Society's blood count tables,
Synlab CZ), harmonised and population studies (CALIPER for children, NORIP,
Pathology Harmony), large reference laboratories (ARUP), and guidelines for
tests read against a target rather than a population: ESC/EAS for lipids,
ADA/WHO for glucose and HbA1c, KDIGO for eGFR, WHO for haemoglobin and
ferritin. Each test says which kind its range is, a note on what moves it,
and its sources, all shown under _Where the typical range comes from_ on its
page. Where a chart uses a typical range rather than a printed one, its band
is grey and the readout says _typical range_.

Antibody tests, urine tests, the atherogenic index and the sample indices have
no typical range. Their cut-off belongs to the lab's test kit or dipstick, or
the formula differs from lab to lab, so they are only ever compared with the
range on their own report.

A typical range is a fallback. Labs differ by method, and Czech labs print
some limits narrower than these (men's haemoglobin from 135, vitamin D from
75 nmol/L), so a report may flag a value the app does not.

### Worth a look

The Overview and each test's page list combinations of results that published
guidelines single out, read from the latest confirmed values, the medicine list
and the profile. Each says how soon to ask (at the next visit, soon, or just
good to know), what the combination is often seen with, the values it rests
on, which medicines were being taken, and the guideline or paper behind it.
They are never worded as a diagnosis.

The rules live in `src/lib/health/pattern-data.ts`, run by
`src/lib/health/patterns.ts`:

- **Derived values** worked out from tests measured the same day: eGFR
  (CKD-EPI 2021), albumin-adjusted calcium, LDL by Sampson, non-HDL
  cholesterol, FIB-4 and others. They appear under _Calculated from these
  results_ and have pages of their own.
- **Rules over combinations**, such as a high TSH while taking levothyroxine
  with calcium, iron or a stomach-acid medicine (all three cut its
  absorption), or a suppressed TSH with high calcium, which an overactive
  thyroid can cause.
- **Trends** over a test's readings: eGFR falling more than 5 a year,
  creatinine up by more than 30 % since starting an ACE inhibitor or ARB
  (measured from the last reading before the medicine), HbA1c crossing into
  the prediabetes range, haemoglobin down 15 % since the previous test, and
  results that stay off: eGFR below 60 for more than 3 months, TSH 10 or more
  on tests 3 months apart, HbA1c in the diabetes range on two tests, ALT above
  range for more than 6 months. Each is one of six shapes: a slope per year, a
  relative or absolute change, a crossing between the last two readings, a run
  of rises or falls, or the latest readings all past a limit, where one
  reading back in range starts the count again.
- **Below and above range**: for every test, what a value on each side
  usually means, its common harmless causes and what doctors check next.
  A combination rule that already read the value speaks instead.
- **Critical-value spans**: where published critical-value lists, the levels
  at which laboratories phone a doctor, put a test's limits. Lists differ by
  country, by the patients a lab serves and by method (glucose from 20 to
  27.8 mmol/L, for example), so the app keeps the span from the list nearest
  the range to the farthest: the Croatian harmonised list, the Australasian
  and US surveys, the ICSH haematology survey and Synlab CZ. A test's chart
  draws where the span begins when the readings come near it, its page names
  the span, and a value past it is marked rather than acted on.
- **Tests that move together**: 48 pairs that physiology ties together, such
  as liver enzymes and bilirubin, glucose and triglycerides, TSH and free T4.
  The app compares the two latest days both were measured. Partners moving
  together are worth a look once one is outside its range; one moving while
  its partner stays put, or the two moving against each other, is worth a
  look where that split means something (bilirubin rising with the liver
  enzymes flat, for example). Whether a test moved is its reference change
  value, from published within-person biological variation (the EFLM
  database, as quoted in open-access papers), so day-to-day noise never
  counts.
- **Moves with**: each test's page lists the tests it usually moves with,
  the same way or the opposite way, and why, linked to their own pages.
- **Medicines and what they move**: a medicine on the list is matched by its
  generic or Czech, German, Polish, Spanish or brand name, and a test's page
  says what it is known to do to that value.

Conditions are written in a small expression language (`src/lib/health/expr.ts`)
over test keys, `key.low` and `key.high` for the range each reading was held
against, `age`, `female` and `male`. A value not measured is unknown, so a rule
whose inputs are missing says nothing rather than guessing. Every rule is parsed
by `tests/unit/health-pattern-data`, which fails on a name that is neither a
test nor a derived value.

### Reading a page without scrolling through it

Each item under _Worth a look_ is one line: how marked it is, what it is, the
values it rests on and the date. A line opens for the text, the medicines taken
at the time and the sources, and the first few show with the rest behind a
button. The Overview shows the latest of the History. A test's page puts the
chart first and, on a wide screen, two columns below it: what is worth a look
and the latest readings on the left; the tests it moves with, each with this
person's latest value and opening for why, and where its range comes from on
the right.

### Over time

**Lab results** groups every test followed by category. Each row has a small
curve, the latest value, its range, and a flag when it is outside. A test's own
page draws every reading on a real time axis, with:

- the printed range as a band behind the line
- out-of-range readings in red
- dashed lines where a medicine was started or stopped, labelled with its
  strength

That puts _TSH fell after Euthyrox went to 75 µg_ on one chart.

## Medication, conditions, visits

- **Medication** lists what is taken now and what was taken before, each with a
  bar across the same years. **Stop today** keeps the medicine as history rather
  than deleting it. A medicine can name the condition it is for.
- **Conditions** are active, chronic or resolved, with the medicines and visits
  that go with each. Their paperwork is filed against them from Documents.
- **Visits & vaccines** holds who was seen, when and why, with documents filed
  against each visit. Every vaccine is listed with the day its next dose is due.
  Only a vaccine's latest dose counts towards that, so a booster clears the old
  reminder.

### One condition on one page

A condition's name opens its own page: everything that goes with it, together.

- **Lab tests** are the ones chosen to follow it, such as its antibodies or
  CRP. A test is chosen rather than a single result, so a report confirmed
  later shows here without being linked. Each test is charted over all its
  results, with the time the condition lasted shaded and its medicines marked
  where they began and ended. A result printed as a word, such as `negat.`, is
  listed under the chart. Any test with a confirmed result can be chosen.
- **Imaging** lists the studies chosen for it, viewable in place. A study goes
  with one condition, so choosing it here moves it from another. The study's
  own form sets the same link.
- **Medicines** and **visits** are the ones that name the condition.
- **Documents** are the paperwork filed against it.

## Imaging

An imaging study is one sitting, such as _chest X-ray, 12 March_. It holds the
pictures taken in it and the radiologist's report, filed from Documents.
Pictures are ordinary image files: JPEG, PNG, WebP, TIFF or BMP, as a clinic's
portal exports them, or a photo of a light box. The original is kept untouched.
A browser cannot draw TIFF or BMP, so a PNG is stored next to those for the
screen, at most 3000 pixels on its long edge.

The viewer zooms with the wheel, the buttons or a double-click, and pans by
dragging. It can change brightness and contrast and invert the picture, and the
arrow keys move between the study's pictures. **Original** downloads the file
exactly as it was added.

DICOM is not read. Most clinic viewers can export a study as images.

## Over the API

Health is its own area for API tokens. A token limited to it can reach the
health tables under `/api/v1/tables` and nothing else. A token limited to other
areas cannot reach them. The columns that name an image's files can be read and
never written.
