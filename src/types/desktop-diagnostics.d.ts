import type { DIAGNOSTIC_STATUS } from "../constants/desktop.ts";

export interface BundleSnapshot {
  path: string;
  realPath: string;
  displayName: string;
  name: string;
  identifier: string;
  executableName: string;
  plistDisplayName: string;
}

export interface ApplicationSnapshot extends BundleSnapshot {
  pid: number;
  executablePath: string;
  processName: string;
  windowCount: number;
}

export interface DesktopSnapshot {
  bundles: BundleSnapshot[];
  applications: ApplicationSnapshot[];
}

export interface Diagnostic {
  label: string;
  status: (typeof DIAGNOSTIC_STATUS)[keyof typeof DIAGNOSTIC_STATUS];
  expected: string;
  actual: string;
}
