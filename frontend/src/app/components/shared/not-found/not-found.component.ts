import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Shown by the wildcard route '**' for any unknown URL. */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="panel not-found">
      <p class="eyebrow">Error 404</p>
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist.</p>
      <a class="button button-primary" routerLink="/dashboard">Back to the dashboard</a>
    </section>
  `,
})
export class NotFoundComponent {}
