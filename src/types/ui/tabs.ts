import type {
  BrowserTabCoordinator,
  BrowserTabState,
  BrowserTabStatus,
} from "../browser-tabs.ts";
import type { ConceptFile } from "../session.ts";
import type { ExportServices } from "./export.ts";

export interface TabConflictScreenProps {
  onTakeOver: () => Promise<boolean>;
  onBrowseOnly: () => void;
}

export interface BrowseOnlyNoticeProps {
  onTakeOver: () => Promise<boolean>;
}

export interface TabTakenOverNoticeProps {
  concept: ConceptFile | null;
  exportServices?: ExportServices;
  onExit: () => Promise<void> | void;
}

export type BrowserTabActivation = () => Promise<void>;

export interface BrowserTabOwnershipOptions {
  persistentByDefault: boolean;
  tabCoordinator: BrowserTabCoordinator | null;
  onUnsupported: () => void;
}

export interface BrowserTabOwnership {
  state: BrowserTabState | null;
  claimActivation(
    activation: BrowserTabActivation,
  ): Promise<boolean>;
  takeOver(): Promise<boolean>;
  browseOnly(): void;
  detectConflict(): Promise<BrowserTabStatus | null>;
}
