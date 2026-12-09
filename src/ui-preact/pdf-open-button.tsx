import { useRef, useState } from "preact/hooks";
import { MIME_PDF } from "../constants/media.ts";
import { MAX_PDF_BYTES } from "../constants/pdf.ts";
import { importFailedText, START_COPY } from "../constants/start.ts";
import { errorMessage } from "../error-message.ts";
import { isPresent } from "../guards.ts";
import type { PdfOpenButtonProps } from "../types/ui/start.ts";
import { CvText } from "./cv-text.tsx";
import { TextButton } from "./primitives/text-button.tsx";

export function PdfOpenButton({ label, onOpenPdf }: PdfOpenButtonProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openBytes = async (input: HTMLInputElement) => {
    setError(null);
    const file = input.files?.[0];
    if (!isPresent(file)) return;
    if (file.size > MAX_PDF_BYTES) {
      setError(START_COPY.pdfTooLarge);
      return;
    }
    try {
      await onOpenPdf(new Uint8Array(await file.arrayBuffer()));
    } catch (cause) {
      setError(importFailedText(errorMessage(cause)));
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
      <TextButton label={label} onClick={openPicker} />
      <input
        ref={inputRef}
        type="file"
        accept={MIME_PDF}
        class="visually-hidden"
        tabindex={-1}
        aria-hidden="true"
        onChange={(event) => void openBytes(event.currentTarget)}
      />
      {isPresent(error)
        ? (
          <p class="field-error" role="alert">
            <CvText text={error} />
          </p>
        )
        : null}
    </>
  );
}
