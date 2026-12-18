import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import {
  ARROW_BACK_ICON_PATH,
  ARROW_FORWARD_ICON_PATH,
  FOLDER_OPEN_ICON_PATH,
  LOCK_ICON_PATH,
  NOTE_ADD_ICON_PATH,
  PICTURE_AS_PDF_ICON_PATH,
  SAVE_ICON_PATH,
  UPLOAD_FILE_ICON_PATH,
} from "../constants/icons.ts";
import { errorText } from "../locales.ts";
import { publicSitePrivacyHrefFromApp } from "../public-site.ts";
import { useStrings, useUiLocale } from "./locale-context.ts";
import { hasContent, isPresent } from "../guards.ts";
import type { StoredDraftSummary } from "../types/browser-storage.ts";
import type { Locale } from "../types/locale.ts";
import type { StartScreenProps } from "../types/ui/start.ts";
import { BrowseOnlyNotice } from "./browse-only-notice.tsx";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { CvText } from "./cv-text.tsx";
import { PdfOpenButton } from "./pdf-open-button.tsx";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import { useDocumentTitle } from "./use-document-title.ts";
import { CardHelp } from "./primitives/card-help.tsx";
import { FieldError } from "./primitives/field-error.tsx";
import { Icon } from "./primitives/icon.tsx";
import { Actions } from "./primitives/actions.tsx";
import { ScreenSubtitle } from "./primitives/screen.tsx";
import { ScreenTitle } from "./primitives/screen-title.tsx";
import { Card, CardHead, CardTitle } from "./primitives/card.tsx";

function StartMeta(
  { siteHref, webRuntime }: { siteHref?: string; webRuntime: boolean },
) {
  const strings = useStrings();
  return (
    <div class="start-meta">
      {isPresent(siteHref)
        ? (
          <>
            <a class="start-back" href={siteHref}>
              <Icon path={ARROW_BACK_ICON_PATH} size={16} />
              {strings.common.siteLink}
            </a>
            <span class="start-meta__sep" aria-hidden="true">/</span>
          </>
        )
        : null}
      <span class="start-badge">{strings.start.badgeLabel(webRuntime)}</span>
    </div>
  );
}

function StartHeader(
  { siteHref, webRuntime }: { siteHref?: string; webRuntime: boolean },
) {
  const strings = useStrings();
  useDocumentTitle(strings.start.heading);
  return (
    <header class="start-hero">
      <StartMeta siteHref={siteHref} webRuntime={webRuntime} />
      <ScreenTitle>{strings.start.heading}</ScreenTitle>
      <ScreenSubtitle>
        <CvText text={strings.start.subtitle} />
      </ScreenSubtitle>
    </header>
  );
}

function LauncherCard(
  {
    tone,
    eyebrow,
    title,
    iconPath,
    children,
  }: {
    tone: "primary" | "gold";
    eyebrow: string;
    title: string;
    iconPath: string;
    children: ComponentChildren;
  },
) {
  return (
    <article class={`start-card start-card--${tone}`}>
      <div class="start-card__head">
        <span class="start-card__eyebrow">{eyebrow}</span>
        <Icon path={iconPath} size={26} />
      </div>
      <h2 class="start-card__title">
        <CvText text={title} />
      </h2>
      {children}
    </article>
  );
}

function NewCvCard(
  { stepCount, onActivate }: { stepCount?: number; onActivate: () => void },
) {
  const strings = useStrings();
  return (
    <LauncherCard
      tone="primary"
      eyebrow={strings.start.newCardEyebrow}
      title={strings.start.newCardTitle}
      iconPath={NOTE_ADD_ICON_PATH}
    >
      <p class="start-card__body">
        <CvText text={strings.start.newCardBody} />
      </p>
      <div class="start-card__foot">
        <FilledButton label={strings.start.newCardTitle} onClick={onActivate}>
          <span>
            <CvText text={strings.start.newCardTitle} />
          </span>
          <Icon path={ARROW_FORWARD_ICON_PATH} size={16} />
        </FilledButton>
        {isPresent(stepCount)
          ? (
            <span class="start-card__hint">
              {strings.start.stepsHint(stepCount)}
            </span>
          )
          : null}
      </div>
    </LauncherCard>
  );
}

