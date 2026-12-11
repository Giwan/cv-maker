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
import { PUBLIC_SITE_PRIVACY_HREF } from "../constants/public-site.ts";
import {
  START_COPY,
  startBadgeLabel,
  startStepsHint,
  storedDraftSummaryText,
  storedSummaryText,
  wipeFailedText,
} from "../constants/start.ts";
import { BROWSER_TAB_COPY } from "../constants/browser-tabs.ts";
import { SITE_LINK_LABEL } from "../constants/ui.ts";
import { errorMessage } from "../error-message.ts";
import { hasContent, isPresent } from "../guards.ts";
import type { StoredDraftSummary } from "../types/browser-storage.ts";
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
  return (
    <div class="start-meta">
      {isPresent(siteHref)
        ? (
          <>
            <a class="start-back" href={siteHref}>
              <Icon path={ARROW_BACK_ICON_PATH} size={16} />
              {SITE_LINK_LABEL}
            </a>
            <span class="start-meta__sep" aria-hidden="true">/</span>
          </>
        )
        : null}
      <span class="start-badge">{startBadgeLabel(webRuntime)}</span>
    </div>
  );
}

function StartHeader(
  { siteHref, webRuntime }: { siteHref?: string; webRuntime: boolean },
) {
  useDocumentTitle(START_COPY.heading);
  return (
    <header class="start-hero">
      <StartMeta siteHref={siteHref} webRuntime={webRuntime} />
      <ScreenTitle>{START_COPY.heading}</ScreenTitle>
      <ScreenSubtitle>
        <CvText text={START_COPY.subtitle} />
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
  return (
    <LauncherCard
      tone="primary"
      eyebrow={START_COPY.newCardEyebrow}
      title={START_COPY.newCardTitle}
      iconPath={NOTE_ADD_ICON_PATH}
    >
      <p class="start-card__body">
        <CvText text={START_COPY.newCardBody} />
      </p>
      <div class="start-card__foot">
        <FilledButton label={START_COPY.newCardTitle} onClick={onActivate}>
          <span>
            <CvText text={START_COPY.newCardTitle} />
          </span>
          <Icon path={ARROW_FORWARD_ICON_PATH} size={16} />
        </FilledButton>
        {isPresent(stepCount)
          ? (
            <span class="start-card__hint">
              {startStepsHint(stepCount)}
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
  return (
    <LauncherCard
      tone="gold"
      eyebrow={START_COPY.openCardEyebrow}
      title={START_COPY.openCardTitle}
      iconPath={UPLOAD_FILE_ICON_PATH}
    >
      <p class="start-card__body">
        <CvText text={START_COPY.openCardBody} />
      </p>
      <div class="start-card__foot">
        <PdfOpenButton
          label={START_COPY.pdfPickerLabel}
          variant="outlined"
          iconPath={FOLDER_OPEN_ICON_PATH}
          onOpenPdf={onOpenPdf}
        />
        <span class="start-card__hint">{START_COPY.openCardHint}</span>
      </div>
    </LauncherCard>
  );
}

function ReadOnlyLauncher(
  { onTakeOver }: { onTakeOver?: StartScreenProps["onTakeOver"] },
) {
  return (
    <article class="start-card start-card--wide">
      {isPresent(onTakeOver)
        ? <BrowseOnlyNotice onTakeOver={onTakeOver} />
        : <CardHelp>{BROWSER_TAB_COPY.browseNotice}</CardHelp>}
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

function privacyHrefOf(siteHref: string | undefined): string | undefined {
  return isPresent(siteHref)
    ? `${siteHref}${PUBLIC_SITE_PRIVACY_HREF}`
    : undefined;
}

function ReassuranceStrip({ siteHref }: { siteHref?: string }) {
  const privacyHref = privacyHrefOf(siteHref);
  return (
    <section class="start-facts" aria-label={START_COPY.factsLabel}>
      <FactItem
        iconPath={LOCK_ICON_PATH}
        title={START_COPY.noAccountTitle}
      >
        {START_COPY.noAccountBody}
      </FactItem>
      <FactItem
        iconPath={SAVE_ICON_PATH}
        title={START_COPY.saveChoiceTitle}
      >
        {START_COPY.saveChoiceBody} {isPresent(privacyHref)
          ? (
            <a class="start-facts__link" href={privacyHref}>
              {START_COPY.readMoreLabel}
            </a>
          )
          : null}
        .
      </FactItem>
      <FactItem
        iconPath={PICTURE_AS_PDF_ICON_PATH}
        title={START_COPY.pdfPreviewTitle}
      >
        {START_COPY.pdfPreviewBody}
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
  return (
    <Card>
      <CardHead>
        <div>
          <CardTitle>{START_COPY.resumeTitle}</CardTitle>
          <CardHelp>{storedSummaryText(storedConcept)}</CardHelp>
        </div>
      </CardHead>
      <Actions>
        <FilledButton
          label={START_COPY.resumeLabel}
          onClick={() => void onResume()}
        />
        <TextButton label={START_COPY.wipeLabel} onClick={onWipe} />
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
  return (
    <Card>
      <CardHead>
        <div>
          <CardTitle>{START_COPY.resumeTitle}</CardTitle>
          <CardHelp>{storedDraftSummaryText(draft.updatedAt)}</CardHelp>
        </div>
      </CardHead>
      {readOnly ? null : (
        <Actions>
          <FilledButton
            label={START_COPY.resumeLabel}
            onClick={() => void onResume(draft.draftId)}
          />
          <TextButton
            label={START_COPY.deleteDraftLabel}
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
      setError(wipeFailedText(errorMessage(cause)));
    }
  };

  const discardDraft = async (draftId: string) => {
    setDiscardingDraftId(null);
    setError(null);
    try {
      await onDiscardDraft?.(draftId);
    } catch (cause) {
      setError(wipeFailedText(errorMessage(cause)));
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
          aria-label={START_COPY.launcherLabel}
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
            title={START_COPY.wipeConfirmTitle}
            message={START_COPY.wipeConfirmMessage}
            confirmLabel={START_COPY.wipeConfirmLabel}
            cancelLabel={START_COPY.wipeCancelLabel}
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
            title={START_COPY.newConfirmTitle}
            message={START_COPY.wipeConfirmMessage}
            confirmLabel={START_COPY.newConfirmLabel}
            cancelLabel={START_COPY.wipeCancelLabel}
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
            title={START_COPY.wipeConfirmTitle}
            message={START_COPY.wipeConfirmMessage}
            confirmLabel={START_COPY.wipeConfirmLabel}
            cancelLabel={START_COPY.wipeCancelLabel}
            onConfirm={() => void discardDraft(discardingDraftId)}
            onCancel={() => setDiscardingDraftId(null)}
          />
        )
        : null}
    </div>
  );
}
