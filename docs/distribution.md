# Distribution — GitHub Pages and Releases

> ✅ **Status: repository implementation complete.** The combined static Pages
> artefact, scriptless information site, service-worker app, checksum file,
> desktop packaging scripts and least-privilege workflows are built and locally
> validated. Real GitHub Actions runs, Pages/DNS, public Releases, real-device
> evidence and signing/publication remain owner-only or external steps.

Legend: 🎯 goal · ✅ implemented/decided · ⚠️ caveat/honest limit · 🔒 privacy ·
📦 distribution · 🧪 verification · 🧩 architecture

Repository implementation does not authorise pushing publicly, enabling Pages,
publishing Releases, configuring DNS, adding signing credentials or changing
account settings. Those need separate owner permission.

## 🎯 Goals and current baseline

| Delivery                  | Intended form                                               |
| ------------------------- | ----------------------------------------------------------- |
| Web app/PWA + public site | fully static files built by GitHub Actions for GitHub Pages |
| Desktop apps              | downloadable macOS/Windows artefacts on GitHub Releases     |

Goals: no production server, database or CV backend; no CV content in URLs,
analytics, logs or release infrastructure; traceable and, only when proven,
reproducible provenance; no forced update; simple self-hosting; honest limits.

⚠️ “Checkable” means source, tag/commit, workflow, artefact names and checksums
can be compared; it does not prove identical hosting or remove
supply-chain/device risk.

Existing desktop facts: build tasks compile current/all targets with the
embedded `dist/web` bundle and scoped read/write/env permissions plus the two
native save-dialog executables; name/identifier are
`CV-Maker`/`com.simplecv.cv-maker`; output is `./dist/CV-Maker`; icons are
checked in. `.dmg` needs macOS `hdiutil`; unsigned downloads may trigger
Gatekeeper; real-machine acceptance remains open.

## 🧩 Static production architecture

```mermaid
flowchart LR
  R[Repository] --> A[GitHub Actions]
  A --> S[dist/site]
  A --> W[dist/web]
  S --> P[dist/pages]
  W --> P
  P --> GP[GitHub Pages]
  P --> C[SHA256SUMS.txt]
  A --> D[Desktop packages] --> GR[GitHub Releases]
```

Fixed boundaries:

- no production `Deno.serve`, `/api` endpoint or API fallback;
- no Vite preview, Deno Deploy, Fresh SSR or proxy in the first production form;
- only files present in the artefact are served;
- Node/Deno may be build tooling, never visitor runtime requirements;
- Deno remains used for development, verification, orchestration and desktop
  runtime.

## 📦 Pages form, base paths and origins

| Form                   | Fictional example                     | Consequence                                     |
| ---------------------- | ------------------------------------- | ----------------------------------------------- |
| Project sub-path       | `https://example.github.io/simplecv/` | all internal URLs need the sub-path             |
| User/organisation root | `https://example.github.io/`          | may conflict with other account needs           |
| Custom domain ✅       | `https://cv.example/`                 | stable host; DNS/certificate ownership required |

A dedicated custom domain is the ✅ decided target origin before stable public
storage. Repository owner/name, DNS and Pages setup are deferred owner tasks.
Storage follows scheme + host + port, not path: prefixes and namespaces are no
security boundary. Uncontrolled projects must not share the release origin; a
same-origin public site also remains free of third-party scripts. Do not change
the domain lightly after release: IndexedDB, localStorage, service workers and
installation identity do not migrate.

Base path is one explicit build input feeding Vite `base`, manifest
`id`/`start_url`/`scope`/icons, worker registration/scope and site links. Do not
copy root-absolute development URLs blindly. Test each in-scope
sub-path/root/custom-domain form.

## Service worker, cache, update and rollback

| Area        | Rule                                                                                                                  |
| ----------- | --------------------------------------------------------------------------------------------------------------------- |
| Cache       | only versioned app HTML/modules, CSS, fonts, icons and manifest                                                       |
| Never cache | PDFs, blob URLs, photos, answers or generic responses                                                                 |
| Scope       | app-specific names; in a combined site limit the worker to the app path                                               |
| Storage     | IndexedDB is not Cache Storage; never back it up through the worker                                                   |
| Update      | no silent takeover; notify and let the user choose reload timing; document any critical exception                     |
| Tests       | old/new tabs, offline restart, failed update and version reporting                                                    |
| Rollback    | redeploy a retained artefact/commit with a fresh cache version; document matching versions; never delete user storage |

Real Pages cache behaviour must be tested on real hosting; arbitrary cache
headers are not assumed.

## ⚠️ Pages header and rewrite limits

GitHub Pages has no general custom response headers or server rewrites.
Therefore do not assume SPA history fallback, server handling of non-existent
deep paths, or header-only protections such as `frame-ancestors`,
`Permissions-Policy` or strict `Cross-Origin-*`. Keep wizard navigation internal
or use deliberate hash routing; direct links must target real static files.

Static HTML may mitigate part of the risk:

```html
<meta http-equiv="Content-Security-Policy" content="…">
<meta name="referrer" content="no-referrer">
```

The information site already carries a restrictive meta CSP and
`referrer: no-referrer`. The application shell does not yet carry an equivalent
meta CSP because modules, blob/iframe preview, workers and downloads must be
validated together on the real browser matrix. Meta CSP is weaker than response
headers and must be described as risk reduction, not complete protection.

