# Public information site

> ✅ Implemented locally under `site/`, built to `dist/site`; the combined
> artefact is `dist/pages`. Real repository/release URLs, DNS/Pages publication,
> reviewer approval and the reporting channel remain owner-only.

Legend: 🎯 goal · ✅ implemented/decided · ⚠️ caveat/honest limit · 🔒 privacy ·
📦 distribution · 🧪 verification · 🧩 architecture

## Goal and core message 🎯

A static site explains plainly what CV Maker does, where data remains and what
is built/tested. It earns trust through evidence, not sales.

> Answers, photos and PDF content are processed locally; nothing goes to a
> maker-operated server without conscious action. Source, releases and test
> evidence are checkable; unproven items stay open.

- ⚠️ Claims may only repeat evidence in
  [privacy-and-storage.md](privacy-and-storage.md) and
  [pwa-verification.md](pwa-verification.md).
- Site copy ships in Dutch and British English; docs/code/commits are English
  (UK). British English keeps the root URLs, Dutch lives under `/nl/`.
- Three surfaces: the public site (explanation, evidence, downloads), the CV app
  (browser/PWA or desktop wizard, independent), and a future undesigned
  organisation portal. App and site may share one artefact (site `/`, app
  `/app/`), but a path is no storage boundary on a shared origin - see
  [distribution.md](distribution.md).

## Audiences and pages 👥

| Audience                                   | Needs                                                                        |
| ------------------------------------------ | ---------------------------------------------------------------------------- |
| End user                                   | plain data flow, storage choice, downloads, shared-device warning            |
| library/municipal/reintegration staff      | operating flow, runtimes, storage, PDF attachments, installation             |
| institutional/privacy/procurement reviewer | architecture/test links, data matrix, hosting logs, limits, release identity |
| developer/self-hoster                      | repo, licence, build, checksums, distribution design, known limits           |

Seven implemented pages:

| Page              | Content                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------- |
| Home              | purpose, audience, browser/desktop actions, honest status                                 |
| How it works      | wizard, real PDF preview, PDF reopening, runtime differences                              |
| Privacy and data  | storage modes, deletion, PDF attachments, shared computers, hosting logs/limits           |
| Download          | files, versions, checksums, install instructions, platform warnings                       |
| For organisations | low-threshold use, honest enterprise status, self-hosting                                 |
| Evidence/source   | MIT licence, repository, architecture, contracts, verification, risks                     |
| FAQ/contact       | common questions; reporting-route placeholder until the owner chooses it, no backend form |

## Privacy evidence, not rhetoric 🔒

Every privacy sentence needs status plus evidence.

| Subject         | Honest position                                                                        | Evidence                                   |
| --------------- | -------------------------------------------------------------------------------------- | ------------------------------------------ |
| Network         | no intended CV submission to backend; GitHub visit/download metadata remains           | architecture + request-allowlist tests     |
| Temporary       | no persistent app writes of personal data; OS/browser/memory/downloads outside promise | privacy contract + storage inspection      |
| Remembered      | opt-in only; storage may vanish through quota/private mode/policy/settings             | IndexedDB/file-store tests                 |
| Deletion        | state removed app data; downloads/prints/backups outside control                       | wipe state machine + tests                 |
| PDF data        | exported PDFs embed draft data and possibly the photo for reopening                    | data model + PDF fixtures                  |
| Shared computer | profile/account is not private from other users/extensions                             | threat model + guidance                    |
| Hosting         | GitHub Pages uses HTTPS; visitor IPs may be logged for security                        | [distribution](distribution.md) + supplier |

Never claim “100% privacy-proof”, “GDPR-proof”, “zero data”, guaranteed
anonymity, unperformed audit/certification/penetration testing, immunity through
open source, completed browser downloads, or storage isolation by path/cache
prefix.

## Honest enterprise status ⚠️

