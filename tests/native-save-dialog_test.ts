import { assert, assertEquals, assertIncludes } from "./assert.ts";
import { errorText } from "../src/locales.ts";
import { UI_EN_GB } from "../src/locales/ui-en-GB.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import {
  SAVE_DIALOG_CANCELLED,
  SAVE_DIALOG_COMMAND,
  SAVE_DIALOG_ENV,
} from "../src/constants/save-dialog.ts";
import {
  chooseNativePdfSavePath,
  macOsSaveDialogSpec,
  nativePdfTargetChooser,
  windowsSaveDialogSpec,
} from "../src/runtime/desktop/save-dialog.ts";
import {
  BRITISH_ENGLISH_LOCALE,
  DUTCH_LOCALE,
} from "../src/constants/locale.ts";
import { downloadsDir } from "../src/paths.ts";
import type { CommandOutput, CommandSpec } from "../src/types/save-dialog.ts";

function runner(
  output: CommandOutput,
): {
  run: (spec: CommandSpec) => Promise<CommandOutput>;
  specs: CommandSpec[];
} {
  const specs: CommandSpec[] = [];
  return {
    specs,
    run: (spec) => {
      specs.push(spec);
      return Promise.resolve(output);
    },
  };
}

Deno.test("macOS save dialog spec uses the native chooser, the OS Downloads folder and environment-passed values", () => {
  const spec = macOsSaveDialogSpec("CV - Ada Example - 2026-02-03 0405.pdf");
  const script = spec.args.at(-1) ?? "";

  assertEquals(spec.command, SAVE_DIALOG_COMMAND.macos);
  assertEquals(spec.args[0], "-e");
  assertIncludes(script, "choose file name");
  assertIncludes(script, "path to downloads folder");
  assertIncludes(script, SAVE_DIALOG_ENV.suggestedName);
  assertIncludes(script, UI_EN_GB.saveDialog.prompt);
  assertEquals(
    spec.env[SAVE_DIALOG_ENV.suggestedName],
    "CV - Ada Example - 2026-02-03 0405.pdf",
  );
  assertEquals(spec.env[SAVE_DIALOG_ENV.downloadsDirectory], downloadsDir());
});

Deno.test("macOS save dialog spec uses the active locale prompt", () => {
  const spec = macOsSaveDialogSpec(
    "CV - Ada Example.pdf",
    DUTCH_LOCALE,
  );
  const script = spec.args.at(-1) ?? "";

  assertIncludes(script, UI_NL_NL.saveDialog.prompt);
  assert(!script.includes(UI_EN_GB.saveDialog.prompt));
});

Deno.test("Windows save dialog spec uses the OS save dialog with Downloads as initial directory", () => {
  const spec = windowsSaveDialogSpec("CV - Ada Example.pdf");
  const script = spec.args.at(-1) ?? "";

  assertEquals(spec.command, SAVE_DIALOG_COMMAND.windows);
  assert(spec.args.includes("-Sta"));
  assertIncludes(script, "System.Windows.Forms.SaveFileDialog");
  assertIncludes(script, `$env:${SAVE_DIALOG_ENV.downloadsDirectory}`);
  assertEquals(spec.env[SAVE_DIALOG_ENV.downloadsDirectory], downloadsDir());
});

Deno.test("Windows save dialog spec uses the active locale file type label", () => {
  const spec = windowsSaveDialogSpec(
    "CV - Ada Example.pdf",
    BRITISH_ENGLISH_LOCALE,
  );
  const script = spec.args.at(-1) ?? "";

  assertIncludes(script, `${UI_EN_GB.saveDialog.pdfFilesLabel} (*.pdf)|*.pdf`);
  assert(!script.includes(UI_NL_NL.saveDialog.pdfFilesLabel));
});

Deno.test("the native target chooser passes its locale to the dialog specification", async () => {
  const harness = runner({
    code: 0,
    stdout: "/Users/example/Downloads/CV.pdf\n",
    stderr: "",
  });
  const locales: unknown[] = [];
  const chooser = nativePdfTargetChooser({
    runner: harness.run,
    specFor: (suggestedFileName, locale) => {
      locales.push(locale);
      return macOsSaveDialogSpec(suggestedFileName, locale);
    },
    locale: BRITISH_ENGLISH_LOCALE,
  });

  await chooser("CV - Ada Example.pdf");

  assertEquals(locales, [BRITISH_ENGLISH_LOCALE]);
});

Deno.test("the native chooser returns the chosen path and adds the pdf extension when the dialog omitted it", async () => {
  const harness = runner({
    code: 0,
    stdout: "/Users/example/Downloads/CV - Ada Example\r\n",
    stderr: "",
  });

  const chosen = await chooseNativePdfSavePath({
    suggestedFileName: "CV - Ada Example.pdf",
    runner: harness.run,
    specFor: macOsSaveDialogSpec,
  });

  assertEquals(chosen, "/Users/example/Downloads/CV - Ada Example.pdf");
});

Deno.test("the native chooser maps cancellation to null without treating it as a failure", async () => {
  const harness = runner({
    code: 0,
    stdout: `${SAVE_DIALOG_CANCELLED}\n`,
    stderr: "",
  });

  assertEquals(
    await chooseNativePdfSavePath({
      suggestedFileName: "CV.pdf",
      runner: harness.run,
      specFor: macOsSaveDialogSpec,
    }),
    null,
  );
});

Deno.test("the native chooser reports a failing dialog honestly", async () => {
  const harness = runner({ code: 1, stdout: "", stderr: "dialoogfout" });
  const failure = await chooseNativePdfSavePath({
    suggestedFileName: "CV.pdf",
    runner: harness.run,
    specFor: macOsSaveDialogSpec,
  }).then(
    () => null,
    (error: unknown) => error,
  );

  if (!(failure instanceof Error)) throw new Error("fout ontbreekt");
  assertIncludes(errorText(failure, UI_NL_NL), "dialoogfout");
});

Deno.test("the native target chooser passes the timestamped suggested name to the dialog", async () => {
  const harness = runner({
    code: 0,
    stdout: "/Users/example/Downloads/CV.pdf\n",
    stderr: "",
  });
  const chooser = nativePdfTargetChooser({
    runner: harness.run,
    specFor: macOsSaveDialogSpec,
  });

  assertEquals(
    await chooser("CV - Ada Example.pdf"),
    "/Users/example/Downloads/CV.pdf",
  );
  assertEquals(
    harness.specs[0].env[SAVE_DIALOG_ENV.suggestedName],
    "CV - Ada Example.pdf",
  );
});

Deno.test("desktop build arguments grant only the two dialog helpers and no stale UI include", async () => {
  const { desktopArgs } = await import("../scripts/desktop-launch.ts");
  const args = desktopArgs();
  const denoJson = await Deno.readTextFile("deno.json");

  assert(args.includes("--allow-run=osascript,powershell.exe"));
  assert(!args.includes("src/ui"));
  assertIncludes(denoJson, "--allow-run=osascript,powershell.exe");
});
