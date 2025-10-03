import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-error-display',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="error" class="terminal-window border border-terminal-error p-4 mb-4">
      <div class="flex items-start justify-between">
        <div class="flex-1">
          <h3 class="text-terminal-error font-bold mb-2">
            <span class="prompt">ERROR</span>
          </h3>
          <p class="text-terminal-error text-sm mb-2">
            {{ error }}
          </p>
          <div *ngIf="details" class="text-terminal-text text-xs">
            <p class="prompt">DETAILS:</p>
            <pre class="whitespace-pre-wrap">{{ details }}</pre>
          </div>
        </div>
        <button 
          (click)="dismiss()"
          class="text-terminal-error hover:text-terminal-accent ml-4">
          [X]
        </button>
      </div>
      
      <div *ngIf="showRetry" class="mt-4">
        <button 
          (click)="retry()"
          class="btn-terminal text-sm border-terminal-error text-terminal-error hover:bg-terminal-error hover:text-terminal-bg">
          [RETRY]
        </button>
      </div>
    </div>
  `,
  styles: [`
    .border-terminal-error {
      border-color: #ff6b6b;
    }
    .text-terminal-error {
      color: #ff6b6b;
    }
  `]
})
export class ErrorDisplayComponent {
  @Input() error: string | null = null;
  @Input() details: string | null = null;
  @Input() showRetry = false;
  
  @Output() dismissed = new EventEmitter<void>();
  @Output() retryClicked = new EventEmitter<void>();

  dismiss(): void {
    this.error = null;
    this.dismissed.emit();
  }

  retry(): void {
    this.retryClicked.emit();
  }
}