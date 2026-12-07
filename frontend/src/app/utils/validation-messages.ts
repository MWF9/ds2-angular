import { AbstractControl } from '@angular/forms';

/** True when the field must show an error: the user touched it and it is invalid. */
export function showError(control: AbstractControl | null): boolean {
  return !!control && control.invalid && (control.touched || control.dirty);
}

/** Converts Angular validator errors (and the backend "server" error) into a readable message. */
export function validationMessage(control: AbstractControl | null, label: string): string {
  const errors = control?.errors;
  if (!errors) return '';
  if (errors['required']) return `${label} is required.`;
  if (errors['email']) return `${label} must be a valid email address.`;
  if (errors['maxlength']) return `${label} must be at most ${errors['maxlength'].requiredLength} characters.`;
  if (errors['min']) return `${label} must be at least ${errors['min'].min}.`;
  if (errors['pattern']) return `${label} has an invalid format.`;
  if (errors['server']) return errors['server']; // message sent by Spring Boot (400 details)
  return `${label} is invalid.`;
}
