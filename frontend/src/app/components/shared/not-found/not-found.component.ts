import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Shown by the wildcard route '**' for any unknown URL. */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <div class="container mt-5 text-center">
      <h1 class="display-5">404</h1>
      <p class="lead text-muted">The page you are looking for does not exist.</p>
      <a class="btn btn-primary" routerLink="/dashboard">Back to the dashboard</a>
    </div>
  `,
})
export class NotFoundComponent {}
