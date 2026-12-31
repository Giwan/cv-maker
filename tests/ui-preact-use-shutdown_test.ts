import { h } from "preact";
import { assert, assertEquals } from "./assert.ts";
import { BRITISH_ENGLISH_LOCALE } from "../src/constants/locale.ts";
import { SCREEN } from "../src/constants/screens.ts";
import { CV_SHUTDOWN_GLOBAL } from "../src/constants/shutdown.ts";
import { errorText } from "../src/locales.ts";
import { UI_EN_GB } from "../src/locales/ui-en-GB.ts";
import { useShutdown } from "../src/ui-preact/use-shutdown.ts";
import type {
  SaveCoordinator,
  SessionController,
} from "../src/types/application.ts";
import type { WizardScreen } from "../src/types/ui/screens.ts";
import type { StartPort } from "../src/types/ui/start.ts";
import type { ShutdownPort } from "../src/types/ui/shutdown.ts";
import type { WizardScreenSetter } from "../src/types/ui/wizard-boot.ts";
import type { AppSession } from "../src/types/ui/wizard.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  renderInto,
} from "./preact-harness.ts";

function sessionFixture(overrides: {
  shutdownPort?: ShutdownPort | null;
  saveCoordinator?: SaveCoordinator | null;
  startPort?: StartPort | null;
} = {}): AppSession {
  return {
    controller: {} as SessionController,
    saveCoordinator: overrides.saveCoordinator ?? null,
    persistentByDefault: false,
    browserStorage: null,
    tabCoordinator: null,
    startPort: overrides.startPort ?? null,
    shutdownPort: overrides.shutdownPort ?? null,
    photo: null,
    preview: null,
    exportServices: null,
  };
}

function screenSetter(initial: WizardScreen) {
  let current = initial;
  const setScreen: WizardScreenSetter = (update) => {
    current = typeof update === "function" ? update(current) : update;
  };
  return { setScreen, current: () => current };
}

function ShutdownHarness(props: {
  session: AppSession;
  setScreen: WizardScreenSetter;
}) {
  const shutdown = useShutdown({
    session: props.session,
    setScreen: props.setScreen,
  });
  return h("div", {}, [
    h("p", { class: "shutdown-error" }, shutdown.error ?? ""),
    h(
      "button",
      { class: "close-clear", onClick: () => shutdown.closeWith(true) },
      "clear",
    ),
    h(
      "button",
      { class: "close-keep", onClick: () => shutdown.closeWith(false) },
      "keep",
    ),
    h("button", { class: "back", onClick: shutdown.backFromShutdown }, "back"),
  ]);
}

function shutdownTarget(): Record<string, unknown> {
  return globalThis as Record<string, unknown>;
}

Deno.test("useShutdown: registers and removes the native shutdown handler", async () => {
  const doc = createPreactDocument();
  const screen = screenSetter(SCREEN.wizard);
  const target = shutdownTarget();
  delete target[CV_SHUTDOWN_GLOBAL];
  try {
    renderInto(
      doc,
      h(ShutdownHarness, {
        session: sessionFixture({
          shutdownPort: { close: () => Promise.resolve() },
        }),
        setScreen: screen.setScreen,
      }),
      BRITISH_ENGLISH_LOCALE,
    );
    await flushEffects();

    const handler = target[CV_SHUTDOWN_GLOBAL];
    assertEquals(
      typeof handler,
      "function",
      "the native handler must be registered",
    );
    (handler as () => void)();
    await flushEffects();
    assertEquals(
      screen.current(),
      SCREEN.shutdown,
      "the handler must open the shutdown screen",
    );

    renderInto(doc, h("div", {}, "other"), BRITISH_ENGLISH_LOCALE);
    await flushEffects();
    assertEquals(
      target[CV_SHUTDOWN_GLOBAL],
      undefined,
      "unmount must remove the handler",
    );
  } finally {
    delete target[CV_SHUTDOWN_GLOBAL];
  }
});

Deno.test("useShutdown: does nothing without a shutdown port", async () => {
  const doc = createPreactDocument();
  const screen = screenSetter(SCREEN.wizard);
  const target = shutdownTarget();
  delete target[CV_SHUTDOWN_GLOBAL];
  const root = renderInto(
    doc,
    h(ShutdownHarness, {
      session: sessionFixture({ shutdownPort: null }),
      setScreen: screen.setScreen,
    }),
    BRITISH_ENGLISH_LOCALE,
  );
  await flushEffects();

  assertEquals(
    target[CV_SHUTDOWN_GLOBAL],
    undefined,
    "no port means no native handler",
  );
  await clickIn(root.querySelector(".close-clear"));
  assertEquals(
    screen.current(),
    SCREEN.wizard,
    "closing without a port must not change the screen",
  );
  assertEquals(
    root.querySelector(".shutdown-error")?.textContent,
    "",
    "closing without a port must not show an error",
  );
});

