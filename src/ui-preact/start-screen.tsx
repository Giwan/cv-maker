import {
  ARROW_BACK_ICON_PATH,
  ARROW_FORWARD_ICON_PATH,
  FOLDER_OPEN_ICON_PATH,
  LOCK_ICON_PATH,
  NOTE_ADD_ICON_PATH,
  UPLOAD_FILE_ICON_PATH,
} from "../constants/icons.ts";
import { ARIA_ROLE } from "../constants/ui.ts";
import { publicSitePrivacyHrefFromApp } from "../public-site.ts";
import { withValue } from "./dom-events.ts";
import { useStrings, useUiLocale } from "./locale-context.ts";
import { hasContent, isPresent } from "../guards.ts";
import type { Locale } from "../types/locale.ts";
import type {
  DiscardDraftDialogProps,
  LauncherChoiceProps,
  LauncherChoicesProps,
  LegacyResumeCardProps,
  NewCvChoiceProps,
  NewCvConfirmDialogProps,
  OpenPdfChoiceProps,
  PrivacyLinkProps,
  PrivacyNoteProps,
  ReadOnlyLauncherProps,
  ResumeSectionProps,
  SiteBackLinkProps,
  StartErrorNoticeProps,
  StartHeaderProps,
  StartMetaProps,
  StartScreenProps,
  StepCountHintProps,
  StoredDraftActionsProps,
  StoredDraftCardProps,
  WipeConfirmDialogProps,
} from "../types/ui/start.ts";
import type { PrimitiveChildrenProps } from "../types/ui/primitives.ts";
import { BrowseOnlyNotice } from "./browse-only-notice.tsx";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { CvText } from "./cv-text.tsx";
import { PdfOpenButton } from "./pdf-open-button.tsx";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import { useDocumentTitle } from "./use-document-title.ts";
import { useStartScreenActions } from "./use-start-screen-actions.ts";
import { CardHelp } from "./primitives/card-help.tsx";
import { FieldError } from "./primitives/field-error.tsx";
import { Icon } from "./primitives/icon.tsx";
import { Actions } from "./primitives/actions.tsx";
import { ScreenSubtitle } from "./primitives/screen.tsx";
import { ScreenTitle } from "./primitives/screen-title.tsx";
import { Card, CardHead, CardTitle } from "./primitives/card.tsx";

function SiteBackLink({ siteHref }: SiteBackLinkProps) {
  const strings = useStrings();
  if (!isPresent(siteHref)) return null;
  return (
    <>
      <a class="start-back" href={siteHref}>
        <Icon path={ARROW_BACK_ICON_PATH} size={16} />
        {strings.common.siteLink}
      </a>
      <span class="start-meta__sep" aria-hidden="true">/</span>
    </>
  );
}

function StartMeta({ siteHref, webRuntime }: StartMetaProps) {
  const strings = useStrings();
  return (
    <div class="start-meta">
      <SiteBackLink siteHref={siteHref} />
      <span class="start-badge">{strings.start.badgeLabel(webRuntime)}</span>
    </div>
  );
}

function StartHeader({ siteHref, webRuntime }: StartHeaderProps) {
  const strings = useStrings();
  useDocumentTitle(strings.start.heading);
  return (
    <header class="start-hero">
      <ScreenTitle>{strings.start.heading}</ScreenTitle>
      <ScreenSubtitle>
        <CvText text={strings.start.subtitle} />
      </ScreenSubtitle>
      <StartMeta siteHref={siteHref} webRuntime={webRuntime} />
    </header>
  );
}

function ChoiceHint({ children }: PrimitiveChildrenProps) {
  if (!isPresent(children)) return null;
  return <span class="start-choice__hint">{children}</span>;
}

function LauncherChoice(
  { iconPath, title, body, action, hint }: LauncherChoiceProps,
) {
  return (
    <li class="start-choice">
      <div class="start-choice__summary">
        <Icon path={iconPath} size={24} />
        <div class="start-choice__text">
          <h2 class="start-choice__title">
            <CvText text={title} />
          </h2>
          <p class="start-choice__body">
            <CvText text={body} />
          </p>
        </div>
      </div>
      <div class="start-choice__actions">
        {action}
        <ChoiceHint>{hint}</ChoiceHint>
      </div>
    </li>
  );
}

function StepCountHint({ stepCount }: StepCountHintProps) {
  const strings = useStrings();
  if (!isPresent(stepCount)) return null;
  return <>{strings.start.stepsHint(stepCount)}</>;
}

function NewCvChoice({ stepCount, onActivate }: NewCvChoiceProps) {
  const strings = useStrings();
  return (
    <LauncherChoice
      iconPath={NOTE_ADD_ICON_PATH}
      title={strings.start.newCardTitle}
      body={strings.start.newCardBody}
      action={
        <FilledButton label={strings.start.newCardTitle} onClick={onActivate}>
          <span>
            <CvText text={strings.start.newCardTitle} />
          </span>
          <Icon path={ARROW_FORWARD_ICON_PATH} size={16} />
        </FilledButton>
      }
      hint={<StepCountHint stepCount={stepCount} />}
    />
  );
}

