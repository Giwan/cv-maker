/** Het JSON Resume-model dat de PDF-renderer verwacht. */
export interface Resume {
  basics: Record<string, unknown>;
  work?: Array<Record<string, unknown>>;
  education?: Array<Record<string, unknown>>;
  skills?: Array<Record<string, unknown>>;
  languages?: Array<Record<string, unknown>>;
  certificates?: Array<Record<string, unknown>>;
  meta?: Record<string, unknown>;
}
