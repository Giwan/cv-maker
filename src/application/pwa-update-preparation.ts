async function ignoreFailure(
  operation?: () => Promise<void>,
): Promise<void> {
  try {
    await operation?.();
  } catch {
    return;
  }
}

export async function flushBeforePwaUpdate(
  saveNow?: () => Promise<void>,
  settleStorage?: () => Promise<void>,
): Promise<void> {
  await ignoreFailure(saveNow);
  await ignoreFailure(settleStorage);
}