function OpenPdfChoice({ onOpenPdf }: OpenPdfChoiceProps) {
  const strings = useStrings();
  return (
    <LauncherChoice
      iconPath={UPLOAD_FILE_ICON_PATH}
      title={strings.start.openCardTitle}
      body={strings.start.openCardBody}
      action={
        <PdfOpenButton
          label={strings.start.pdfPickerLabel}
          variant="outlined"
          iconPath={FOLDER_OPEN_ICON_PATH}
          onOpenPdf={onOpenPdf}
        />
      }
      hint={strings.start.openCardHint}
    />
  );
}

function ReadOnlyLauncher({ onTakeOver }: ReadOnlyLauncherProps) {
  const strings = useStrings();
  return (
    <article class="start-card">
      {isPresent(onTakeOver)
        ? <BrowseOnlyNotice onTakeOver={onTakeOver} />
        : <CardHelp>{strings.tabs.browseNotice}</CardHelp>}
    </article>
  );
}

function LauncherChoices(
  { readOnly, stepCount, onNew, onOpenPdf, onTakeOver }: LauncherChoicesProps,
) {
  const strings = useStrings();
  if (readOnly) return <ReadOnlyLauncher onTakeOver={onTakeOver} />;
  return (
    <ul
      class="start-choices"
      aria-label={strings.start.launcherLabel}
      role={ARIA_ROLE.list}
    >
      <NewCvChoice stepCount={stepCount} onActivate={onNew} />
      <OpenPdfChoice onOpenPdf={onOpenPdf} />
    </ul>
  );
}

function privacyHrefWhenSiteIsLinked(
  siteIsLinked: boolean,
  locale: Locale,
): string | undefined {
  return siteIsLinked ? publicSitePrivacyHrefFromApp(locale) : undefined;
}

function PrivacyLink({ href }: PrivacyLinkProps) {
  const strings = useStrings();
  if (!isPresent(href)) return null;
  return (
    <>
      {strings.start.privacyLinkPrefix}
      <a class="start-privacy__link" href={href}>
        {strings.start.readMoreLabel}
      </a>
      {strings.start.privacyLinkSuffix}
    </>
  );
}

function PrivacyNote({ siteHref }: PrivacyNoteProps) {
  const strings = useStrings();
  const { locale } = useUiLocale();
  const privacyHref = privacyHrefWhenSiteIsLinked(isPresent(siteHref), locale);
  return (
    <p class="start-privacy">
      <Icon path={LOCK_ICON_PATH} size={20} />
      <span>
        {strings.start.saveChoiceBody}
        <PrivacyLink href={privacyHref} />
      </span>
    </p>
  );
}

function resumeLegacy(
  onResume: LegacyResumeCardProps["onResume"],
): () => void {
  return () => onResume();
}

function resumeDraft(
  draftId: string,
  onResume: StoredDraftActionsProps["onResume"],
): () => void {
  return () => onResume(draftId);
}

function LegacyResumeCard(
  { storedConcept, onResume, onWipe }: LegacyResumeCardProps,
) {
  const strings = useStrings();
  if (!isPresent(storedConcept)) return null;
  return (
    <Card>
      <CardHead>
        <div>
          <CardTitle>{strings.start.resumeTitle}</CardTitle>
          <CardHelp>
            {strings.start.storedSummaryText(storedConcept.meta?.updatedAt)}
          </CardHelp>
        </div>
      </CardHead>
      <Actions>
        <FilledButton
          label={strings.start.resumeLabel}
          onClick={resumeLegacy(onResume)}
        />
        <TextButton label={strings.start.wipeLabel} onClick={onWipe} />
      </Actions>
    </Card>
  );
}

function StoredDraftActions(
  { readOnly, draftId, position, onResume, onDiscard }: StoredDraftActionsProps,
) {
  const strings = useStrings();
  if (readOnly) return null;
  return (
    <Actions>
      <FilledButton
        label={strings.start.resumeLabel}
        ariaLabel={strings.start.resumeDraftAriaLabel(position)}
        onClick={resumeDraft(draftId, onResume)}
      />
      <TextButton
        label={strings.start.deleteDraftLabel}
        ariaLabel={strings.start.deleteDraftAriaLabel(position)}
        onClick={withValue(draftId, onDiscard)}
      />
    </Actions>
  );
}

