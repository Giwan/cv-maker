import { ADD_ICON_PATH } from "../constants/icons.ts";
import { useEffect, useState } from "preact/hooks";
import { createQuestionEditorController } from "../application/question-editor-controller.ts";
import {
  addableLocales,
  localeCompletenessGaps,
  scaffoldSetLocale,
  setCanonicalLocale,
  setDeclaredLocales,
} from "../application/question-locales.ts";
import { ARIA_ROLE, TOAST_KIND } from "../constants/ui.ts";
import { errorText, localeName, localisedGet } from "../locales.ts";
import { hasContent, isPresent } from "../guards.ts";
import type { Locale, LocaleTextGap, UiStrings } from "../types/locale.ts";
import type { QuestionSet } from "../types/questions.ts";
import type {
  AddLocaleOptionProps,
  AddLocaleSelectProps,
  EditorAppProps,
  EditorLocaleBarProps,
  EditorToast,
  LocaleChipProps,
  QuestionEditorController,
  QuestionEditorPort,
  ToastNoticeProps,
} from "../types/ui/editor.ts";
import { CvText } from "./cv-text.tsx";
import { controlValue } from "./dom-events.ts";
import { questionEditorControllerOptions } from "./editor-controller-options.ts";
import { EditorLocaleContext } from "./editor-locale-context.ts";
import { EditorStep } from "./editor-step.tsx";
import { EditorToolbar } from "./editor-toolbar.tsx";
import { useStrings, useUiLocale } from "./locale-context.ts";
import { TextButton } from "./primitives/text-button.tsx";
import { Actions } from "./primitives/actions.tsx";
import { SelectControl } from "./primitives/select-control.tsx";
import { ScreenTitle } from "./primitives/screen-title.tsx";
import { Loading } from "./primitives/loading.tsx";
import { ErrorCard } from "./primitives/card.tsx";
import {
  NarrowScreen,
  ScreenHeader,
  ScreenSubtitle,
} from "./primitives/screen.tsx";
import { useCurrent } from "./use-current.ts";
import { useDocumentTitle } from "./use-document-title.ts";

const MAX_GAP_PATHS = 5;

function gapsWarningText(
  gaps: LocaleTextGap[],
  warning: string,
): string | null {
  if (!hasContent(gaps)) return null;
  const paths = gaps.slice(0, MAX_GAP_PATHS).map((gap) =>
    `${gap.path} (${gap.locale})`
  );
  const suffix = gaps.length > MAX_GAP_PATHS
    ? ` … (+${gaps.length - MAX_GAP_PATHS})`
    : "";
  return `${warning} ${paths.join(", ")}${suffix}`;
}

function completenessToast(
  questions: QuestionSet,
  warning: string,
): EditorToast | null {
  const text = gapsWarningText(localeCompletenessGaps(questions), warning);
  return isPresent(text) ? { kind: TOAST_KIND.info, message: text } : null;
}

function AddLocaleOption({ locale }: AddLocaleOptionProps) {
  return <option value={locale}>{localeName(locale)}</option>;
}

function AddLocaleSelect({ locales, onAdd }: AddLocaleSelectProps) {
  const strings = useStrings();
  if (!hasContent(locales)) return null;
  return (
    <SelectControl
      ariaLabel={strings.editor.localeLabel}
      value=""
      onChange={controlValue(onAdd)}
    >
      <option value="" disabled>
        {strings.editor.addLocaleLabel}
      </option>
      {locales.map((locale) => (
        <AddLocaleOption
          key={locale}
          locale={locale}
        />
      ))}
    </SelectControl>
  );
}

function localeChipSuffix(
  locale: Locale,
  canonicalLocale: Locale,
  strings: UiStrings,
): string {
  return locale === canonicalLocale
    ? ` (${strings.editor.canonicalLocaleTag})`
    : "";
}

function LocaleChip({ locale, canonicalLocale }: LocaleChipProps) {
  const strings = useStrings();
  return (
    <span class="editor-locale-chip">
      {localeName(locale)}
      {localeChipSuffix(locale, canonicalLocale, strings)}
    </span>
  );
}

function EditorLocaleBar({ questions, controller }: EditorLocaleBarProps) {
  const strings = useStrings();
  const declared = setDeclaredLocales(questions);
  const addable = addableLocales(questions);
  const canonicalLocale = setCanonicalLocale(questions);
  const addLocale = (raw: string) => {
    const locale = addable.find((candidate) => candidate === raw);
    if (!isPresent(locale)) return;
    controller.updateSet((set) => scaffoldSetLocale(set, locale));
  };
  return (
    <div class="editor-locales">
      <span class="editor-locales__label">
        {strings.editor.localeLabel}:
      </span>
      {declared.map((locale) => (
        <LocaleChip
          key={locale}
          locale={locale}
          canonicalLocale={canonicalLocale}
        />
      ))}
      <AddLocaleSelect locales={addable} onAdd={addLocale} />
      <span class="editor-hint">{strings.editor.localeEditHint}</span>
    </div>
  );
}

function editorPortReady(
  port: QuestionEditorPort | null,
  busy: boolean,
): port is QuestionEditorPort {
  return isPresent(port) && !busy;
}

function toastClass(toast: EditorToast): string {
  return `toast toast--visible toast--${toast.kind}`;
}

function ToastNotice({ toast }: ToastNoticeProps) {
  if (!isPresent(toast)) return null;
  return (
    <div class={toastClass(toast)} role={ARIA_ROLE.status} aria-live="polite">
      <CvText text={toast.message} />
    </div>
  );
}

