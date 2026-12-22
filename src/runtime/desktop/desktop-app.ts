import { registerBindings } from "../../bindings.ts";
import { APP_NAME } from "../../constants/app.ts";
import { BINDING } from "../../constants/bindings.ts";
import { ENV_VAR, SELFTEST_ENABLED } from "../../constants/environment.ts";
import { DEFAULT_LOCALE, DUTCH_LOCALE } from "../../constants/locale.ts";
import { MENU_ID, PAGE } from "../../constants/menu.ts";
import { CV_SHUTDOWN_SCRIPT } from "../../constants/shutdown.ts";
import { readEnv } from "../../env.ts";
import { isPresent, isRecord, orElse } from "../../guards.ts";
import { stringsFor, urlWithLocale } from "../../locales.ts";
import { loopbackHttpUrl } from "../../network.ts";
import { runSmokeTest } from "../../selftest.ts";
import { clearConcept } from "../../session.ts";
import { bridgeHandler } from "../../transport/bridge.ts";
import type { Locale } from "../../types/locale.ts";
import type {
  BrowserWindow,
  DesktopApp,
  DesktopAppOptions,
  MenuItem,
} from "../../types/desktop.ts";
import { applicationMenu } from "./application-menu.ts";
import { menuClickId, navigateWithWindowLocale } from "./menu-navigation.ts";
import { uiLocaleFromBindingInput } from "./ui-locale-binding.ts";

function nativeConfirm(question: string): boolean {
  return confirm(question);
}

function defaultSchedule(callback: () => void, delayMs: number): unknown {
  return setTimeout(callback, delayMs);
}

function requestsClear(input: unknown): boolean {
  const clear = isRecord(input) ? input.clear : false;
  return typeof clear === "boolean" ? clear : false;
}

function isSuccessfulShutdown(result: unknown): boolean {
  return isRecord(result) && result.ok === true && result.value === true;
}

export function createDesktopApp(options: DesktopAppOptions): DesktopApp {
  const win = new options.windowConstructor({
    title: APP_NAME,
    width: 1120,
    height: 900,
  });
  const clearStoredConcept = orElse(options.clearStoredConcept, clearConcept);
  const confirmFallback = orElse(options.confirmFallback, nativeConfirm);
  const runSelftest = orElse(options.runSelftest, runSmokeTest);
  const schedule = orElse(options.schedule, defaultSchedule);
  const selftestEnabled = orElse(
    options.selftestEnabled,
    readEnv(ENV_VAR.selftest) === SELFTEST_ENABLED,
  );
  let allowClose = false;
  let activeUiLocale: Locale = DEFAULT_LOCALE;

  function localUrl(pathname: string): string {
    return loopbackHttpUrl(options.port, pathname);
  }

  async function closeApp(clear: boolean): Promise<void> {
    if (clear) await clearStoredConcept();
    allowClose = true;
    win.close();
  }

  async function requestShutdown(): Promise<void> {
    let result: unknown = null;
    try {
      result = await win.executeJs(CV_SHUTDOWN_SCRIPT);
    } catch {
      result = null;
    }
    if (isSuccessfulShutdown(result)) return;
    const clear = confirmFallback(
      stringsFor(activeUiLocale).shutdown.confirmFallbackQuestion,
    );
    await closeApp(clear);
  }

  function navigateMenuPage(target: BrowserWindow, pathname: string): void {
    void navigateWithWindowLocale(target, localUrl(pathname)).catch((error) => {
      console.warn("Menu navigation failed:", error);
    });
  }

  function menuActions(): Record<string, (target: BrowserWindow) => void> {
    return {
      [MENU_ID.beheer]: (target) => navigateMenuPage(target, PAGE.beheer),
      [MENU_ID.wizard]: (target) => navigateMenuPage(target, PAGE.wizard),
      [MENU_ID.quit]: () => void requestShutdown(),
    };
  }

  function activeApplicationMenu(): MenuItem[] {
    return applicationMenu(stringsFor(activeUiLocale).menu);
  }

  function installMenu(target: BrowserWindow): void {
    try {
      target.setApplicationMenu(activeApplicationMenu());
    } catch (error) {
      console.warn("Application menu unavailable:", error);
      return;
    }
    const actions = menuActions();
    target.addEventListener("menuclick", (event: Event) => {
      const id = menuClickId(event);
      if (!isPresent(id)) return;
      actions[id]?.(target);
    });
  }

  function installLocaleBinding(target: BrowserWindow): void {
    target.bind(
      BINDING.setUiLocale,
      bridgeHandler((input: unknown) => {
        activeUiLocale = uiLocaleFromBindingInput(input);
        target.setApplicationMenu(activeApplicationMenu());
        return { ok: true as const };
      }),
    );
  }

  function installCloseGuard(target: BrowserWindow): void {
    target.addEventListener("close", (event: Event) => {
      if (allowClose) return;
      event.preventDefault();
      void requestShutdown();
    });
  }

  function maybeRunSelftest(target: BrowserWindow): void {
    if (!selftestEnabled) return;
    schedule(() => {
      void (async () => {
        target.navigate(urlWithLocale(localUrl(PAGE.wizard), DUTCH_LOCALE));
        await runSelftest(target);
        allowClose = true;
        target.close();
      })();
    }, 3000);
  }

  registerBindings(win, options.handlers);
  installCloseGuard(win);
  installMenu(win);
  installLocaleBinding(win);
  win.bind(
    BINDING.closeApp,
    bridgeHandler(async (input: unknown) => {
      const clear = requestsClear(input);
      await closeApp(clear);
      return { ok: true as const };
    }),
  );
  maybeRunSelftest(win);

  return { window: win, localUrl, closeApp, requestShutdown };
}
