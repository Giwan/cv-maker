export function isCompletedStep(index: number, stepIndex: number): boolean {
  return index < stepIndex;
}

export function isCurrentStep(index: number, stepIndex: number): boolean {
  return index === stepIndex;
}

export function isFinalStep(stepIndex: number, totalSteps: number): boolean {
  return stepIndex === totalSteps - 1;
}

export function isFirstStep(stepIndex: number): boolean {
  return stepIndex === 0;
}
