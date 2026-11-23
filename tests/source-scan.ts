import type {
  ScanState,
  SourceFile,
  Violation,
} from "../src/types/conventions.ts";

const ROOT = new URL("../", import.meta.url);
const SCAN_DIRS = ["src", "scripts"];
const SCAN_FILES = ["main.ts"];
const TYPES_DIR = "src/types/";
const ALLOWED_LITERALS: Record<string, string[]> = {
  "src/platform.ts": ["isWindows", "isMacOs"],
};

const ALLOWED_EMPTY_CHECKS: Record<string, string[]> = {
  "src/guards.ts": ["hasContent"],
  "src/ui/helpers.js": ["hasContent"],
};

const TYPE_DECLARATION = /^(?:export\s+)?(?:type|interface)\s+\w+/;
const COMMENT_LINE = /^\s*(?:\/\/|\/\*|\*)/;
const IMPORT_OPEN = /^import\s*(?:type\s*)?\{/;
const IMPORT_CLOSE = /^\}\s*from\s*["']/;
const STRING_COMPARISON = /(?:===|!==)\s*["']/;
const RAW_EMPTY_CHECK =
  /\.length\s*(?:===?\s*0|!==?\s*0|>\s*0|>=\s*1|<=?\s*0)|\.filter\(\s*Boolean\s*\)/;
const FUNCTION_DECLARATION =
  /^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_]+)/;
const ARROW_DECLARATION =
  /^\s*(?:export\s+)?(?:const|let)\s+([A-Za-z0-9_]+)\s*=\s*(?:async\s*)?\(/;
const BLOCK_END = /^\}/;

function isSourceFile(name: string): boolean {
  return name.endsWith(".ts") || name.endsWith(".js");
}

async function collect(directory: string): Promise<SourceFile[]> {
  const files: SourceFile[] = [];
  for await (const entry of Deno.readDir(new URL(directory, ROOT))) {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory) {
      files.push(...await collect(path));
    } else if (isSourceFile(entry.name)) {
      files.push({ path, text: await Deno.readTextFile(new URL(path, ROOT)) });
    }
  }
  return files;
}

export async function readSourceFiles(): Promise<SourceFile[]> {
  const files: SourceFile[] = [];
  for (const directory of SCAN_DIRS) files.push(...await collect(directory));
  for (const name of SCAN_FILES) {
    files.push({
      path: name,
      text: await Deno.readTextFile(new URL(name, ROOT)),
    });
  }
  return files;
}

function violationsOf(
  file: SourceFile,
  isViolation: (line: string, previous: string, state: ScanState) => boolean,
): Violation[] {
  const state: ScanState = { inImport: false, function: "" };
  const violations: Violation[] = [];
  const lines = file.text.split("\n");
  lines.forEach((text, index) => {
    const previous = index === 0 ? "" : lines[index - 1];
    if (isViolation(text, previous, state)) {
      violations.push({ path: file.path, line: index + 1, text: text.trim() });
    }
  });
  return violations;
}

function trackImportBlock(line: string, state: ScanState): void {
  if (IMPORT_OPEN.test(line) && !IMPORT_CLOSE.test(line)) state.inImport = true;
  if (state.inImport && IMPORT_CLOSE.test(line)) state.inImport = false;
}

export function findMisplacedTypes(files: SourceFile[]): Violation[] {
  return files
    .filter((file) =>
      file.path.endsWith(".ts") && !file.path.startsWith(TYPES_DIR)
    )
    .flatMap((file) =>
      violationsOf(file, (line, _previous, state) => {
        trackImportBlock(line, state);
        return !state.inImport && TYPE_DECLARATION.test(line);
      })
    );
}

export function findRawStringComparisons(files: SourceFile[]): Violation[] {
  return files.flatMap((file) =>
    violationsOf(file, (line, _previous, state) => {
      const name = enclosingFunction(line, state);
      if (!STRING_COMPARISON.test(line) || line.includes("typeof ")) {
        return false;
      }
      return !isAllowedLiteral(file.path, name);
    })
  );
}

function enclosingFunction(line: string, state: ScanState): string {
  if (BLOCK_END.test(line)) {
    state.function = "";
    return state.function;
  }
  const declaration = FUNCTION_DECLARATION.exec(line) ??
    ARROW_DECLARATION.exec(line);
  if (declaration) state.function = declaration[1];
  return state.function;
}

function isAllowedLiteral(path: string, name: string): boolean {
  return ALLOWED_LITERALS[path]?.includes(name) ?? false;
}

export function findRawEmptyChecks(files: SourceFile[]): Violation[] {
  return files.flatMap((file) =>
    violationsOf(file, (line, _previous, state) => {
      const name = enclosingFunction(line, state);
      if (!RAW_EMPTY_CHECK.test(line)) return false;
      return !(ALLOWED_EMPTY_CHECKS[file.path]?.includes(name) ?? false);
    })
  );
}

export function findComments(files: SourceFile[]): Violation[] {
  return files.flatMap((file) =>
    file.text.split("\n").flatMap((line, index) =>
      COMMENT_LINE.test(line)
        ? [{ path: file.path, line: index + 1, text: line.trim() }]
        : []
    )
  );
}

export function describeViolations(violations: Violation[]): string {
  return violations
    .map((item) => `  ${item.path}:${item.line}  ${item.text}`)
    .join("\n");
}
