import type { RUNTIME_KIND } from "../constants/runtime.ts";
import type { Handlers } from "./bindings.ts";
import type { SetUiLocaleBinding } from "./ui/locale.ts";
import type { CloseAppBinding } from "./ui/shutdown.ts";

export type RuntimeKind = (typeof RUNTIME_KIND)[keyof typeof RUNTIME_KIND];

export type RuntimeBindings = Partial<Handlers> & {
  closeApp?: CloseAppBinding;
  setUiLocale?: SetUiLocaleBinding;
};

export interface BrowserRuntime {
  kind: typeof RUNTIME_KIND.browser;
  bindings: null;
}

export interface DesktopRuntime {
  kind: typeof RUNTIME_KIND.desktop;
  bindings: RuntimeBindings;
}

export type RuntimeComposition = BrowserRuntime | DesktopRuntime;
