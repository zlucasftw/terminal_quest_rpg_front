import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-simple-campaign-start',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="terminal-bg min-h-screen p-4">
      <div class="terminal-window border border-terminal-border max-w-4xl mx-auto p-6">
        <h1 class="text-2xl font-bold text-terminal-accent mb-4">START NEW CAMPAIGN</h1>
        
        <div class="space-y-4">
          <p class="text-terminal-text">Campaign initialization system</p>
          <p class="text-terminal-muted text-sm">Feature coming soon...</p>
          
          <div class="space-y-2">
            <a routerLink="/campaigns" 
               class="btn-terminal-secondary block text-center">
              [BACK TO CAMPAIGNS]
            </a>
            
            <a routerLink="/dashboard" 
               class="btn-terminal-secondary block text-center">
              [RETURN TO DASHBOARD]
            </a>
          </div>
        </div>
      </div>
    </div>
  `
})
export class SimpleCampaignStartComponent {}