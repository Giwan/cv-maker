import type { ScreenShellProps } from "../types/ui/wizard.ts";
import { AppTopbar } from "./app-topbar.tsx";
import { AppBody, AppFrame, AppMain } from "./primitives/layout.tsx";

export function ScreenShell({ children }: ScreenShellProps) {
  return (
    <AppFrame>
      <AppTopbar />
      <AppBody>
        <AppMain>{children}</AppMain>
      </AppBody>
    </AppFrame>
  );
}
