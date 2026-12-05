import type { ObjectUrls, PhotoPort } from "./application.ts";
import type { Clock } from "./clock.ts";
import type { QuestionSet } from "./questions.ts";

export interface BrowserRenderPortOptions {
  questions: QuestionSet;
  photoPort: PhotoPort | null;
  clock?: Clock;
}

export interface BrowserDownloadDestinationOptions {
  urls: ObjectUrls;
  document: Document;
  clock?: Clock;
}

export interface BrowserExportPortOptions extends BrowserRenderPortOptions {
  urls: ObjectUrls | null;
  document?: Document | null;
}
