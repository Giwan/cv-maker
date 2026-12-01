import {
  developmentAppPath,
  launcherScript,
  linkDevelopmentBackend,
} from "../scripts/laufey-dev-backend.ts";
import { APP_NAME, DESKTOP_BACKEND } from "../src/constants/app.ts";
import { joinPath } from "../src/paths.ts";
import { isWindows } from "../src/platform.ts";
import { assert, assertEquals } from "./assert.ts";

Deno.test("de echte dev-bundel heeft de applicatienaam als bestandsnaam", () => {
  assertEquals(
    developmentAppPath("backend"),
    joinPath("backend", "webview", "build", "CV-Maker.app"),
  );
});

Deno.test("de launcher start via het fysieke pad, niet via de laufey-alias", () => {
  assertEquals(
    launcherScript(),
    '#!/bin/sh\nDIR="$(cd "$(dirname "$0")" && pwd -P)"\nexec "$DIR/CV-Maker" "$@"\n',
  );
});

Deno.test({
  name: "Deno's backendpad verwijst naar de echte gebrandmerkte bundel",
  ignore: isWindows(),
  async fn() {
    const root = await Deno.makeTempDir();
    const app = developmentAppPath(root);
    const alias = joinPath(root, "webview", "build", DESKTOP_BACKEND.appFile);
    try {
      await Deno.mkdir(app, { recursive: true });
      await Deno.mkdir(alias);
      await linkDevelopmentBackend(root);
      assert((await Deno.lstat(alias)).isSymlink);
      assertEquals(await Deno.readLink(alias), `${APP_NAME}.app`);
      assertEquals(await Deno.realPath(alias), await Deno.realPath(app));
      await linkDevelopmentBackend(root);
      assertEquals(await Deno.realPath(alias), await Deno.realPath(app));
      await Deno.remove(app, { recursive: true });
      await linkDevelopmentBackend(root);
      assert((await Deno.lstat(alias)).isSymlink);
    } finally {
      await Deno.remove(root, { recursive: true });
    }
  },
});
