import { useEffect, useRef, useState } from "preact/hooks";
import {
  photoMimeError,
  photoSizeError,
} from "../../application/photo-validation.ts";
import { MAX_PHOTO_BYTES, PHOTO_MIME_TYPES } from "../../constants/media.ts";
import {
  PHOTO_CHOOSE_LABEL,
  PHOTO_CHOOSE_SUFFIX,
  PHOTO_ICON_PATH,
  PHOTO_INPUT_PREFIX,
  PHOTO_LOAD_FAILED,
  PHOTO_PREVIEW_ALT,
  PHOTO_REMOVE_FAILED,
  PHOTO_REMOVE_LABEL,
  photoSaveFailedText,
} from "../../constants/photo.ts";
import { CLOSE_ICON_PATH } from "../../constants/ui.ts";
import { isError, isPresent, isRecord } from "../../guards.ts";
import { mimeForFile, photoFileName } from "../../media.ts";
import type { ChosenFile, PhotoFieldProps } from "../../types/ui/fields.ts";
import { TextButton } from "../primitives/text-button.tsx";
import {
  cardTitleId,
  fieldErrorId,
  prefixedFieldId,
} from "./field-identity.ts";

function photoMime(value: unknown, file: string): string {
  const mime = isRecord(value) ? value.mime : null;
  return typeof mime === "string" ? mime : mimeForFile(file);
}

function errorMessage(cause: unknown): string {
  return isError(cause) ? cause.message : String(cause);
}

function focusById(id: string): void {
  (document.getElementById(id) as HTMLElement | null)?.focus();
}

function chosenFile(input: HTMLInputElement): ChosenFile | null {
  const files = (input as unknown as { files?: ChosenFile[] }).files;
  return isPresent(files?.[0]) ? files[0] : null;
}

function PhotoPlaceholderIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="28"
      height="28"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PHOTO_ICON_PATH} fill="currentColor" />
    </svg>
  );
}

export function PhotoField(
  { question, value, onAnswer, scope = "", photo }: PhotoFieldProps,
) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [preview, setPreview] = useState<{ file: string; url: string } | null>(
    null,
  );
  const file = photoFileName(value);
  const mime = isPresent(file) ? photoMime(value, file) : null;
  const inputId = prefixedFieldId(PHOTO_INPUT_PREFIX, scope, question.qid);
  const triggerId = `${inputId}-${PHOTO_CHOOSE_SUFFIX}`;

  useEffect(() => {
    if (!isPresent(file) || !isPresent(mime)) return;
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

  const shownUrl = isPresent(preview) && preview.file === file
    ? preview.url
    : null;

  const resetInput = () => {
    if (isPresent(inputRef.current)) inputRef.current.value = "";
  };

  const removePrevious = (previous: string | null, saved: string) => {
    if (!isPresent(previous) || previous === saved) return Promise.resolve();
    return photo.port.remove(previous).catch(() =>
      setError(PHOTO_REMOVE_FAILED)
    );
  };

  const chooseFile = async (input: HTMLInputElement) => {
    const chosen = chosenFile(input);
    if (!isPresent(chosen)) return;
    const accept = question.accept ?? PHOTO_MIME_TYPES;
    const maxBytes = question.maxBytes ?? MAX_PHOTO_BYTES;
    const mimeError = photoMimeError(chosen.type, accept);
    if (isPresent(mimeError)) {
      setError(mimeError);
      resetInput();
      return;
    }
    try {
      const bytes = new Uint8Array(await chosen.arrayBuffer());
      const sizeError = photoSizeError(bytes.byteLength, maxBytes);
      if (isPresent(sizeError)) {
        setError(sizeError);
        return;
      }
      const saved = await photo.port.save({ bytes, mime: chosen.type });
      const previous = file;
      onAnswer(question.qid, { file: saved.file, mime: saved.mime });
      setError(null);
      setLoadFailed(false);
      await removePrevious(previous, saved.file);
    } catch (cause) {
      setError(photoSaveFailedText(errorMessage(cause)));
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
      setError(PHOTO_REMOVE_FAILED);
    } finally {
      focusById(triggerId);
    }
  };

  return (
    <div
      class="photo"
      role="group"
      aria-labelledby={cardTitleId(scope, question.qid)}
    >
      <div class="photo-preview">
        {isPresent(shownUrl)
          ? <img src={shownUrl} alt={PHOTO_PREVIEW_ALT} />
          : <PhotoPlaceholderIcon />}
      </div>
      <div class="photo-actions">
        <TextButton
          id={triggerId}
          className="neutral-button"
          iconPath={PHOTO_ICON_PATH}
          iconSize={18}
          label={PHOTO_CHOOSE_LABEL}
          onClick={() => inputRef.current?.click()}
        />
        {isPresent(file)
          ? (
            <TextButton
              iconPath={CLOSE_ICON_PATH}
              iconSize={18}
              label={PHOTO_REMOVE_LABEL}
              onClick={() => void removePhoto()}
            />
          )
          : null}
      </div>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={(question.accept ?? PHOTO_MIME_TYPES).join(",")}
        class="visually-hidden"
        tabindex={-1}
        aria-hidden="true"
        aria-describedby={isPresent(error) || loadFailed
          ? fieldErrorId(scope, question.qid)
          : undefined}
        onChange={(event) => void chooseFile(event.currentTarget)}
      />
      {isPresent(error) || loadFailed
        ? (
          <p
            class="field-error"
            role="alert"
            id={fieldErrorId(scope, question.qid)}
          >
            {error ?? PHOTO_LOAD_FAILED}
          </p>
        )
        : null}
    </div>
  );
}
