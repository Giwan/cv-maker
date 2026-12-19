import { codedError } from "../../coded-error.ts";
import { UI_ERROR } from "../../constants/errors.ts";
import {
  SAVE_DIALOG_CANCELLED,
  SAVE_DIALOG_COMMAND,
  SAVE_DIALOG_ENV,
} from "../../constants/save-dialog.ts";
import { DEFAULT_LOCALE } from "../../constants/locale.ts";
import { POWERSHELL_FLAG } from "../../constants/command.ts";
import { PDF_FILE_EXTENSION } from "../../constants/pdf.ts";
import { assert, hasContent, orElse } from "../../guards.ts";
import { downloadsDir } from "../../paths.ts";
import { isMacOs, isWindows } from "../../platform.ts";
import { decodeProcessOutput, pipedProcessOutput } from "../../process-io.ts";
import { stringsFor } from "../../locales.ts";
import type { Locale } from "../../types/locale.ts";
import type {
  CommandOutput,
  CommandRunner,
  CommandSpec,
  NativePdfSavePathOptions,
  NativePdfTargetChooserOptions,
  PdfSaveTargetChooser,
} from "../../types/save-dialog.ts";

function appleScriptText(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
}

function powerShellText(value: string): string {
  return value.replaceAll("'", "''");
}

function pdfFilePattern(): string {
  return `*.${PDF_FILE_EXTENSION}`;
}

function pdfSaveFilter(label: string): string {
  const pattern = pdfFilePattern();
  return `${label} (${pattern})|${pattern}`;
}

function macOsScript(locale: Locale): string {
  const prompt = appleScriptText(stringsFor(locale).saveDialog.prompt);
  return `set defaultName to system attribute "${SAVE_DIALOG_ENV.suggestedName}"
try
  set chosenFile to choose file name with prompt "${prompt}" default name defaultName default location (path to downloads folder)
  return POSIX path of chosenFile
on error number -128
  return "${SAVE_DIALOG_CANCELLED}"
end try`;
}

function windowsScript(locale: Locale): string {
  const filter = powerShellText(
    pdfSaveFilter(stringsFor(locale).saveDialog.pdfFilesLabel),
  );
  return `Add-Type -AssemblyName System.Windows.Forms
$dialog = New-Object System.Windows.Forms.SaveFileDialog
$dialog.Filter = '${filter}'
$dialog.DefaultExt = '.${PDF_FILE_EXTENSION}'
$dialog.AddExtension = $true
$dialog.OverwritePrompt = $true
$dialog.FileName = $env:${SAVE_DIALOG_ENV.suggestedName}
$dialog.InitialDirectory = $env:${SAVE_DIALOG_ENV.downloadsDirectory}
$result = $dialog.ShowDialog()
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
if ($result -eq [System.Windows.Forms.DialogResult]::OK) {
  Write-Output $dialog.FileName
} else {
  Write-Output '${SAVE_DIALOG_CANCELLED}'
}`;
}

function dialogEnvironment(suggestedFileName: string): Record<string, string> {
  return {
    [SAVE_DIALOG_ENV.suggestedName]: suggestedFileName,
    [SAVE_DIALOG_ENV.downloadsDirectory]: downloadsDir(),
  };
}

export function macOsSaveDialogSpec(
  suggestedFileName: string,
  locale: Locale = DEFAULT_LOCALE,
): CommandSpec {
  return {
    command: SAVE_DIALOG_COMMAND.macos,
    args: ["-e", macOsScript(locale)],
    env: dialogEnvironment(suggestedFileName),
  };
}

export function windowsSaveDialogSpec(
  suggestedFileName: string,
  locale: Locale = DEFAULT_LOCALE,
): CommandSpec {
  return {
    command: SAVE_DIALOG_COMMAND.windows,
    args: [
      POWERSHELL_FLAG.noProfile,
      POWERSHELL_FLAG.nonInteractive,
      POWERSHELL_FLAG.sta,
      POWERSHELL_FLAG.command,
      windowsScript(locale),
    ],
    env: dialogEnvironment(suggestedFileName),
  };
}

function saveDialogSpec(
  suggestedFileName: string,
  locale: Locale = DEFAULT_LOCALE,
): CommandSpec {
  if (isMacOs()) return macOsSaveDialogSpec(suggestedFileName, locale);
  if (isWindows()) return windowsSaveDialogSpec(suggestedFileName, locale);
  throw codedError(UI_ERROR.saveDialogUnavailable);
}

export const denoCommandRunner: CommandRunner = async (spec) => {
  const output = await new Deno.Command(spec.command, {
    args: spec.args,
    env: spec.env,
    ...pipedProcessOutput(),
  }).output();
  return {
    code: output.code,
    stdout: decodeProcessOutput(output.stdout),
    stderr: decodeProcessOutput(output.stderr),
  };
};

function commandFailure(output: CommandOutput): Error {
  const params = hasContent(output.stderr)
    ? { detail: output.stderr.trim() }
    : undefined;
  return codedError(UI_ERROR.saveDialogFailed, params);
}

function finalOutputLine(stdout: string): string {
  const lines = stdout.split(/\r?\n/).map((line) => line.trim()).filter(
    hasContent,
  );
  return orElse(lines.at(-1), "");
}

function withPdfExtension(path: string): string {
  const extension = `.${PDF_FILE_EXTENSION}`;
  return path.toLowerCase().endsWith(extension) ? path : `${path}${extension}`;
}

export async function chooseNativePdfSavePath(
  options: NativePdfSavePathOptions,
): Promise<string | null> {
  const runner = options.runner ?? denoCommandRunner;
  const specFor = options.specFor ?? saveDialogSpec;
  const locale = options.locale ?? DEFAULT_LOCALE;
  const output = await runner(specFor(options.suggestedFileName, locale));
  if (output.code !== 0) throw commandFailure(output);
  const chosen = finalOutputLine(output.stdout);
  if (Object.is(chosen, SAVE_DIALOG_CANCELLED)) return null;
  assert(
    hasContent(chosen),
    codedError(UI_ERROR.saveDialogNoLocation),
  );
  return withPdfExtension(chosen);
}

export function nativePdfTargetChooser(
  options: NativePdfTargetChooserOptions = {},
): PdfSaveTargetChooser {
  const runner = options.runner ?? denoCommandRunner;
  const specFor = options.specFor ?? saveDialogSpec;
  const locale = options.locale ?? DEFAULT_LOCALE;
  return (suggestedFileName) =>
    chooseNativePdfSavePath({ suggestedFileName, runner, specFor, locale });
}
