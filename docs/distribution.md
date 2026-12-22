# Distribution - GitHub Pages and Releases

> ✅ Repository implementation complete. Real GitHub Actions runs, Pages/DNS,
> public Releases, real-device evidence and signing remain owner-only steps.

Legend: 🎯 goal · ✅ implemented/decided · ⚠️ caveat/honest limit · 🔒 privacy ·
📦 distribution · 🧪 verification · 🧩 architecture

Repository implementation does not authorise pushing publicly, enabling Pages,
publishing Releases, configuring DNS, adding signing credentials or changing
account settings. Those need separate owner permission.

## Goals 🎯

- Static web app/PWA plus public site, built by GitHub Actions for GitHub Pages.
- Desktop apps as downloadable macOS/Windows artefacts on GitHub Releases.
- No production server, database or CV backend.
- No CV content in URLs, analytics, logs or release infrastructure.
- Traceable provenance; honest limits; no forced updates; simple self-hosting.

⚠️ “Checkable” means source, tag/commit, workflow, artefact names and checksums
can be compared; it does not prove identical hosting or remove
supply-chain/device risk.

## Architecture 🧩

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

- No production `Deno.serve`, `/api` endpoint or fallback.
- No Vite preview, Deno Deploy, Fresh SSR or proxy in the first production form.
- Only files present in the artefact are served.
- Node/Deno are build tooling, never visitor runtime requirements.
- Deno remains used for development, verification, orchestration and the desktop
  runtime.

## Origins and base path 📦

| Form                   | Example                               | Consequence                              |
| ---------------------- | ------------------------------------- | ---------------------------------------- |
| Project sub-path       | `https://example.github.io/cv-maker/` | all internal URLs need the sub-path      |
| User/organisation root | `https://example.github.io/`          | may conflict with other account needs    |
| Custom domain ✅       | `https://cv.example/`                 | stable host; DNS/certificate owned by us |

- ✅ A dedicated custom domain is the decided target origin before stable public
  storage. Repository owner/name, DNS and Pages setup are deferred owner tasks.
- Storage follows scheme + host + port, not path: prefixes are no security
  boundary. Uncontrolled projects must not share the release origin; a
  same-origin site stays free of third-party scripts.
- Do not change the domain lightly after release: IndexedDB, localStorage,
  service workers and installation identity do not migrate.
- Base path is one explicit build input feeding Vite `base`, manifest
  `id`/`start_url`/`scope`/icons, worker registration/scope and site links. Do
  not copy root-absolute development URLs blindly; test each in-scope
  sub-path/root/custom-domain form.

## Service worker, cache, update, rollback 🔄

| Area        | Rule                                                                                      |
| ----------- | ----------------------------------------------------------------------------------------- |
| Cache       | only versioned app HTML/modules, CSS, fonts, icons and manifest                           |
| Never cache | PDFs, blob URLs, photos, answers or generic responses                                     |
| Scope       | app-specific names; in a combined site limit the worker to the app path                   |
| Storage     | IndexedDB is not Cache Storage; never back it up through the worker                       |
| Update      | no silent takeover; notify and let the user choose reload timing                          |
| Rollback    | redeploy a retained artefact/commit with a fresh cache version; never delete user storage |

Real Pages cache behaviour must be tested on real hosting; arbitrary cache
headers are not assumed.

## Pages header and rewrite limits ⚠️

GitHub Pages has no general custom response headers or server rewrites. Do not
assume SPA history fallback, server handling of non-existent deep paths, or
header-only protections (`frame-ancestors`, `Permissions-Policy`, strict
`Cross-Origin-*`). Keep wizard navigation internal or use deliberate hash
routing; direct links must target real static files.

Static HTML can carry a meta CSP and `referrer: no-referrer` as partial
mitigation. The information site already does; the app shell does not yet,
because modules, blob/iframe preview, workers and downloads must be validated
together on the real browser matrix. Meta CSP is weaker than response headers:
risk reduction, not complete protection.

🔒 HTTPS must be enabled in Pages settings. GitHub may log visitor IPs for
security - separate from the intended absence of CV submission, but state it
honestly. Release downloads also create ordinary GitHub metadata (IP, time, user
agent, counts); the app's core flow needs no GitHub API or account.

