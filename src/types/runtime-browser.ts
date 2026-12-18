import type {
  ObjectUrls,
  PdfRenderViewProvider,
  PhotoPort,
} from "./application.ts";
import type { Clock } from "./clock.ts";
export interface BrowserRenderPortOptions {
  view: PdfRenderViewProvider;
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
