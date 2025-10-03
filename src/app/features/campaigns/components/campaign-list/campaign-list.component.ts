import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorDisplayComponent } from '../../../../shared/components/error-display/error-display.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { CampaignService as CoreCampaignService } from '../../../../core/services/campaign.service';

interface CampaignListItem {
  id: string;
  title: string;
  description: string;
  difficulty: string; // normalizado para classe/label
  status: 'available' | 'in_progress' | 'completed';
  character_name?: string;
  character_class?: string;
  progress_percentage: number;
  last_played?: Date;
  created_at: Date;
}

@Component({
  selector: 'app-campaign-list',
  standalone: true,
  imports: [CommonModule, LoadingComponent, ErrorDisplayComponent, ConfirmDialogComponent],
  template: `
    <div class="terminal-container">
      <div class="terminal-header">
        <div class="header-content">
          <div>
            <h1 class="terminal-title">CAMPANHAS</h1>
            <div class="terminal-subtitle">Crie uma nova ou continue uma existente</div>
          </div>
          <div class="header-actions">
            <button 
              (click)="startNewCampaign()"
              class="terminal-button primary">
              + Nova Campanha
            </button>
            <button 
              (click)="goToDashboard()"
              class="terminal-button secondary">
              ← DASHBOARD
            </button>
          </div>
        </div>
      </div>

      <!-- Loading State -->
      <div *ngIf="loading" class="terminal-loading">
        <app-loading [message]="'Acessando arquivos de campanha...'"></app-loading>
      </div>

      <!-- Error State -->
      <div *ngIf="error && !loading" class="terminal-error">
        <app-error-display 
          [error]="error"
          (dismissed)="clearError()">
        </app-error-display>
        <button (click)="loadCampaigns()" class="terminal-button">Tentar novamente</button>
      </div>

      <!-- Campaign List -->
      <div *ngIf="!loading && !error" class="campaigns-section">
        
        <!-- Active Campaigns -->
        <div *ngIf="activeCampaigns.length > 0" class="terminal-section">
          <h2 class="section-title">CAMPANHAS ATIVAS</h2>
          <div class="campaigns-grid">
            <div 
              *ngFor="let campaign of activeCampaigns; trackBy: trackByCampaignId"
              class="campaign-card active"
              (click)="continueCampaign(campaign)">
              
              <div class="campaign-header">
                <h3 class="campaign-title">{{ campaign.title }}</h3>
                <span class="difficulty-badge" [class]="campaign.difficulty">
                  {{ difficultyLabel(campaign.difficulty) }}
                </span>
              </div>

              <div class="campaign-info">
                <div class="info-row">
                  <span class="info-label">PERSONAGEM:</span>
                  <span class="info-value">{{ campaign.character_name }} ({{ campaign.character_class }})</span>
                </div>
                <div class="info-row">
                  <span class="info-label">PROGRESSO:</span>
                  <span class="info-value">{{ campaign.progress_percentage }}%</span>
                </div>
                <div class="info-row">
                  <span class="info-label">ÚLTIMA JOGADA:</span>
                  <span class="info-value">{{ formatDate(campaign.last_played!) }}</span>
                </div>
              </div>

              <div class="progress-bar">
                <div class="progress-fill" [style.width.%]="campaign.progress_percentage"></div>
              </div>

              <div class="campaign-actions">
                <span class="action-hint">Clique para continuar a aventura</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Available Campaigns -->
        <div class="terminal-section">
          <h2 class="section-title">CAMPANHAS DISPONÍVEIS</h2>
          
          <div *ngIf="availableCampaigns.length === 0" class="empty-state">
            <div class="empty-text">Nenhuma campanha disponível</div>
            <div class="empty-subtitle">Novas aventuras aparecerão aqui</div>
          </div>

          <div *ngIf="availableCampaigns.length > 0" class="campaigns-grid">
            <div 
              *ngFor="let campaign of availableCampaigns; trackBy: trackByCampaignId"
              class="campaign-card available"
              (click)="continueCampaign(campaign)">
              
              <div class="campaign-header">
                <h3 class="campaign-title">{{ campaign.title }}</h3>
                <span class="difficulty-badge" [class]="campaign.difficulty">
                  {{ difficultyLabel(campaign.difficulty) }}
                </span>
              </div>

              <div class="campaign-description">
                {{ campaign.description }}
              </div>

              <div class="campaign-actions">
                <span class="action-hint">Clique para continuar a aventura</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Completed Campaigns -->
        <div *ngIf="completedCampaigns.length > 0" class="terminal-section">
          <h2 class="section-title">CAMPANHAS CONCLUÍDAS</h2>
          <div class="campaigns-grid">
            <div 
              *ngFor="let campaign of completedCampaigns; trackBy: trackByCampaignId"
              class="campaign-card completed"
              (click)="viewCampaignHistory(campaign)">
              
              <div class="campaign-header">
                <h3 class="campaign-title">{{ campaign.title }}</h3>
                <span class="status-badge completed">CONCLUÍDA</span>
              </div>

              <div class="campaign-info">
                <div class="info-row">
                  <span class="info-label">PERSONAGEM:</span>
                  <span class="info-value">{{ campaign.character_name }} ({{ campaign.character_class }})</span>
                </div>
                <div class="info-row">
                  <span class="info-label">CONCLUÍDA:</span>
                  <span class="info-value">{{ formatDate(campaign.last_played!) }}</span>
                </div>
              </div>

              <div class="campaign-actions">
                <span class="action-hint">Clique para ver o histórico</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Confirm Delete Campaign Modal -->
      <app-confirm-dialog
        [visible]="confirmingCampaign !== null"
        [title]="'CONFIRMAR EXCLUSÃO'"
        [message]="'Deseja excluir a campanha ' + (confirmingCampaign?.title || '') + '?'"
        [confirmLabel]="'EXCLUIR'"
        [cancelLabel]="'CANCELAR'"
        (confirmed)="confirmDeleteCampaign()"
        (canceled)="cancelDeleteCampaign()">
      </app-confirm-dialog>
    </div>
  `,
  styleUrls: ['./campaign-list.component.scss']
})
export class CampaignListComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  campaigns: CampaignListItem[] = [];
  activeCampaigns: CampaignListItem[] = [];
  availableCampaigns: CampaignListItem[] = [];
  completedCampaigns: CampaignListItem[] = [];
  
  loading = false;
  error: string | null = null;
  confirmingCampaign: CampaignListItem | null = null;

  constructor(
    private router: Router,
    private campaignService: CoreCampaignService
  ) {}

  ngOnInit(): void {
    this.loadCampaigns();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadCampaigns(): void {
    this.loading = true;
    this.error = null;
    this.campaignService.listCampaigns().subscribe({
      next: (items: any[]) => {
        // Mapear API -> CampaignListItem (tolerante a chaves variadas)
        this.campaigns = (items || []).map((it: any) => {
          const rawId = it.id ?? it.campaign_id ?? it.campaignId ?? it._id ?? it.uuid ?? (it.campaign?.id) ?? (it.campaign?.campaign_id);
          const id = rawId != null ? String(rawId) : '';
          return {
            id,
            title: it.title || it.name || 'Sem título',
            description: it.description || it.current_narrative || it.summary || '',
            difficulty: this.normalizeDifficultyClass(it.difficulty || it.level || ''),
            status: (it.status === 'completed' ? 'completed' : it.status === 'active' ? 'in_progress' : 'available') as any,
            character_name: it.character_name || it.character?.name,
            character_class: it.character_class || it.character?.character_class,
            progress_percentage: Number(it.progress_percentage ?? it.progress ?? 0),
            last_played: it.updated_at ? new Date(it.updated_at) : (it.last_played ? new Date(it.last_played) : undefined),
            created_at: it.created_at ? new Date(it.created_at) : new Date(),
          } as CampaignListItem;
        });
        this.organizeCampaigns();
        this.loading = false;
      },
      error: (err) => {
        this.error = err.message || 'Falha ao carregar campanhas';
        this.loading = false;
      }
    });
  }

  private organizeCampaigns(): void {
    this.activeCampaigns = this.campaigns.filter(c => c.status === 'in_progress');
    this.availableCampaigns = this.campaigns.filter(c => c.status === 'available');
    this.completedCampaigns = this.campaigns.filter(c => c.status === 'completed');
  }

  startNewCampaign(): void {
    this.router.navigate(['/campaigns/start']);
  }

  startCampaign(campaign: CampaignListItem): void {
    this.router.navigate(['/campaigns/start'], { 
      queryParams: { campaignTemplate: campaign.id } 
    });
  }

  continueCampaign(campaign: CampaignListItem): void {
    if (!campaign.id) {
      // Fallback: se não houver ID, leva à tela de início
      this.startNewCampaign();
      return;
    }
    this.router.navigate(['/campaigns', campaign.id, 'play']);
  }

  viewCampaignHistory(campaign: CampaignListItem): void {
    this.router.navigate(['/history', campaign.id, 'view']);
  }

  deleteCampaignItem(campaign: CampaignListItem): void {
    this.confirmingCampaign = campaign;
    return;
    this.loading = true;
    this.campaignService.deleteCampaign(campaign.id).subscribe({
      next: () => {
        this.campaigns = this.campaigns.filter(c => c.id !== campaign.id);
        this.organizeCampaigns();
        this.loading = false;
      },
      error: (err) => {
        this.error = err.message || 'Falha ao excluir campanha';
        this.loading = false;
      }
    });
  }

  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }

  clearError(): void {
    this.error = null;
  }

  confirmDeleteCampaign(): void {
    const campaign = this.confirmingCampaign;
    if (!campaign) return;
    this.loading = true;
    this.campaignService.deleteCampaign(campaign.id).subscribe({
      next: () => {
        this.campaigns = this.campaigns.filter(c => c.id !== campaign.id);
        this.organizeCampaigns();
        this.loading = false;
        this.confirmingCampaign = null;
      },
      error: (err) => {
        this.error = err.message || 'Falha ao excluir campanha';
        this.loading = false;
        this.confirmingCampaign = null;
      }
    });
  }

  cancelDeleteCampaign(): void {
    this.confirmingCampaign = null;
  }

  trackByCampaignId(index: number, campaign: CampaignListItem): string {
    return campaign.id;
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  difficultyLabel(d: string): string {
    switch (d) {
      case 'easy': return 'FÁCIL';
      case 'medium': return 'MÉDIO';
      case 'hard': return 'DIFÍCIL';
      case 'nightmare': return 'PESADELO';
      default: return String(d).toUpperCase();
    }
  }

  private normalizeDifficultyClass(input: any): string {
    const raw = String(input ?? '').trim().toLowerCase();
    if (!raw) return '';
    const map: Record<string,string> = {
      easy: 'easy', facil: 'easy', fácil: 'easy', beginner: 'easy', novice: 'easy',
      medium: 'medium', normal: 'medium', medio: 'medium', médio: 'medium',
      hard: 'hard', dificil: 'hard', difícil: 'hard', challenging: 'hard',
      nightmare: 'nightmare', insane: 'nightmare', extremo: 'nightmare', extreme: 'nightmare'
    };
    return map[raw] || raw; // retorna algo utilizável como classe
  }
}
