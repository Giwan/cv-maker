import { COMMAND_IO } from "./constants/command.ts";

export function pipedProcessOutput() {
  return {
    stdout: COMMAND_IO.piped,
    stderr: COMMAND_IO.piped,
  } as const;
}

export function inheritedProcessOutput() {
  return {
    stdout: COMMAND_IO.inherit,
    stderr: COMMAND_IO.inherit,
  } as const;
}

export function inheritedProcessIo() {
  return {
    stdin: COMMAND_IO.inherit,
    ...inheritedProcessOutput(),
  } as const;
}

export function decodeProcessOutput(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}
