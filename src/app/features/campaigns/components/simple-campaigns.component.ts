import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-simple-campaigns',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="terminal-bg min-h-screen p-4">
      <div class="terminal-window border border-terminal-border max-w-4xl mx-auto p-6">
        <h1 class="text-2xl font-bold text-terminal-accent mb-4">CAMPAIGNS</h1>
        
        <div class="space-y-4">
          <p class="text-terminal-text">Campaign management system</p>
          
          <div class="space-y-2">
            <a routerLink="/campaigns/start" 
               class="btn-terminal block text-center">
              [START NEW CAMPAIGN]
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
export class SimpleCampaignsComponent {}