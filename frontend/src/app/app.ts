import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AlertComponent } from './components/shared/alert/alert.component';

/** Application shell: Bootstrap navbar, toast area and the <router-outlet>. */
@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, AlertComponent],
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  menuOpen = false;

  readonly links = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/categories', label: 'Categories' },
    { path: '/suppliers', label: 'Suppliers' },
    { path: '/products', label: 'Products' },
    { path: '/customers', label: 'Customers' },
    { path: '/orders', label: 'Orders' },
    { path: '/stock-movements', label: 'Stock movements' },
  ];
}
