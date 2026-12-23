/**
 * Browser code shared by the forms (contact form, intake pop-up). Shows the error texts of
 * the Field atom instead of the browser's own message bubble.
 */
type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export function useFieldErrors(form: HTMLFormElement) {
  // Keep aria-invalid and the error reference in step with the visual :user-invalid state,
  // so a screen reader hears the error only after someone has used the field.
  const sync = (el: Control) => {
    const invalid = el.matches(':user-invalid');
    el.setAttribute('aria-invalid', String(invalid));
    if (invalid && el.dataset.error) el.setAttribute('aria-describedby', el.dataset.error);
    else el.removeAttribute('aria-describedby');
  };
  form.querySelectorAll<Control>('input, textarea, select').forEach((el) => {
    sync(el);
    for (const type of ['blur', 'input', 'change', 'invalid']) el.addEventListener(type, () => sync(el));
  });

  // Focus goes to the first field that needs attention. Runs in the capture phase, because
  // `invalid` doesn't bubble.
  form.addEventListener(
    'invalid',
    (event) => {
      event.preventDefault();
      form.querySelector<Control>('input:invalid, textarea:invalid, select:invalid')?.focus();
    },
    true
  );
}
