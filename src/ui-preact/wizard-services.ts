import { systemClock } from "../clock.ts";
import { isPresent } from "../guards.ts";
import { createBrowserExportPort } from "../runtime/browser/browser-export-port.ts";
import { createBrowserRenderPort } from "../runtime/browser/browser-render-port.ts";
import { createMemoryPhotoPort } from "../runtime/browser/memory-photo-port.ts";
import { createTranscodedPhotoPort } from "../runtime/browser/transcoded-photo-port.ts";
import { isDesktopRuntime } from "../runtime/detect-runtime.ts";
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
import type { RuntimeBindings, RuntimeComposition } from "../types/runtime.ts";
import type { PhotoServices } from "../types/ui/fields.ts";
import type { ExportServices, PdfExportPort } from "../types/ui/export.ts";
import type { PreviewServices } from "../types/ui/preview.ts";
import type { WizardRuntimeServices } from "../types/ui/wizard.ts";
import { browserObjectUrls } from "./object-urls.ts";
import { createExportServices } from "./export-freshness.ts";

function photoServices(
  port: PhotoPort | null,
  urls: ObjectUrls | null,
): PhotoServices | null {
  if (!isPresent(port) || !isPresent(urls)) return null;
  return { port, urls };
}

function previewServices(
  port: PdfRenderPort | null,
  urls: ObjectUrls | null,
): PreviewServices | null {
  if (!isPresent(port) || !isPresent(urls)) return null;
  return { port, urls };
}

function exportServices(port: PdfExportPort | null): ExportServices | null {
  if (!isPresent(port)) return null;
  return createExportServices(port);
}

function browserServices(
  view: PdfRenderViewProvider,
  urls: ObjectUrls | null,
  clock: Clock,
  scheduler?: TimeoutScheduler,
): WizardRuntimeServices {
  const photoPort = createTranscodedPhotoPort(createMemoryPhotoPort(clock));
  const renderPort = createBrowserRenderPort({ view, photoPort, clock });
  const exportPort = createBrowserExportPort({
    view,
    photoPort,
    urls,
    clock,
    scheduler,
  });
  return {
    photo: photoServices(photoPort, urls),
    preview: previewServices(renderPort, urls),
    exportServices: exportServices(exportPort),
  };
}

function desktopServices(
  view: PdfRenderViewProvider,
  bindings: RuntimeBindings,
  urls: ObjectUrls | null,
): WizardRuntimeServices {
  const installedPhotoPort = createBindingsPhotoPort(bindings);
  const photoPort = isPresent(installedPhotoPort)
    ? createTranscodedPhotoPort(installedPhotoPort)
    : null;
  const renderPort = createBindingsRenderPort(bindings, view);
  const exportPort = createBindingsExportPort(bindings, view);
  return {
    photo: photoServices(photoPort, urls),
    preview: previewServices(renderPort, urls),
    exportServices: exportServices(exportPort),
  };
}

export function createWizardRuntimeServices(
  view: PdfRenderViewProvider,
  runtime: RuntimeComposition,
  clock: Clock = systemClock,
  scheduler?: TimeoutScheduler,
): WizardRuntimeServices {
  const urls = browserObjectUrls();
  return isDesktopRuntime(runtime)
    ? desktopServices(view, runtime.bindings, urls)
    : browserServices(view, urls, clock, scheduler);
}
