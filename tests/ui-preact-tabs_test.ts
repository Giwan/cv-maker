import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals, assertIncludes } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  renderInto,
} from "./preact-harness.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { TabConflictScreen } from "../src/ui-preact/tab-conflict-screen.tsx";
import { BROWSER_TAB_STATUS } from "../src/constants/browser-tabs.ts";
import { useBrowserTabOwnership } from "../src/ui-preact/use-browser-tab-ownership.ts";
import type {
  BrowserTabCoordinator,
  BrowserTabState,
  BrowserTabStatus,
} from "../src/types/browser-tabs.ts";
import type {
  BrowserTabOwnership,
  BrowserTabOwnershipOptions,
} from "../src/types/ui/tabs.ts";

function buttonWithText(root: Element, text: string): Element {
  const found = [...root.querySelectorAll("button")].find((button) =>
    button.textContent.trim() === text
  ) as Element | undefined;
  if (!found) throw new Error(`knop '${text}' ontbreekt`);
  return found;
}

function tabCoordinatorFixture() {
  let status: BrowserTabStatus = BROWSER_TAB_STATUS.conflict;
  let releases = 0;
  const listeners = new Set<(state: BrowserTabState) => void>();
  const publish = () => {
    listeners.forEach((listener) => listener({ status, sessionId: "tab-two" }));
  };
  const coordinator: BrowserTabCoordinator = {
    snapshot: () => ({ status, sessionId: "tab-two" }),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    claimActive: () => Promise.resolve(status),
    detectConflict: () => Promise.resolve(status),
    takeOver: () => {
      status = BROWSER_TAB_STATUS.writer;
      publish();
      return Promise.resolve(true);
    },
    browseOnly: () => {
      status = BROWSER_TAB_STATUS.browseOnly;
      publish();
    },
    releaseActive: () => {
      releases += 1;
      status = BROWSER_TAB_STATUS.idle;
      publish();
      return Promise.resolve();
    },
    dispose: () => Promise.resolve(),
  };
  return { coordinator, releases: () => releases, status: () => status };
}

function OwnershipProbe(
  { options, holder }: {
    options: BrowserTabOwnershipOptions;
    holder: { current: BrowserTabOwnership | null };
  },
) {
  holder.current = useBrowserTabOwnership(options);
  return null;
}

Deno.test("tab conflict screen: the second tab gets the takeover and browse-only choice", async () => {
  let takeoverCalls = 0;
  let browseCalls = 0;
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(TabConflictScreen as never, {
      onTakeOver: () => {
        takeoverCalls += 1;
        return Promise.resolve(false);
      },
      onBrowseOnly: () => {
        browseCalls += 1;
      },
    }) as never,
  );

  assertIncludes(root.textContent, UI_NL_NL.tabs.conflictTitle);
  await clickIn(buttonWithText(root, UI_NL_NL.tabs.takeoverLabel));
  assertEquals(takeoverCalls, 1);
  const alert = root.querySelector('[role="alert"]');
  assert(alert !== null, "een mislukte overname is zichtbaar");
  assertIncludes(alert?.textContent ?? "", UI_NL_NL.tabs.takeoverFailed);
  await clickIn(buttonWithText(root, UI_NL_NL.tabs.browseLabel));
  assertEquals(browseCalls, 1);
});

Deno.test("tab ownership: takeover without a pending activation keeps the writer lock", async () => {
  const fixture = tabCoordinatorFixture();
  const holder: { current: BrowserTabOwnership | null } = { current: null };
  const doc = createPreactDocument();
  renderInto(
    doc,
    h(OwnershipProbe as never, {
      options: {
        persistentByDefault: false,
        tabCoordinator: fixture.coordinator,
        onUnsupported: () => {},
      },
      holder,
    } as never),
  );
  await flushEffects();
  const ownership = holder.current;
  if (!ownership) throw new Error("tab ownership is niet geïnitialiseerd");

  assertEquals(await ownership.takeOver(), true);

  assertEquals(fixture.releases(), 0);
  assertEquals(fixture.status(), BROWSER_TAB_STATUS.writer);
});
