import { useState } from "preact/hooks";
import {
  conceptUsingQuestionSet,
  isSameSetDifferentVersionCompatibility,
  isUnknownSetCompatibility,
  questionCompatibility,
} from "../application/question-compatibility.ts";
import { errorText } from "../locales.ts";
import { QID } from "../constants/qids.ts";
import { isPresent } from "../guards.ts";
import { photoReference } from "../media.ts";
import { useStrings } from "./locale-context.ts";
import type { DecodedCvPdf } from "../types/session.ts";
import type {
  PdfImportFlow,
  PdfImportFlowOptions,
} from "../types/ui/import.ts";
import type { PendingPdfImport } from "../types/ui/start.ts";

const loadPdfImportModule = () => import("../application/pdf-import.ts");

export function usePdfImport(options: PdfImportFlowOptions): PdfImportFlow {
  const strings = useStrings();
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
    const { persistDecodedPdfImport } = await loadPdfImportModule();
    const questions = options.controller.snapshot().questions;
    const persisted = await persistDecodedPdfImport(decoded, options.photoPort);
    const concept = conceptUsingQuestionSet(persisted, questions);
    await options.browserStorage?.prepareImportedDraft(
      photoReference(concept.answers[QID.photo]),
    );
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
    const { decodePdfImport } = await loadPdfImportModule();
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
      ? strings.wizard.questionSetUpdatedNotice
      : strings.wizard.pdfOpenedNotice;
    await openDecodedPdf(decoded, notice);
  };

  const continuePendingImport = async (): Promise<void> => {
    if (!isPresent(pendingImport) || pendingImportBusy) return;
    setPendingImportBusy(true);
    setPendingImportError(null);
    try {
      await openDecodedPdf(
        pendingImport.decoded,
        strings.wizard.pdfOpenedNotice,
      );
      setPendingImport(null);
    } catch (cause) {
      setPendingImportError(errorText(cause, strings));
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
