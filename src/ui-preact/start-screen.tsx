import { useEffect, useRef, useState } from "preact/hooks";
import { BROWSER_TAB_COPY } from "../constants/browser-tabs.ts";
import {
  START_COPY,
  storedDraftSummaryText,
  storedSummaryText,
  wipeFailedText,
} from "../constants/start.ts";
import { errorMessage } from "../error-message.ts";
import { isPresent } from "../guards.ts";
import type { StoredDraftSummary } from "../types/browser-storage.ts";
import type { StartScreenProps } from "../types/ui/start.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { CvText } from "./cv-text.tsx";
import { PdfOpenButton } from "./pdf-open-button.tsx";
import { BrowseOnlyNotice } from "./browse-only-notice.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { useDocumentTitle } from "./use-document-title.ts";

function ScreenHeader() {
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  useDocumentTitle();
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);
  return (
    <header class="app-header">
      <div>
        <h1 ref={titleRef} class="screen-title" tabindex={-1}>
          {START_COPY.title}
        </h1>
        <p class="screen-subtitle">
          <CvText text={START_COPY.subtitle} />
        </p>
      </div>
    </header>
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
    <div class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">{START_COPY.resumeTitle}</h2>
          <p class="card-help">{storedSummaryText(storedConcept)}</p>
        </div>
      </div>
      <div class="actions">
        <TextButton
          className="filled-button"
          label={START_COPY.resumeLabel}
          onClick={() => void onResume()}
        />
        <TextButton label={START_COPY.wipeLabel} onClick={onWipe} />
      </div>
    </div>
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
    <div class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">{START_COPY.resumeTitle}</h2>
          <p class="card-help">{storedDraftSummaryText(draft.updatedAt)}</p>
        </div>
      </div>
      {readOnly ? null : (
        <div class="actions">
          <TextButton
            className="filled-button"
            label={START_COPY.resumeLabel}
            onClick={() => void onResume(draft.draftId)}
          />
          <TextButton
            label={START_COPY.deleteDraftLabel}
            onClick={() => onDiscard(draft.draftId)}
          />
        </div>
      )}
    </div>
  );
}

export function StartScreen(
  {
    storedConcept,
    storedDrafts = [],
    readOnly = false,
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
    <div class="narrow">
      <ScreenHeader />
      <div class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">{START_COPY.openCardTitle}</h2>
            <p class="card-help">
              <CvText text={START_COPY.openCardIntro} />
            </p>
          </div>
        </div>
        {readOnly
          ? isPresent(onTakeOver)
            ? <BrowseOnlyNotice onTakeOver={onTakeOver} />
            : <p class="card-help">{BROWSER_TAB_COPY.browseNotice}</p>
          : (
            <div class="actions">
              <TextButton
                className="filled-button"
                label={START_COPY.newLabel}
                onClick={requestNew}
              />
              <PdfOpenButton
                label={START_COPY.openLabel}
                onOpenPdf={onOpenPdf}
              />
            </div>
          )}
      </div>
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
      {isPresent(error)
        ? (
          <p class="field-error" role="alert">
            <CvText text={error} />
          </p>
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
