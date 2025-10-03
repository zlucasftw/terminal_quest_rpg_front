import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-loading',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex items-center justify-center p-4" [class]="containerClass">
      <div class="text-center">
        <div class="text-terminal-accent mb-2">
          <span class="cursor">{{ message }}</span>
        </div>
        <div class="flex space-x-1 justify-center">
          <div class="w-2 h-2 bg-terminal-accent animate-pulse" 
               style="animation-delay: 0ms"></div>
          <div class="w-2 h-2 bg-terminal-accent animate-pulse" 
               style="animation-delay: 200ms"></div>
          <div class="w-2 h-2 bg-terminal-accent animate-pulse" 
               style="animation-delay: 400ms"></div>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class LoadingComponent {
  @Input() message = 'CARREGANDO...';
  @Input() containerClass = '';
}