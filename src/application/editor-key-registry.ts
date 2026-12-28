import { EDITOR_ROW_KEY_PREFIX } from "../constants/editor.ts";
import { assert, isPresent, orEmpty } from "../guards.ts";
import type {
  EditorQuestionKeyNode,
  QuestionLocation,
} from "../types/editor.ts";
import type { Question, QuestionSet } from "../types/questions.ts";

export function createEditorKeyRegistry(set: QuestionSet) {
  let nextKey = 0;
  let stepKeys: string[] = [];
  let questionKeys: EditorQuestionKeyNode[][] = [];

  function createKey(): string {
    nextKey += 1;
    return `${EDITOR_ROW_KEY_PREFIX}-${nextKey}`;
  }

  function createQuestionNodes(
    questions: Question[],
  ): EditorQuestionKeyNode[] {
    return questions.map((question) => ({
      key: createKey(),
      children: createQuestionNodes(orEmpty(question.questions)),
    }));
  }

  function stepNodes(stepIndex: number): EditorQuestionKeyNode[] {
    const nodes = questionKeys[stepIndex];
    assert(isPresent(nodes), "The step does not exist.");
    return nodes;
  }

  function parentNodes(
    stepIndex: number,
    parentPath: number[],
  ): EditorQuestionKeyNode[] {
    let nodes = stepNodes(stepIndex);
    for (const index of parentPath) {
      const node = nodes[index];
      assert(isPresent(node), "The question does not exist.");
      nodes = node.children;
    }
    return nodes;
  }

  function questionNode(location: QuestionLocation): EditorQuestionKeyNode {
    const path = location.questionPath;
    const index = path[path.length - 1];
    const node = parentNodes(location.stepIndex, path.slice(0, -1))[index];
    assert(isPresent(node), "The question does not exist.");
    return node;
  }

  function reset(next: QuestionSet): void {
    stepKeys = next.steps.map(() => createKey());
    questionKeys = next.steps.map((step) =>
      createQuestionNodes(step.questions)
    );
  }

  function stepKey(stepIndex: number): string {
    const key = stepKeys[stepIndex];
    assert(isPresent(key), "The step does not exist.");
    return key;
  }

  function questionKey(location: QuestionLocation): string {
    return questionNode(location).key;
  }

  function addStep(): void {
    stepKeys.push(createKey());
    questionKeys.push([]);
  }

  function removeStep(stepIndex: number): void {
    stepKeys.splice(stepIndex, 1);
    questionKeys.splice(stepIndex, 1);
  }

  function addQuestion(stepIndex: number, parentPath: number[]): void {
    parentNodes(stepIndex, parentPath).push({
      key: createKey(),
      children: [],
    });
  }

  function removeQuestion(location: QuestionLocation): void {
    const path = location.questionPath;
    const index = path[path.length - 1];
    parentNodes(location.stepIndex, path.slice(0, -1)).splice(index, 1);
  }

  reset(set);
  return {
    reset,
    stepKey,
    questionKey,
    addStep,
    removeStep,
    addQuestion,
    removeQuestion,
  };
}
