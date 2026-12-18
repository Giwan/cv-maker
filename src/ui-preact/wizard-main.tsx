import { render } from "preact";
import { APP_ROOT_ID } from "../constants/ui.ts";
import { assert, isPresent } from "../guards.ts";
import { PAGE } from "../constants/menu.ts";
import { createBindingsQuestionEditorPort } from "../runtime/desktop/bindings-question-editor-port.ts";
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

function bootWizard(): void {
  if (isEditorPage()) {
    render(
      <UiLocaleProvider>
        <ScreenShell>
          <EditorApp port={createBindingsQuestionEditorPort()} />
        </ScreenShell>
      </UiLocaleProvider>,
      wizardRoot(),
    );
    return;
  }
  render(
    <UiLocaleProvider>
      <WizardApp />
    </UiLocaleProvider>,
    wizardRoot(),
  );
}

bootWizard();
