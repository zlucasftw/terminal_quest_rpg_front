import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="visible" class="fixed inset-0 z-50 flex items-center justify-center">
      <!-- Backdrop -->
      <div class="absolute inset-0 bg-black bg-opacity-70" (click)="onCancel()"></div>

      <!-- Modal -->
      <div class="relative terminal-window border border-terminal-border bg-terminal-bg w-11/12 max-w-md p-4 shadow-lg">
        <div class="mb-3 flex items-center justify-between">
          <h3 class="text-lg font-bold text-terminal-accent">{{ title }}</h3>
          <button (click)="onCancel()" aria-label="Fechar" class="text-terminal-text hover:text-terminal-accent">×</button>
        </div>

        <div class="text-terminal-text mb-4">
          {{ message }}
        </div>

        <div class="flex gap-3 justify-end">
          <button class="btn-terminal" (click)="onCancel()">[ {{ cancelLabel }} ]</button>
          <button class="btn-terminal text-terminal-error border-terminal-error hover:bg-terminal-error hover:text-terminal-bg" (click)="onConfirm()">[ {{ confirmLabel }} ]</button>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class ConfirmDialogComponent {
  @Input() visible = false;
  @Input() title = 'Confirmar Ação';
  @Input() message = 'Tem certeza que deseja continuar?';
  @Input() confirmLabel = 'CONFIRMAR';
  @Input() cancelLabel = 'CANCELAR';

  @Output() confirmed = new EventEmitter<void>();
  @Output() canceled = new EventEmitter<void>();

  onConfirm(): void { this.confirmed.emit(); }
  onCancel(): void { this.canceled.emit(); }

  @HostListener('document:keydown.escape') onEsc() { if (this.visible) this.onCancel(); }
}

