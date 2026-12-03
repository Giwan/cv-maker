import type {
  ImportReference,
  ScanState,
  SourceFile,
  Violation,
} from "../src/types/conventions.ts";

const ROOT = new URL("../", import.meta.url);
const SCAN_DIRS = ["src", "scripts"];
const SCAN_FILES = ["main.ts", "web-probe/vite-probe.config.js"];
const TYPES_DIR = "src/types/";
const ALLOWED_LITERALS: Record<string, string[]> = {
  "src/platform.ts": ["isWindows", "isMacOs"],
};

const ALLOWED_EMPTY_CHECKS: Record<string, string[]> = {
  "src/guards.ts": ["hasContent"],
  "src/ui/helpers.js": ["hasContent"],
};

const APPLICATION_IMPORT_ALLOWLIST: string[] = [];
const APPLICATION_FORBIDDEN_PROJECT_FILES = [
  "src/env.ts",
  "src/paths.ts",
  "src/platform.ts",
  "src/storage.ts",
  "src/ui-constants.ts",
  "src/ui.ts",
];
const APPLICATION_FORBIDDEN_PROJECT_PREFIXES = [
  "src/runtime/",
  "src/store/",
  "src/ui/",
];
const PDF_FORBIDDEN_PROJECT_FILES = ["src/ui-constants.ts", "src/ui.ts"];
const PDF_FORBIDDEN_PROJECT_PREFIXES = ["src/ui/"];
const FILESYSTEM_MODULES = [
  "jsr:@std/fs",
  "jsr:@std/path",
  "node:fs",
  "node:path",
];
const DOM_FRAMEWORK_MODULES = [
  "deno-dom",
  "jsr:@b-fuze/deno-dom",
  "preact",
  "react",
  "solid-js",
  "svelte",
  "vue",
];