Say explicitly: no portal, central client database, synchronisation, accounts,
roles, SSO or audit dashboard exists. Central question management is future
requirements work; the local editor is not a central service. Organisations may
inspect/self-host but retain responsibility for policy, devices, workstation
management and legal review. Paid support/hosting is undecided and does not
change the MIT licence. Unsigned/unnotarised builds may trigger platform
warnings - a distribution limitation, not proof of unsafe content. A named
reviewer approves institutional copy before publication.

## Open-source credibility and downloads 📦

Open source makes source, tags, release artefacts and build instructions
checkable; host, supply-chain and device risks remain. “Reproducible” requires
independent clean-rebuild evidence or documented deviation.

Each download link needs version, date, source tag/commit,
platform/architecture, SHA-256 checksum with verification instructions,
installation warning/test status, release notes and exact-source link:

```text
https://github.com/example-organisation/simplecv/releases/download/v1.2.3/SHA256SUMS.txt
```

Repository owner/name and Pages setup are deferred owner tasks. Only tested
platforms receive links; others say “not yet tested”.

## Static build ✅

Simple static HTML fragments plus one shared template, rendered by
`scripts/build-public-site.ts`. No site framework. Fully static output: no
server rendering/islands, analytics, cookies, CDNs, remote fonts or widgets.
Interpolated text and attribute values are HTML-escaped at the build boundary;
only source-controlled HTML fragments and explicit markup-bearing dictionary
tokens are inserted raw. Base paths are relative; the output is separate from
the wizard bundle and information pages contain no application JavaScript.
`deno task site:serve` builds, serves and rebuilds the site locally on port
8001, watching `site/` for changes; `deno task pages:serve` serves the combined
site-plus-app artefact on port 8002. Outbound evidence links are hyperlinks
only: they use `rel="noopener"` and never load third-party assets.

Page copy lives in one fragment set per locale under `site/pages/<locale>/`.
Shared chrome and icon symbols live in `template.html`; navigation labels,
metadata and footer copy live in `src/locales/site-*.ts`; routes live in
`src/constants/public-site.ts`. British English stays at the root as the default
entry; Dutch uses the `/nl/` subtree with Dutch slugs. Pages link to their
language alternates with `hreflang`, use the matching `lang` attribute, show a
visible language switch and open the app with the matching `?lang=` launch
parameter. Browser language is deliberately not used for automatic page
redirects: static hosting cannot negotiate content server-side and the
information pages contain no JavaScript. Files under `site/assets/` are copied
verbatim for illustrations; the current CV example image is Dutch-language and
is labelled as such in English copy.

## Editorial design ✅

