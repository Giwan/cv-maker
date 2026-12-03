const _createSaveCoordinator = (() => {
  "use strict";

  return ({ api, hasAnswers, state, toast, toastKind, touch }) => {
    const save = async () => {
      if (state.saving) {
        state.pendingSave = true;
        return;
      }
      if (!hasAnswers()) return;
      touch();
      state.saving = true;
      try {
        await api("saveConcept", state.concept);
        state.lastSaved = new Date();
      } catch (error) {
        toast(`Opslaan mislukt: ${error.message}`, toastKind);
      } finally {
        state.saving = false;
        if (state.pendingSave) {
          state.pendingSave = false;
          void save();
        }
      }
    };

    const SAVE_DEBOUNCE_MS = 400;

    const scheduleSave = () => {
      clearTimeout(state.saveTimer);
      state.saveTimer = setTimeout(() => {
        void save();
      }, SAVE_DEBOUNCE_MS);
    };

    const saveNow = async () => {
      clearTimeout(state.saveTimer);
      await save();
    };

    return { save, SAVE_DEBOUNCE_MS, scheduleSave, saveNow };
  };
})();
