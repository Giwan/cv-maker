import { systemClock } from "./clock.ts";

const MAX_FILE_NAME_LENGTH = 80;

export function safeFileName(value: unknown): string {
  const name = String(value ?? "").trim() || "CV";
  return name.replace(/[\\/:*?"<>|]/g, "-").slice(0, MAX_FILE_NAME_LENGTH);
}

export function timestamp(now = systemClock.now()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${
    pad(now.getDate())
  } ${pad(now.getHours())}${pad(now.getMinutes())}`;
}
