import {
  BROWSER_TAB_READ_ONLY_STATUSES,
  BROWSER_TAB_STATUS,
  BROWSER_TAB_WRITING_STATUSES,
} from "../constants/browser-tabs.ts";
import type {
  BrowserTabReadOnlyStatus,
  BrowserTabStatus,
  BrowserTabWritingStatus,
} from "../types/browser-tabs.ts";
import { isPresent } from "../guards.ts";

export function isWritableBrowserTabStatus(
  status: BrowserTabStatus | null | undefined,
): boolean {
  return isPresent(status) && BROWSER_TAB_WRITING_STATUSES.includes(
    status as BrowserTabWritingStatus,
  );
}

export function isReadOnlyBrowserTabStatus(
  status: BrowserTabStatus | null | undefined,
): boolean {
  return isPresent(status) && BROWSER_TAB_READ_ONLY_STATUSES.includes(
    status as BrowserTabReadOnlyStatus,
  );
}

export function isUnsupportedBrowserTabStatus(
  status: BrowserTabStatus | null | undefined,
): boolean {
  return Object.is(status, BROWSER_TAB_STATUS.unsupported);
}

export function isConflictBrowserTabStatus(
  status: BrowserTabStatus | null | undefined,
): boolean {
  return Object.is(status, BROWSER_TAB_STATUS.conflict);
}

export function isBrowseOnlyBrowserTabStatus(
  status: BrowserTabStatus | null | undefined,
): boolean {
  return Object.is(status, BROWSER_TAB_STATUS.browseOnly);
}
