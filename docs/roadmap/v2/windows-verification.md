# Finish and test the Windows version

> **Deferred.** The PWA gives Windows users the same wizard in the browser, so a
> native Windows build is not currently required. Kept here in case a desktop
> build is needed later; removal is a candidate.

The cross-compile works (`deno task build:all`), but builds have not run on real
machines. Verify on Windows: save-location and app-data paths, PDF preview in
WebView2 (blob URL in an iframe; fallback `pdfjs-dist` on canvas), closing flow
and OS text scaling. Acceptance: an independent user creates a CV on Windows and
macOS using only the instructions.

Acceptance script (from the pilot):

1. Start the app on a clean computer (no dev tools).
2. Create a CV with a client role-player: text, radio, pick list, period with
   “heden”, photo.
3. Close → keep data → restart → “hervatten” → work still there.
4. Export the PDF and point out the file location.
5. Finish → draft gone; point out the app data folder (draft) and the chosen
   save location (PDF).
6. Evaluate: time per CV, first reaction of staff and role-player.

Desktop acceptance is manual. For macOS, **development (`deno task dev`) and the
production bundle (`dist/CV-Maker.app`) are assessed separately**. Run
`deno task verify` and `deno task desktop:check` first; use
`deno task desktop:doctor` while the app runs when in doubt about naming. Record
Deno/macOS version, dev or production, date and observation. A successful
metadata/startup check does not tick off these visual steps:

- [ ] Name in Cmd+Tab is `CV-Maker` (dev and production separately).
- [ ] Dock shows the correct name and intended icon (dev and production).
- [ ] Application menu shows the intended name and Quit works (dev and
      production).
- [ ] Save and quit, restart and resume work without a duplicate instance.

For Windows, taskbar/Alt+Tab, icon, window title and quitting are assessed
separately on real hardware. This list stays open until observations are
recorded.
