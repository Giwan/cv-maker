import { isPresent } from "../../guards.ts";
import { installedBindings } from "./installed-bindings.ts";
import type { PhotoPort } from "../../types/application.ts";
import type { Handlers } from "../../types/bindings.ts";
import { codecBinding } from "./binding-codec.ts";

export function createBindingsPhotoPort(
  bindings: Partial<Handlers> | null = installedBindings(),
): PhotoPort | null {
  const { savePhoto, deletePhoto, loadPhoto } = bindings ?? {};
  if (
    !isPresent(savePhoto) || !isPresent(deletePhoto) || !isPresent(loadPhoto)
  ) {
    return null;
  }
  const saveWithCodec = codecBinding(savePhoto);
  const deleteWithCodec = codecBinding(deletePhoto);
  const loadWithCodec = codecBinding(loadPhoto);
  return {
    save: saveWithCodec,
    remove: async (file) => {
      await deleteWithCodec(file);
    },
    read: loadWithCodec,
  };
}
