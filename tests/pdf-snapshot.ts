import { readContentStreams } from "./pdf-content.ts";
import { sampleResume } from "../scripts/sample-resume.ts";
import type { Resume } from "../src/types/resume.ts";

export const SNAPSHOT_SEPARATOR = "\n=====\n";

export const SNAPSHOT_DIRECTORY = new URL("./snapshots/", import.meta.url);

export function multiPageResume(): Resume {
  return {
    ...sampleResume,
    work: Array.from({ length: 16 }, (_, index) => ({
      name: `Studio ${index + 1}`,
      position: "Marketing Manager",
      startDate: "2020",
      highlights: ["Lead a high-performing marketing team."],
    })),
  };
}

export const SNAPSHOT_RESUMES: Record<string, Resume> = {
  "classic-single-page": sampleResume,
  "classic-multi-page": multiPageResume(),
};

const FONT_SUFFIX = /(\/Helvetica[A-Za-z-]*?)-\d+/g;

const CATALOG_MARKER = "/Type /Catalog";

function isPageContent(stream: string): boolean {
  return !stream.includes(CATALOG_MARKER);
}

function withoutFontSuffix(stream: string): string {
  return stream.replaceAll(FONT_SUFFIX, "$1");
}

export async function contentSnapshot(bytes: Uint8Array): Promise<string> {
  return (await readContentStreams(bytes))
    .filter(isPageContent)
    .map(withoutFontSuffix)
    .join(SNAPSHOT_SEPARATOR);
}

export function snapshotUrl(name: string): URL {
  return new URL(`${name}.txt`, SNAPSHOT_DIRECTORY);
}
