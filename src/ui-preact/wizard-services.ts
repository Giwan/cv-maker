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
  PhotoPort,
} from "../types/application.ts";
import type { Clock } from "../types/clock.ts";
import type { QuestionSet } from "../types/questions.ts";
import type { PhotoServices } from "../types/ui/fields.ts";
import type { ExportServices, PdfExportPort } from "../types/ui/export.ts";
import type { PreviewServices } from "../types/ui/preview.ts";
import type { WizardRuntimeServices } from "../types/ui/wizard.ts";
import { browserObjectUrls } from "./object-urls.ts";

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
  return { port };
}

export function createWizardRuntimeServices(
  questions: QuestionSet,
  clock: Clock = systemClock,
): WizardRuntimeServices {
  const urls = browserObjectUrls();
  const photoPort = createTranscodedPhotoPort(
    createBindingsPhotoPort() ?? createMemoryPhotoPort(clock),
  );
  const renderPort = createBindingsRenderPort() ??
    createBrowserRenderPort({ questions, photoPort, clock });
  const exportPort = createBindingsExportPort() ??
    createBrowserExportPort({ questions, photoPort, urls, clock });
  return {
    photo: photoServices(photoPort, urls),
    preview: previewServices(renderPort, urls),
    exportServices: exportServices(exportPort),
  };
}
