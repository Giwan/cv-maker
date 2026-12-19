export function isFinalStep(stepIndex: number, totalSteps: number): boolean {
  return stepIndex === totalSteps - 1;
}

export function isFirstStep(stepIndex: number): boolean {
  return stepIndex === 0;
}