function StoredDraftCard(
  { draft, position, readOnly, onResume, onDiscard }: StoredDraftCardProps,
) {
  const strings = useStrings();
  return (
    <Card>
      <CardHead>
        <div>
          <CardTitle>{strings.start.storedDraftTitle(position)}</CardTitle>
          <CardHelp>
            {strings.start.storedDraftSummaryText(draft.updatedAt)}
          </CardHelp>
        </div>
      </CardHead>
      <StoredDraftActions
        readOnly={readOnly}
        draftId={draft.draftId}
        position={position}
        onResume={onResume}
        onDiscard={onDiscard}
      />
    </Card>
  );
}

function hasResumeContent(
  storedDrafts: ResumeSectionProps["storedDrafts"],
  storedConcept: ResumeSectionProps["storedConcept"],
): boolean {
  return hasContent(storedDrafts) || isPresent(storedConcept);
}

function ResumeSection(
  {
    storedConcept,
    storedDrafts,
    readOnly,
    onResume,
    onRequestDiscard,
    onRequestWipe,
  }: ResumeSectionProps,
) {
  if (!hasResumeContent(storedDrafts, storedConcept)) return null;
  return (
    <div class="start-resume">
      <LegacyResumeCard
        storedConcept={storedConcept}
        onResume={onResume}
        onWipe={onRequestWipe}
      />
      {storedDrafts.map((draft, index) => (
        <StoredDraftCard
          key={draft.draftId}
          draft={draft}
          position={index + 1}
          readOnly={readOnly}
          onResume={onResume}
          onDiscard={onRequestDiscard}
        />
      ))}
    </div>
  );
}

function StartErrorNotice({ error }: StartErrorNoticeProps) {
  if (!isPresent(error)) return null;
  return (
    <FieldError>
      <CvText text={error} />
    </FieldError>
  );
}

function WipeConfirmDialog(
  { confirming, onConfirm, onCancel }: WipeConfirmDialogProps,
) {
  const strings = useStrings();
  if (!confirming) return null;
  return (
    <ConfirmDialog
      title={strings.start.wipeConfirmTitle}
      message={strings.start.wipeConfirmMessage}
      confirmLabel={strings.start.wipeConfirmLabel}
      cancelLabel={strings.start.wipeCancelLabel}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}

function NewCvConfirmDialog(
  { confirming, onConfirm, onCancel }: NewCvConfirmDialogProps,
) {
  const strings = useStrings();
  if (!confirming) return null;
  return (
    <ConfirmDialog
      title={strings.start.newConfirmTitle}
      message={strings.start.wipeConfirmMessage}
      confirmLabel={strings.start.newConfirmLabel}
      cancelLabel={strings.start.wipeCancelLabel}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}

function DiscardDraftDialog(
  { draftId, onConfirm, onCancel }: DiscardDraftDialogProps,
) {
  const strings = useStrings();
  if (!isPresent(draftId)) return null;
  return (
    <ConfirmDialog
      title={strings.start.wipeConfirmTitle}
      message={strings.start.wipeConfirmMessage}
      confirmLabel={strings.start.wipeConfirmLabel}
      cancelLabel={strings.start.wipeCancelLabel}
      onConfirm={withValue(draftId, onConfirm)}
      onCancel={onCancel}
    />
  );
}

export function StartScreen(
  {
    storedConcept,
    storedDrafts = [],
    readOnly = false,
    siteHref,
    webRuntime = false,
    stepCount,
    onNew,
    onResume,
    onDiscardDraft,
    onTakeOver,
    onOpenPdf,
  }: StartScreenProps,
) {
  const {
    error,
    confirmingWipe,
    confirmingNew,
    discardingDraftId,
    setConfirmingWipe,
    setConfirmingNew,
    setDiscardingDraftId,
    requestNew,
    confirmWipe,
    confirmNew,
    discardDraft,
  } = useStartScreenActions({ storedConcept, onNew, onDiscardDraft });

  return (
    <div class="start">
      <StartHeader siteHref={siteHref} webRuntime={webRuntime} />
      <LauncherChoices
        readOnly={readOnly}
        stepCount={stepCount}
        onNew={requestNew}
        onOpenPdf={onOpenPdf}
        onTakeOver={onTakeOver}
      />
      <ResumeSection
        storedConcept={storedConcept}
        storedDrafts={storedDrafts}
        readOnly={readOnly}
        onResume={onResume}
        onRequestDiscard={setDiscardingDraftId}
        onRequestWipe={withValue(true, setConfirmingWipe)}
      />
      <PrivacyNote siteHref={siteHref} />
      <StartErrorNotice error={error} />
      <WipeConfirmDialog
        confirming={confirmingWipe}
        onConfirm={confirmWipe}
        onCancel={withValue(false, setConfirmingWipe)}
      />
      <NewCvConfirmDialog
        confirming={confirmingNew}
        onConfirm={confirmNew}
        onCancel={withValue(false, setConfirmingNew)}
      />
      <DiscardDraftDialog
        draftId={discardingDraftId}
        onConfirm={discardDraft}
        onCancel={withValue(null, setDiscardingDraftId)}
      />
    </div>
  );
}
