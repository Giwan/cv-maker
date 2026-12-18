import {
  clearConcept,
  deletePhoto,
  exportQuestions,
  exportSessionWithSaveDialog,
  finishSessionWithSaveDialog,
  importCvPdf,
  importQuestions,
  loadPhoto,
  loadState,
  renderSession,
  saveConcept,
  savePhoto,
  saveQuestions,
} from "./session.ts";
import { bridgeHandler } from "./transport/bridge.ts";
import type { Handlers } from "./types/bindings.ts";
import type { BrowserWindow } from "./types/desktop.ts";
import type { BridgeHandler } from "./types/transport.ts";

function asOk<Args extends unknown[]>(
  handler: (...args: Args) => Promise<void>,
): (...args: Args) => Promise<{ ok: true }> {
  return async (...args) => {
    await handler(...args);
    return { ok: true };
  };
}

export function createHandlers(): Handlers {
  return {
    loadState,
    saveConcept: asOk(saveConcept),
    clearConcept: asOk(clearConcept),
    renderPdf: (concept, locale) => renderSession(concept, { locale }),
    exportSession: (concept, locale) =>
      exportSessionWithSaveDialog(concept, { locale }),
    finishSession: (concept, locale) =>
      finishSessionWithSaveDialog(concept, { locale }),
    savePhoto: (input) => savePhoto(input.bytes, input.mime),
    loadPhoto,
    deletePhoto: asOk(deletePhoto),
    saveQuestions: asOk(saveQuestions),
    exportQuestions,
    importQuestions,
    importCv: importCvPdf,
  };
}

export function registerBindings(
  win: BrowserWindow,
  handlers: Handlers,
): void {
  for (const [name, handler] of Object.entries(handlers)) {
    win.bind(name, bridgeHandler(handler as BridgeHandler));
  }
}
