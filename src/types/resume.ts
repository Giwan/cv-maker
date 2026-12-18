import type { ResolvedQuestion } from "./questions.ts";

export interface Resume {
  [key: string]: unknown;
  basics: Record<string, unknown>;
  work?: Array<Record<string, unknown>>;
  education?: Array<Record<string, unknown>>;
  skills?: Array<Record<string, unknown>>;
  languages?: Array<Record<string, unknown>>;
  certificates?: Array<Record<string, unknown>>;
  meta?: Record<string, unknown>;
}

export interface PhotoReferenceResolution {
  image: string;
  path: string;
}

export type PhotoReferenceResolver = (
  file: string,
) => PhotoReferenceResolution;

export type ResumeMapper = (
  target: Record<string, unknown>,
  question: ResolvedQuestion,
  value: unknown,
  resolvePhotoReference: PhotoReferenceResolver,
) => boolean;

export type ResumeVoidMapper = (
  target: Record<string, unknown>,
  question: ResolvedQuestion,
  value: unknown,
  resolvePhotoReference: PhotoReferenceResolver,
) => void;