const TYPE_DECLARATION = /^(?:export\s+)?(?:type|interface)\s+\w+/;
const COMMENT_LINE = /^\s*(?:\/\/|\/\*|\*|\{\s*\/\*)/;
const IMPORT_START = /^\s*import\s/;
const IMPORT_COMPLETE = /(?:\bfrom\s*|^\s*import\s*)["'][^"']+["']\s*;?\s*$/;
const MODULE_START = /^\s*import\s|^\s*export\s+(?:type\s*)?[\{*]/;
const FROM_MODULE = /\bfrom\s*["']([^"']+)["']/;
const SIDE_EFFECT_MODULE = /^\s*import\s*["']([^"']+)["']/;
const DYNAMIC_MODULE = /\bimport\(\s*["']([^"']+)["']\s*\)/;
const STATEMENT_END = /;\s*$/;
const STRING_COMPARISON = /(?:===|!==)\s*["']/;
const RAW_EMPTY_CHECK =
  /\.length\s*(?:===?\s*0|!==?\s*0|>\s*0|>=\s*1|<=?\s*0)|\.filter\(\s*Boolean\s*\)/;
const FUNCTION_DECLARATION =
  /^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_]+)/;
const ARROW_DECLARATION =
  /^\s*(?:export\s+)?(?:const|let)\s+([A-Za-z0-9_]+)\s*=\s*(?:async\s*)?\(/;
const BLOCK_END = /^\}/;

export function isScannableSourceFile(name: string): boolean {
  return name.endsWith(".ts") || name.endsWith(".tsx") ||
    name.endsWith(".js");
}

function isTypeScriptFile(path: string): boolean {
  return path.endsWith(".ts") || path.endsWith(".tsx");
}

async function collect(directory: string): Promise<SourceFile[]> {
  const files: SourceFile[] = [];
  for await (const entry of Deno.readDir(new URL(directory, ROOT))) {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory) {
      files.push(...await collect(path));
    } else if (isScannableSourceFile(entry.name)) {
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
  if (!state.inImport && IMPORT_START.test(line)) {
    state.inImport = !IMPORT_COMPLETE.test(line);
    return;
  }
  if (state.inImport && IMPORT_COMPLETE.test(line)) state.inImport = false;
}

export function findMisplacedTypes(files: SourceFile[]): Violation[] {
  return files
    .filter((file) =>
      isTypeScriptFile(file.path) && !file.path.startsWith(TYPES_DIR)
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

function specifierOnModuleLine(line: string): string | null {
  return FROM_MODULE.exec(line)?.[1] ?? SIDE_EFFECT_MODULE.exec(line)?.[1] ??
    null;
}

export function importReferences(file: SourceFile): ImportReference[] {
  const references: ImportReference[] = [];
  let inModuleImport = false;
  file.text.split("\n").forEach((line, index) => {
    const dynamic = DYNAMIC_MODULE.exec(line);
    if (dynamic) references.push({ specifier: dynamic[1], line: index + 1 });
    const startsModuleImport = MODULE_START.test(line);
    if (!inModuleImport && !startsModuleImport) return;
    const specifier = specifierOnModuleLine(line);
    if (specifier) references.push({ specifier, line: index + 1 });
    if (!inModuleImport && startsModuleImport) inModuleImport = !specifier;
    if (inModuleImport && specifier) inModuleImport = false;
    if (!specifier && STATEMENT_END.test(line)) inModuleImport = false;
  });
  return references;
}

function isRelativeSpecifier(specifier: string): boolean {
  return specifier.startsWith("./") || specifier.startsWith("../");
}

export function resolveImportPath(
  importerPath: string,
  specifier: string,
): string {
  if (!isRelativeSpecifier(specifier)) return specifier;
  const parts = importerPath.split("/").slice(0, -1);
  for (const part of specifier.split("/")) {
    if (part === ".") continue;
    if (part === "..") {
      parts.pop();
    } else {
      parts.push(part);
    }
  }
  return parts.join("/");
}

export function dependencyClosure(
  files: SourceFile[],
  roots: string[],
): string[] {
  const byPath = new Map(files.map((file) => [file.path, file]));
  const seen = new Set<string>();
  const queue = [...roots];
  while (queue.length > 0) {
    const path = queue.shift() as string;
    if (seen.has(path)) continue;
    seen.add(path);
    const file = byPath.get(path);
    if (!file) continue;
    for (const reference of importReferences(file)) {
      const resolved = resolveImportPath(file.path, reference.specifier);
      if (byPath.has(resolved) && !seen.has(resolved)) queue.push(resolved);
    }
  }
  return [...seen].sort();
}

function matchesModule(specifier: string, modules: string[]): boolean {
  return modules.some((name) =>
    specifier === name || specifier.startsWith(`${name}/`)
  );
}

function matchesProjectFile(path: string, files: string[]): boolean {
  return files.includes(path);
}

function matchesProjectPrefix(path: string, prefixes: string[]): boolean {
  return prefixes.some((prefix) => path.startsWith(prefix));
}

function isAllowlisted(path: string, specifier: string): boolean {
  return APPLICATION_IMPORT_ALLOWLIST.includes(path) ||
    APPLICATION_IMPORT_ALLOWLIST.includes(specifier);
}

function isApplicationForbidden(specifier: string, path: string): boolean {
  if (isAllowlisted(path, specifier)) return false;
  return matchesProjectFile(path, APPLICATION_FORBIDDEN_PROJECT_FILES) ||
    matchesProjectPrefix(path, APPLICATION_FORBIDDEN_PROJECT_PREFIXES) ||
    matchesModule(specifier, FILESYSTEM_MODULES) ||
    matchesModule(specifier, DOM_FRAMEWORK_MODULES);
}

function isPdfForbidden(specifier: string, path: string): boolean {
  return matchesProjectFile(path, PDF_FORBIDDEN_PROJECT_FILES) ||
    matchesProjectPrefix(path, PDF_FORBIDDEN_PROJECT_PREFIXES) ||
    matchesModule(specifier, DOM_FRAMEWORK_MODULES);
}

function boundaryViolations(
  files: SourceFile[],
  roots: string[],
  isForbidden: (specifier: string, path: string) => boolean,
): Violation[] {
  const byPath = new Map(files.map((file) => [file.path, file]));
  return dependencyClosure(files, roots).flatMap((path) => {
    const file = byPath.get(path);
    if (!file) return [];
    const lines = file.text.split("\n");
    return importReferences(file)
      .filter((reference) =>
        isForbidden(
          reference.specifier,
          resolveImportPath(file.path, reference.specifier),
        )
      )
      .map((reference) => ({
        path: file.path,
        line: reference.line,
        text: lines[reference.line - 1].trim(),
      }));
  });
}

function applicationRoots(files: SourceFile[]): string[] {
  return files
    .map((file) => file.path)
    .filter((path) => path.startsWith("src/application/"));
}

function pdfRoots(files: SourceFile[]): string[] {
  return files
    .map((file) => file.path)
    .filter((path) => path === "src/pdf.ts" || path.startsWith("src/pdf/"));
}

export function findApplicationBoundaryViolations(
  files: SourceFile[],
): Violation[] {
  return boundaryViolations(
    files,
    applicationRoots(files),
    isApplicationForbidden,
  );
}

export function findPdfBoundaryViolations(files: SourceFile[]): Violation[] {
  return boundaryViolations(files, pdfRoots(files), isPdfForbidden);
}

export function describeViolations(violations: Violation[]): string {
  return violations
    .map((item) => `  ${item.path}:${item.line}  ${item.text}`)
    .join("\n");
}
