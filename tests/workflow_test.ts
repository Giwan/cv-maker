import { assert, assertIncludes } from "./assert.ts";

async function pagesWorkflow(): Promise<string> {
  return await Deno.readTextFile(".github/workflows/pages.yml");
}

Deno.test("pages workflow validates before any deployment", async () => {
  const workflow = await pagesWorkflow();

  assertIncludes(workflow, "deno task verify");
  assertIncludes(workflow, "deno task pages:check");
  assertIncludes(workflow, "needs: validate");
  assertIncludes(workflow, "github.ref == 'refs/heads/main'");
  assertIncludes(workflow, "github.event_name != 'pull_request'");
});

Deno.test("pages workflow uses minimum and separated permissions", async () => {
  const workflow = await pagesWorkflow();

  assertIncludes(workflow, "permissions:\n  contents: read");
  assertIncludes(
    workflow,
    "permissions:\n      pages: write\n      id-token: write",
  );
  assert(!workflow.includes("contents: write"));
});

Deno.test("pages workflow pins external actions by commit sha", async () => {
  const workflow = await pagesWorkflow();
  const uses = [...workflow.matchAll(/uses:\s+([^\s#]+)/g)].map((match) =>
    match[1]
  );

  assert(uses.length >= 5, "de workflow gebruikt externe actions");
  for (const action of uses) {
    const sha = action.split("@")[1] ?? "";
    assert(
      /^[0-9a-f]{40}$/.test(sha),
      `${action} is niet op een volledige commit-sha vastgezet`,
    );
  }
});

Deno.test("pages workflow installs exact locked web dependencies", async () => {
  const workflow = await pagesWorkflow();

  assertIncludes(workflow, "npm ci --prefix web");
  assertIncludes(workflow, "cache-dependency-path: web/package-lock.json");
  assert(!workflow.includes("npm install"));
});

async function releaseWorkflow(): Promise<string> {
  return await Deno.readTextFile(".github/workflows/release.yml");
}

Deno.test("release workflow is explicit and validates both desktop platforms", async () => {
  const workflow = await releaseWorkflow();

  assertIncludes(workflow, "workflow_dispatch:");
  assertIncludes(workflow, "macos-14");
  assertIncludes(workflow, "windows-2022");
  assertIncludes(workflow, "deno task verify");
  assertIncludes(workflow, "deno task release:package");
  assertIncludes(workflow, "deno task release:assemble");
});

Deno.test("release workflow separates publication rights behind an environment", async () => {
  const workflow = await releaseWorkflow();

  assertIncludes(workflow, "permissions:\n  contents: read");
  assertIncludes(workflow, "permissions:\n      contents: write");
  assertIncludes(workflow, "environment:");
  assertIncludes(workflow, "name: release-publication");
  assertIncludes(workflow, "needs: assemble");
});

Deno.test("release workflow pins external actions by commit sha", async () => {
  const workflow = await releaseWorkflow();
  const uses = [...workflow.matchAll(/uses:\s+([^\s#]+)/g)].map((match) =>
    match[1]
  );

  assert(uses.length >= 5, "de releaseworkflow gebruikt externe actions");
  for (const action of uses) {
    const sha = action.split("@")[1] ?? "";
    assert(
      /^[0-9a-f]{40}$/.test(sha),
      `${action} is niet op een volledige commit-sha vastgezet`,
    );
  }
});
