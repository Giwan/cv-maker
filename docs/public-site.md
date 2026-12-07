# Public information site — design

> ✅ **Status: implemented locally.** The static information site exists under
> `site/` and builds into `dist/site`; the combined publication artifact is
> `dist/pages`. Real repository/release URLs, DNS/Pages publication, reviewer
> approval and the final public reporting channel remain owner-only.

Legend: 🎯 goal · ✅ decided · ❓ open decision · ⚠️ caveat/honest limit · 🚧
not built yet · 🔒 privacy · 📦 distribution · 🧪 verification · 🧩 architecture

## 🎯 Goal and core message

A separate static site explains plainly what CV Maker does, where data remains,
and what is built/tested. It earns trust through evidence, not sales.

> Intended message: answers, photos and PDF content are processed locally;
> nothing goes to a maker-operated server without conscious action. Source,
> releases and test evidence are checkable; unproven items stay open.

⚠️ Not a product claim until [privacy-and-storage.md](privacy-and-storage.md)
and [pwa-verification.md](pwa-verification.md) are implemented and green. Until
then, current desktop reality and planned browser/PWA are separate. Site copy is
Dutch; project documentation/code/commits move to English (UK); UI text stays
Dutch until i18n.

Surfaces: the public site covers explanation, evidence and downloads without
user data; the CV app is the browser/PWA or desktop wizard and works
independently; the future organisation portal is undesigned and not implied. App
and site have separate entry points/outputs. They may share one static artefact
(site `/`, app `/app/`), but a path is no storage boundary on a shared origin.
See [distribution.md](distribution.md).

## Audiences and pages

| Audience                                   | Needs                                                                        |
| ------------------------------------------ | ---------------------------------------------------------------------------- |
| End user                                   | plain data flow, storage choice, downloads, shared-device warning            |
| library/municipal/reintegration staff      | operating flow, runtimes, storage, PDF attachments, installation             |
| institutional/privacy/procurement reviewer | architecture/test links, data matrix, hosting logs, limits, release identity |
| developer/self-hoster                      | repo, licence, build, checksums, distribution design, known limits           |

Minimum page scope (implemented as the agreed seven-page scope):

| Page              | Content                                                                         |
| ----------------- | ------------------------------------------------------------------------------- |
| Home              | purpose, audience, browser/desktop actions, honest status                       |
| How it works      | wizard, real PDF preview, PDF reopening, runtime differences                    |
| Privacy and data  | storage modes, deletion, PDF attachments, shared computers, hosting logs/limits |
| Download          | files, versions, checksums, install instructions, platform warnings             |
| For organisations | low-threshold use, honest enterprise status, self-hosting                       |
| Evidence/source   | MIT licence, repository, architecture, contracts, verification, risks           |
| FAQ/contact       | common questions; one chosen public reporting channel, no backend form          |

## 🔒 Privacy evidence, not rhetoric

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

## Honest enterprise status

Say explicitly: no portal, central client database, synchronisation, accounts,
roles, SSO or audit dashboard exists. Central question management is future
requirements work; the local editor is not a central service. Organisations may
inspect/self-host but retain responsibility for policy, devices, workstation
management and legal review. Paid support/hosting is undecided and does not
change the MIT licence. Unsigned/unnotarised builds may trigger platform
warnings — a distribution limitation, not proof of unsafe content. A named
reviewer approves institutional copy before publication.

## Open-source credibility and downloads

Open source makes source, tags, release artefacts and build instructions
checkable; host, supply-chain and device risks remain. “Reproducible” requires
independent clean-rebuild evidence or documented deviation.

Each download link needs version, date, source tag/commit,
platform/architecture, SHA-256 checksum with verification instructions,
installation warning/test status, release notes and exact-source link. Fictional
pattern:

```text
https://github.com/example-organisation/simplecv/releases/download/v1.2.3/SHA256SUMS.txt
```

Repository owner/name and Pages setup are deferred owner tasks, not open design
questions. Only tested platforms receive links; others say “not yet tested” (❓
D0-46).

## ❓ Static build choice

| Option               | Use when                                 | Benefit                        | Cost                                       |
| -------------------- | ---------------------------------------- | ------------------------------ | ------------------------------------------ |
| Simple HTML/Markdown | few pages/little repeated layout         | small supply chain, easy audit | manual duplication as content grows        |
| Astro-static ❓      | multiple pages/shared layouts justify it | structured static output       | extra Node/dependency and build complexity |

Either choice means fully static local output: no server rendering/islands,
analytics/cookies/CDNs/remote fonts/widgets; correct base paths; separate
output; no wizard bundle on information pages. Choice remains ❓ D0-41.

## Content requirements and out of scope

- plain Dutch accessible HTML: logical headings, contrast, keyboard operation,
  useful alt text;
- neutral status labels only; recognisable app colours optional, but no wizard
  copy or component framework required;
- every screenshot/CV example visibly fictional (for example “Fictional example
  — Samira de Vries”); never real CVs, client stories, logs or identifiable data
  (❓ D0-45);
- reporting copy warns visitors not to post real CVs or personal data.

Out of scope: accounts, sync, cloud storage, payments; central records/portal;
CV collection through forms/e-mail/backend; analytics, advertising, trackers,
A/B tests or social embeds; real testimonials; unsupported compliance claims;
site-driven automatic updates; a second wizard; job advice, vacancy matching or
CV assessment; deployment itself.

## First-version acceptance

1. core pages work statically under the base path; links point to the release;
2. every claim has status/evidence; enterprise capabilities and limits are
   honest;
3. examples are unmistakably fictional; content and technical reviewers approve;
4. the distribution owner confirms links, worker scope and storage boundaries.

Open site decisions are tracked centrally in
[pwa-execution.md](pwa-execution.md).
