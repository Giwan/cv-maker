export function preventDefaultThen(
  handler: () => void,
): (event: Event) => void {
  return (event) => {
    event.preventDefault();
    handler();
  };
}

export function controlValue(
  handler: (value: string) => void,
): (event: Event) => void {
  return (event) => {
    handler((event.currentTarget as HTMLInputElement).value);
  };
}

export function controlChecked(
  handler?: (checked: boolean) => void,
): (event: Event) => void {
  return (event) => {
    handler?.((event.currentTarget as HTMLInputElement).checked);
  };
}

export function whenChecked(
  handler?: () => void,
): (event: Event) => void {
  return (event) => {
    if ((event.currentTarget as HTMLInputElement).checked) handler?.();
  };
}

export function withValue<T>(
  value: T,
  handler: (value: T) => void,
): () => void {
  return function handleBound() {
    handler(value);
  };
}

export function controlTarget(
  handler: (target: HTMLInputElement) => void,
): (event: Event) => void {
  return (event) => {
    handler(event.currentTarget as HTMLInputElement);
  };
}

export function activateControl(
  control: { readonly current: HTMLElement | null },
): () => void {
  return function handleActivate() {
    control.current?.click();
  };
}
