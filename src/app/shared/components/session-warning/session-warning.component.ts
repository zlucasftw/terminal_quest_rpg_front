import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SessionService } from '../../../core/services/session.service';
import { Subscription, interval } from 'rxjs';

@Component({
  selector: 'app-session-warning',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Subtle bottom-right toast notification -->
    <div *ngIf="showWarning" 
         class="fixed bottom-4 right-4 z-50 bg-terminal-bg border border-terminal-warning rounded-none p-3 max-w-xs shadow-lg transform transition-all duration-300 ease-in-out slide-up">
      <div class="flex items-start space-x-2">
        <span class="text-terminal-warning text-xs mt-0.5">⚠</span>
        <div class="flex-1 min-w-0">
          <p class="text-terminal-text text-xs leading-tight">
            Session expires in <span class="text-terminal-warning font-mono">{{ formatTime(timeRemaining) }}</span>
          </p>
          <div class="flex items-center space-x-2 mt-2">
            <button 
              (click)="extendSession()"
              class="text-terminal-warning hover:text-terminal-accent text-xs underline">
              Extend
            </button>
            <button 
              (click)="dismissWarning()"
              class="text-terminal-text hover:text-terminal-accent text-xs">
              ×
            </button>
          </div>
        </div>
      </div>
      
      <!-- Progress bar showing time remaining -->
      <div class="mt-2 w-full bg-terminal-bg border border-terminal-text h-1">
        <div class="bg-terminal-warning h-full transition-all duration-1000 ease-linear"
             [style.width.%]="(timeRemaining / 300) * 100"></div>
      </div>
    </div>
  `,
  styles: [`
    .border-terminal-warning {
      border-color: #ffa726;
    }
    .text-terminal-warning {
      color: #ffa726;
    }
    
    .slide-up {
      animation: slideUp 0.3s ease-out;
    }
    
    @keyframes slideUp {
      from {
        transform: translateY(100%);
        opacity: 0;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }
  `]
})
export class SessionWarningComponent implements OnInit, OnDestroy {
  showWarning = false;
  timeRemaining = 0;
  
  private warningSubscription?: Subscription;
  private timerSubscription?: Subscription;
  private autoDismissTimer?: any;

  constructor(private sessionService: SessionService) {}

  ngOnInit(): void {
    this.warningSubscription = this.sessionService.sessionWarning$.subscribe(warning => {
      this.showWarning = warning;
      if (warning) {
        this.startTimer();
        this.startAutoDismissTimer();
      } else {
        this.stopTimer();
        this.clearAutoDismissTimer();
      }
    });
  }

  ngOnDestroy(): void {
    this.warningSubscription?.unsubscribe();
    this.stopTimer();
    this.clearAutoDismissTimer();
  }

  private startTimer(): void {
    this.updateTimeRemaining();
    this.timerSubscription = interval(1000).subscribe(() => {
      this.updateTimeRemaining();
      if (this.timeRemaining <= 0) {
        this.showWarning = false;
        this.stopTimer();
      }
    });
  }

  private stopTimer(): void {
    this.timerSubscription?.unsubscribe();
    this.timerSubscription = undefined;
  }

  private updateTimeRemaining(): void {
    this.timeRemaining = Math.floor(this.sessionService.getTimeUntilExpiry() / 1000);
  }

  extendSession(): void {
    this.sessionService.extendSession();
    this.clearAutoDismissTimer();
  }

  dismissWarning(): void {
    this.showWarning = false;
    this.stopTimer();
    this.clearAutoDismissTimer();
  }

  private startAutoDismissTimer(): void {
    this.autoDismissTimer = setTimeout(() => {
      this.dismissWarning();
    }, 10000);
  }

  private clearAutoDismissTimer(): void {
    if (this.autoDismissTimer) {
      clearTimeout(this.autoDismissTimer);
      this.autoDismissTimer = undefined;
    }
  }

  formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }
}