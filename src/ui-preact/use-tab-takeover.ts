import { useState } from "preact/hooks";

export function useTabTakeover(onTakeOver: () => Promise<boolean>) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const attemptTakeover = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const taken = await onTakeOver();
      if (!taken) setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return { busy, failed, attemptTakeover };
}
