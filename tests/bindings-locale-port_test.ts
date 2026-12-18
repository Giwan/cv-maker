import { assert, assertEquals } from "./assert.ts";
import {
  BRITISH_ENGLISH_LOCALE,
  DUTCH_LOCALE,
} from "../src/constants/locale.ts";
import {
  publishNativeUiLocale,
  syncNativeUiLocale,
} from "../src/runtime/desktop/bindings-locale-port.ts";
import type { Locale } from "../src/types/locale.ts";

Deno.test("syncNativeUiLocale is a no-op without the desktop binding", async () => {
  await syncNativeUiLocale(BRITISH_ENGLISH_LOCALE, null);
});

Deno.test("syncNativeUiLocale forwards the active locale to the desktop binding", async () => {
  const received: Locale[] = [];
  await syncNativeUiLocale(BRITISH_ENGLISH_LOCALE, ({ locale }) => {
    received.push(locale);
    return Promise.resolve({ ok: true });
  });

  assertEquals(received, [BRITISH_ENGLISH_LOCALE]);
});

Deno.test("publishNativeUiLocale serialises locale publications", async () => {
  const received: Locale[] = [];
  const resolvers: Array<(value: { ok: true }) => void> = [];
  const binding = ({ locale }: { locale: Locale }) => {
    received.push(locale);
    return new Promise<{ ok: true }>((resolve) => resolvers.push(resolve));
  };

  const first = publishNativeUiLocale(DUTCH_LOCALE, binding);
  const second = publishNativeUiLocale(BRITISH_ENGLISH_LOCALE, binding);
  await new Promise((resolve) => setTimeout(resolve, 0));

  assertEquals(received, [DUTCH_LOCALE]);
  resolvers[0]({ ok: true });
  await first;
  await new Promise((resolve) => setTimeout(resolve, 0));
  assertEquals(received, [DUTCH_LOCALE, BRITISH_ENGLISH_LOCALE]);
  resolvers[1]({ ok: true });
  await second;
});

Deno.test("publishNativeUiLocale reports failure without blocking later locales", async () => {
  const received: Locale[] = [];
  let fail = true;
  const binding = ({ locale }: { locale: Locale }) => {
    if (fail) return Promise.reject(new Error("native unavailable"));
    received.push(locale);
    return Promise.resolve({ ok: true as const });
  };

  let rejected = false;
  await publishNativeUiLocale(DUTCH_LOCALE, binding).catch(() => {
    rejected = true;
  });
  fail = false;
  await publishNativeUiLocale(BRITISH_ENGLISH_LOCALE, binding);

  assert(rejected);
  assertEquals(received, [BRITISH_ENGLISH_LOCALE]);
});