The site implements the **Macaw & Sand** editorial system owned by this section.
The Preact application uses **ClearCV** from
[design.md](design.md#clearcv-application-system). The surfaces share the
`--space-*` scale in `site/design-tokens.css`; their colour, typography and
component tokens remain separate.

- **Type**: self-hosted **Plus Jakarta Sans** (display/headlines, 600/700) and
  **Inter** (everything else, 400/500/600) as woff2 under `site/fonts/` with the
  OFL licence; `font-display: swap`, latin subset, zero external requests.
  Newsreader is reserved for the printed CV sheet, not the site.
- **Palette**: warm archival sand: desk `#EFECE6`, ink `#181715`, secondary
  `#5A5853`; **Macaw Cobalt** `#144B94` (hover `#0F3A75`) for primary actions,
  active navigation and structural top rules; **Macaw Gold** `#FFD23F` for the
  hero status pill and selective accent rules (one audience column, the reopen
  card on Hoe het werkt) and caution badges/panels. Never cobalt or gold on body
  copy. Dark mode follows `prefers-color-scheme` with warm dark surfaces
  (`#1A1815` desk, `#242220` panel), lighter cobalt `#8BB4F0` and unchanged gold
  `#FFD23F`. The printed CV example stays opaque white in both themes. Contrast
  measurements and regression tests live in
  `tests/public-site-dark-theme_test.ts`.
- **Trace paper, zero shadows**: navigation, the home step panel, footer and
  quiet secondary controls use translucent white (`50-60%`) with soft ink
  hairlines. The printed CV example remains crisp opaque white. No drop shadows
  or gradient decoration.
- **Magazine structure**: audience and content sections use columns divided by
  top hairlines rather than boxed card grids; status and section labels are
  small uppercase tracked labels.
- **Home spread**: asymmetric hero `1fr / 360px` (collapses below 1024 px) with
  the editorial copy and step panel on the left and the enlarged CV example on
  the right; the exploded isometric PDF illustration (`site/assets/`) floats
  directly on the sand without a card wrapper or explanatory heading. Hoe het
  werkt reuses the asymmetric idea: numbered steps in a trace-paper panel beside
  a reopen-existing-CV card and privacy note, with the environment comparison in
  a matching panel below. Inner pages share a reusable trace-paper component
  vocabulary: `.panel` chrome with cobalt/gold top rules, `.trace-card` grids,
  `.split-rows` Q&A/FAQ rows, `.icon-list` check/remove/warning lists,
  `.badge`/`.status-tag` labels, `.table-panel` claims tables and `.detail`
  disclosures, all composed under a narrow `page-hero`.
- **Example preview**: the home hero places the fictional Aletta Jacobs CV
  (`site/assets/voorbeeld-aletta-jacobs-cv-nl.jpeg`) in a crisp opaque paper
  frame up to 340 px wide. It opens in a no-JavaScript `:target` lightbox with a
  close control and backdrop link; the example is labelled fictional. The
  example is right-aligned on desktop and centres below the editorial column
  when the hero collapses.
- **Tokens**: shared colour, typography, spacing, icon, measure, motion, radius
  and border values are `:root` custom properties; component rules consume those
  tokens. Font sizes use scalable `rem` roles and media queries use `em`; local
  optical corrections may remain component values. The colour invariant is
  defined in [conventions.md](conventions.md).
- **Shape/motion**: pill CTAs, sharp paper edges, quiet 120 ms transitions,
  `prefers-reduced-motion` honoured by disabling only spatial transitions;
  headings sentence case, eyebrows uppercase tracked Inter.
- **CTA states**: `.button` variants define surface and label tokens; one shared
  hover/focus/press rule consumes them. Panel prose links use `a:not(.button)`,
  so contextual link colours cannot overrule a button label.
- **Icons**: SVG symbols are defined once in `template.html` and reused through
  `<use>`; page fragments never inline drawings. Icon paths derive from Material
  Symbols (Apache-2.0); fonts and the illustration are OFL/original.

## Content requirements and out of scope 📋

- Plain Dutch or British English accessible HTML: logical headings, contrast,
  keyboard operation, useful alt text and a correct `lang` attribute per page.
- Public-site HTML marks `CV` with `<abbr title="curriculum vitae">CV</abbr>`;
  metadata that cannot carry elements uses the full term.
- Sentences stay short and scannable; detail lives on the linked pages, not the
  first screen.
- Neutral status labels only; recognisable app colours optional, but no wizard
  copy or component framework required.
- Every screenshot/CV example visibly fictional (e.g. “Fictional example: Samira
  de Vries”); never real CVs, client stories, logs or identifiable data.
- Reporting copy warns visitors not to post real CVs or personal data.

Out of scope: accounts, sync, cloud storage, payments; central records/portal;
CV collection through forms/e-mail/backend; analytics, advertising, trackers,
A/B tests or social embeds; real testimonials; unsupported compliance claims;
site-driven automatic updates; a second wizard; job advice, vacancy matching or
CV assessment; deployment itself.

## First-version acceptance ✅

1. Core pages work statically under the base path; links point to the release.
2. Every claim has status/evidence; enterprise capabilities and limits are
   honest.
3. Examples are unmistakably fictional; content and technical reviewers approve.
4. The distribution owner confirms links, worker scope and storage boundaries.

Publication evidence and blockers are tracked in
[pwa-verification.md](pwa-verification.md) and
[distribution.md](distribution.md).
