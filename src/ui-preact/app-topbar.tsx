import { APP_BRAND_LABEL, ARIA_ROLE, UI_CLASS } from "../constants/ui.ts";
import { ARTICLE_ICON_PATH, LOCK_ICON_PATH } from "../constants/icons.ts";
import { isPresent } from "../guards.ts";
import { useStrings } from "./locale-context.ts";
import { LocaleSwitcher } from "./locale-switcher.tsx";
import type { PrimitiveChildrenProps } from "../types/ui/primitives.ts";
import type {
  AppTopbarProps,
  TopbarPreferencesProps,
  TopbarProgressProps,
  TopbarStorageStatusProps,
  TopbarWorkspaceProps,
  WizardProgressProps,
} from "../types/ui/wizard.ts";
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

function wizardStepOf(
  props: AppTopbarProps,
): WizardProgressProps | null {
  if (!isPresent(props.stepIndex) || !isPresent(props.totalSteps)) return null;
  return { stepIndex: props.stepIndex, totalSteps: props.totalSteps };
}

function TopbarLeading({ children }: PrimitiveChildrenProps) {
  if (!isPresent(children)) return null;
  return <>{children}</>;
}

function topbarClass(workspace: TopbarWorkspaceProps | undefined): string {
  if (!isPresent(workspace)) return "app-topbar";
  const previewState = workspace.previewOpen ? " app-topbar--preview-open" : "";
  return `app-topbar app-topbar--workspace${previewState}`;
}

function TopbarStorageStatus({ label }: TopbarStorageStatusProps) {
  if (!isPresent(label)) return null;
  return (
    <span class="app-topbar__storage">
      <Icon path={LOCK_ICON_PATH} size={15} />
      {label}
    </span>
  );
}

function TopbarPreferences(
  { storageLabel, children }: TopbarPreferencesProps,
) {
  return (
    <div class="app-topbar__preferences">
      <TopbarStorageStatus label={storageLabel} />
      {children}
    </div>
  );
}

function TopbarNavigation({ children }: PrimitiveChildrenProps) {
  return <div class="app-topbar__navigation">{children}</div>;
}

export function AppTopbar(props: AppTopbarProps) {
  const step = wizardStepOf(props);
  return (
    <header class={topbarClass(props.workspace)}>
      <TopbarLeading>{props.leading}</TopbarLeading>
      <div class="app-topbar__brand">
        <span class="app-topbar__brand-tile" aria-hidden="true">
          <Icon path={ARTICLE_ICON_PATH} size={20} />
        </span>
        <span class="app-topbar__name">{APP_BRAND_LABEL}</span>
      </div>
      <div class="app-topbar__actions">
        <TopbarPreferences storageLabel={props.workspace?.storageLabel}>
          <LocaleSwitcher />
        </TopbarPreferences>
        <TopbarNavigation>{props.children}</TopbarNavigation>
      </div>
      <TopbarProgress step={step} />
    </header>
  );
}
