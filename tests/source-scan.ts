import type {
  ConfinedAccessRule,
  CssColourScanState,
  CssDeclaration,
  CssRuleset,
  CssStylesheetScanState,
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
const DOM_EVENT_ACCESS: ConfinedAccessRule = {
  scope: "src/",
  pattern: /\bcurrentTarget\b/,
  allowedFiles: ["src/ui-preact/dom-events.ts"],
};
const PDF_DRAW_CALL: ConfinedAccessRule = {
  scope: "src/pdf",
  pattern:
    /\.(?:drawText|drawLine|drawCircle|drawRectangle|drawEllipse|drawImage|drawSvgPath|pushOperators)\(/,
  allowedFiles: ["src/pdf/draw.ts", "src/pdf/photo.ts"],
};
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

function cssZIndexViolations(file: SourceFile): Violation[] {
  const state: CssColourScanState = {
    inRoot: false,
    inCustomProperty: false,
  };
  return file.text.split("\n").flatMap((text, index) => {
    const inTokenDefinition = trackCssColourScan(text, state);
    return !inTokenDefinition && CSS_Z_INDEX_LITERAL.test(text)
      ? [cssColourViolation(file, index, text)]
      : [];
  });
}

export function findLiteralZIndexes(files: SourceFile[]): Violation[] {
  return files.filter((file) => isCssFile(file.path)).flatMap(
    cssZIndexViolations,
  );
}

const CSS_SPACING_PROPERTY =
  /^(?:margin|padding|gap|row-gap|column-gap|scroll-margin|scroll-padding)(?:-(?:top|right|bottom|left|inline|inline-start|inline-end|block|block-start|block-end))?$/;
const CSS_SPACING_KEYWORD =
  /^(?:0|auto|inherit|initial|unset|revert|revert-layer)$/;
const CSS_SPACING_TOKEN = /^var\((--space-[A-Za-z0-9-]+)\)$/;
const CSS_LENGTH_LITERAL =
  /\d*\.?\d+(?:px|rem|em|vw|vh|vmin|vmax|ch|ex|cm|mm|in|pt|pc|q|%)\b/i;
const ALLOWED_SPACING_TOKEN_SOURCES = new Set(["site/design-tokens.css"]);
const ALLOWED_SPACING_EXCEPTIONS: Record<string, string[]> = {
  "src/ui/app-styles.css": [".visually-hidden"],
};

function isSpacingDeclaration(declaration: CssDeclaration): boolean {
  return CSS_SPACING_PROPERTY.test(declaration.property);
}

function spacingComponents(value: string): string[] {
  const components: string[] = [];
  let current = "";
  let depth = 0;
  for (const char of value) {
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (/\s/.test(char) && depth === 0) {
      if (current !== "") components.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  if (current !== "") components.push(current);
  return components;
}

function spacingTokenName(component: string): string | null {
  return CSS_SPACING_TOKEN.exec(component)?.[1] ?? null;
}

function isAllowedSpacingComponent(
  component: string,
  definedTokens: Set<string>,
): boolean {
  if (CSS_SPACING_KEYWORD.test(component)) return true;
  const token = spacingTokenName(component);
  return token !== null && definedTokens.has(token);
}

function definedSpacingTokens(files: SourceFile[]): Set<string> {
  const tokens = new Set<string>();
  files.filter((file) => isCssFile(file.path)).forEach((file) => {
    customProperties(stylesheetRulesets(file)).forEach((_value, name) => {
      if (name.startsWith("--space-")) tokens.add(name);
    });
  });
  return tokens;
}

function isSpacingTokenAlias(
  filePath: string,
  declaration: CssDeclaration,
): boolean {
  return declaration.property.startsWith("--space-") &&
    !ALLOWED_SPACING_TOKEN_SOURCES.has(filePath);
}

function isNonTokenSpacingDeclaration(
  filePath: string,
  declaration: CssDeclaration,
  definedTokens: Set<string>,
): boolean {
  if (isSpacingDeclaration(declaration)) {
    return spacingComponents(declaration.value).some(
      (component) => !isAllowedSpacingComponent(component, definedTokens),
    );
  }
  return isSpacingTokenAlias(filePath, declaration) &&
    CSS_LENGTH_LITERAL.test(declaration.value);
}

function nonTokenSpacingViolations(
  file: SourceFile,
  allowed: Record<string, string[]>,
  definedTokens: Set<string>,
): Violation[] {
  const exemptions = allowed[file.path] ?? [];
  return stylesheetRulesets(file).flatMap((ruleset) => {
    if (exemptions.includes(ruleset.selector)) return [];
    return ruleset.declarations
      .filter((declaration) =>
        isNonTokenSpacingDeclaration(file.path, declaration, definedTokens)
      )
      .map((declaration) => ({
        path: file.path,
        line: declaration.line,
        text: declaration.text,
      }));
  });
}

export function findNonTokenSpacingValues(
  files: SourceFile[],
  allowed: Record<string, string[]> = ALLOWED_SPACING_EXCEPTIONS,
): Violation[] {
  const definedTokens = definedSpacingTokens(files);
  return files.filter((file) => isCssFile(file.path)).flatMap(
    (file) => nonTokenSpacingViolations(file, allowed, definedTokens),
  );
}

const CSS_OVERLAY_POSITIONS = ["fixed", "sticky"];
const CSS_OVERLAY_BACKGROUND_PROPERTIES = ["background", "background-color"];
const CSS_Z_INDEX_LITERAL = /^\s*z-index\s*:\s*-?\d/;
const ALLOWED_TRANSLUCENT_OVERLAYS: Record<string, string[]> = {
  "src/ui/app-styles.css": [".drawer-scrim", ".dialog-backdrop"],
};
const CSS_AT_BLOCK_START = /^\s*@[\w-]+[^{]*\{/;
const CSS_BLOCK_OPEN = /\{/;
const CSS_BLOCK_CLOSE = /^\s*\}/;
const CSS_DECLARATION = /^\s*([-\w]+)\s*:\s*(.*)$/;
const CSS_DECLARATION_COMPLETE = /;\s*$/;
const CSS_TOKEN_REFERENCE = /var\(\s*(--[\w-]+)\s*\)/g;
const CSS_ROOT_SELECTOR = ":root";
const CSS_TRANSPARENT_KEYWORD = /\btransparent\b/i;
const CSS_ALPHA_SLASH = /\/\s*(\d*\.?\d+)\s*(%)?\s*\)/;
const CSS_ALPHA_ARGUMENT = /\b[a-z]+\([^)]*,[^)]*,[^)]*,\s*(\d*\.?\d+)\s*\)/i;
const CSS_HEX_WITH_ALPHA = /#([0-9a-f]{4}|[0-9a-f]{8})\b/i;

function cssContextName(line: string): string {
  return line.replace(CSS_BLOCK_OPEN, "").trim();
}

function closeDeclaration(state: CssStylesheetScanState): void {
  if (state.openDeclaration !== null) {
    state.ruleset?.declarations.push(state.openDeclaration);
    state.openDeclaration = null;
  }
}

function closeRuleset(state: CssStylesheetScanState): void {
  if (state.ruleset !== null) {
    closeDeclaration(state);
    state.rulesets.push(state.ruleset);
    state.ruleset = null;
  }
}

function absorbDeclarationText(
  state: CssStylesheetScanState,
  line: string,
  lineNumber: number,
): void {
  if (state.openDeclaration !== null) {
    state.openDeclaration.value += ` ${line.replace(/;\s*$/, "").trim()}`;
    if (CSS_DECLARATION_COMPLETE.test(line)) closeDeclaration(state);
    return;
  }
  const match = CSS_DECLARATION.exec(line);
  if (match === null) return;
  const declaration: CssDeclaration = {
    property: match[1],
    value: match[2].replace(/;\s*$/, "").trim(),
    line: lineNumber,
    text: line.trim(),
  };
  state.openDeclaration = declaration;
  if (CSS_DECLARATION_COMPLETE.test(line)) closeDeclaration(state);
}

function openRuleset(state: CssStylesheetScanState): void {
  const selector = state.selectorParts.join(" ").replace(/\s+/g, " ").trim();
  state.ruleset = { selector, context: [...state.context], declarations: [] };
  state.selectorParts = [];
}

function scanStylesheetLine(
  state: CssStylesheetScanState,
  line: string,
  lineNumber: number,
): void {
  const text = line.trim();
  if (text === "") return;
  if (state.ruleset !== null) {
    if (CSS_BLOCK_CLOSE.test(text)) {
      closeRuleset(state);
    } else {
      absorbDeclarationText(state, text, lineNumber);
    }
    return;
  }
  if (CSS_BLOCK_CLOSE.test(text)) {
    state.context.pop();
    return;
  }
  if (CSS_AT_BLOCK_START.test(text)) {
    state.context.push(cssContextName(text));
    state.selectorParts = [];
    return;
  }
  if (CSS_DECLARATION_COMPLETE.test(text)) return;
  const openAt = text.indexOf("{");
  if (openAt === -1) {
    state.selectorParts.push(text);
    return;
  }
  state.selectorParts.push(text.slice(0, openAt));
  openRuleset(state);
  const rest = text.slice(openAt + 1).trim();
  if (rest === "") return;
  const closeAt = rest.indexOf("}");
  const inline = (closeAt === -1 ? rest : rest.slice(0, closeAt)).trim();
  if (inline !== "") absorbDeclarationText(state, inline, lineNumber);
  if (closeAt !== -1) closeRuleset(state);
}

function stylesheetRulesets(file: SourceFile): CssRuleset[] {
  const state: CssStylesheetScanState = {
    context: [],
    selectorParts: [],
    ruleset: null,
    openDeclaration: null,
    rulesets: [],
  };
  file.text.split("\n").forEach((line, index) =>
    scanStylesheetLine(state, line, index + 1)
  );
  return state.rulesets;
}

function customProperties(rulesets: CssRuleset[]): Map<string, string> {
  const tokens = new Map<string, string>();
  rulesets
    .filter((ruleset) => ruleset.selector === CSS_ROOT_SELECTOR)
    .flatMap((ruleset) => ruleset.declarations)
    .filter((declaration) => declaration.property.startsWith("--"))
    .forEach((declaration) =>
      tokens.set(declaration.property, declaration.value)
    );
  return tokens;
}

function hexAlpha(digits: string): number {
  const channel = digits.length === 8 ? digits.slice(6) : digits[3];
  const scale = digits.length === 8 ? 255 : 15;
  return parseInt(channel, 16) / scale;
}

function explicitAlpha(value: string): number | null {
  const slash = CSS_ALPHA_SLASH.exec(value);
  if (slash !== null) {
    const amount = Number(slash[1]);
    return slash[2] === "%" ? amount / 100 : amount;
  }
  const argument = CSS_ALPHA_ARGUMENT.exec(value);
  if (argument !== null) return Number(argument[1]);
  const hex = CSS_HEX_WITH_ALPHA.exec(value);
  if (hex !== null) return hexAlpha(hex[1]);
  return null;
}

function tokenIsTranslucent(
  name: string,
  tokens: Map<string, string>,
  seen: Set<string>,
): boolean {
  if (seen.has(name)) return false;
  seen.add(name);
  const value = tokens.get(name) ?? "";
  if (CSS_TRANSPARENT_KEYWORD.test(value)) return true;
  const alpha = explicitAlpha(value);
  if (alpha !== null) return alpha < 1;
  return [...value.matchAll(CSS_TOKEN_REFERENCE)].some((reference) =>
    tokenIsTranslucent(reference[1], tokens, seen)
  );
}

function translucentTokenNames(tokens: Map<string, string>): Set<string> {
  const names = new Set<string>();
  tokens.forEach((_value, name) => {
    if (tokenIsTranslucent(name, tokens, new Set())) names.add(name);
  });
  return names;
}

function isContextPrefix(prefix: string[], context: string[]): boolean {
  return prefix.every((name, index) => context[index] === name);
}

function effectiveDeclarations(
  rulesets: CssRuleset[],
  selector: string,
  context: string[],
): Map<string, CssDeclaration> {
  const merged = new Map<string, CssDeclaration>();
  rulesets
    .filter((ruleset) =>
      ruleset.selector === selector && isContextPrefix(ruleset.context, context)
    )
    .flatMap((ruleset) => ruleset.declarations)
    .forEach((declaration) => merged.set(declaration.property, declaration));
  return merged;
}

function isOverlayPosition(value: string | undefined): boolean {
  const position = value?.trim() ?? "";
  return CSS_OVERLAY_POSITIONS.some((overlay) => position.startsWith(overlay));
}

function translucentBackgroundValue(
  declaration: CssDeclaration,
  translucent: Set<string>,
): boolean {
  if (CSS_TRANSPARENT_KEYWORD.test(declaration.value)) return true;
  const alpha = explicitAlpha(declaration.value);
  if (alpha !== null) return alpha < 1;
  return [...declaration.value.matchAll(CSS_TOKEN_REFERENCE)].some(
    (reference) => translucent.has(reference[1]),
  );
}

function overlayViolationsInContext(
  file: SourceFile,
  rulesets: CssRuleset[],
  context: string[],
  translucent: Set<string>,
  allowed: Record<string, string[]>,
): Violation[] {
  const exemptions = allowed[file.path] ?? [];
  const selectors = new Set(rulesets.map((ruleset) => ruleset.selector));
  return [...selectors].flatMap((selector) => {
    if (exemptions.includes(selector)) return [];
    const declarations = effectiveDeclarations(rulesets, selector, context);
    if (!isOverlayPosition(declarations.get("position")?.value)) return [];
    return CSS_OVERLAY_BACKGROUND_PROPERTIES.flatMap((property) => {
      const declaration = declarations.get(property);
      return declaration !== undefined &&
          translucentBackgroundValue(declaration, translucent)
        ? [{
          path: file.path,
          line: declaration.line,
          text: declaration.text,
        }]
        : [];
    });
  });
}

function stylesheetContexts(rulesets: CssRuleset[]): string[][] {
  const byKey = new Map<string, string[]>();
  rulesets.forEach((ruleset) => {
    byKey.set(JSON.stringify(ruleset.context), ruleset.context);
  });
  return [...byKey.values()];
}

function uniqueViolations(violations: Violation[]): Violation[] {
  const seen = new Set<string>();
  return violations
    .filter((violation) => {
      const key = `${violation.path}:${violation.line}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.line - b.line);
}

function translucentOverlayViolations(
  file: SourceFile,
  allowed: Record<string, string[]>,
): Violation[] {
  const rulesets = stylesheetRulesets(file);
  const translucent = translucentTokenNames(customProperties(rulesets));
  const violations = stylesheetContexts(rulesets).flatMap((context) =>
    overlayViolationsInContext(
      file,
      rulesets,
      context,
      translucent,
      allowed,
    )
  );
  return uniqueViolations(violations);
}

export function findTranslucentOverlayBackgrounds(
  files: SourceFile[],
  allowed: Record<string, string[]> = ALLOWED_TRANSLUCENT_OVERLAYS,
): Violation[] {
  return files.filter((file) => isCssFile(file.path)).flatMap(
    (file) => translucentOverlayViolations(file, allowed),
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

function isExemptFrom(rule: ConfinedAccessRule, file: SourceFile): boolean {
  return !file.path.startsWith(rule.scope) ||
    rule.allowedFiles.includes(file.path);
}

function confinedAccessViolations(rule: ConfinedAccessRule) {
  return function findConfinedAccessViolations(
    files: SourceFile[],
  ): Violation[] {
    return files.flatMap((file) => {
      if (isExemptFrom(rule, file)) return [];
      return violationsOf(file, (line) => rule.pattern.test(line));
    });
  };
}

export const findDomEventAccessViolations = confinedAccessViolations(
  DOM_EVENT_ACCESS,
);

export const findPdfDrawCallViolations = confinedAccessViolations(
  PDF_DRAW_CALL,
);

const DOCS_DIR = "docs";
const DOC_OVERVIEW_FILES = ["README.md", "AGENTS.md"];
const DOC_LINE_BUDGET = 800;
const DOC_LINE_BUDGETS: Record<string, number> = {
  "docs/architecture.md": 500,
};

function docLineBudget(path: string): number {
  return DOC_LINE_BUDGETS[path] ?? DOC_LINE_BUDGET;
}

function docLineCount(text: string): number {
  const lines = text.split("\n");
  return text.endsWith("\n") ? lines.length - 1 : lines.length;
}

function oversizedViolation(file: SourceFile): Violation[] {
  const budget = docLineBudget(file.path);
  const lines = docLineCount(file.text);
  if (lines <= budget) return [];
  return [{
    path: file.path,
    line: budget,
    text: `${lines} lines (budget ${budget})`,
  }];
}

export function findOversizedDocuments(files: SourceFile[]): Violation[] {
  return files.flatMap(oversizedViolation);
}

export async function readDocumentFiles(): Promise<SourceFile[]> {
  const files: SourceFile[] = [];
  for await (const entry of Deno.readDir(new URL(`${DOCS_DIR}/`, ROOT))) {
    if (!entry.isFile || !entry.name.endsWith(".md")) continue;
    const path = `${DOCS_DIR}/${entry.name}`;
    files.push({ path, text: await Deno.readTextFile(new URL(path, ROOT)) });
  }
  for (const name of DOC_OVERVIEW_FILES) {
    files.push({
      path: name,
      text: await Deno.readTextFile(new URL(name, ROOT)),
    });
  }
  return files;
}

export function describeViolations(violations: Violation[]): string {
  return violations
    .map((item) => `  ${item.path}:${item.line}  ${item.text}`)
    .join("\n");
}
