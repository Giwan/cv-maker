import type { ScreenShellProps } from "../types/ui/wizard.ts";
import { APP_MAIN_ID } from "../constants/ui.ts";
import { AppTopbar } from "./app-topbar.tsx";

export function ScreenShell({ children }: ScreenShellProps) {
  return (
    <div class="app-frame">
      <AppTopbar />
      <div class="app-body">
        <main class="app-main" id={APP_MAIN_ID}>
          {children}
        </main>
      </div>
    </div>
  );
}
