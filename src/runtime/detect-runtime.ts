import { codedError } from "../coded-error.ts";
import { UI_ERROR } from "../constants/errors.ts";
import {
  DESKTOP_REQUIRED_BINDINGS,
  RUNTIME_KIND,
} from "../constants/runtime.ts";
import { assert, isEmpty, isPresent } from "../guards.ts";
import type {
  DesktopRuntime,
  RuntimeBindings,
  RuntimeComposition,
} from "../types/runtime.ts";
import { installedBindings } from "./desktop/installed-bindings.ts";

export function isDesktopRuntime(
  runtime: RuntimeComposition,
): runtime is DesktopRuntime {
  return runtime.kind === RUNTIME_KIND.desktop;
}

export function desktopBindings(
  runtime: RuntimeComposition,
): RuntimeBindings | null {
  return isDesktopRuntime(runtime) ? runtime.bindings : null;
}

export function detectRuntime(
  bindings: RuntimeBindings | null = installedBindings(),
): RuntimeComposition {
  if (!isPresent(bindings) || isEmpty(Object.keys(bindings))) {
    return { kind: RUNTIME_KIND.browser, bindings: null };
  }
  return { kind: RUNTIME_KIND.desktop, bindings };
}

export function assertRuntimeCapabilities(
  runtime: RuntimeComposition,
): void {
  if (!isDesktopRuntime(runtime)) return;
  const missing = DESKTOP_REQUIRED_BINDINGS.filter((key) =>
    !isPresent(runtime.bindings[key])
  );
  assert(isEmpty(missing), codedError(UI_ERROR.runtimeUnavailable));
}
