import { assert, assertEquals, assertIncludes } from "./assert.ts";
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
  assertEquals(
    spec.env[SAVE_DIALOG_ENV.suggestedName],
    "CV - Ada Example - 2026-02-03 0405.pdf",
  );
  assertEquals(spec.env[SAVE_DIALOG_ENV.downloadsDirectory], downloadsDir());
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

Deno.test("the native chooser returns the chosen path and adds the pdf extension when the dialog omitted it", async () => {
  const harness = runner({
    code: 0,
    stdout: "/Users/example/Downloads/CV - Ada Example\r\n",
    stderr: "",
  });

  const chosen = await chooseNativePdfSavePath(
    "CV - Ada Example.pdf",
    harness.run,
    macOsSaveDialogSpec,
  );

  assertEquals(chosen, "/Users/example/Downloads/CV - Ada Example.pdf");
});

Deno.test("the native chooser maps cancellation to null without treating it as a failure", async () => {
  const harness = runner({
    code: 0,
    stdout: `${SAVE_DIALOG_CANCELLED}\n`,
    stderr: "",
  });

  assertEquals(
    await chooseNativePdfSavePath("CV.pdf", harness.run, macOsSaveDialogSpec),
    null,
  );
});

Deno.test("the native chooser reports a failing dialog honestly", async () => {
  const harness = runner({ code: 1, stdout: "", stderr: "dialoogfout" });
  const failure = await chooseNativePdfSavePath(
    "CV.pdf",
    harness.run,
    macOsSaveDialogSpec,
  ).then(
    () => null,
    (error: unknown) => error,
  );

  if (!(failure instanceof Error)) throw new Error("fout ontbreekt");
  assertIncludes(failure.message, "dialoogfout");
});

Deno.test("the native target chooser passes the timestamped suggested name to the dialog", async () => {
  const harness = runner({
    code: 0,
    stdout: "/Users/example/Downloads/CV.pdf\n",
    stderr: "",
  });
  const chooser = nativePdfTargetChooser(harness.run, macOsSaveDialogSpec);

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
