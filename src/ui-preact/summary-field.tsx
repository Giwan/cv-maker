import type { SummaryFieldProps } from "../types/ui-probe.ts";

export function SummaryField(
  { qid, label, placeholder, value, onAnswer }: SummaryFieldProps,
) {
  return (
    <label for={qid}>
      <span>{label}</span>
      <textarea
        id={qid}
        rows={6}
        placeholder={placeholder}
        value={value}
        onInput={(event) => onAnswer(qid, event.currentTarget.value)}
      />
    </label>
  );
}
