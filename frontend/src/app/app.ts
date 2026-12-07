import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AlertComponent } from './components/shared/alert/alert.component';

/** Application shell: sidebar navigation, toast area and the <router-outlet>. */
@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, AlertComponent],
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  menuOpen = false;

  closeMenu(): void {
    this.menuOpen = false;
  }
}
