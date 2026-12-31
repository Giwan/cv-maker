import { assertEquals } from "./assert.ts";
import {
  macBundleExecutablePath,
  macBundleInfoPlistPath,
} from "../src/app-bundle-paths.ts";
import { MAC_APP_BUNDLE } from "../src/constants/app.ts";
import { joinPath } from "../src/paths.ts";

Deno.test("macBundleExecutablePath: joins the bundle executable", () => {
  const appPath = joinPath("Applications", "CV-Maker.app");
  assertEquals(
    macBundleExecutablePath(appPath, "CV-Maker"),
    joinPath(
      appPath,
      MAC_APP_BUNDLE.contents,
      MAC_APP_BUNDLE.executables,
      "CV-Maker",
    ),
  );
});

Deno.test("macBundleInfoPlistPath: joins the bundle info plist", () => {
  const appPath = joinPath("Applications", "CV-Maker.app");
  assertEquals(
    macBundleInfoPlistPath(appPath),
    joinPath(appPath, MAC_APP_BUNDLE.contents, MAC_APP_BUNDLE.infoPlist),
  );
});
