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
