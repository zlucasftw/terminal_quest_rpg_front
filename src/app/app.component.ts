import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './shared/components/header/header.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { SessionWarningComponent } from './shared/components/session-warning/session-warning.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent, SessionWarningComponent],
  template: `
    <div class="terminal-window min-h-screen flex flex-col" data-responsive-init>
      <app-header></app-header>
      <main class="flex-1 p-4">
        <router-outlet></router-outlet>
      </main>
      <app-footer></app-footer>
      <app-session-warning></app-session-warning>
    </div>
  `,
  styles: []
})
export class AppComponent {
  title = 'Terminal Quest RPG';
  constructor() {
    try {
      // Enable responsive v2 via data attribute for easy rollback
      document.documentElement.setAttribute('data-rv2', 'on');
    } catch {}
  }
}
