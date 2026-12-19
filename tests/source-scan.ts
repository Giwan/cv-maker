import type {
  CssColourScanState,
  ImportReference,
  LiteralReference,
  ScanState,
  SourceFile,
  SourceLine,
  Violation,
} from "../src/types/conventions.ts";

const ROOT = new URL("../", import.meta.url);
const SCAN_DIRS = ["src", "scripts"];
const SCAN_FILES = ["main.ts", "web/vite.config.js"];
const TYPES_DIR = "src/types/";
const ICONS_CONSTANTS_FILE = "src/constants/icons.ts";
const ALLOWED_LITERALS: Record<string, string[]> = {
  "src/platform.ts": ["isWindows", "isMacOs"],
};

const ALLOWED_EMPTY_CHECKS: Record<string, string[]> = {
  "src/guards.ts": ["hasContent"],
};

const RAW_TYPEOF_STRING = /\btypeof\s+[\w$.[\]]+\s*[=!]==\s*"string"/;
const ALLOWED_TYPE_CHECKS: Record<string, string[]> = {
  "src/guards.ts": ["isString"],
};

const APPLICATION_IMPORT_ALLOWLIST: string[] = [];
const APPLICATION_FORBIDDEN_PROJECT_FILES = [
  "src/env.ts",
  "src/paths.ts",
  "src/platform.ts",
  "src/storage.ts",
  "src/ui.ts",
];
const APPLICATION_FORBIDDEN_PROJECT_PREFIXES = [
  "src/runtime/",
  "src/store/",
  "src/ui/",
];
const PDF_FORBIDDEN_PROJECT_FILES = ["src/ui.ts"];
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

