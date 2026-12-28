import { assertEquals } from "./assert.ts";
import { resolvedQuestion } from "./question-fixtures.ts";
import { QID } from "../src/constants/qids.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import type { Question } from "../src/types/questions.ts";
import { contactQuestionOrder } from "../src/ui-preact/fields/contact-layout.ts";

function question(qid: string, type: string) {
  return resolvedQuestion({ qid, type, label: qid } as Question);
}

Deno.test("contact layout moves every photo first without dropping custom photo questions", () => {
  const name = question(QID.name, QUESTION_TYPE.text);
  const firstPhoto = question(QID.photo, QUESTION_TYPE.photo);
  const label = question(QID.label, QUESTION_TYPE.text);
  const secondPhoto = question("basics.secondPhoto", QUESTION_TYPE.photo);

  const ordered = contactQuestionOrder([name, firstPhoto, label, secondPhoto]);

  assertEquals(
    ordered.map((item) => item.qid),
    [QID.photo, "basics.secondPhoto", QID.name, QID.label],
  );
});
