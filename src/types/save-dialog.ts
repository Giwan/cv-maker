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

export type PdfSaveTargetChooser = (
  suggestedFileName: string,
) => Promise<string | null>;