## PDF export save behaviour ✅

| Runtime        | Behaviour                                                                                                                  |
| -------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Desktop        | native dialog via bindings defaults to OS Downloads; claim a path only after a successful write                            |
| Chromium       | Chromium-only progressive `showSaveFilePicker` with `startIn: "downloads"`; report written/cancelled/write-failed honestly |
| Safari/Firefox | normal blob download governed by browser settings; only started/start-failed is known                                      |

`written` means the runtime completed the write; cancellation is neutral. For
blob downloads, `started` is not proof of arrival on disk. Finish/wipe always
needs explicit user confirmation. Verify dialog behaviour manually where
automation cannot observe it, plus picker/fallback behaviour per browser.

## GitHub Actions ✅

Workflows exist for validation and release assembly; they have not yet run in
GitHub Actions, so they prove neither deployment nor Windows behaviour. Actions
are pinned by commit SHA with minimum job permissions.

| Workflow      | Shape                                                                                                                     | Permissions                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `pages.yml`   | validate on main/manual/PR → pinned toolchain → verify/build → Pages-artifact scan → deploy                               | `contents: read`; deploy `pages: write` + `id-token: write` |
| `release.yml` | explicit tag/manual → macOS/Windows matrix → package → checksums/metadata → release candidate → approval → GitHub Release | build `contents: read`; publish `contents: write`           |

Public PR code never deploys production. Secrets are job-scoped and unavailable
to untrusted fork/PR workflows.

## Desktop packaging 📦

- Artefact names are unambiguous: `CV-Maker-v1.2.3-macOS-arm64.zip`, optional
  `.dmg`, `CV-Maker-v1.2.3-Windows-x64.zip`, `SHA256SUMS.txt`,
  `release-metadata.json`. Publish only formats genuinely built and tested.
- Targets: `aarch64-apple-darwin`, `x86_64-pc-windows-msvc`; Linux is not
  silently added.
- Manual per-target build, after `deno task build:web`:
  `deno desktop --target aarch64-apple-darwin --allow-read --allow-write --allow-env --allow-run=osascript,powershell.exe --include dist/web main.ts`
  (same shape for `x86_64-pc-windows-msvc`). The scoped `--allow-run` is
  required for the native save dialog; the tasks in `deno.json` carry all
  permissions already.
- `deno task release:package` packages the host platform after
  `deno task build`; `deno task release:assemble` combines platform artefacts,
  writes metadata and recalculates SHA-256 checksums.
- Windows packaging accepts `dist/CV-Maker/` or a single `dist/CV-Maker.exe`.
  macOS path is locally exercised; Windows awaits real runner/hardware evidence.

| Platform | Minimum acceptance                                                                                                                                                   |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| macOS    | verify/desktop checks; clean package; manually assess identity, window/quit, offline start, storage, save dialog, PDF export/import; document zip/dmg and Gatekeeper |
| Windows  | real machine: WebView2, identity/title, save dialog/export location, app data, preview, quit, scaling; decide zip/installer; document SmartScreen                    |

❓ Signing/notarisation is deferred to the final release phase. Certificates and
secrets never enter the repository.

## Checksums, release identity, self-hosting 🔐

- Every desktop release needs `SHA256SUMS.txt`, exact tag/commit, version, date,
  platform labels, verification instructions, release notes, limitations and
  reciprocal site/release/source links.
- A checksum proves only correspondence with the published checksum file.
  “Reproducible” requires independent clean-rebuild evidence.
- Self-hosting: download/build the static artefact, serve it over HTTPS at the
  chosen root/sub-folder with the matching base path, scope the worker
  correctly, expect no `/api`. It shifts HTTPS, update and integrity
  responsibility to the hoster and does not prove equivalence to the official
  release.

## Pre-publication verification 🧪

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
explicit approval. Rollback or artefact deletion needs explicit consideration
once users may depend on a version.

## References 📖

- [pwa-verification.md](pwa-verification.md) - open external evidence
- [roadmap-planning.md](roadmap-planning.md) - release-phase summary
- [pwa-architecture.md](pwa-architecture.md) - worker and caching design
- [architecture.md](architecture.md) - desktop runtime and bindings
