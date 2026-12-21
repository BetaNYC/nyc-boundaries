// Adds keyboard-focus to a field while its text input has focus that a pointer didn't start
// It can't use :focus-visible: text inputs always match it
export function focusRing(field: HTMLElement) {
  let pointer = false;
  const isInput = (e: Event) => e.target instanceof HTMLInputElement;
  const down = (e: Event) => {
    if (isInput(e)) pointer = true;
  };
  const focusIn = (e: Event) => {
    if (isInput(e)) field.classList.toggle('keyboard-focus', !pointer);
  };
  const focusOut = (e: Event) => {
    if (!isInput(e)) return;
    field.classList.remove('keyboard-focus');
    pointer = false;
  };
  field.addEventListener('pointerdown', down, true);
  field.addEventListener('focusin', focusIn);
  field.addEventListener('focusout', focusOut);
  return {
    destroy() {
      field.removeEventListener('pointerdown', down, true);
      field.removeEventListener('focusin', focusIn);
      field.removeEventListener('focusout', focusOut);
    }
  };
}
