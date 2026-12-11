import { APP_MAIN_ID } from "../../constants/ui.ts";
import type {
  AppBodyProps,
  AppFrameProps,
  AppMainProps,
} from "../../types/ui/primitives.ts";
import { SkipLink } from "./skip-link.tsx";

export function AppFrame({ children }: AppFrameProps) {
  return (
    <div class="app-frame">
      <SkipLink />
      {children}
    </div>
  );
}

export function AppBody({ children }: AppBodyProps) {
  return <div class="app-body">{children}</div>;
}

export function AppMain({ children }: AppMainProps) {
  return (
    <main class="app-main" id={APP_MAIN_ID} tabindex={-1}>
      {children}
    </main>
  );
}
