import { useState } from "preact/hooks";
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
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import { useDocumentTitle } from "./use-document-title.ts";
import { CardHelp } from "./primitives/card-help.tsx";
import { FieldError } from "./primitives/field-error.tsx";
import { Actions } from "./primitives/actions.tsx";
import { ScreenTitle } from "./primitives/screen-title.tsx";
import {
  NarrowScreen,
  ScreenHeader,
  ScreenSubtitle,
} from "./primitives/screen.tsx";
import { Card, CardHead, CardTitle } from "./primitives/card.tsx";

function StartHeader() {
  useDocumentTitle();
  return (
    <ScreenHeader>
      <div>
        <ScreenTitle>{START_COPY.title}</ScreenTitle>
        <ScreenSubtitle>
          <CvText text={START_COPY.subtitle} />
        </ScreenSubtitle>
      </div>
    </ScreenHeader>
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
    <NarrowScreen>
      <StartHeader />
      <Card>
        <CardHead>
          <div>
            <CardTitle>{START_COPY.openCardTitle}</CardTitle>
            <CardHelp>
              <CvText text={START_COPY.openCardIntro} />
            </CardHelp>
          </div>
        </CardHead>
        {readOnly
          ? isPresent(onTakeOver)
            ? <BrowseOnlyNotice onTakeOver={onTakeOver} />
            : <CardHelp>{BROWSER_TAB_COPY.browseNotice}</CardHelp>
          : (
            <Actions>
              <FilledButton
                label={START_COPY.newLabel}
                onClick={requestNew}
              />
              <PdfOpenButton
                label={START_COPY.openLabel}
                onOpenPdf={onOpenPdf}
              />
            </Actions>
          )}
      </Card>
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
    </NarrowScreen>
  );
}
