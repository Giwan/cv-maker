import {
  clearConcept,
  deletePhoto,
  exportQuestions,
  exportSession,
  finishSession,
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

export function createHandlers(): Handlers {
  return {
    loadState,
    saveConcept: async (concept) => {
      await saveConcept(concept);
      return { ok: true };
    },
    clearConcept: async () => {
      await clearConcept();
      return { ok: true };
    },
    renderPdf: renderSession,
    exportSession,
    finishSession,
    savePhoto: (input) => savePhoto(input.bytes, input.mime),
    loadPhoto,
    deletePhoto: async (file) => {
      await deletePhoto(file);
      return { ok: true };
    },
    saveQuestions: async (questions) => {
      await saveQuestions(questions);
      return { ok: true };
    },
    exportQuestions,
    importQuestions,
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
