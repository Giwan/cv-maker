import { ADD_ICON_PATH, TRASH_ICON_PATH } from "../../constants/icons.ts";
import { useEffect, useRef, useState } from "preact/hooks";
import { isAnswerFilled } from "../../application/answer-validation.ts";
import {
  GROUP_DEFAULT_COLUMNS,
  GROUP_DEFAULT_MAX,
  GROUP_FOCUS,
} from "../../constants/fields.ts";
import { UI_CLASS } from "../../constants/ui.ts";
import { hasContent, isPresent, isRecord, orEmpty } from "../../guards.ts";
import { useStrings } from "../locale-context.ts";
import type { UiStrings } from "../../types/locale.ts";
import { withValue } from "../dom-events.ts";
import type {
  AnswerFieldProps,
  GroupAddButtonProps,
  GroupChildCardProps,
  GroupChildRunProps,
  GroupEntry,
  GroupFocusRequest,
  GroupInstanceProps,
  GroupRemoveDialogProps,
  GroupWriteAnswer,
  SetAnswer,
} from "../../types/ui/fields.ts";
import type { ResolvedQuestion } from "../../types/questions.ts";
import { ConfirmDialog } from "../confirm-dialog.tsx";
import { CvText } from "../cv-text.tsx";
import { TextButton } from "../primitives/text-button.tsx";
import { useLocalMirror } from "../use-local-mirror.ts";
import { AnswerField, isAnswerFieldType } from "./answer-field.tsx";
import { isHiddenByOwnRule } from "./conditional-visibility.ts";
import { FieldCard } from "./field-card.tsx";
import { focusGroupTarget } from "./group-focus.ts";
import {
  canAddGroupEntry,
  childGridSpan,
  childRuns,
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

function childAnswer(
  index: number,
  child: ResolvedQuestion,
  onWrite: GroupWriteAnswer,
): SetAnswer {
  return (_qid, next) => onWrite(index, child, next);
}

function entryValue(entry: unknown, child: ResolvedQuestion): unknown {
  return isRecord(entry) ? entry[child.qid] : undefined;
}

function entryLabel(question: ResolvedQuestion, strings: UiStrings): string {
  return strings.fields.groupItemLabels[question.qid] ?? question.label;
}

function GroupChildCard(
  { child, entry, index, scope, columns, onWrite }: GroupChildCardProps,
) {
  const strings = useStrings();
  if (isHiddenByOwnRule(child, entry)) return null;
  const childValue = entryValue(entry, child);
  const span = childGridSpan(child, columns);
  if (!isAnswerFieldType(child.type)) {
    return (
      <FieldCard
        question={child}
        filled={false}
        scope={scope}
        inGroup
        span={span}
      >
        <CardHelp>{strings.fields.unmigratedFieldNotice}</CardHelp>
      </FieldCard>
    );
  }
  return (
    <FieldCard
      question={child}
      filled={isAnswerFilled(child, childValue)}
      scope={scope}
      inGroup
      span={span}
    >
      <AnswerField
        question={child}
        value={childValue}
        scope={scope}
        onAnswer={childAnswer(index, child, onWrite)}
      />
    </FieldCard>
  );
}

function GroupChildRunView(
  { run, entry, index, scope, columns, onWrite }: GroupChildRunProps,
) {
  if (!isPresent(run.rowGroup)) {
    return (
      <GroupChildCard
        child={run.questions[0]}
        entry={entry}
        index={index}
        scope={scope}
        columns={columns}
        onWrite={onWrite}
      />
    );
  }
  return (
    <div class={UI_CLASS.groupRows}>
      {run.questions.map((child) => (
        <GroupChildCard
          key={child.qid}
          child={child}
          entry={entry}
          index={index}
          scope={scope}
          columns={columns}
          onWrite={onWrite}
        />
      ))}
    </div>
  );
}

function GroupInstance(
  { question, entry, index, scope, onWrite, onRemove }: GroupInstanceProps,
) {
  const strings = useStrings();
  const position = index + 1;
  const itemLabel = entryLabel(question, strings);
  const instanceScope = childScopeFor(scope, question.qid, index);
  const columns = question.columns ?? GROUP_DEFAULT_COLUMNS;
  return (
    <div
      class={UI_CLASS.groupInstance}
      style={{ "--group-columns": String(columns) }}
    >
      <div class={UI_CLASS.groupInstanceHead}>
        <h2 class="group-instance-title">
          <CvText
            text={strings.fields.groupInstanceTitle(itemLabel, position)}
          />
        </h2>
        <TextButton
          iconPath={TRASH_ICON_PATH}
          iconSize={18}
          label={strings.fields.groupRemoveLabel}
          ariaLabel={strings.fields.groupRemoveAriaLabel(itemLabel, position)}
          onClick={withValue(index, onRemove)}
        />
      </div>
      {childRuns(orEmpty(question.questions)).map((run) => (
        <GroupChildRunView
          key={run.key}
          run={run}
          entry={entry}
          index={index}
          scope={instanceScope}
          columns={columns}
          onWrite={onWrite}
        />
      ))}
    </div>
  );
}

function GroupAddButton({ canAdd, label, onAdd }: GroupAddButtonProps) {
  if (!canAdd) return null;
  return (
    <TextButton
      className={UI_CLASS.groupAdd}
      iconPath={ADD_ICON_PATH}
      iconSize={18}
      label={label}
      onClick={onAdd}
    />
  );
}

function GroupRemoveDialog(
  { removalIndex, itemLabel, onConfirm, onCancel }: GroupRemoveDialogProps,
) {
  const strings = useStrings();
  if (!isPresent(removalIndex)) return null;
  return (
    <ConfirmDialog
      title={strings.fields.groupRemoveConfirmTitle(
        itemLabel,
        removalIndex + 1,
      )}
      message={strings.fields.groupRemoveConfirmMessage}
      confirmLabel={strings.fields.groupRemoveLabel}
      cancelLabel={strings.common.cancel}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}

function groupAddLabel(
  question: ResolvedQuestion,
  strings: UiStrings,
): string {
  return question.addLabel ?? strings.fields.groupAddLabel;
}

export function GroupField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const strings = useStrings();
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

  const write = (
    index: number,
    child: ResolvedQuestion,
    childValue: unknown,
  ) => {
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
  const itemLabel = entryLabel(question, strings);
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
      <GroupAddButton
        canAdd={canAddGroupEntry(entries.length, max)}
        label={groupAddLabel(question, strings)}
        onAdd={add}
      />
      <GroupRemoveDialog
        removalIndex={pendingRemoval}
        itemLabel={itemLabel}
        onConfirm={confirmRemoval}
        onCancel={cancelRemoval}
      />
    </div>
  );
}
