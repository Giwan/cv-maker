import { useEffect, useRef, useState } from "preact/hooks";
import { createQuestionEditorController } from "../application/question-editor-controller.ts";
import { EDITOR_COPY, EDITOR_DOCUMENT_TITLE } from "../constants/editor.ts";
import { ADD_ICON_PATH, APP_EYEBROW } from "../constants/fields.ts";
import { TOAST_KIND } from "../constants/ui.ts";
import { hasContent, isError, isPresent } from "../guards.ts";
import type { QuestionSet } from "../types/questions.ts";
import type {
  EditorAppProps,
  EditorToast,
  QuestionEditorController,
} from "../types/ui/editor.ts";
import { EditorStep } from "./editor-step.tsx";
import { EditorToolbar } from "./editor-toolbar.tsx";
import { TextButton } from "./primitives/text-button.tsx";

function errorMessage(cause: unknown): string {
  return isError(cause) ? cause.message : String(cause);
}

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
    ? `Geïmporteerd (${
      parts.join(", ")
    }). Bestaande antwoorden blijven bewaard.`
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
  const titleRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    document.title = EDITOR_DOCUMENT_TITLE;
  }, []);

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
      setTimeout(() => titleRef.current?.focus({ preventScroll: true }));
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
      <div class="narrow">
        <header class="app-header">
          <p class="eyebrow">{APP_EYEBROW}</p>
          <h1 class="screen-title">{EDITOR_COPY.unavailableTitle}</h1>
          <p class="screen-subtitle">{EDITOR_COPY.unavailableBody}</p>
        </header>
      </div>
    );
  }

  if (isPresent(bootError)) {
    return (
      <>
        <h1 ref={titleRef} class="screen-title" tabindex={-1}>
          {EDITOR_COPY.title}
        </h1>
        <p class="card card--error" role="alert">
          {EDITOR_COPY.loadFailedPrefix}
          {bootError}
        </p>
      </>
    );
  }

  if (!isPresent(questions) || !isPresent(controller)) {
    return <p class="loading" role="status">{EDITOR_COPY.loading}</p>;
  }

  return (
    <>
      <header class="app-header">
        <div>
          <p class="eyebrow">{APP_EYEBROW}</p>
          <h1 ref={titleRef} class="screen-title" tabindex={-1}>
            {EDITOR_COPY.title}
          </h1>
          <p class="screen-subtitle">{EDITOR_COPY.subtitle}</p>
        </div>
      </header>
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
      <div class="actions">
        <TextButton
          label={EDITOR_COPY.addStep}
          iconPath={ADD_ICON_PATH}
          onClick={() => controller.addStep()}
        />
      </div>
      {isPresent(toast)
        ? (
          <div class={toastClass(toast)} role="status" aria-live="polite">
            {toast.message}
          </div>
        )
        : null}
    </>
  );
}
