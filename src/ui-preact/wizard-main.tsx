import { render } from "preact";
import { APP_ROOT_ID } from "../constants/ui.ts";
import { assert, isPresent } from "../guards.ts";
import { PAGE } from "../constants/menu.ts";
import { errorText, stringsFor } from "../locales.ts";
import { desktopBindings, detectRuntime } from "../runtime/detect-runtime.ts";
import { createBindingsQuestionEditorPort } from "../runtime/desktop/bindings-question-editor-port.ts";
import { appSessionFactory } from "./app-session.ts";
import { BootErrorScreen } from "./boot-error-screen.tsx";
import { detectLocale } from "./detect-locale.ts";
import { EditorApp } from "./editor-app.tsx";
import { UiLocaleProvider } from "./locale-provider.tsx";
import { ScreenShell } from "./screen-shell.tsx";
import { WizardApp } from "./wizard-app.tsx";

function wizardRoot(): HTMLElement {
  const root = document.getElementById(APP_ROOT_ID);
  assert(isPresent(root), "The wizard root is missing.");
  return root;
}

function isEditorPage(): boolean {
  return Object.is(globalThis.location?.pathname, PAGE.beheer);
}

function retryBoot(): void {
  globalThis.location?.reload();
}

function renderBootError(cause: unknown): void {
  const strings = stringsFor(detectLocale());
  render(
    <UiLocaleProvider>
      <ScreenShell>
        <BootErrorScreen
          message={errorText(cause, strings)}
          onRetry={retryBoot}
        />
      </ScreenShell>
    </UiLocaleProvider>,
    wizardRoot(),
  );
}

function bootWizard(): void {
  const runtime = detectRuntime();
  const createSession = appSessionFactory(runtime);
  if (isEditorPage()) {
    render(
      <UiLocaleProvider>
        <ScreenShell>
          <EditorApp
            port={createBindingsQuestionEditorPort(desktopBindings(runtime))}
          />
        </ScreenShell>
      </UiLocaleProvider>,
      wizardRoot(),
    );
    return;
  }
  render(
    <UiLocaleProvider>
      <WizardApp createSession={createSession} />
    </UiLocaleProvider>,
    wizardRoot(),
  );
}

try {
  bootWizard();
} catch (cause) {
  renderBootError(cause);
}
