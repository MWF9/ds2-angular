import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormGroup } from '@angular/forms';
import { ApiError } from '../model/api-error';
import { errorMessage } from '../interceptors/http-error.interceptor';

/**
 * Handles a failed save in a form:
 *  - 400: each entry of ApiError.details (field → message) is put on the matching control
 *         as a "server" error, so it shows under the field. "items[0].quantity" → "items.0.quantity".
 *  - other statuses (409 duplicate / not enough stock, 404...): returns the message for the
 *    alert above the form.
 * The form keeps what the user typed, so they can fix it and submit again.
 */
export function applyServerErrors(form: FormGroup, error: HttpErrorResponse): string | null {
  const body = error.error as ApiError | null;
  if (error.status === 400 && body?.details) {
    const unmatched: string[] = [];
    for (const [field, message] of Object.entries(body.details)) {
      const control: AbstractControl | null = form.get(field.replace(/\[(\d+)\]/g, '.$1'));
      if (control) {
        control.setErrors({ server: message });
        control.markAsTouched();
      } else {
        unmatched.push(message);
      }
    }
    return unmatched.length ? unmatched.join(' ') : 'Please correct the highlighted fields.';
  }
  return errorMessage(error);
}