🔒 HTTPS must be enforced in the Pages settings. GitHub may log visitor IP
addresses for security; this is separate from the intended absence of CV
submission but must be stated honestly. Release downloads can also create
ordinary GitHub metadata (IP, time, user agent, counts); the app's core flow
needs no GitHub API or account.

## PDF export save behaviour ✅

| Runtime        | Implemented behaviour                                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Desktop        | native dialog via bindings defaults to OS Downloads; claim a path only after a successful write                            |
| Chromium       | Chromium-only progressive `showSaveFilePicker` with `startIn: "downloads"`; report written/cancelled/write-failed honestly |
| Safari/Firefox | normal blob download governed by browser settings; only started/start-failed is known                                      |

For picker/native paths, `written` means the app/runtime completed the write;
cancellation is neutral. For blob downloads, `started` is not proof of arrival
on disk. Finish/wipe always needs explicit user confirmation. Verify real dialog
behaviour manually where automation cannot observe it, plus picker/fallback
behaviour per browser.

## GitHub Actions design ✅

Repository workflows now exist for validation and release assembly. They do not
prove deployment or Windows behaviour because they have not yet run in GitHub
Actions. Actions are pinned by commit SHA, with minimum job permissions.

| Workflow      | Existing shape                                                                                                                                                      | Indicative permissions                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `pages.yml`   | main/manual/PR validation → pinned toolchain → verify/build → exact Pages-artifact scan → upload → `github-pages` environment deploy                                | validation `contents: read`; deploy `pages: write` + `id-token: write` |
| `release.yml` | explicit tag/manual trigger → macOS/Windows matrix → package → checksums/metadata → release candidate → `release-publication` environment approval → GitHub Release | build/assemble `contents: read`; publish `contents: write`             |

Expected Pages actions: `actions/checkout`, `actions/configure-pages`,
`actions/upload-pages-artifact`, `actions/deploy-pages`. Public PR code never
deploys production. Secrets are job-scoped and unavailable to untrusted fork/PR
workflows.

## Desktop packaging

Use unambiguous names, for example `CV-Maker-v1.2.3-macOS-arm64.zip`, optional
`.dmg`, `CV-Maker-v1.2.3-Windows-x64.zip`, `SHA256SUMS.txt` and
`release-metadata.json`. Publish only formats genuinely built and tested.
Current targets include `aarch64-apple-darwin` and `x86_64-pc-windows-msvc`;
Linux is not silently added. `deno task release:package` packages the app for
the host platform after `deno task build`; `deno task release:assemble` combines
downloaded platform artefacts, writes aggregate metadata and recalculates
SHA-256 checksums. Windows packaging accepts either the `dist/CV-Maker/`
directory shape or a single `dist/CV-Maker.exe`. The macOS path is locally
exercised; the Windows path awaits real runner/hardware evidence.

| Platform | Minimum acceptance                                                                                                                                                                                        |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| macOS    | intended assets; `verify`/desktop checks; clean package. Manually assess identity, window/quit, offline start, storage choice, native save dialog and PDF export/import; document zip/dmg and Gatekeeper. |
| Windows  | real machine: WebView2, identity/title, save dialog/export location, app data, preview, quit and scaling; decide zip/installer; document SmartScreen.                                                     |

❓ Signing/notarisation is deferred to the final release phase: identity,
certificate/cost, secret management, unsigned fallback and acceptability remain
open then. Certificates/secrets never enter the repository.

## Checksums, release identity and self-hosting

Every desktop release — and static artefact where useful — needs
`SHA256SUMS.txt`, exact tag/commit, version, date, platform labels, verification
instructions, release notes, limitations and reciprocal site/release/source
links. A checksum proves only correspondence with the published checksum file.
“Reproducible” requires independent clean-rebuild evidence or documented
deviation.

Self-hosting means: download/build the static artefact, place all files at the
chosen root/sub-folder, serve HTTPS, use the matching base path or rebuild,
scope the worker correctly, expect no `/api`, and verify headers/cache/content
types. It shifts HTTPS, update and integrity responsibility to the hoster and
does not prove equivalence to the official release. Organisations redistributing
desktop files remain responsible for checksums, managed deployment, licence and
platform terms.

## 🧪 Pre-publication verification

Record evidence that:

- the artefact works under each in-scope sub-path/root/custom-domain form;
- asset links, manifest fields and worker paths match the base path;
- `/api` is absent and the core flow works offline after first load;
- only intended app files are cached;
- update, old-tab, rollback and restart proofs ran on real Pages hosting;
- received headers and meta-CSP/referrer behaviour were inspected;
- temporary/remembered browser storage was inspected;
- desktop save dialog and browser picker/fallback export were checked;
- clean desktop packages ran on real macOS/Windows machines;
- checksums, notes, commit and public links identify the same version.

Unperformed checks remain open, never ticked as success. Production deployment
requires protected environments, minimum workflow rights, job-scoped secrets and
explicit approval; repository/Pages/DNS/environment/signing changes are outside
ordinary code review. Rollback or artefact deletion also needs explicit
consideration once users may depend on a version.

Open external evidence is tracked in [pwa-verification.md](pwa-verification.md)
and summarised in [roadmap.md](roadmap.md).
