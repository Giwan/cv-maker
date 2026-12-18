import { assertEquals } from "./assert.ts";
import {
  menuClickId,
  navigateWithWindowLocale,
} from "../src/runtime/desktop/menu-navigation.ts";
import type { BrowserWindow } from "../src/types/desktop.ts";

function windowFixture(
  executeJs: () => Promise<unknown>,
  navigated: string[],
): BrowserWindow {
  return {
    executeJs,
    navigate: (url: string) => navigated.push(url),
  } as unknown as BrowserWindow;
}

Deno.test("menu navigation preserves the locale shown in the webview", async () => {
  const navigated: string[] = [];
  const target = windowFixture(() => Promise.resolve("en-GB"), navigated);

  await navigateWithWindowLocale(target, "http://127.0.0.1:8000/beheer");

  assertEquals(navigated, ["http://127.0.0.1:8000/beheer?lang=en-GB"]);
});

Deno.test("menu navigation unwraps the webview execution envelope", async () => {
  const navigated: string[] = [];
  const target = windowFixture(
    () => Promise.resolve({ ok: true, value: "en-GB" }),
    navigated,
  );

  await navigateWithWindowLocale(target, "http://127.0.0.1:8000/");

  assertEquals(navigated, ["http://127.0.0.1:8000/?lang=en-GB"]);
});

Deno.test("menu navigation falls back to the default locale when the webview locale is unavailable", async () => {
  const navigated: string[] = [];
  const target = windowFixture(
    () => Promise.reject(new Error("not ready")),
    navigated,
  );

  await navigateWithWindowLocale(target, "http://127.0.0.1:8000/");

  assertEquals(navigated, ["http://127.0.0.1:8000/?lang=nl-NL"]);
});

Deno.test("menuClickId reads only a validated event detail", () => {
  const event = new CustomEvent("menuclick", { detail: { id: "wizard" } });
  assertEquals(menuClickId(event), "wizard");
  assertEquals(menuClickId(new Event("menuclick")), undefined);
});
