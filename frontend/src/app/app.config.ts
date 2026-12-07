import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { httpErrorInterceptor } from './interceptors/http-error.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // HttpClient for the services + the interceptor that turns HTTP errors into messages
    provideHttpClient(withInterceptors([httpErrorInterceptor])),
    // withComponentInputBinding: route params (:id) and query params arrive as @Input()
    provideRouter(routes, withComponentInputBinding()),
  ],
};
