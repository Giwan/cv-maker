import { ADD_ICON_PATH } from "../constants/icons.ts";
import { useEffect, useState } from "preact/hooks";
import { createQuestionEditorController } from "../application/question-editor-controller.ts";
import { EDITOR_COPY } from "../constants/editor.ts";

import { ARIA_ROLE, TOAST_KIND } from "../constants/ui.ts";
import { errorMessage } from "../error-message.ts";
import { hasContent, isPresent } from "../guards.ts";
import { joinList } from "../text-list.ts";
import type { QuestionSet } from "../types/questions.ts";
import type {
  EditorAppProps,
  EditorToast,
  QuestionEditorController,
} from "../types/ui/editor.ts";
import { CvText } from "./cv-text.tsx";
import { EditorStep } from "./editor-step.tsx";
import { EditorToolbar } from "./editor-toolbar.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { Actions } from "./primitives/actions.tsx";
import { ScreenTitle } from "./primitives/screen-title.tsx";
import { Loading } from "./primitives/loading.tsx";
import { ErrorCard } from "./primitives/card.tsx";
import {
  NarrowScreen,
  ScreenHeader,
  ScreenSubtitle,
} from "./primitives/screen.tsx";
import { useDocumentTitle } from "./use-document-title.ts";

function importSummaryText(summary: {
  added: string[];
  changed: string[];
  removed: string[];
}): string {
  const parts = [];
  if (hasContent(summary.added)) parts.push(`${summary.added.length} nieuw`);
  if (hasContent(summary.changed)) {
    parts.push(`${summary.changed.length} gewijzigd`);
  }
  if (hasContent(summary.removed)) {
    parts.push(`${summary.removed.length} verwijderd`);
  }
  return hasContent(parts)
    ? `Geïmporteerd (${joinList(parts)}). Bestaande antwoorden blijven bewaard.`
    : "Geïmporteerd. Bestaande antwoorden blijven bewaard.";
}

function toastClass(toast: EditorToast): string {
  return `toast toast--visible toast--${toast.kind}`;
}

export function EditorApp({ port }: EditorAppProps) {
  const [questions, setQuestions] = useState<QuestionSet | null>(null);
  const [controller, setController] = useState<QuestionEditorController | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);
  const [toast, setToast] = useState<EditorToast | null>(null);
  useDocumentTitle(EDITOR_COPY.title);

  useEffect(() => {
    if (!isPresent(port)) return;
    let cleanup: (() => void) | undefined;
    setQuestions(null);
    setBootError(null);
    void port.loadQuestions().then((loaded) => {
      const next = createQuestionEditorController(loaded);
      cleanup = next.subscribe(() => setQuestions(next.snapshot()));
      setController(next);
      setQuestions(next.snapshot());
    }).catch((cause) => setBootError(errorMessage(cause)));
    return () => cleanup?.();
  }, [port]);

  const showError = (prefix: string, cause: unknown) => {
    setToast({
      kind: TOAST_KIND.error,
      message: `${prefix}${errorMessage(cause)}`,
    });
  };

  const save = async () => {
    if (!isPresent(port) || !isPresent(controller) || busy) return;
    setBusy(true);
    try {
      controller.prepareSave(new Date());
      await port.saveQuestions(controller.snapshot());
      setToast({ kind: TOAST_KIND.ok, message: EDITOR_COPY.saved });
    } catch (cause) {
      showError(EDITOR_COPY.saveFailedPrefix, cause);
    } finally {
      setBusy(false);
    }
  };

  const exportQuestions = async () => {
    if (!isPresent(port) || busy) return;
    setBusy(true);
    try {
      const result = await port.exportQuestions();
      setToast({
        kind: TOAST_KIND.ok,
        message: `${EDITOR_COPY.exportPrefix}${result.path}`,
      });
    } catch (cause) {
      showError(EDITOR_COPY.exportFailedPrefix, cause);
    } finally {
      setBusy(false);
    }
  };

  const importQuestions = async (file: File) => {
    if (!isPresent(port) || busy) return;
    setBusy(true);
    try {
      const summary = await port.importQuestions(await file.text());
      controller?.replace(summary.questions);
      setToast({ kind: TOAST_KIND.ok, message: importSummaryText(summary) });
    } catch (cause) {
      showError(EDITOR_COPY.importFailedPrefix, cause);
    } finally {
      setBusy(false);
    }
  };

  if (!isPresent(port)) {
    return (
      <NarrowScreen>
        <ScreenHeader>
          <ScreenTitle>{EDITOR_COPY.unavailableTitle}</ScreenTitle>
          <ScreenSubtitle>{EDITOR_COPY.unavailableBody}</ScreenSubtitle>
        </ScreenHeader>
      </NarrowScreen>
    );
  }

  if (isPresent(bootError)) {
    return (
      <>
        <ScreenTitle>{EDITOR_COPY.title}</ScreenTitle>
        <ErrorCard>
          <p>
            {EDITOR_COPY.loadFailedPrefix}
            {bootError}
          </p>
        </ErrorCard>
      </>
    );
  }

  if (!isPresent(questions) || !isPresent(controller)) {
    return <Loading>{EDITOR_COPY.loading}</Loading>;
  }

  return (
    <>
      <ScreenHeader>
        <div>
          <ScreenTitle>{EDITOR_COPY.title}</ScreenTitle>
          <ScreenSubtitle>
            <CvText text={EDITOR_COPY.subtitle} />
          </ScreenSubtitle>
        </div>
      </ScreenHeader>
      <p class="editor-meta">
        Verzameling "{questions.title}" ({questions.id}), versie{" "}
        {questions.version}.
      </p>
      <EditorToolbar
        busy={busy}
        onSave={() => void save()}
        onExport={() => void exportQuestions()}
        onImport={(file) => void importQuestions(file)}
      />
      <div class="editor-steps">
        {questions.steps.map((step, index) => (
          <EditorStep
            key={index}
            step={step}
            stepIndex={index}
            controller={controller}
          />
        ))}
      </div>
      <Actions>
        <TextButton
          label={EDITOR_COPY.addStep}
          iconPath={ADD_ICON_PATH}
          onClick={() => controller.addStep()}
        />
      </Actions>
      {isPresent(toast)
        ? (
          <div
            class={toastClass(toast)}
            role={ARIA_ROLE.status}
            aria-live="polite"
          >
            <CvText text={toast.message} />
          </div>
        )
        : null}
    </>
  );
}
