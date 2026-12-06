import type {
  BROWSER_TAB_MESSAGE,
  BROWSER_TAB_READ_ONLY_STATUSES,
  BROWSER_TAB_STATUS,
  BROWSER_TAB_WRITING_STATUSES,
} from "../constants/browser-tabs.ts";

export type BrowserTabStatus =
  (typeof BROWSER_TAB_STATUS)[keyof typeof BROWSER_TAB_STATUS];
export type BrowserTabWritingStatus =
  (typeof BROWSER_TAB_WRITING_STATUSES)[number];
export type BrowserTabReadOnlyStatus =
  (typeof BROWSER_TAB_READ_ONLY_STATUSES)[number];
export type BrowserTabMessageType =
  (typeof BROWSER_TAB_MESSAGE)[keyof typeof BROWSER_TAB_MESSAGE];

export interface BrowserTabState {
  status: BrowserTabStatus;
  sessionId: string;
}

export interface BrowserTabMessage {
  type: BrowserTabMessageType;
  sessionId: string;
}

export type BrowserTabListener = (state: BrowserTabState) => void;
export type BrowserTabMessageListener = (message: BrowserTabMessage) => void;

export interface BrowserTabChannelPort {
  postMessage(message: BrowserTabMessage): void;
  setListener(listener: BrowserTabMessageListener | null): void;
  close(): void;
}

export interface BrowserTabLockHandle {
  release(): Promise<void>;
}

export interface BrowserTabLockPort {
  available: boolean;
  acquire(): Promise<BrowserTabLockHandle | null>;
  queryHeld(): Promise<boolean>;
}

export interface BrowserTabCoordinator {
  snapshot(): BrowserTabState;
  subscribe(listener: BrowserTabListener): () => void;
  claimActive(): Promise<BrowserTabStatus>;
  detectConflict(): Promise<BrowserTabStatus>;
  takeOver(): Promise<boolean>;
  browseOnly(): void;
  releaseActive(): Promise<void>;
  dispose(): Promise<void>;
}

export type BrowserTabWait = (delayMs: number) => Promise<void>;

export interface BrowserTabCoordinatorOptions {
  lock: BrowserTabLockPort;
  channel: BrowserTabChannelPort;
  flushPendingWrites?: () => Promise<void>;
  wait?: BrowserTabWait;
  createSessionId?: () => string;
  takeoverAttempts?: number;
  takeoverDelayMs?: number;
}

export type BrowserWebLock = object;

export interface BrowserLockRequestOptions {
  ifAvailable?: boolean;
}

export type BrowserLockCallback = (
  lock: BrowserWebLock | null,
) => Promise<void> | void;

export interface BrowserLockInfo {
  name?: string;
}

export interface BrowserLockManagerState {
  held?: BrowserLockInfo[];
}

export interface BrowserLockManager {
  request(
    name: string,
    options: BrowserLockRequestOptions,
    callback: BrowserLockCallback,
  ): Promise<unknown>;
  query?: () => Promise<BrowserLockManagerState>;
}

export interface BrowserTabNavigator {
  locks?: BrowserLockManager;
}

export interface BrowserBroadcastChannel {
  onmessage: ((event: { data: unknown }) => void) | null;
  postMessage(message: unknown): void;
  close(): void;
}

export type BrowserBroadcastChannelConstructor = new (
  name: string,
) => BrowserBroadcastChannel;