Deno.test("useShutdown: closeWith(true) saves, clears and closes", async () => {
  const doc = createPreactDocument();
  const screen = screenSetter(SCREEN.shutdown);
  const calls: string[] = [];
  const saveCoordinator: SaveCoordinator = {
    saveNow: () => {
      calls.push("saveNow");
      return Promise.resolve();
    },
    cancelPending: () => {
      calls.push("cancelPending");
    },
    dispose: () => {},
  };
  const startPort: StartPort = {
    loadConcept: () => Promise.resolve(null),
    clearConcept: () => {
      calls.push("clearConcept");
      return Promise.resolve();
    },
  };
  const shutdownPort: ShutdownPort = {
    close: (clear) => {
      calls.push(`close:${clear}`);
      return Promise.resolve();
    },
  };
  const root = renderInto(
    doc,
    h(ShutdownHarness, {
      session: sessionFixture({ shutdownPort, saveCoordinator, startPort }),
      setScreen: screen.setScreen,
    }),
    BRITISH_ENGLISH_LOCALE,
  );
  await flushEffects();

  await clickIn(root.querySelector(".close-clear"));
  assertEquals(calls, [
    "saveNow",
    "cancelPending",
    "clearConcept",
    "close:true",
  ]);
  assertEquals(
    root.querySelector(".shutdown-error")?.textContent,
    "",
    "a successful close must not show an error",
  );
});

Deno.test("useShutdown: closeWith(false) keeps the stored concept", async () => {
  const doc = createPreactDocument();
  const screen = screenSetter(SCREEN.shutdown);
  const calls: string[] = [];
  const saveCoordinator: SaveCoordinator = {
    saveNow: () => {
      calls.push("saveNow");
      return Promise.resolve();
    },
    cancelPending: () => {
      calls.push("cancelPending");
    },
    dispose: () => {},
  };
  const startPort: StartPort = {
    loadConcept: () => Promise.resolve(null),
    clearConcept: () => {
      calls.push("clearConcept");
      return Promise.resolve();
    },
  };
  const root = renderInto(
    doc,
    h(ShutdownHarness, {
      session: sessionFixture({
        shutdownPort: {
          close: (clear) => {
            calls.push(`close:${clear}`);
            return Promise.resolve();
          },
        },
        saveCoordinator,
        startPort,
      }),
      setScreen: screen.setScreen,
    }),
    BRITISH_ENGLISH_LOCALE,
  );
  await flushEffects();

  await clickIn(root.querySelector(".close-keep"));
  assertEquals(calls, ["saveNow", "close:false"]);
});

Deno.test("useShutdown: a failed close shows the error", async () => {
  const doc = createPreactDocument();
  const screen = screenSetter(SCREEN.shutdown);
  const cause = new Error("boom");
  const target = shutdownTarget();
  const previousConfirm = target.confirm;
  delete target.confirm;
  try {
    const root = renderInto(
      doc,
      h(ShutdownHarness, {
        session: sessionFixture({
          shutdownPort: { close: () => Promise.reject(cause) },
        }),
        setScreen: screen.setScreen,
      }),
      BRITISH_ENGLISH_LOCALE,
    );
    await flushEffects();

    await clickIn(root.querySelector(".close-keep"));
    const expected = UI_EN_GB.shutdown.failedText(errorText(cause, UI_EN_GB));
    assert(
      root.querySelector(".shutdown-error")?.textContent.includes(expected),
      "a failed close must show the error",
    );
  } finally {
    if (previousConfirm === undefined) delete target.confirm;
    else target.confirm = previousConfirm;
  }
});

Deno.test("useShutdown: backFromShutdown returns to the previous screen", async () => {
  const doc = createPreactDocument();
  const screen = screenSetter(SCREEN.wizard);
  const target = shutdownTarget();
  delete target[CV_SHUTDOWN_GLOBAL];
  try {
    const root = renderInto(
      doc,
      h(ShutdownHarness, {
        session: sessionFixture({
          shutdownPort: { close: () => Promise.resolve() },
        }),
        setScreen: screen.setScreen,
      }),
      BRITISH_ENGLISH_LOCALE,
    );
    await flushEffects();

    (target[CV_SHUTDOWN_GLOBAL] as () => void)();
    await flushEffects();
    assertEquals(screen.current(), SCREEN.shutdown);

    await clickIn(root.querySelector(".back"));
    assertEquals(
      screen.current(),
      SCREEN.wizard,
      "back must return to the screen before shutdown",
    );
  } finally {
    delete target[CV_SHUTDOWN_GLOBAL];
  }
});
