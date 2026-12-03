import { isPresent } from "../../guards.ts";
import type { PhotoPort } from "../../types/application.ts";
import type { Handlers } from "../../types/bindings.ts";

function installedBindings(): Partial<Handlers> | null {
  const candidate = (globalThis as { bindings?: Partial<Handlers> }).bindings;
  return isPresent(candidate) ? candidate : null;
}

export function createBindingsPhotoPort(
  bindings: Partial<Handlers> | null = installedBindings(),
): PhotoPort | null {
  const { savePhoto, deletePhoto, loadPhoto } = bindings ?? {};
  if (
    !isPresent(savePhoto) || !isPresent(deletePhoto) || !isPresent(loadPhoto)
  ) {
    return null;
  }
  return {
    save: (input) => savePhoto(input),
    remove: async (file) => {
      await deletePhoto(file);
    },
    read: (file) => loadPhoto(file),
  };
}
