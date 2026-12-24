// As if the arrow key was pressed: the page hears the same event as when someone types.
export function stepNumber(input: HTMLInputElement | null, by: 1 | -1): void {
  if (!input) return;
  const { step } = input;
  // "any" has no step to take, and the browser throws.
  if (step === "any") input.step = "1";
  if (by > 0) input.stepUp();
  else input.stepDown();
  input.step = step;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}