function OpenPdfCard(
  { onOpenPdf }: { onOpenPdf: StartScreenProps["onOpenPdf"] },
) {
  const strings = useStrings();
  return (
    <LauncherCard
      tone="gold"
      eyebrow={strings.start.openCardEyebrow}
      title={strings.start.openCardTitle}
      iconPath={UPLOAD_FILE_ICON_PATH}
    >
      <p class="start-card__body">
        <CvText text={strings.start.openCardBody} />
      </p>
      <div class="start-card__foot">
        <PdfOpenButton
          label={strings.start.pdfPickerLabel}
          variant="outlined"
          iconPath={FOLDER_OPEN_ICON_PATH}
          onOpenPdf={onOpenPdf}
        />
        <span class="start-card__hint">{strings.start.openCardHint}</span>
      </div>
    </LauncherCard>
  );
}

function ReadOnlyLauncher(
  { onTakeOver }: { onTakeOver?: StartScreenProps["onTakeOver"] },
) {
  const strings = useStrings();
  return (
    <article class="start-card start-card--wide">
      {isPresent(onTakeOver)
        ? <BrowseOnlyNotice onTakeOver={onTakeOver} />
        : <CardHelp>{strings.tabs.browseNotice}</CardHelp>}
    </article>
  );
}

function FactItem(
  { iconPath, title, children }: {
    iconPath: string;
    title: string;
    children: ComponentChildren;
  },
) {
  return (
    <div class="start-fact">
      <Icon path={iconPath} size={22} />
      <div class="start-fact__text">
        <h3 class="start-fact__title">{title}</h3>
        <p class="start-fact__body">{children}</p>
      </div>
    </div>
  );
}

function privacyHrefWhenSiteIsLinked(
  siteIsLinked: boolean,
  locale: Locale,
): string | undefined {
  return siteIsLinked ? publicSitePrivacyHrefFromApp(locale) : undefined;
}

function ReassuranceStrip({ siteHref }: { siteHref?: string }) {
  const strings = useStrings();
  const { locale } = useUiLocale();
  const privacyHref = privacyHrefWhenSiteIsLinked(isPresent(siteHref), locale);
  return (
    <section class="start-facts" aria-label={strings.start.factsLabel}>
      <FactItem
        iconPath={LOCK_ICON_PATH}
        title={strings.start.noAccountTitle}
      >
        {strings.start.noAccountBody}
      </FactItem>
      <FactItem
        iconPath={SAVE_ICON_PATH}
        title={strings.start.saveChoiceTitle}
      >
        {strings.start.saveChoiceBody} {isPresent(privacyHref)
          ? (
            <a class="start-facts__link" href={privacyHref}>
              {strings.start.readMoreLabel}
            </a>
          )
          : null}
        .
      </FactItem>
      <FactItem
        iconPath={PICTURE_AS_PDF_ICON_PATH}
        title={strings.start.pdfPreviewTitle}
      >
        {strings.start.pdfPreviewBody}
      </FactItem>
    </section>
  );
}

function LegacyResumeCard(
  { storedConcept, onResume, onWipe }: {
    storedConcept: NonNullable<StartScreenProps["storedConcept"]>;
    onResume: StartScreenProps["onResume"];
    onWipe: () => void;
  },
) {
  const strings = useStrings();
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
          onClick={() => void onResume()}
        />
        <TextButton label={strings.start.wipeLabel} onClick={onWipe} />
      </Actions>
    </Card>
  );
}

