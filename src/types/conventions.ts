export interface SourceFile {
  path: string;
  text: string;
}

export interface Violation {
  path: string;
  line: number;
  text: string;
}

export interface ScanState {
  inImport: boolean;
  function: string;
}

export interface CssColourScanState {
  inRoot: boolean;
  inCustomProperty: boolean;
}

export interface CssDeclaration {
  property: string;
  value: string;
  line: number;
  text: string;
}

export interface CssRuleset {
  selector: string;
  context: string[];
  declarations: CssDeclaration[];
}

export interface CssStylesheetScanState {
  context: string[];
  selectorParts: string[];
  ruleset: CssRuleset | null;
  openDeclaration: CssDeclaration | null;
  rulesets: CssRuleset[];
}

export interface ImportReference {
  specifier: string;
  line: number;
}

export interface LiteralReference {
  literal: string;
  line: number;
}

export interface SourceLine {
  line: number;
  text: string;
}

export interface ConfinedAccessRule {
  scope: string;
  pattern: RegExp;
  allowedFiles: string[];
}
