# E-mail with PDF before erasing

> **Deferred.** The privacy-first direction deliberately chooses no backend and
> no sending of CV answers, photos or PDF content to a server. Original
> consideration kept as context.

The app erases the draft on finishing - deliberately, for privacy - so the
exported PDF is all that remains, sitting on the branch office computer. The
client should be able to take the CV along: on finishing, e-mail the PDF as an
attachment before erasing.

To be designed:

- **Sending method.** `mailto:` cannot carry attachments; options are SMTP
  (organisation server, credentials in management) or manual save + send. SMTP
  touches network access and the security model.
- **From address.** Branch-office address or on behalf of the employee?
- **Privacy.** The client e-mail address is already a wizard field; after
  sending, everything is erased as now. The sent mail falls outside the app.
  That must be explicit.
- **Order:** mail and confirm success first, only then erase. A failed send must
  not erase the draft.
