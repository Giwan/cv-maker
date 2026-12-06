export async function flushBeforePwaUpdate(
  saveNow?: () => Promise<void>,
  settleStorage?: () => Promise<void>,
): Promise<void> {
  try {
    await saveNow?.().catch(() => undefined);
  } finally {
    await settleStorage?.().catch(() => undefined);
  }
}
