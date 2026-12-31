import { corpusReadabilityIssues } from "../src/locales/text-corpus.ts";
import { hasContent, isEmpty } from "../src/guards.ts";

function snippet(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > 90 ? `${flat.slice(0, 90)}…` : flat;
}

function main(): void {
  const failures = corpusReadabilityIssues();
  for (const failure of failures) {
    for (const issue of failure.issues) {
      console.log(
        `${failure.locale} ${failure.path} ${issue.kind}=${issue.value} (limit ${issue.limit})`,
      );
      console.log(`  ${snippet(failure.text)}`);
    }
  }
  console.log(
    hasContent(failures)
      ? `readability: ${failures.length} texts below budget`
      : "readability: all texts within budget",
  );
  if (!isEmpty(failures)) Deno.exit(1);
}

main();
