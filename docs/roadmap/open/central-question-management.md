# Central question management (example UWV)

> Enterprise context: separate future exploration, no framework/backend choice
> yet, not a release-1 blocker. Honest external communication:
> [public-site.md](../../public-site.md). Design exploration:
> [institutional-distribution.md](../../institutional-distribution.md).
> Sequenced after localisation so institutions submit a stable multilingual
> `QuestionSet` format.

The questions file lives locally per machine with manual JSON import/export. For
multi-branch organisations, one central source is needed (admin push or network
update) with version control and offline fallback to the last saved file. The
`qid` rules ([data model](../../data-model.md) §7) already cover ongoing drafts
on update. To be designed: where the source lives, how workstations
authenticate, how an update rolls out.

## Fork and self-host option

An institution such as the UWV can fork the repository (MIT licence) and manage
questions itself: replace or extend the question set, rebuild and self-host the
artefact. [institutional-distribution.md](../../institutional-distribution.md)
describes this as the fork/self-host tier.

Caveats:

- The institution owns upstream merges, HTTPS, integrity checks and
  redeployment; subscribing to upstream GitHub Releases gives update awareness
  but applies nothing automatically.
- Question files ship as public static content, so confidential question sets
  need a different hosting or access-control design.
- `qid` stability across upstream updates remains the institution's
  responsibility; the data model rules cover drafts, not upstream churn.
