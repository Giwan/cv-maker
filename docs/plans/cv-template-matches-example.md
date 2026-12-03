# Plan — CV template identical to the example

Goal: make the PDF from `src/pdf.ts` look like `docs/voorbeeld-sjabloon-cv.jpg`,
without losing the existing quality (tests, selftest, one-page hint).

Status: **partly built.** Done: grey sidebar, column width, aligned name and
title, round photo with ring, and the split into `src/pdf/`. Open: band of 140
pt, icons, timeline, references (see §9).

---

## 1. What the example has and we do not

Measured from the JPG (719 × 952 px, converted to A4 points at ≈ 0.91 pt/px).

| #  | Element in the example                                         | Now in `src/pdf.ts`                                          | Impact         |
| -- | -------------------------------------------------------------- | ------------------------------------------------------------ | -------------- |
| 1  | Round photo with white ring, overlapping the band              | Square photo, no ring, no photo in the sample                | Large          |
| 2  | Grey sidebar (`#e4e4e4`) from band to page edge                | No background; page is white                                 | Large          |
| 3  | Timeline in the right column with icon badges and hollow nodes | No timeline                                                  | Large          |
| 4  | Small icons at contact lines (phone, envelope, globe, pin)     | No icons                                                     | Medium         |
| 5  | Section headings in capitals with letter spacing (~1.2 pt)     | `toUpperCase()` without letter spacing                       | Medium         |
| 6  | Name large and bold, title small and light, both in the band   | Name 22 pt, title 9 pt, no tracking                          | Medium         |
| 7  | Website in the contact block                                   | `basics.url` is read, but there is no question for it        | Medium         |
| 8  | Street + city in the contact block                             | Only `basics.location.city`                                  | Medium         |
| 9  | REFERENCE section (name, role/organisation, phone, e-mail)     | Does not exist; design doc deliberately says "no references" | Large          |
| 10 | Languages as `English (Fluent)`                                | Dots 1–5 (previously left-filled on request)                 | Decision point |
| 11 | Certificates are not in the example                            | We have them in the sidebar                                  | Keep           |
| 12 | Bullets with small round markers, 15 pt line spacing           | Present, slightly tighter                                    | Small          |

The example is one page. Our app supports multiple pages; that support must keep
working (see §6).

---

## 2. Design decisions

| Subject              | Decision                                                                                        | Reason                                                           |
| -------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Geometry             | Margins and column width stay ≈equal (margin 27–40 pt, sidebar ≈ 200 pt, right column ≈ 315 pt) | Current proportions are already right; only the _style_ deviates |
| Band height          | 118 → 140 pt                                                                                    | Example has a more spacious band                                 |
| Photo                | Circle, diameter 126 pt, centre on the sidebar axis, 60% above / 40% below the band edge        | As the example                                                   |
| Photo ring           | 3 pt white ring, then 0.8 pt light border                                                       | Readable on any photo background                                 |
| Photo without upload | Yes the ring, no image; initials in capitals as fallback                                        | Prevents a hole in the band                                      |
| Sidebar              | Filled rectangle `#e4e4e4` from below the band to 20 pt above the page edge                     | As the example                                                   |
| Timeline             | 1 pt line at fixed x, badges per section, hollow nodes between sections                         | Strongest visual signature of the example                        |
| Icons                | SVG paths via `drawSvgPath`, 24 × 24 viewBox, scaled to 11 pt                                   | No font dependency, no binary assets                             |
| Section headings     | 8.5 → 10 pt, bold, capitals, tracking 1.2 pt, thin line underneath                              | As the example                                                   |
| Languages            | **Decision point** (see §9)                                                                     | —                                                                |
| References           | **Decision point** (see §9)                                                                     | —                                                                |

**Important finding:** the code comment in `pdf.ts` claimed that pdf-lib cannot
mask a round cut-out. That is incorrect: with `pushGraphicsState` +
`moveTo`/`appendBezierCurve`/`clip`/`endPath` pdf-lib does clip. Tested with a
real PNG: the image is neatly cut into a circle. The design document already
asked for a round photo.

**Status:** resolved. `src/pdf/photo.ts` places the cut-out; `drawHeaderPhoto`
uses it with a white ring of 3 pt. `tests/photo_test.ts` guards that the clip
path is closed and that `renderPdf` yields exactly one cut-out with an image in
it.

---

## 3. Content gaps

Needed to match the example, in order of certainty:

1. **Website** — new text question `basics.url`, label "Website of LinkedIn",
   optional. Mapping already exists in `src/resume.ts`.
2. **Address** — extra question `basics.location.address` (street + house
   number), optional, alongside the existing place of residence. JSON Resume has
   this field.
