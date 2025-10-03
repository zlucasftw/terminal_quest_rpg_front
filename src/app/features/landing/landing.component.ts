import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="terminal-window p-8 fade-in">
      <pre class="ascii-art mb-6" [innerText]="titleAscii"></pre>
      <h1 class="text-3xl font-bold text-terminal-accent font-pixel mb-2">TERMINAL QUEST RPG</h1>
      <div class="code-block mb-6">
        <div class="prompt-info">&gt; Um RPG narrativo com estética de terminal.</div>
        <div class="prompt-info">&gt; Crie personagens e continue aventuras de onde parou.</div>
      </div>
      <div class="flex gap-4 flex-wrap">
        <button class="btn-terminal" (click)="navigateToLogin()">[ ENTRAR ]</button>
        <button class="btn-terminal" (click)="navigateToRegister()">[ CRIAR CONTA ]</button>
      </div>
    </div>
  `,
})
export class LandingComponent {
  titleAscii = `
 ████████╗ ███████╗ ██████╗  ███╗   ███╗ ██╗ ████╗   ██ █████╗  ██╗      
╚══██╔══╝ ██╔════╝ ██╔══██╗ ████╗ ████║ ██║ █████╗  ████╔══██╗ ██║      
   ██║    █████╗   ██████╔╝ ██╔████╔██║ ██║ ███╔██╗ █████████║ ██║      
   ██║    ██╔══╝   ██╔══██╗ ██║╚██╔╝██║ ██║ ███║╚██╗████╔══██║ ██║      
   ██║    ███████╗ ██║  ██║ ██║ ╚═╝ ██║ ██║ ╚██║ ╚██████║  ██║ ███████╗ 
   ╚═╝    ╚══════╝ ╚═╝  ╚═╝ ╚═╝     ╚═╝ ╚═╝  ╚═╝  ╚═══╚═╝  ╚═╝ ╚══════╝ 

 ██████╗  ██╗   ██╗ ███████╗  ██████╗  ████████╗   ██████╗  ██████╗   ██████╗  
██╔═████╗ ██║   ██║ ██╔════╝ ██╔════╝  ╚══██╔══╝   ██╔══██╗ ██╔══██╗ ██╔════╝  
██║██╔██║ ██║   ██║ █████╗   ╚█████╗      ██║      ██████╔╝ ██████╔╝ ██║  ███╗ 
████╔╝██║ ██║   ██║ ██╔══╝    ╚═══██╗     ██║      ██╔══██╗ ██╔═══╝  ██║   ██║ 
╚██████╔╝ ╚██████╔╝ ███████╗ ██████╔╝     ██║      ██║  ██║ ██║      ╚██████╔╝ 
 ╚═════╝   ╚═════╝  ╚══════╝ ╚═════╝      ╚═╝      ╚═╝  ╚═╝ ╚═╝       ╚═════╝  
  `

  constructor(private router: Router) {}

  navigateToLogin(): void { this.router.navigate(['/auth/login']); }
  navigateToRegister(): void { this.router.navigate(['/auth/register']); }
}

