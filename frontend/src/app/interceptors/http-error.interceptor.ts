import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ApiError } from '../model/api-error';
import { NotificationService } from '../service/notification.service';

/** Turns any HTTP error into a sentence the user can understand. */
export function errorMessage(error: HttpErrorResponse): string {
  if (error.status === 0) {
    return 'Cannot reach the server. Is the Spring Boot API running on port 8080?';
  }
  const body = error.error as ApiError | null;
  if (body && typeof body === 'object' && body.message) {
    return body.message; // e.g. "Product with id 99 not found", "Not enough stock for ..."
  }
  switch (error.status) {
    case 400:
      return 'The data sent is invalid.';
    case 404:
      return 'This resource does not exist.';
    case 409:
      return 'This operation conflicts with existing data.';
    default:
      return `Unexpected server error (HTTP ${error.status}).`;
  }
}

/**
 * Functional interceptor registered in app.config.ts.
 * Every failed request shows an error toast, then the error is re-thrown so the
 * component can also react (reset its "saving" flag, redirect on 404, show field errors...).
 */
export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const notifications = inject(NotificationService);
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // 400 validation errors are displayed under each form field instead of a toast
      const isValidationError = error.status === 400 && !!(error.error as ApiError | null)?.details;
      if (!isValidationError) {
        notifications.error(errorMessage(error));
      }
      return throwError(() => error);
    }),
  );
};
