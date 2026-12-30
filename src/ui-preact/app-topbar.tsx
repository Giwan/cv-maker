import { APP_BRAND_LABEL, ARIA_ROLE, UI_CLASS } from "../constants/ui.ts";
import { ARTICLE_ICON_PATH, LOCK_ICON_PATH } from "../constants/icons.ts";
import { isPresent } from "../guards.ts";
import { useStrings } from "./locale-context.ts";
import { LocaleSwitcher } from "./locale-switcher.tsx";
import type { PrimitiveChildrenProps } from "../types/ui/primitives.ts";
import type {
  AppTopbarProps,
  TopbarProgressProps,
  TopbarStorageStatusProps,
  TopbarWorkspaceProps,
} from "../types/ui/wizard.ts";
import { classNames } from "./class-names.ts";
import { Icon } from "./primitives/icon.tsx";

function progressPercent(stepIndex: number, totalSteps: number): number {
  return Math.round(((stepIndex + 1) / totalSteps) * 100);
}

function progressFillStyle(percent: number): string {
  return `transform: scaleX(${percent / 100});`;
}

function TopbarProgress({ step }: TopbarProgressProps) {
  const strings = useStrings();
  if (!isPresent(step)) return null;
  const percent = progressPercent(step.stepIndex, step.totalSteps);
  const stepText = strings.wizard.stepCountText(
    step.stepIndex,
    step.totalSteps,
  );
  return (
    <div
      class="topbar-progress"
      role={ARIA_ROLE.progressbar}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={stepText}
      aria-label={strings.wizard.progressLabel}
    >
      <span
        class={UI_CLASS.progressFill}
        style={progressFillStyle(percent)}
        aria-hidden="true"
      />
    </div>
  );
}

function topbarClass(workspace: TopbarWorkspaceProps | undefined): string {
  return classNames(
    UI_CLASS.appTopbar,
    isPresent(workspace) ? UI_CLASS.appTopbarWorkspace : undefined,
    workspace?.previewOpen ? UI_CLASS.appTopbarPreviewOpen : undefined,
  );
}

function TopbarBrand() {
  return (
    <div class="app-topbar__brand">
      <span class="app-topbar__brand-tile" aria-hidden="true">
        <Icon path={ARTICLE_ICON_PATH} size={20} />
      </span>
      <span class="app-topbar__name">{APP_BRAND_LABEL}</span>
    </div>
  );
}

function TopbarStatus({ label }: TopbarStorageStatusProps) {
  if (!isPresent(label)) return null;
  return (
    <span class="app-topbar__storage">
      <Icon path={LOCK_ICON_PATH} size={15} />
      {label}
    </span>
  );
}

function TopbarActions({ children }: PrimitiveChildrenProps) {
  return (
    <div class="app-topbar__actions">
      <div class="app-topbar__navigation">{children}</div>
    </div>
  );
}

export function AppTopbar(props: AppTopbarProps) {
  return (
    <header class={topbarClass(props.workspace)}>
      {props.leading}
      <div class="app-topbar__left">
        <TopbarBrand />
      </div>
      <div class="app-topbar__status">
        <LocaleSwitcher />
        <TopbarStatus label={props.workspace?.storageLabel} />
      </div>
      <TopbarActions>{props.children}</TopbarActions>
      <TopbarProgress step={props.step} />
    </header>
  );
}
