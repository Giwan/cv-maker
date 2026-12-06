import { useState } from "preact/hooks";

export function useTabTakeover(onTakeOver: () => Promise<boolean>) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const attemptTakeover = async () => {
    setBusy(true);
    setFailed(false);
    const taken = await onTakeOver();
    if (!taken) setFailed(true);
    setBusy(false);
  };

  return { busy, failed, attemptTakeover };
}
