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

export interface ImportReference {
  specifier: string;
  line: number;
}
