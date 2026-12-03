import type { PhotoInput } from "./pdf.ts";
import type { ConceptFile } from "./session.ts";

export interface ConceptStore {
  load(): Promise<ConceptFile | null>;
  save(concept: ConceptFile): Promise<void>;
  clear(): Promise<void>;
}

export interface StoredPhotoReference {
  file: string;
  mime: string;
}

export interface PhotoStore {
  save(bytes: Uint8Array, mime: string): Promise<StoredPhotoReference>;
  load(file: string): Promise<Uint8Array | null>;
  remove(file: string): Promise<void>;
  readFor(concept: ConceptFile): Promise<PhotoInput | undefined>;
}

export interface PdfWriter {
  write(path: string, bytes: Uint8Array): Promise<void>;
}

export interface PdfExportInput {
  suggestedBaseName: string;
  bytes: Uint8Array;
  pageCount: number;
}

export interface PdfExportDestination {
  fileName: string;
  path?: string;
}

export interface PdfExportPort {
  exportPdf(input: PdfExportInput): Promise<PdfExportDestination | null>;
}
