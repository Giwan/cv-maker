import { CLOSE_ICON_PATH, PHOTO_ICON_PATH } from "../../constants/icons.ts";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  photoMimeErrorCode,
  photoSizeErrorCode,
} from "../../application/photo-validation.ts";
import { PHOTO_MIME_TYPES } from "../../constants/media.ts";
import {
  PHOTO_CHOOSE_SUFFIX,
  PHOTO_INPUT_PREFIX,
} from "../../constants/photo.ts";
import { ARIA_ROLE } from "../../constants/ui.ts";
import { errorText } from "../../locales.ts";
import { isPresent, isRecord, isString } from "../../guards.ts";
import { mimeForFile, photoFileName } from "../../media.ts";
import { useStrings } from "../locale-context.ts";
import { activateControl } from "../dom-events.ts";
import { focusById } from "../dom-focus.ts";
import type {
  ChosenFile,
  PhotoErrorProps,
  PhotoFieldProps,
  PhotoPreviewProps,
  PhotoPreviewState,
  PhotoRemoveButtonProps,
} from "../../types/ui/fields.ts";
import { FieldError } from "../primitives/field-error.tsx";
import { Icon } from "../primitives/icon.tsx";
import { HiddenFileInput } from "../primitives/hidden-file-input.tsx";
import { TextButton } from "../primitives/text-button.tsx";
import {
  cardTitleId,
  fieldErrorId,
  prefixedFieldId,
} from "./field-identity.ts";

function photoMime(value: unknown, file: string): string {
  const mime = isRecord(value) ? value.mime : null;
  return isString(mime) ? mime : mimeForFile(file);
}

function chosenFile(input: HTMLInputElement): ChosenFile | null {
  return input.files?.[0] ?? null;
}

function shownPreviewUrl(
  preview: PhotoPreviewState | null,
  file: string | null,
): string | null {
  return isPresent(preview) && preview.file === file ? preview.url : null;
}

function hasPhotoError(error: string | null, loadFailed: boolean): boolean {
  return isPresent(error) || loadFailed;
}

function photoErrorMessage(error: string | null, fallback: string): string {
  return error ?? fallback;
}

function acceptedMimeTypes(
  question: PhotoFieldProps["question"],
): readonly string[] {
  return question.accept ?? PHOTO_MIME_TYPES;
}

function photoErrorDescribedBy(
  error: string | null,
  loadFailed: boolean,
  errorId: string,
): string | undefined {
  return hasPhotoError(error, loadFailed) ? errorId : undefined;
}

function shouldRemovePreviousPhoto(
  previous: string | null,
  saved: string,
): previous is string {
  return isPresent(previous) && previous !== saved;
}

function PhotoPreview({ url }: PhotoPreviewProps) {
  const strings = useStrings();
  return (
    <div class="photo-preview">
      {isPresent(url)
        ? <img src={url} alt={strings.photo.previewAlt} />
        : <Icon path={PHOTO_ICON_PATH} size={28} />}
    </div>
  );
}

function PhotoRemoveButton({ file, onRemove }: PhotoRemoveButtonProps) {
  const strings = useStrings();
  if (!isPresent(file)) return null;
  return (
    <TextButton
      iconPath={CLOSE_ICON_PATH}
      iconSize={18}
      label={strings.photo.removeLabel}
      onClick={onRemove}
    />
  );
}

function PhotoError({ error, loadFailed, id }: PhotoErrorProps) {
  const strings = useStrings();
  if (!hasPhotoError(error, loadFailed)) return null;
  return (
    <FieldError id={id}>
      {photoErrorMessage(error, strings.photo.loadFailed)}
    </FieldError>
  );
}

export function PhotoField(
  { question, value, onAnswer, scope = "", photo }: PhotoFieldProps,
) {
  const strings = useStrings();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [preview, setPreview] = useState<PhotoPreviewState | null>(null);
  const file = photoFileName(value);
  const mime = isPresent(file) ? photoMime(value, file) : null;
  const inputId = prefixedFieldId(PHOTO_INPUT_PREFIX, scope, question.qid);
  const triggerId = `${inputId}-${PHOTO_CHOOSE_SUFFIX}`;
  const errorId = fieldErrorId(scope, question.qid);

  useEffect(() => {
    if (!isPresent(file)) return;
    if (!isPresent(mime)) return;
    let cancelled = false;
    let created: string | null = null;
    photo.port.read(file).then((bytes) => {
      if (cancelled) return;
      if (!isPresent(bytes)) {
        setLoadFailed(true);
        return;
      }
      created = photo.urls.create(bytes, mime);
      setPreview({ file, url: created });
    }).catch(() => {
      if (!cancelled) setLoadFailed(true);
    });
    return () => {
      cancelled = true;
      if (isPresent(created)) photo.urls.revoke(created);
    };
  }, [file, mime, photo]);

  const shownUrl = shownPreviewUrl(preview, file);

  const resetInput = () => {
    if (isPresent(inputRef.current)) inputRef.current.value = "";
  };

  const removePrevious = (previous: string | null, saved: string) => {
    if (!shouldRemovePreviousPhoto(previous, saved)) {
      return Promise.resolve();
    }
    return photo.port.remove(previous).catch(() =>
      setError(strings.photo.removeFailed)
    );
  };

  const chooseFile = async (input: HTMLInputElement) => {
    const chosen = chosenFile(input);
    if (!isPresent(chosen)) return;
    const mimeError = photoMimeErrorCode(chosen.type, question.accept);
    if (isPresent(mimeError)) {
      setError(strings.errors[mimeError]());
      resetInput();
      return;
    }
    try {
      const bytes = new Uint8Array(await chosen.arrayBuffer());
      const sizeError = photoSizeErrorCode(
        bytes.byteLength,
        question.maxBytes,
      );
      if (isPresent(sizeError)) {
        setError(strings.errors[sizeError]());
        return;
      }
      const saved = await photo.port.save({ bytes, mime: chosen.type });
      const previous = file;
      onAnswer(question.qid, { file: saved.file, mime: saved.mime });
      setError(null);
      setLoadFailed(false);
      await removePrevious(previous, saved.file);
    } catch (cause) {
      setError(strings.photo.saveFailedText(errorText(cause, strings)));
    } finally {
      resetInput();
      focusById(triggerId);
    }
  };

  const removePhoto = async () => {
    if (!isPresent(file)) return;
    try {
      await photo.port.remove(file);
      onAnswer(question.qid, null);
      setError(null);
      setLoadFailed(false);
    } catch {
      setError(strings.photo.removeFailed);
    } finally {
      focusById(triggerId);
    }
  };

  return (
    <div
      class="photo"
      role={ARIA_ROLE.group}
      aria-labelledby={cardTitleId(scope, question.qid)}
    >
      <PhotoPreview url={shownUrl} />
      <div class="photo-actions">
        <TextButton
          id={triggerId}
          className="neutral-button"
          iconPath={PHOTO_ICON_PATH}
          iconSize={18}
          label={strings.photo.chooseLabel}
          onClick={activateControl(inputRef)}
        />
        <PhotoRemoveButton file={file} onRemove={removePhoto} />
      </div>
      <HiddenFileInput
        inputRef={inputRef}
        id={inputId}
        accept={acceptedMimeTypes(question).join(",")}
        ariaDescribedBy={photoErrorDescribedBy(error, loadFailed, errorId)}
        onChange={chooseFile}
      />
      <PhotoError error={error} loadFailed={loadFailed} id={errorId} />
    </div>
  );
}
