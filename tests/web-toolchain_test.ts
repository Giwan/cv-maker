import { assert, assertEquals } from "./assert.ts";
import { readSourceFiles } from "./source-scan.ts";

async function readJson(path: string): Promise<Record<string, unknown>> {
  return JSON.parse(await Deno.readTextFile(path)) as Record<string, unknown>;
}

function record(value: unknown): Record<string, unknown> {
  return value as Record<string, unknown>;
}

Deno.test("the web bundle toolchain uses exact pins and separate lockfile ownership", async () => {
  const packageJson = await readJson("web/package.json");
  const packageLock = await readJson("web/package-lock.json");
  const denoJson = await readJson("deno.json");

  assertEquals(record(packageJson.dependencies).preact, "10.29.8");
  assertEquals(record(packageJson.dependencies)["pdf-lib"], "1.17.1");
  assertEquals(record(packageJson.devDependencies).vite, "8.4.0");
  assertEquals(packageLock.lockfileVersion, 3);
  assertEquals(record(record(packageLock.packages)[""]).dependencies, {
    "pdf-lib": "1.17.1",
    preact: "10.29.8",
  });
  assertEquals(record(record(packageLock.packages)[""]).devDependencies, {
    vite: "8.4.0",
  });
  assertEquals(record(denoJson.imports).preact, "npm:preact@10.29.8");
  assertEquals(denoJson.nodeModulesDir, "none");
});

Deno.test("web bundle output and node modules stay out of the repository", async () => {
  const ignore = await Deno.readTextFile(".gitignore");

  assert(ignore.includes("dist/"));
  assert(ignore.includes("node_modules/"));
});

Deno.test("the conventions scanner includes the vite build file", async () => {
  const paths = (await readSourceFiles()).map((file) => file.path);

  assert(paths.includes("web/vite.config.js"));
});

Deno.test("the locale parity check is read-only and stub writing is separate", async () => {
  const denoJson = await readJson("deno.json");
  const tasks = record(denoJson.tasks);
  const check = String(tasks["i18n:check"]);
  const stub = String(tasks["i18n:stub"]);

  assert(check.includes("--allow-read"), "i18n:check needs read access");
  assert(!check.includes("--allow-write"), "i18n:check must not write");
  assert(stub.includes("--allow-write"), "i18n:stub needs write access");
  assert(stub.includes("--stub"), "i18n:stub enables review output");
});
