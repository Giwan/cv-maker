import { assertEquals } from "./assert.ts";
import { ENV_VAR } from "../src/constants/environment.ts";
import {
  appDataDir,
  appDataDirFor,
  dirOf,
  downloadsDir,
  exportDir,
  fileNameOf,
  hasPathTraversal,
  joinPath,
} from "../src/paths.ts";

function withEnv(
  vars: Record<string, string | undefined>,
  run: () => void,
): void {
  const previous = new Map<string, string | undefined>();
  for (const [name, value] of Object.entries(vars)) {
    previous.set(name, Deno.env.get(name));
    if (value === undefined) Deno.env.delete(name);
    else Deno.env.set(name, value);
  }
  try {
    run();
  } finally {
    for (const [name, value] of previous) {
      if (value === undefined) Deno.env.delete(name);
      else Deno.env.set(name, value);
    }
  }
}

function reader(vars: Record<string, string>): (name: string) => string {
  return (name) => vars[name] ?? "";
}

Deno.test("joinPath: normalises separators and drops empty parts", () => {
  assertEquals(joinPath("a/", "b"), joinPath("a", "b"));
  assertEquals(joinPath("a", "/b/"), joinPath("a", "b"));
  assertEquals(joinPath("a", "", "b"), joinPath("a", "b"));
  assertEquals(joinPath("", "b"), "b");
  assertEquals(joinPath("a", "b", "c"), joinPath(joinPath("a", "b"), "c"));
});

Deno.test("dirOf: returns the parent or the current directory", () => {
  assertEquals(dirOf(joinPath("a", "b", "c")), joinPath("a", "b"));
  assertEquals(dirOf("file.txt"), ".");
  assertEquals(dirOf("a"), ".");
});

Deno.test("fileNameOf: returns the last segment or the whole path", () => {
  assertEquals(fileNameOf(joinPath("a", "b", "c")), "c");
  assertEquals(fileNameOf("file.txt"), "file.txt");
});

Deno.test("hasPathTraversal: detects parent segments in both separator styles", () => {
  assertEquals(hasPathTraversal("../etc/passwd"), true);
  assertEquals(hasPathTraversal("a/../../b"), true);
  assertEquals(hasPathTraversal("a\\..\\b"), true);
  assertEquals(hasPathTraversal(".."), true);
  assertEquals(hasPathTraversal("safe/file.txt"), false);
  assertEquals(hasPathTraversal("a..b/file.txt"), false);
});

Deno.test("appDataDirFor: the override wins on every platform", () => {
  const read = reader({ [ENV_VAR.dataDir]: joinPath("tmp", "data") });
  const expected = joinPath("tmp", "data");
  assertEquals(appDataDirFor(true, false, read), expected);
  assertEquals(appDataDirFor(false, true, read), expected);
  assertEquals(appDataDirFor(false, false, read), expected);
});

Deno.test("appDataDirFor: macOS uses the Library application support dir", () => {
  const read = reader({ [ENV_VAR.home]: joinPath("Users", "you") });
  assertEquals(
    appDataDirFor(true, false, read),
    joinPath("Users", "you", "Library", "Application Support", "CV-maker"),
  );
});

Deno.test("appDataDirFor: Windows uses APPDATA or the roaming default", () => {
  const withAppData = reader({
    [ENV_VAR.home]: joinPath("Users", "you"),
    [ENV_VAR.appData]: joinPath("Data", "Roaming"),
  });
  assertEquals(
    appDataDirFor(false, true, withAppData),
    joinPath("Data", "Roaming", "CV-maker"),
  );
  const withoutAppData = reader({ [ENV_VAR.home]: joinPath("Users", "you") });
  assertEquals(
    appDataDirFor(false, true, withoutAppData),
    joinPath("Users", "you", "AppData", "Roaming", "CV-maker"),
  );
});

Deno.test("appDataDirFor: other platforms use XDG or the local share default", () => {
  const withXdg = reader({
    [ENV_VAR.home]: joinPath("home", "you"),
    [ENV_VAR.xdgDataHome]: joinPath("xdg", "data"),
  });
  assertEquals(
    appDataDirFor(false, false, withXdg),
    joinPath("xdg", "data", "cv-maker"),
  );
  const withoutXdg = reader({ [ENV_VAR.home]: joinPath("home", "you") });
  assertEquals(
    appDataDirFor(false, false, withoutXdg),
    joinPath("home", "you", ".local", "share", "cv-maker"),
  );
});

Deno.test("appDataDirFor: falls back to USERPROFILE when HOME is absent", () => {
  const read = reader({ [ENV_VAR.userProfile]: joinPath("Users", "you") });
  assertEquals(
    appDataDirFor(true, false, read),
    joinPath("Users", "you", "Library", "Application Support", "CV-maker"),
  );
});

Deno.test("appDataDir: reads the override from the process environment", () => {
  withEnv({ [ENV_VAR.dataDir]: joinPath("tmp", "boundary") }, () => {
    assertEquals(appDataDir(), joinPath("tmp", "boundary"));
  });
});

Deno.test("exportDir: uses the override or the Documents default", () => {
  withEnv({ [ENV_VAR.exportDir]: joinPath("tmp", "exports") }, () => {
    assertEquals(exportDir(), joinPath("tmp", "exports"));
  });
  withEnv({
    [ENV_VAR.exportDir]: undefined,
    [ENV_VAR.home]: joinPath("home", "you"),
    [ENV_VAR.userProfile]: undefined,
  }, () => {
    assertEquals(
      exportDir(),
      joinPath("home", "you", "Documents", "CV-exports"),
    );
  });
});

Deno.test("downloadsDir: joins the home dir with Downloads", () => {
  withEnv({
    [ENV_VAR.home]: joinPath("home", "you"),
    [ENV_VAR.userProfile]: undefined,
  }, () => {
    assertEquals(downloadsDir(), joinPath("home", "you", "Downloads"));
  });
});
