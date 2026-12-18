import type { Locale } from "./locale.ts";

export interface CommandSpec {
  command: string;
  args: string[];
  env: Record<string, string>;
}

export interface CommandOutput {
  code: number;
  stdout: string;
  stderr: string;
}

export type CommandRunner = (spec: CommandSpec) => Promise<CommandOutput>;

export type SaveDialogSpecFactory = (
  suggestedFileName: string,
  locale?: Locale,
) => CommandSpec;

export type PdfSaveTargetChooser = (
  suggestedFileName: string,
) => Promise<string | null>;

export interface NativePdfSavePathOptions {
  suggestedFileName: string;
  runner?: CommandRunner;
  specFor?: SaveDialogSpecFactory;
  locale?: Locale;
}

export interface NativePdfTargetChooserOptions {
  runner?: CommandRunner;
  specFor?: SaveDialogSpecFactory;
  locale?: Locale;
}
