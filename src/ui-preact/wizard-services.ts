import { systemClock } from "../clock.ts";
import { isPresent } from "../guards.ts";
import { createBrowserExportPort } from "../runtime/browser/browser-export-port.ts";
import { createBrowserRenderPort } from "../runtime/browser/browser-render-port.ts";
import { createMemoryPhotoPort } from "../runtime/browser/memory-photo-port.ts";
import { createTranscodedPhotoPort } from "../runtime/browser/transcoded-photo-port.ts";
import { createBindingsExportPort } from "../runtime/desktop/bindings-export-port.ts";
import { createBindingsPhotoPort } from "../runtime/desktop/bindings-photo-port.ts";
import { createBindingsRenderPort } from "../runtime/desktop/bindings-render-port.ts";
import type {
  ObjectUrls,
  PdfRenderPort,
  PdfRenderViewProvider,
  PhotoPort,
  TimeoutScheduler,
} from "../types/application.ts";
import type { Clock } from "../types/clock.ts";
import type { PhotoServices } from "../types/ui/fields.ts";
import type { ExportServices, PdfExportPort } from "../types/ui/export.ts";
import type { PreviewServices } from "../types/ui/preview.ts";
import type { WizardRuntimeServices } from "../types/ui/wizard.ts";
import { browserObjectUrls } from "./object-urls.ts";
import { createExportServices } from "./export-freshness.ts";

function photoServices(
  port: PhotoPort,
  urls: ObjectUrls | null,
): PhotoServices | null {
  if (!isPresent(urls)) return null;
  return { port, urls };
}

function previewServices(
  port: PdfRenderPort,
  urls: ObjectUrls | null,
): PreviewServices | null {
  if (!isPresent(urls)) return null;
  return { port, urls };
}

function exportServices(port: PdfExportPort | null): ExportServices | null {
  if (!isPresent(port)) return null;
  return createExportServices(port);
}

export function createWizardRuntimeServices(
  view: PdfRenderViewProvider,
  clock: Clock = systemClock,
  scheduler?: TimeoutScheduler,
): WizardRuntimeServices {
  const urls = browserObjectUrls();
  const photoPort = createTranscodedPhotoPort(
    createBindingsPhotoPort() ?? createMemoryPhotoPort(clock),
  );
  const renderPort = createBindingsRenderPort(undefined, view) ??
    createBrowserRenderPort({ view, photoPort, clock });
  const exportPort = createBindingsExportPort(undefined, view) ??
    createBrowserExportPort({ view, photoPort, urls, clock, scheduler });
  return {
    photo: photoServices(photoPort, urls),
    preview: previewServices(renderPort, urls),
    exportServices: exportServices(exportPort),
  };
}