function StoredDraftCard(
  { draft, readOnly, onResume, onDiscard }: {
    draft: StoredDraftSummary;
    readOnly: boolean;
    onResume: StartScreenProps["onResume"];
    onDiscard: (draftId: string) => void;
  },
) {
  const strings = useStrings();
  return (
    <Card>
      <CardHead>
        <div>
          <CardTitle>{strings.start.resumeTitle}</CardTitle>
          <CardHelp>
            {strings.start.storedDraftSummaryText(draft.updatedAt)}
          </CardHelp>
        </div>
      </CardHead>
      {readOnly ? null : (
        <Actions>
          <FilledButton
            label={strings.start.resumeLabel}
            onClick={() => void onResume(draft.draftId)}
          />
          <TextButton
            label={strings.start.deleteDraftLabel}
            onClick={() => onDiscard(draft.draftId)}
          />
        </Actions>
      )}
    </Card>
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
  const strings = useStrings();
  const [error, setError] = useState<string | null>(null);
  const [confirmingWipe, setConfirmingWipe] = useState(false);
  const [confirmingNew, setConfirmingNew] = useState(false);
  const [discardingDraftId, setDiscardingDraftId] = useState<string | null>(
    null,
  );

  const startNew = async () => {
    setError(null);
    try {
      await onNew();
    } catch (cause) {
      setError(strings.start.wipeFailedText(errorText(cause, strings)));
    }
  };

  const discardDraft = async (draftId: string) => {
    setDiscardingDraftId(null);
    setError(null);
    try {
      await onDiscardDraft?.(draftId);
    } catch (cause) {
      setError(strings.start.wipeFailedText(errorText(cause, strings)));
    }
  };

  const requestNew = () => {
    if (isPresent(storedConcept)) {
      setConfirmingNew(true);
      return;
    }
    void startNew();
  };

  return (
    <div class="start">
      <StartHeader siteHref={siteHref} webRuntime={webRuntime} />
      {readOnly ? <ReadOnlyLauncher onTakeOver={onTakeOver} /> : (
        <section
          class="start-launcher"
          aria-label={strings.start.launcherLabel}
        >
          <NewCvCard stepCount={stepCount} onActivate={requestNew} />
          <OpenPdfCard onOpenPdf={onOpenPdf} />
        </section>
      )}
      {hasContent(storedDrafts) || isPresent(storedConcept)
        ? (
          <div class="start-resume">
            {isPresent(storedConcept)
              ? (
                <LegacyResumeCard
                  storedConcept={storedConcept}
                  onResume={onResume}
                  onWipe={() => setConfirmingWipe(true)}
                />
              )
              : null}
            {storedDrafts.map((draft) => (
              <StoredDraftCard
                key={draft.draftId}
                draft={draft}
                readOnly={readOnly}
                onResume={onResume}
                onDiscard={setDiscardingDraftId}
              />
            ))}
          </div>
        )
        : null}
      <ReassuranceStrip siteHref={siteHref} />
      {isPresent(error)
        ? (
          <FieldError>
            <CvText text={error} />
          </FieldError>
        )
        : null}
      {confirmingWipe
        ? (
          <ConfirmDialog
            title={strings.start.wipeConfirmTitle}
            message={strings.start.wipeConfirmMessage}
            confirmLabel={strings.start.wipeConfirmLabel}
            cancelLabel={strings.start.wipeCancelLabel}
            onConfirm={() => {
              setConfirmingWipe(false);
              void startNew();
            }}
            onCancel={() => setConfirmingWipe(false)}
          />
        )
        : null}
      {confirmingNew
        ? (
          <ConfirmDialog
            title={strings.start.newConfirmTitle}
            message={strings.start.wipeConfirmMessage}
            confirmLabel={strings.start.newConfirmLabel}
            cancelLabel={strings.start.wipeCancelLabel}
            onConfirm={() => {
              setConfirmingNew(false);
              void startNew();
            }}
            onCancel={() => setConfirmingNew(false)}
          />
        )
        : null}
      {isPresent(discardingDraftId)
        ? (
          <ConfirmDialog
            title={strings.start.wipeConfirmTitle}
            message={strings.start.wipeConfirmMessage}
            confirmLabel={strings.start.wipeConfirmLabel}
            cancelLabel={strings.start.wipeCancelLabel}
            onConfirm={() => void discardDraft(discardingDraftId)}
            onCancel={() => setDiscardingDraftId(null)}
          />
        )
        : null}
    </div>
  );
}