3. **References** — new group `references[]` with `name`, `organization`,
   `relationship`, `phone`, `email`. Requires a new step in the wizard (7 → 8)
   and a mapping in `src/resume.ts`. **Decision point.**
4. **Languages** — if words are chosen instead of dots, `LANGUAGE_LEVELS` must
   appear as label in the PDF and the dots remain in the wizard.

---

## 4. Code architecture

`src/pdf.ts` is 526 lines and does everything. Split into a folder with one
responsibility per file, with small functions and all types in `src/types/`.

```
src/pdf.ts            facade: renderPdf(resume, photo) → PdfResult
src/pdf/layout.ts     band, sidebar and column geometry (replaces geometry.ts)
src/pdf/theme.ts      colours and paper size
src/pdf/fonts.ts      embedFonts, embedPhoto
src/pdf/text.ts       text, formatDate, periodText, wrap, drawWrapped,
                      drawRightAligned
src/pdf/section.ts    drawSectionTitle, drawBullet, drawEntryHeading
src/pdf/photo.ts      drawRoundPhoto, clipToCircle, endCircleClip
src/pdf/header.ts     drawPageChrome (sidebar, band, photo, name, title)
src/pdf/leftColumn.ts contact, skills, languages, certificates
src/pdf/rightColumn.ts profile, work, education
src/pdf/pagination.ts ensureSpace (new page with thin band)
```

Not yet built from this plan: `icons.ts`, `timeline.ts`, `shapes.ts` and the
`Column` abstraction from phase 5. Pagination now happens via `ensureSpace` with
one cursor per column.

Types in `src/types/`:

| File                  | Addition                                                                                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `src/types/pdf.ts`    | `Theme`, `Geometry`, `Columns`, `IconName`, `SectionSpec`, `PhotoBox`, `Column`, `RenderContext` (replaces `Ctx`) |
| `src/types/resume.ts` | `Reference`, `Location.address`, `Basics.url` (partly exist)                                                      |

### Function inventory (examples of the granularity)

| Function                             | Does exactly one thing                |
| ------------------------------------ | ------------------------------------- |
| `drawTrackedText(page, text, box)`   | text with letter spacing at fixed x/y |
| `wrapLines(text, width, font, size)` | wrap text, no drawing                 |
| `bandRect(theme)`                    | rectangle of the band                 |
| `sidebarRect(theme)`                 | rectangle of the sidebar              |
| `photoCenter(theme)`                 | centre of the photo circle            |
| `drawPhotoRing(page, box)`           | only the ring                         |
| `clipCircle(page, box)`              | only the clip path                    |
| `drawTimelineLine(page, geometry)`   | only the line                         |
| `drawTimelineBadge(page, icon, y)`   | only one badge                        |
| `contactRows(basics)`                | list `{ icon, text }`, no drawing     |
| `drawContactRow(page, row, y)`       | one line                              |
| `languageRows(languages)`            | list of lines, no drawing             |
| `workEntries(work)`                  | list of entries with lines            |
| `sectionHeight(spec, font)`          | height before drawing                 |

Rule: **pure construction** (lists, heights, text) is separate from **drawing**
(page operations). That makes most functions testable without a PDF.

---

## 5. Execution in phases

Every phase can be finished and verified independently.

| Phase | Work                                                                            | Verification                                                                                        |
| ----- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 0     | Split into modules, `Ctx` → `RenderContext`, no visual change                   | `sample.pdf` pixel-identical to before the split                                                    |
| 1     | Grey sidebar, band height 140 pt, round photo with ring, fallback without photo | Probe: sidebar grey at (x, 700), white in the right column, corner points of the photo circle white |
| 2     | Icons, timeline with badges and nodes, contact icons                            | Probe: line thickness at the timeline x, badge fill at every section y                              |
| 3     | Typography: tracking, name/title hierarchy, vertical rhythm                     | Visual screenshot next to the example                                                               |
| 4     | Content: website, address, references (after decision), languages               | `deno task test` + screenshot                                                                       |
| 5     | Multiple pages: `Column` with own cursor, sidebar and timeline on every page    | Test with a 3-page CV: no overlapping text, sidebar on every page                                   |
| 6     | Documentation and changelog                                                     | `README.md`, `docs/design.md`, `docs/data-model.md`                                                 |

---

## 6. Verification and quality gates

1. **Pixel probe (new, `scripts/pdf-probe.ts`).** `pdftoppm` delivers PPM (P6);
   that can be read without a dependency. The script renders `sample.pdf` at 150
   dpi and checks fixed points: band colour, sidebar grey, white in the right
   column, four corners of the photo circle white (proof that the clip works),
   timeline present. Exit code ≠ 0 on deviation, so usable in `deno task test`.
2. **Existing gates:** `deno fmt --check`, `deno lint`, `deno task check`,
   `deno task test`.
