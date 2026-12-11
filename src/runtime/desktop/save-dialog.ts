import {
  PDF_SAVE_FILTER,
  SAVE_DIALOG_CANCELLED,
  SAVE_DIALOG_COMMAND,
  SAVE_DIALOG_ENV,
  SAVE_DIALOG_PROMPT,
} from "../../constants/save-dialog.ts";
import { POWERSHELL_FLAG } from "../../constants/command.ts";
import { PDF_FILE_EXTENSION } from "../../constants/pdf.ts";
import { assert, hasContent } from "../../guards.ts";
import { downloadsDir } from "../../paths.ts";
import { isMacOs, isWindows } from "../../platform.ts";
import { decodeProcessOutput, pipedProcessOutput } from "../../process-io.ts";
import type {
  CommandOutput,
  CommandRunner,
  CommandSpec,
  PdfSaveTargetChooser,
  SaveDialogSpecFactory,
} from "../../types/save-dialog.ts";

function macOsScript(): string {
  return `set defaultName to system attribute "${SAVE_DIALOG_ENV.suggestedName}"
try
  set chosenFile to choose file name with prompt "${SAVE_DIALOG_PROMPT}" default name defaultName default location (path to downloads folder)
  return POSIX path of chosenFile
on error number -128
  return "${SAVE_DIALOG_CANCELLED}"
end try`;
}

function windowsScript(): string {
  return `Add-Type -AssemblyName System.Windows.Forms
$dialog = New-Object System.Windows.Forms.SaveFileDialog
$dialog.Filter = '${PDF_SAVE_FILTER}'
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

export function macOsSaveDialogSpec(suggestedFileName: string): CommandSpec {
  return {
    command: SAVE_DIALOG_COMMAND.macos,
    args: ["-e", macOsScript()],
    env: dialogEnvironment(suggestedFileName),
  };
}

export function windowsSaveDialogSpec(suggestedFileName: string): CommandSpec {
  return {
    command: SAVE_DIALOG_COMMAND.windows,
    args: [
      POWERSHELL_FLAG.noProfile,
      POWERSHELL_FLAG.nonInteractive,
      POWERSHELL_FLAG.sta,
      POWERSHELL_FLAG.command,
      windowsScript(),
    ],
    env: dialogEnvironment(suggestedFileName),
  };
}

function saveDialogSpec(suggestedFileName: string): CommandSpec {
  if (isMacOs()) return macOsSaveDialogSpec(suggestedFileName);
  if (isWindows()) return windowsSaveDialogSpec(suggestedFileName);
  throw new Error(
    "Opslaan via een dialoogvenster werkt hier niet.",
  );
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
  const detail = hasContent(output.stderr)
    ? output.stderr.trim()
    : "onbekende fout";
  return new Error(`Het native opslaan-dialoogvenster is mislukt: ${detail}`);
}

function finalOutputLine(stdout: string): string {
  const lines = stdout.split(/\r?\n/).map((line) => line.trim()).filter(
    hasContent,
  );
  return lines.at(-1) ?? "";
}

function withPdfExtension(path: string): string {
  const extension = `.${PDF_FILE_EXTENSION}`;
  return path.toLowerCase().endsWith(extension) ? path : `${path}${extension}`;
}

export async function chooseNativePdfSavePath(
  suggestedFileName: string,
  runner: CommandRunner = denoCommandRunner,
  specFor: SaveDialogSpecFactory = saveDialogSpec,
): Promise<string | null> {
  const output = await runner(specFor(suggestedFileName));
  if (output.code !== 0) throw commandFailure(output);
  const chosen = finalOutputLine(output.stdout);
  if (Object.is(chosen, SAVE_DIALOG_CANCELLED)) return null;
  assert(
    hasContent(chosen),
    "Het opslaan-dialoogvenster gaf geen locatie terug.",
  );
  return withPdfExtension(chosen);
}

export function nativePdfTargetChooser(
  runner: CommandRunner = denoCommandRunner,
  specFor: SaveDialogSpecFactory = saveDialogSpec,
): PdfSaveTargetChooser {
  return (suggestedFileName) =>
    chooseNativePdfSavePath(suggestedFileName, runner, specFor);
}
