import { CLOSE_ICON_PATH, PHOTO_ICON_PATH } from "../../constants/icons.ts";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  photoMimeErrorCode,
  photoSizeErrorCode,
} from "../../application/photo-validation.ts";
import { MAX_PHOTO_BYTES, PHOTO_MIME_TYPES } from "../../constants/media.ts";
import {
  PHOTO_CHOOSE_SUFFIX,
  PHOTO_INPUT_PREFIX,
} from "../../constants/photo.ts";
import { ARIA_ROLE } from "../../constants/ui.ts";
import { errorText } from "../../locales.ts";
import { isPresent, isRecord } from "../../guards.ts";
import { mimeForFile, photoFileName } from "../../media.ts";
import { useStrings } from "../locale-context.ts";
import type { ChosenFile, PhotoFieldProps } from "../../types/ui/fields.ts";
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
  return typeof mime === "string" ? mime : mimeForFile(file);
}

function focusById(id: string): void {
  (document.getElementById(id) as HTMLElement | null)?.focus();
}

function chosenFile(input: HTMLInputElement): ChosenFile | null {
  return input.files?.[0] ?? null;
}

export function PhotoField(
  { question, value, onAnswer, scope = "", photo }: PhotoFieldProps,
) {
  const strings = useStrings();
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
      setError(strings.photo.removeFailed)
    );
  };

  const chooseFile = async (input: HTMLInputElement) => {
    const chosen = chosenFile(input);
    if (!isPresent(chosen)) return;
    const accept = question.accept ?? PHOTO_MIME_TYPES;
    const maxBytes = question.maxBytes ?? MAX_PHOTO_BYTES;
    const mimeError = photoMimeErrorCode(chosen.type, accept);
    if (isPresent(mimeError)) {
      setError(strings.errors[mimeError]());
      resetInput();
      return;
    }
    try {
      const bytes = new Uint8Array(await chosen.arrayBuffer());
      const sizeError = photoSizeErrorCode(bytes.byteLength, maxBytes);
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
      <div class="photo-preview">
        {isPresent(shownUrl)
          ? <img src={shownUrl} alt={strings.photo.previewAlt} />
          : <Icon path={PHOTO_ICON_PATH} size={28} />}
      </div>
      <div class="photo-actions">
        <TextButton
          id={triggerId}
          className="neutral-button"
          iconPath={PHOTO_ICON_PATH}
          iconSize={18}
          label={strings.photo.chooseLabel}
          onClick={() => inputRef.current?.click()}
        />
        {isPresent(file)
          ? (
            <TextButton
              iconPath={CLOSE_ICON_PATH}
              iconSize={18}
              label={strings.photo.removeLabel}
              onClick={() => void removePhoto()}
            />
          )
          : null}
      </div>
      <HiddenFileInput
        inputRef={inputRef}
        id={inputId}
        accept={(question.accept ?? PHOTO_MIME_TYPES).join(",")}
        ariaDescribedBy={isPresent(error) || loadFailed
          ? fieldErrorId(scope, question.qid)
          : undefined}
        onChange={(input) => void chooseFile(input)}
      />
      {isPresent(error) || loadFailed
        ? (
          <FieldError id={fieldErrorId(scope, question.qid)}>
            {error ?? strings.photo.loadFailed}
          </FieldError>
        )
        : null}
    </div>
  );
}