const CSS_NAMED_COLOUR_KEYWORDS = [
  "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue",
  "blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson",
  "cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen",
  "darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet",
  "deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro",
  "ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred",
  "indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan",
  "lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey",
  "lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid",
  "mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin",
  "navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen",
  "paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple",
  "red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver",
  "skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle",
  "tomato turquoise violet wheat white whitesmoke yellow yellowgreen",
].join(" ").split(" ");
const CSS_NAMED_COLOUR = new RegExp(
  `(?:^|[^-\\w])(?:${CSS_NAMED_COLOUR_KEYWORDS.join("|")})(?![-\\w])`,
  "i",
);
const CSS_CUSTOM_PROPERTY = /^\s*--[A-Za-z0-9-]+\s*:/;
const CSS_ROOT_START = /^\s*:root\s*\{/;
const CSS_HEX_COLOUR = /#[0-9a-f]{3,8}\b/i;
const CSS_COLOUR_FUNCTION =
  /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\s*\(/i;

const ICON_PATH_CONSTANT = /^export const [A-Z0-9_]*ICON_PATH\s*=/;
const TYPE_DECLARATION = /^(?:export\s+)?(?:type|interface)\s+\w+/;
const COMMENT_LINE = /^\s*(?:\/\/|\/\*|\*|\{\s*\/\*)/;
const IMPORT_START = /^\s*import\s/;
const IMPORT_COMPLETE = /(?:\bfrom\s*|^\s*import\s*)["'][^"']+["']\s*;?\s*$/;
const MODULE_START = /^\s*import\s|^\s*export\s+(?:type\s*)?[\{*]/;
const FROM_MODULE = /\bfrom\s*["']([^"']+)["']/;
const SIDE_EFFECT_MODULE = /^\s*import\s*["']([^"']+)["']/;
const DYNAMIC_MODULE = /\bimport\(\s*["']([^"']+)["']\s*\)/g;
const QUOTED_LITERAL = /(["'])((?:\\.|(?!\1).){2,120})\1/g;
const STATEMENT_END = /;\s*$/;
const STRING_COMPARISON = /(?:===|!==)\s*["']/;
const RAW_EMPTY_CHECK =
  /\.length\s*(?:===?\s*0|!==?\s*0|>\s*0|>=\s*1|<=?\s*0)|\.filter\(\s*Boolean\s*\)/;
const RAW_FALLBACK = /\?\?\s*(?:\[\]|""|''|\bundefined\b|\bfalse\b)/;
const DOM_EVENT_ACCESS = /\bcurrentTarget\b/;
const DOM_EVENT_ACCESS_FILE = "src/ui-preact/dom-events.ts";
const PRESENTATION_FRAMEWORK = "preact";
const PRESENTATION_FORBIDDEN_PROJECT_FILES = [
  "src/env.ts",
  "src/paths.ts",
  "src/platform.ts",
  "src/storage.ts",
  "src/ui.ts",
];
const PRESENTATION_FORBIDDEN_PROJECT_PREFIXES = ["src/store/", "src/ui/"];
const ALLOWED_FALLBACK_FILES = ["src/guards.ts", "src/selftest.ts"];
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

function isCssFile(path: string): boolean {
  return path.endsWith(".css");
}

function hasCssColourLiteral(line: string): boolean {
  return CSS_HEX_COLOUR.test(line) || CSS_COLOUR_FUNCTION.test(line) ||
    CSS_NAMED_COLOUR.test(line);
}

function isCssTokenDefinition(
  line: string,
  state: CssColourScanState,
): boolean {
  return state.inRoot &&
    (state.inCustomProperty || CSS_CUSTOM_PROPERTY.test(line));
}

function continuesCssDeclaration(line: string): boolean {
  return !line.includes(";");
}

function closeCssColourScan(state: CssColourScanState): void {
  state.inRoot = false;
  state.inCustomProperty = false;
}

function trackCssColourScan(
  line: string,
  state: CssColourScanState,
): boolean {
  if (CSS_ROOT_START.test(line)) state.inRoot = true;
  const inTokenDefinition = isCssTokenDefinition(line, state);
  if (inTokenDefinition) {
    state.inCustomProperty = continuesCssDeclaration(line);
  }
  if (state.inRoot && BLOCK_END.test(line)) closeCssColourScan(state);
  return inTokenDefinition;
}

function cssColourViolation(
  file: SourceFile,
  index: number,
  text: string,
): Violation {
  return { path: file.path, line: index + 1, text: text.trim() };
}

function cssColourViolations(file: SourceFile): Violation[] {
  const state: CssColourScanState = {
    inRoot: false,
    inCustomProperty: false,
  };
  return file.text.split("\n").flatMap((text, index) => {
    const inTokenDefinition = trackCssColourScan(text, state);
    return !inTokenDefinition && hasCssColourLiteral(text)
      ? [cssColourViolation(file, index, text)]
      : [];
  });
}

export function findHardcodedCssColours(files: SourceFile[]): Violation[] {
  return files.filter((file) => isCssFile(file.path)).flatMap(
    cssColourViolations,
  );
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

export function findMisplacedIconPaths(files: SourceFile[]): Violation[] {
  return files
    .filter((file) =>
      isTypeScriptFile(file.path) && file.path !== ICONS_CONSTANTS_FILE
    )
    .flatMap((file) =>
      violationsOf(file, (line) => ICON_PATH_CONSTANT.test(line))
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

export function findRawFallbacks(files: SourceFile[]): Violation[] {
  return files.flatMap((file) => {
    if (ALLOWED_FALLBACK_FILES.includes(file.path)) return [];
    return violationsOf(file, (line) => RAW_FALLBACK.test(line));
  });
}

export function findRawTypeChecks(files: SourceFile[]): Violation[] {
  return files.flatMap((file) =>
    violationsOf(file, (line, _previous, state) => {
      const name = enclosingFunction(line, state);
      if (!RAW_TYPEOF_STRING.test(line)) return false;
      return !(ALLOWED_TYPE_CHECKS[file.path]?.includes(name) ?? false);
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

function lineNumberAt(text: string, index: number): number {
  return text.slice(0, index).split("\n").length;
}

function dynamicImportReferences(file: SourceFile): ImportReference[] {
  return [...file.text.matchAll(DYNAMIC_MODULE)].map((match) => ({
    specifier: match[1],
    line: lineNumberAt(file.text, match.index ?? 0),
  }));
}

function staticImportReferences(file: SourceFile): ImportReference[] {
  const references: ImportReference[] = [];
  let inModuleImport = false;
  file.text.split("\n").forEach((line, index) => {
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

export function importReferences(file: SourceFile): ImportReference[] {
  return [...staticImportReferences(file), ...dynamicImportReferences(file)];
}

function specifierCounts(references: ImportReference[]): Map<string, number> {
  const counts = new Map<string, number>();
  references.forEach((reference) => {
    const count = counts.get(reference.specifier) ?? 0;
    counts.set(reference.specifier, count + 1);
  });
  return counts;
}

function isRepeatedReference(counts: Map<string, number>) {
  return (reference: ImportReference): boolean =>
    (counts.get(reference.specifier) ?? 0) > 1;
}

function violationForReference(file: SourceFile) {
  const lines = file.text.split("\n");
  return (reference: ImportReference): Violation => ({
    path: file.path,
    line: reference.line,
    text: lines[reference.line - 1].trim(),
  });
}

function repeatedDynamicImportViolations(file: SourceFile): Violation[] {
  const references = dynamicImportReferences(file);
  return references
    .filter(isRepeatedReference(specifierCounts(references)))
    .map(violationForReference(file));
}

export function findRepeatedDynamicImports(files: SourceFile[]): Violation[] {
  return files.flatMap(repeatedDynamicImportViolations);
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

function isTechnicalScanFile(path: string): boolean {
  return path === "main.ts" ||
    (path.startsWith("scripts/") && path.endsWith(".ts"));
}

function linesOutsideImports(file: SourceFile): SourceLine[] {
  const state: ScanState = { inImport: false, function: "" };
  const lines: SourceLine[] = [];
  file.text.split("\n").forEach((text, index) => {
    const importing = IMPORT_START.test(text) || state.inImport;
    trackImportBlock(text, state);
    if (!importing) lines.push({ line: index + 1, text });
  });
  return lines;
}

function literalReferences(file: SourceFile): LiteralReference[] {
  return linesOutsideImports(file).flatMap(({ line, text }) => {
    if (text.includes("typeof ")) return [];
    return [...text.matchAll(QUOTED_LITERAL)].map((match) => ({
      literal: match[2],
      line,
    }));
  });
}

function literalFileCounts(
  references: Array<LiteralReference & { path: string }>,
): Map<string, Set<string>> {
  const counts = new Map<string, Set<string>>();
  references.forEach((reference) => {
    const paths = counts.get(reference.literal) ?? new Set<string>();
    paths.add(reference.path);
    counts.set(reference.literal, paths);
  });
  return counts;
}

function isRepeatedTechnicalLiteral(counts: Map<string, Set<string>>) {
  return (reference: LiteralReference): boolean =>
    (counts.get(reference.literal)?.size ?? 0) >= 3;
}

export function findRepeatedTechnicalLiterals(
  files: SourceFile[],
): Violation[] {
  const technicalFiles = files.filter((file) => isTechnicalScanFile(file.path));
  const references = technicalFiles.flatMap((file) =>
    literalReferences(file).map((reference) => ({
      ...reference,
      path: file.path,
    }))
  );
  const repeated = isRepeatedTechnicalLiteral(literalFileCounts(references));
  return references.filter(repeated).map((reference) => ({
    path: reference.path,
    line: reference.line,
    text: reference.literal,
  }));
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

function isPresentationSpecifierAllowed(specifier: string): boolean {
  return specifier === PRESENTATION_FRAMEWORK ||
    specifier.startsWith(`${PRESENTATION_FRAMEWORK}/`);
}

function isPresentationProjectForbidden(path: string): boolean {
  return matchesProjectFile(path, PRESENTATION_FORBIDDEN_PROJECT_FILES) ||
    matchesProjectPrefix(path, PRESENTATION_FORBIDDEN_PROJECT_PREFIXES);
}

export function findPresentationBoundaryViolations(
  files: SourceFile[],
): Violation[] {
  return files
    .filter((file) => file.path.endsWith(".tsx"))
    .flatMap((file) => {
      const lines = file.text.split("\n");
      return importReferences(file)
        .filter((reference) =>
          isRelativeSpecifier(reference.specifier)
            ? isPresentationProjectForbidden(
              resolveImportPath(file.path, reference.specifier),
            )
            : !isPresentationSpecifierAllowed(reference.specifier)
        )
        .map((reference) => ({
          path: file.path,
          line: reference.line,
          text: lines[reference.line - 1].trim(),
        }));
    });
}

export function findDomEventAccessViolations(
  files: SourceFile[],
): Violation[] {
  return files.flatMap((file) => {
    if (file.path === DOM_EVENT_ACCESS_FILE) return [];
    return violationsOf(file, (line) => DOM_EVENT_ACCESS.test(line));
  });
}

export function describeViolations(violations: Violation[]): string {
  return violations
    .map((item) => `  ${item.path}:${item.line}  ${item.text}`)
    .join("\n");
}
