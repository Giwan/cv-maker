import type { PhotoPort, SessionController } from "../application.ts";
import type { BrowserStorageCoordinator } from "../browser-storage.ts";
import type { BrowserTabActivation } from "./tabs.ts";
import type { PendingPdfImport } from "./start.ts";

export interface PdfImportFlowOptions {
  controller: SessionController;
  photoPort: PhotoPort | null;
  browserStorage: BrowserStorageCoordinator | null;
  saveNow?: () => Promise<void>;
  claimActivation(activation: BrowserTabActivation): Promise<boolean>;
  onOpened(notice: string): void;
  openWizard(): void;
}

export interface PdfImportFlow {
  pendingImport: PendingPdfImport | null;
  pendingImportError: string | null;
  pendingImportBusy: boolean;
  openPdf(bytes: Uint8Array): Promise<void>;
  continuePendingImport(): Promise<void>;
  cancelPendingImport(): void;
}

export interface PendingImportDialogProps {
  pendingImport: PendingPdfImport | null;
  error: string | null;
  busy: boolean;
  onContinue(): void;
  onCancel(): void;
}
