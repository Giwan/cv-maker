import { APP_MAIN_ID } from "../../constants/ui.ts";
import type {
  AppBodyProps,
  AppFrameProps,
  AppMainProps,
} from "../../types/ui/primitives.ts";

export function AppFrame({ children }: AppFrameProps) {
  return <div class="app-frame">{children}</div>;
}

export function AppBody({ children }: AppBodyProps) {
  return <div class="app-body">{children}</div>;
}

export function AppMain({ children }: AppMainProps) {
  return (
    <main class="app-main" id={APP_MAIN_ID}>
      {children}
    </main>
  );
}