function addEditorStep(controller: QuestionEditorController) {
  return () => controller.addStep();
}

export function EditorApp({ port }: EditorAppProps) {
  const { locale, strings } = useUiLocale();
  const stringsRef = useCurrent(strings);
  const [questions, setQuestions] = useState<QuestionSet | null>(null);
  const [controller, setController] = useState<QuestionEditorController | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);
  const [toast, setToast] = useState<EditorToast | null>(null);
  useDocumentTitle(strings.editor.title);

  useEffect(() => {
    if (!isPresent(port)) return;
    let active = true;
    let cleanup: (() => void) | undefined;
    setQuestions(null);
    setBootError(null);
    void port.loadQuestions().then((loaded) => {
      if (!active) return;
      const next = createQuestionEditorController(
        loaded,
        questionEditorControllerOptions(),
      );
      cleanup = next.subscribe(() => setQuestions(next.snapshot()));
      setController(next);
      setQuestions(next.snapshot());
    }).catch((cause) => {
      if (active) setBootError(errorText(cause, stringsRef.current));
    });
    return () => {
      active = false;
      cleanup?.();
    };
  }, [port]);

  const showError = (prefix: string, cause: unknown) => {
    setToast({
      kind: TOAST_KIND.error,
      message: `${prefix}${errorText(cause, strings)}`,
    });
  };

  const warnIncomplete = (set: QuestionSet): EditorToast | null =>
    completenessToast(set, strings.editor.completenessWarning);

  const save = async () => {
    if (!editorPortReady(port, busy)) return;
    if (!isPresent(controller)) return;
    setBusy(true);
    try {
      const warning = warnIncomplete(controller.snapshot());
      controller.prepareSave(new Date());
      await port.saveQuestions(controller.snapshot());
      setToast(
        warning ?? { kind: TOAST_KIND.ok, message: strings.editor.saved },
      );
    } catch (cause) {
      showError(strings.editor.saveFailedPrefix, cause);
    } finally {
      setBusy(false);
    }
  };

  const exportQuestions = async () => {
    if (!editorPortReady(port, busy)) return;
    if (!isPresent(controller)) return;
    setBusy(true);
    try {
      const warning = warnIncomplete(controller.snapshot());
      const result = await port.exportQuestions(locale);
      setToast(
        warning ?? {
          kind: TOAST_KIND.ok,
          message: `${strings.editor.exportPrefix}${result.path}`,
        },
      );
    } catch (cause) {
      showError(strings.editor.exportFailedPrefix, cause);
    } finally {
      setBusy(false);
    }
  };

  const importQuestions = async (file: File) => {
    if (!editorPortReady(port, busy)) return;
    setBusy(true);
    try {
      const summary = await port.importQuestions(await file.text());
      controller?.replace(summary.questions);
      setToast({
        kind: TOAST_KIND.ok,
        message: strings.editor.importSummaryText(summary),
      });
    } catch (cause) {
      showError(strings.editor.importFailedPrefix, cause);
    } finally {
      setBusy(false);
    }
  };

  if (!isPresent(port)) {
    return (
      <NarrowScreen>
        <ScreenHeader>
          <ScreenTitle>{strings.editor.unavailableTitle}</ScreenTitle>
          <ScreenSubtitle>{strings.editor.unavailableBody}</ScreenSubtitle>
        </ScreenHeader>
      </NarrowScreen>
    );
  }

  if (isPresent(bootError)) {
    return (
      <NarrowScreen>
        <ScreenTitle>{strings.editor.title}</ScreenTitle>
        <ErrorCard>
          <p>
            {strings.editor.loadFailedPrefix}
            {bootError}
          </p>
        </ErrorCard>
      </NarrowScreen>
    );
  }

  if (!isPresent(questions) || !isPresent(controller)) {
    return (
      <NarrowScreen>
        <Loading>{strings.editor.loading}</Loading>
      </NarrowScreen>
    );
  }

  const canonical = setCanonicalLocale(questions);
  const setTitle = localisedGet(questions.title, locale, canonical);
  return (
    <EditorLocaleContext.Provider
      value={{ locales: setDeclaredLocales(questions), canonical }}
    >
      <NarrowScreen>
        <ScreenHeader>
          <div>
            <ScreenTitle>{strings.editor.title}</ScreenTitle>
            <ScreenSubtitle>
              <CvText text={strings.editor.subtitle} />
            </ScreenSubtitle>
          </div>
        </ScreenHeader>
        <p class="editor-meta">
          <CvText
            text={strings.editor.setMetaText(
              setTitle,
              questions.id,
              questions.version,
            )}
          />
        </p>
        <EditorLocaleBar questions={questions} controller={controller} />
        <EditorToolbar
          busy={busy}
          onSave={save}
          onExport={exportQuestions}
          onImport={importQuestions}
        />
        <div class="editor-steps">
          {questions.steps.map((step, index) => (
            <EditorStep
              key={controller.stepKey(index)}
              step={step}
              stepIndex={index}
              controller={controller}
            />
          ))}
        </div>
        <Actions>
          <TextButton
            label={strings.editor.addStep}
            iconPath={ADD_ICON_PATH}
            onClick={addEditorStep(controller)}
          />
        </Actions>
        <ToastNotice toast={toast} />
      </NarrowScreen>
    </EditorLocaleContext.Provider>
  );
}
