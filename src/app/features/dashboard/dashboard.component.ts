import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models/user.model';
import { Observable } from 'rxjs';
import { CampaignService } from '../campaigns/services/campaign.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="terminal-window p-6 fade-in">
      <div class="mb-6">
        <h1 class="text-2xl font-bold text-terminal-accent mb-2 font-pixel">
          <span class="cursor">BEM-VINDO AO TERMINAL</span>
        </h1>
        <div *ngIf="currentUser$ | async as user" class="status-bar mb-4">
          <div class="prompt-success">LOGADO COMO: {{ user.name.toUpperCase() }}</div>
          <div class="prompt-info">CRIADO EM: {{ user.created_at | date:'medium' }}</div>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div class="terminal-window border border-terminal-border p-4">
          <h2 class="text-lg font-bold text-terminal-accent mb-3">
            [PERSONAGENS]
          </h2>
          <p class="text-terminal-text mb-4">
            Gerencie seus personagens de RPG e seus atributos.
          </p>
          <div class="space-y-2">
            <a routerLink="/characters" class="btn-terminal block text-center">
              VER PERSONAGENS
            </a>
            <a routerLink="/characters/create" class="btn-terminal block text-center">
              CRIAR NOVO
            </a>
          </div>
        </div>

        <div class="terminal-window border border-terminal-border p-4">
          <h2 class="text-lg font-bold text-terminal-accent mb-3">
            [CAMPANHAS]
          </h2>
          <p class="text-terminal-text mb-4">
            Começar novas aventuras ou continuar campanhas existentes.
          </p>
          <div class="space-y-2">
            <a routerLink="/campaigns" class="btn-terminal block text-center">
              VER CAMPANHAS
            </a>
            <a routerLink="/campaigns/start" class="btn-terminal block text-center">
              INICIAR NOVA
            </a>
            <button *ngIf="currentCampaignId" [routerLink]="['/campaigns', currentCampaignId, 'play']" class="btn-terminal block text-center">
              CONTINUAR CAMPANHA
            </button>
          </div>
        </div>

        <div class="terminal-window border border-terminal-border p-4">
          <h2 class="text-lg font-bold text-terminal-accent mb-3">
            [HISTÓRIA]
          </h2>
          <p class="text-terminal-text mb-4">
            Reveja suas aventuras e conquistas concluídas.
          </p>
          <div class="space-y-2">
            <a routerLink="/history" class="btn-terminal block text-center">
              VER HISTÓRICO
            </a>
          </div>
        </div>
      </div>

      <!-- System Status -->
      <div class="mt-8 border-t border-terminal-border pt-4">
        <div class="code-block text-sm">
          <div class="prompt-success">STATUS DO SISTEMA: OPERACIONAL</div>
          <div class="prompt-success">MOTOR DE IA: CONECTADO</div>
          <div class="prompt-success">BANCO DE DADOS: ONLINE</div>
          <div class="prompt-info">ÚLTIMA ATUALIZAÇÃO: {{ getCurrentTime() }}</div>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class DashboardComponent implements OnInit {
  currentUser$: Observable<User | null>;
  currentCampaignId: string | null = null;

  constructor(private authService: AuthService, private campaignService: CampaignService) {
    this.currentUser$ = this.authService.currentUser$;
  }

  ngOnInit(): void {
    try {
      const state: any = (this.campaignService as any).getCurrentCampaignState?.() ?? null;
      this.currentCampaignId = state?.campaign_id || null;
    } catch {
      this.currentCampaignId = null;
    }
  }

  getCurrentTime(): string {
    return new Date().toLocaleString();
  }
}


