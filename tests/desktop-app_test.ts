import { assert, assertEquals, assertIncludes } from "./assert.ts";
import { createDesktopApp } from "../src/runtime/desktop/desktop-app.ts";
import type { Handlers } from "../src/types/bindings.ts";
import type {
  BrowserWindowConstructor,
  DesktopAppOptions,
  MenuItem,
} from "../src/types/desktop.ts";

class FakeWindow extends EventTarget {
  bindings = new Map<string, (...args: never[]) => unknown>();
  menus: MenuItem[][] = [];
  scripts: string[] = [];
  navigated: string[] = [];
  closed = 0;
  executeError: unknown = null;
  executeResult: unknown = { ok: true, value: true };

  bind(name: string, handler: (...args: never[]) => unknown): void {
    this.bindings.set(name, handler);
  }

  unbind(name: string): void {
    this.bindings.delete(name);
  }

  close(): void {
    this.closed += 1;
  }

  show(): void {}

  hide(): void {}

  focus(): void {}

  navigate(url: string): void {
    this.navigated.push(url);
  }

  executeJs(script: string): Promise<unknown> {
    this.scripts.push(script);
    return this.executeError
      ? Promise.reject(this.executeError)
      : Promise.resolve(this.executeResult);
  }

  setApplicationMenu(menu: MenuItem[]): void {
    this.menus.push(menu);
  }

  setTitle(): void {}
}

function options(
  overrides: Partial<DesktopAppOptions> = {},
): DesktopAppOptions {
  return {
    windowConstructor: FakeWindow as unknown as BrowserWindowConstructor,
    handlers: {} as Handlers,
    port: 4321,
    selftestEnabled: false,
    ...overrides,
  };
}

Deno.test("desktop app builds navigation URLs from the injected server port", () => {
  const app = createDesktopApp(options());

  assertEquals(app.localUrl("/beheer"), "http://127.0.0.1:4321/beheer");
});

Deno.test("desktop app close guard prevents the native close and requests the webview shutdown", () => {
  const app = createDesktopApp(options());
  const window = app.window as FakeWindow;
  const event = new Event("close", { cancelable: true });

  window.dispatchEvent(event);

  assert(event.defaultPrevented, "the native close must be intercepted");
  assertIncludes(window.scripts[0], "window.cvShutdown");
});

Deno.test("desktop app closeApp clears only when requested", async () => {
  let clears = 0;
  const app = createDesktopApp(options({
    clearStoredConcept: () => {
      clears += 1;
      return Promise.resolve();
    },
  }));
  const window = app.window as FakeWindow;

  await app.closeApp(false);
  await app.closeApp(true);

  assertEquals(clears, 1);
  assertEquals(window.closed, 2);
});

Deno.test("desktop app requestShutdown falls back when the webview shutdown is unavailable", async () => {
  let questions = 0;
  const app = createDesktopApp(options({
    confirmFallback: () => {
      questions += 1;
      return false;
    },
  }));
  const window = app.window as FakeWindow;
  window.executeResult = { ok: true, value: false };

  await app.requestShutdown();

  assertEquals(questions, 1);
  assertEquals(window.closed, 1);
});

Deno.test("desktop app requestShutdown uses the confirmed native fallback", async () => {
  let clears = 0;
  const questions: string[] = [];
  const app = createDesktopApp(options({
    clearStoredConcept: () => {
      clears += 1;
      return Promise.resolve();
    },
    confirmFallback: (question) => {
      questions.push(question);
      return true;
    },
  }));
  const window = app.window as FakeWindow;
  window.executeError = new Error("webview unavailable");

  await app.requestShutdown();

  assertEquals(questions.length, 1);
  assertEquals(clears, 1);
  assertEquals(window.closed, 1);
});
