import { useState } from "preact/hooks";
import {
  conceptUsingQuestionSet,
  isSameSetDifferentVersionCompatibility,
  isUnknownSetCompatibility,
  questionCompatibility,
} from "../application/question-compatibility.ts";
import { WIZARD_COPY } from "../constants/wizard.ts";
import { isError, isPresent } from "../guards.ts";
import type { DecodedCvPdf } from "../types/session.ts";
import type {
  PdfImportFlow,
  PdfImportFlowOptions,
} from "../types/ui/import.ts";
import type { PendingPdfImport } from "../types/ui/start.ts";

function errorMessage(cause: unknown): string {
  return isError(cause) ? cause.message : String(cause);
}

export function usePdfImport(options: PdfImportFlowOptions): PdfImportFlow {
  const [pendingImport, setPendingImport] = useState<PendingPdfImport | null>(
    null,
  );
  const [pendingImportError, setPendingImportError] = useState<string | null>(
    null,
  );
  const [pendingImportBusy, setPendingImportBusy] = useState(false);

  const persistAndOpen = async (
    decoded: DecodedCvPdf,
    notice: string,
  ): Promise<void> => {
    const { persistDecodedPdfImport } = await import(
      "../application/pdf-import.ts"
    );
    const questions = options.controller.snapshot().questions;
    const concept = conceptUsingQuestionSet(
      await persistDecodedPdfImport(decoded, options.photoPort),
      questions,
    );
    await options.browserStorage?.prepareImportedDraft();
    options.controller.adoptConcept(concept);
    await options.saveNow?.();
    options.onOpened(notice);
    options.openWizard();
  };

  const openDecodedPdf = async (
    decoded: DecodedCvPdf,
    notice: string,
  ): Promise<void> => {
    const activate = () => persistAndOpen(decoded, notice);
    if (await options.claimActivation(activate)) await activate();
  };

  const openPdf = async (bytes: Uint8Array): Promise<void> => {
    const { decodePdfImport } = await import("../application/pdf-import.ts");
    const decoded = await decodePdfImport(bytes);
    const questions = options.controller.snapshot().questions;
    const compatibility = questionCompatibility(
      decoded.concept.questions,
      questions,
    );
    if (isUnknownSetCompatibility(compatibility)) {
      setPendingImportError(null);
      setPendingImport({ decoded, compatibility });
      return;
    }
    const notice = isSameSetDifferentVersionCompatibility(compatibility)
      ? WIZARD_COPY.questionSetUpdatedNotice
      : WIZARD_COPY.pdfOpenedNotice;
    await openDecodedPdf(decoded, notice);
  };

  const continuePendingImport = async (): Promise<void> => {
    if (!isPresent(pendingImport) || pendingImportBusy) return;
    setPendingImportBusy(true);
    setPendingImportError(null);
    try {
      await openDecodedPdf(pendingImport.decoded, WIZARD_COPY.pdfOpenedNotice);
      setPendingImport(null);
    } catch (cause) {
      setPendingImportError(errorMessage(cause));
    } finally {
      setPendingImportBusy(false);
    }
  };

  const cancelPendingImport = (): void => {
    if (pendingImportBusy) return;
    setPendingImport(null);
    setPendingImportError(null);
  };

  return {
    pendingImport,
    pendingImportError,
    pendingImportBusy,
    openPdf,
    continuePendingImport,
    cancelPendingImport,
  };
}
