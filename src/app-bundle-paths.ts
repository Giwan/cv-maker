import { MAC_APP_BUNDLE } from "./constants/app.ts";
import { joinPath } from "./paths.ts";

export function macBundleExecutablePath(
  appPath: string,
  executableName: string,
): string {
  return joinPath(
    appPath,
    MAC_APP_BUNDLE.contents,
    MAC_APP_BUNDLE.executables,
    executableName,
  );
}

export function macBundleInfoPlistPath(appPath: string): string {
  return joinPath(
    appPath,
    MAC_APP_BUNDLE.contents,
    MAC_APP_BUNDLE.infoPlist,
  );
}
