import { ADD_ICON_PATH, TRASH_ICON_PATH } from "../../constants/icons.ts";
import { useEffect, useRef, useState } from "preact/hooks";
import { isAnswerFilled } from "../../application/answer-validation.ts";
import {
  GROUP_ADD_LABEL,
  GROUP_DEFAULT_COLUMNS,
  GROUP_DEFAULT_MAX,
  GROUP_FOCUS,
  GROUP_REMOVE_CANCEL_LABEL,
  GROUP_REMOVE_CONFIRM_MESSAGE,
  GROUP_REMOVE_LABEL,
  groupInstanceTitle,
  groupItemLabel,
  groupRemoveAriaLabel,
  groupRemoveConfirmTitle,
  UNMIGRATED_FIELD_NOTICE,
} from "../../constants/fields.ts";
import { UI_CLASS } from "../../constants/ui.ts";
import { hasContent, isPresent, isRecord } from "../../guards.ts";
import type {
  AnswerFieldProps,
  GroupChildCardProps,
  GroupEntry,
  GroupFocusRequest,
  GroupInstanceProps,
} from "../../types/ui/fields.ts";
import type { Question } from "../../types/questions.ts";
import { ConfirmDialog } from "../confirm-dialog.tsx";
import { CvText } from "../cv-text.tsx";
import { TextButton } from "../primitives/text-button.tsx";
import { useLocalMirror } from "../use-local-mirror.ts";
import { AnswerField, isAnswerFieldType } from "./answer-field.tsx";
import { FieldCard } from "./field-card.tsx";
import { focusGroupTarget } from "./group-focus.ts";
import {
  childScopeFor,
  entriesFromValue,
  removeReport,
  sameGroupValue,
  withAddedEntry,
  withChildValue,
  withoutEntry,
  writeReport,
} from "./group-shape.ts";
import { CardHelp } from "../primitives/card-help.tsx";

function entryValue(entry: unknown, child: Question): unknown {
  return isRecord(entry) ? entry[child.qid] : undefined;
}

function entryLabel(question: Question): string {
  return groupItemLabel(question.qid, question.label);
}

function GroupChildCard(
  { child, entry, index, scope, onWrite }: GroupChildCardProps,
) {
  const childValue = entryValue(entry, child);
  if (!isAnswerFieldType(child.type)) {
    return (
      <FieldCard question={child} filled={false} scope={scope}>
        <CardHelp>{UNMIGRATED_FIELD_NOTICE}</CardHelp>
      </FieldCard>
    );
  }
  return (
    <FieldCard
      question={child}
      filled={isAnswerFilled(child, childValue)}
      scope={scope}
    >
      <AnswerField
        question={child}
        value={childValue}
        scope={scope}
        onAnswer={(_qid, next) => onWrite(index, child, next)}
      />
    </FieldCard>
  );
}

function GroupInstance(
  { question, entry, index, scope, onWrite, onRemove }: GroupInstanceProps,
) {
  const position = index + 1;
  const itemLabel = entryLabel(question);
  const instanceScope = childScopeFor(scope, question.qid, index);
  const columns = question.columns ?? GROUP_DEFAULT_COLUMNS;
  return (
    <div
      class={UI_CLASS.groupInstance}
      style={{ "--group-columns": String(columns) }}
    >
      <div class={UI_CLASS.groupInstanceHead}>
        <h3 class="group-instance-title">
          <CvText text={groupInstanceTitle(itemLabel, position)} />
        </h3>
        <TextButton
          iconPath={TRASH_ICON_PATH}
          iconSize={18}
          label={GROUP_REMOVE_LABEL}
          ariaLabel={groupRemoveAriaLabel(itemLabel, position)}
          onClick={() => onRemove(index)}
        />
      </div>
      {(question.questions ?? []).map((child) => (
        <GroupChildCard
          key={child.qid}
          child={child}
          entry={entry}
          index={index}
          scope={instanceScope}
          onWrite={onWrite}
        />
      ))}
    </div>
  );
}

export function GroupField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const mirror = useLocalMirror<unknown>(value, sameGroupValue);
  const entries = entriesFromValue(mirror.local);
  const [pendingFocus, setPendingFocus] = useState<GroupFocusRequest | null>(
    null,
  );
  const [pendingRemoval, setPendingRemoval] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isPresent(pendingFocus)) return;
    focusGroupTarget(rootRef.current, pendingFocus);
    setPendingFocus(null);
  }, [pendingFocus]);

  const report = (nextEntries: GroupEntry[], nextReport: unknown) => {
    mirror.update(nextEntries, nextReport);
    onAnswer(question.qid, nextReport);
  };

  const write = (index: number, child: Question, childValue: unknown) => {
    const next = withChildValue(entries, index, child.qid, childValue);
    report(next, writeReport(next));
  };

  const add = () => {
    const next = withAddedEntry(entries);
    report(next, next);
    setPendingFocus({ kind: GROUP_FOCUS.newInstance });
  };

  const remove = (index: number) => {
    const next = withoutEntry(entries, index);
    report(next, removeReport(next));
    setPendingFocus({ kind: GROUP_FOCUS.controls });
  };

  const requestRemove = (index: number) => {
    if (hasContent(entries[index])) {
      setPendingRemoval(index);
      return;
    }
    remove(index);
  };

  const confirmRemoval = () => {
    if (!isPresent(pendingRemoval)) return;
    remove(pendingRemoval);
    setPendingRemoval(null);
  };

  const cancelRemoval = () => {
    if (!isPresent(pendingRemoval)) return;
    setPendingFocus({
      kind: GROUP_FOCUS.removeInstance,
      index: pendingRemoval,
    });
    setPendingRemoval(null);
  };

  const max = question.max ?? GROUP_DEFAULT_MAX;
  return (
    <div class="group" ref={rootRef}>
      {entries.map((entry, index) => (
        <GroupInstance
          key={index}
          question={question}
          entry={entry}
          index={index}
          scope={scope}
          onWrite={write}
          onRemove={requestRemove}
        />
      ))}
      {entries.length < max
        ? (
          <TextButton
            className={`text-button ${UI_CLASS.groupAdd}`}
            iconPath={ADD_ICON_PATH}
            iconSize={18}
            label={question.addLabel ?? GROUP_ADD_LABEL}
            onClick={add}
          />
        )
        : null}
      {isPresent(pendingRemoval)
        ? (
          <ConfirmDialog
            title={groupRemoveConfirmTitle(
              entryLabel(question),
              pendingRemoval + 1,
            )}
            message={GROUP_REMOVE_CONFIRM_MESSAGE}
            confirmLabel={GROUP_REMOVE_LABEL}
            cancelLabel={GROUP_REMOVE_CANCEL_LABEL}
            onConfirm={confirmRemoval}
            onCancel={cancelRemoval}
          />
        )
        : null}
    </div>
  );
}