3. **Browser smoke test (CDP):** all 7 steps, `errors: []`, PDF preview in the
   iframe.
4. **Desktop selftest (`CV_SELFTEST=1`):** photo, preview, PDF, closing screen.
5. **Visual comparison:** screenshot of the rendered PDF next to
   `docs/voorbeeld-sjabloon-cv.jpg`, per phase.

---

## 7. Risks

| Risk                                                          | Mitigation                                                          |
| ------------------------------------------------------------- | ------------------------------------------------------------------- |
| Clip operators are low-level; wrong order gives an empty page | One `clipCircle` function with its own test; already proven working |
| `drawSvgPath` scales differently than expected (y axis)       | One `drawIcon` function with fixed viewBox and test on size         |
| Multiple pages + sidebar background gives messy transitions   | `Column` abstraction in phase 5; already test with a long CV now    |
| Adding references breaks the 7-step tests                     | Only add step after decision; update tests in the same commit       |
| Pixel probe is sensitive to poppler versions                  | Tolerance per channel (±10) and fixed dpi                           |

---

## 8. Review by four experts

**Design / visual.** The example owes its coherence to three things: the grey
sidebar, the round photo breaking through the band, and the timeline. Without
those three it remains a neat but ordinary PDF. All three are feasible; the
order in §5 puts them early, so the biggest gain comes first.

**Code.** 526 lines in one file with `Ctx` passed everywhere is exactly what the
guideline "pure logic separate from side effects" asks about. The split in §4
makes `contactRows`, `languageRows` and `workEntries` pure and testable; only
`draw*` functions touch the page. All types to `src/types/pdf.ts`, as the
project rule prescribes.

**Print / readability.** Contrasts: `#e4e4e4` with dark blue text reaches well
over 7:1. The name in the band is white on dark blue (> 12:1). The ring around
the photo prevents a dark photo disappearing into the band. Minimum text size in
the sidebar remains 8 pt; that is tight but equal to the example — not smaller.

**Testing.** The pixel probe is the most important addition: it proves visual
properties (round, grey, aligned) automatically, instead of "having a look".
Without that probe every next change to the template is a gamble.

---

## 9. Open decisions

1. **References** — add as an eighth step, or drop? The example has a REFERENCE
   block; the design document now deliberately says "no references". Adding
   means a new step, new mapping and new tests.
2. **Languages** — words (`English (Fluent)`) like the example, or keep the
   existing dots? Or both: dots and the level as a word next to them.
3. **Address** — add street + city, or keep only the place of residence?
4. **Website** — add a question to the contact step?
5. **Without photo** — ring with initials, or no circle in the band at all?
6. **Multiple pages** — _decided:_ the sidebar continues on every page and a
   follow-up page gets a thin band with only the name. See
   `drawPageChrome("slim")` in `src/pdf/header.ts`.

---

## 10. State of affairs and the measured numbers

The example has been re-measured at page level, with the shadow edge as the
outer side. The page spans 654 × 925 px in the source file; 1 px is therefore ≈
0.91 pt. All measurements below are derived from that and are constants in
`src/pdf/layout.ts`.

| Measurement         | Example                    | Now            | Constants                    |
| ------------------- | -------------------------- | -------------- | ---------------------------- |
| Grey sidebar        | 200 px = 30.6%             | 184 pt = 30.9% | `SIDEBAR_WIDTH`              |
| Text in the sidebar | 22 px from the edge = 3.4% | 20 pt = 3.4%   | `SIDEBAR_PADDING`            |
| Start right column  | 218 px = 33.3%             | 204 pt = 34.3% | `SIDEBAR_WIDTH + COLUMN_GAP` |
| Margin right        | 33 px = 5.0%               | 40 pt = 6.7%   | `RIGHT_MARGIN`               |
| Band height         | 155 px = 140 pt            | 118 pt         | `BAND_HEIGHT`                |
| Photo               | ⌀ 155 px = 140 pt          | ⌀ 84 pt        | `PHOTO_SIZE`                 |

Two things deviate deliberately:

1. **The name in the example is indented 29 pt** relative to the right column
   (259 px versus 218 px). On request it now sits exactly on the edge of the
   right column, so that name, title and content form one line. If you want the
   indentation of the example back, that is `HEADER_INDENT` in `layout.ts`.
2. **The band is still 118 pt** instead of 140 pt, and the photo is 84 pt
   instead of 140 pt. As a result the photo does not overlap the band edge as in
   the example. That is a separate visual step; the rest of the layout is not
   waiting for it.

The grey sidebar and the column width are done. `tests/layout_test.ts` guards
them: the sidebar must run from the page edge to the band, stay narrower than a
third of the page, and the name must sit on the edge of the right column.
