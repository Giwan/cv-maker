import { useRef, useState } from "preact/hooks";
import { MIME_PDF } from "../constants/media.ts";
import { MAX_PDF_BYTES } from "../constants/pdf.ts";
import { errorText } from "../locales.ts";
import { isPresent } from "../guards.ts";
import { useStrings } from "./locale-context.ts";
import type {
  PdfImportErrorProps,
  PdfOpenButtonProps,
} from "../types/ui/start.ts";
import { CvText } from "./cv-text.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { FieldError } from "./primitives/field-error.tsx";
import { HiddenFileInput } from "./primitives/hidden-file-input.tsx";

function ImportError({ error }: PdfImportErrorProps) {
  if (!isPresent(error)) return null;
  return (
    <FieldError>
      <CvText text={error} />
    </FieldError>
  );
}

export function PdfOpenButton(
  { label, variant, iconPath, onOpenPdf }: PdfOpenButtonProps,
) {
  const strings = useStrings();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openBytes = async (input: HTMLInputElement) => {
    setError(null);
    const file = input.files?.[0];
    if (!isPresent(file)) return;
    if (file.size > MAX_PDF_BYTES) {
      setError(strings.start.pdfTooLarge);
      return;
    }
    try {
      await onOpenPdf(new Uint8Array(await file.arrayBuffer()));
    } catch (cause) {
      setError(strings.start.importFailedText(errorText(cause, strings)));
    }
  };

  const openPicker = () => {
    const input = inputRef.current;
    if (!isPresent(input)) return;
    input.value = "";
    input.click();
  };

  return (
    <>
      <TextButton
        label={label}
        variant={variant}
        iconPath={iconPath}
        onClick={openPicker}
      />
      <HiddenFileInput
        inputRef={inputRef}
        accept={MIME_PDF}
        onChange={openBytes}
      />
      <ImportError error={error} />
    </>
  );
}
