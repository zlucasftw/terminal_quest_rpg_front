import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, finalize, takeUntil } from 'rxjs';

import { HistoryService } from '../../../../core/services/history.service';
import { CampaignService as CoreCampaignService } from '../../../../core/services/campaign.service';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { HistoryEntry } from '../../../../core/models/history.model';

@Component({
  selector: 'app-history-list',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDialogComponent],
  template: `
    <div class="terminal-container">
      <div class="terminal-header">
        <div class="header-content">
          <div>
            <h1 class="terminal-title">HISTÓRICO DE CAMPANHA</h1>
            <div class="terminal-subtitle">Consulte as interações registradas por campanha</div>
          </div>
          <div class="header-actions">
            <button class="terminal-button secondary" (click)="goToProgression()">
              PROGRESSO
            </button>
          </div>
        </div>
      </div>

      <div class="terminal-section">
        <h2 class="terminal-title" style="font-size:16px">CAMPANHAS</h2>
        <div *ngIf="campaignsLoading" class="terminal-loading"><div class="loading-text">Carregando campanhas...</div></div>
        <div *ngIf="!campaignsLoading && campaignsError" class="terminal-error"><div class="error-text">{{ campaignsError }}</div></div>
        <div *ngIf="!campaignsLoading && !campaignsError">
          <div *ngIf="campaigns.length === 0" class="empty-state">
            <div class="empty-text">Nenhuma campanha encontrada</div>
            <div class="empty-subtitle">Inicie uma campanha para gerar histórico</div>
          </div>

          <div class="history-list" *ngIf="campaigns.length > 0">
            <div class="history-item" *ngFor="let c of campaigns; trackBy: trackByCampaignId">
              <div class="history-meta">
                <div>
                  <span class="prompt">CAMPANHA</span>
                  <div class="history-timestamp">ID: {{ c.id }}</div>
                </div>
                <div class="flex gap-2">
                  <button class="terminal-button" (click)="selectCampaign(c.id)" [disabled]="!c.id">Ver histórico</button>
                  <button class="terminal-button secondary" (click)="continueCampaign(c.id)" [disabled]="!c.id">Continuar</button>
                  <button class="terminal-button" style="border-color:#ff5f5f;color:#ff5f5f" (click)="promptDeleteCampaign(c.id)">Excluir</button>
                </div>
              </div>
              <div class="history-action">
                <span class="prompt">TÍTULO</span>
                <div>{{ c.title || 'Sem título' }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div *ngIf="error" class="terminal-error">
        <div class="error-text">{{ error }}</div>
      </div>

      <div *ngIf="selectedCampaignId && !loading && !error" class="terminal-section">
        <div *ngIf="historyEntries.length === 0" class="empty-state">
          <div class="empty-text">Nenhum registro encontrado para esta campanha.</div>
          <div class="empty-subtitle">Inicie ou continue uma campanha para gerar histórico.</div>
        </div>

        <div *ngIf="historyEntries.length > 0" class="history-list">
          <div
            *ngFor="let entry of historyEntries; trackBy: trackByHistoryId"
            class="history-item">
            <div class="history-meta">
              <span class="history-timestamp">{{ entry.timestamp | date:'short' }}</span>
              <button class="terminal-button link" (click)="viewEntry(entry)">VER DETALHES</button>
            </div>
            <div class="history-action">
              <span class="prompt">AÇÃO DO JOGADOR:</span>
              <div>{{ entry.player_action }}</div>
            </div>
          </div>
        </div>
      </div>
      <!-- Modal de exclusão de campanha -->
      <app-confirm-dialog
        [visible]="deleteCampaignId !== ''"
        [title]="'CONFIRMAR EXCLUSÃO'"
        [message]="'Deseja excluir a campanha ' + deleteCampaignId + '?'"
        [confirmLabel]="'EXCLUIR'"
        [cancelLabel]="'CANCELAR'"
        (confirmed)="confirmDeleteCampaign()"
        (canceled)="deleteCampaignId = ''">
      </app-confirm-dialog>
    </div>
  `,
  styleUrls: ['./history-list.component.scss']
})
export class HistoryListComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  campaignId = '';
  selectedCampaignId = '';
  historyEntries: HistoryEntry[] = [];
  loading = false;
  error: string | null = null;
  private lastLoadedCampaignId = '';
  campaigns: any[] = [];
  campaignsLoading = false;
  campaignsError: string | null = null;
  deleteCampaignId = '';

  constructor(
    private historyService: HistoryService,
    private coreCampaigns: CoreCampaignService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        const campaignParam = params.get('campaignId') ?? '';

        if (campaignParam && campaignParam !== this.campaignId) {
          this.campaignId = campaignParam;
          this.selectCampaign(campaignParam, true);
        }
      });

    this.loadCampaigns();
  }

  loadHistory(fromRoute = false): void {
    if (!this.campaignId || !this.campaignId.trim()) {
      if (!fromRoute) {
        this.error = 'Informe o ID da campanha para consultar o histórico.';
      }
      return;
    }

    const campaignId = this.campaignId.trim();
    if (fromRoute && campaignId === this.lastLoadedCampaignId) {
      return;
    }

    this.loading = true;
    this.error = null;

    this.historyService.getCampaignHistory(campaignId)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.loading = false)
      )
      .subscribe({
        next: (entries) => {
          this.historyEntries = [...entries].sort((a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );
          this.lastLoadedCampaignId = campaignId;
          this.selectedCampaignId = campaignId;
        },
        error: () => {
          this.error = 'Não foi possível carregar o histórico desta campanha.';
          this.lastLoadedCampaignId = '';
          this.selectedCampaignId = '';
        }
      });
  }

  clearHistory(): void {
    if (!this.campaignId || !this.campaignId.trim()) {
      this.historyEntries = [];
      return;
    }

    const campaignId = this.campaignId.trim();

    this.loading = true;
    this.error = null;

    this.historyService.clearCampaignHistory(campaignId)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.loading = false)
      )
      .subscribe({
        next: () => {
          this.historyEntries = [];
          this.lastLoadedCampaignId = '';
        },
        error: () => {
          this.error = 'Não foi possível limpar o histórico. Tente novamente.';
        }
      });
  }

  viewEntry(entry: HistoryEntry): void {
    if (!this.campaignId || !this.campaignId.trim()) {
      return;
    }

    this.router.navigate(['/history', this.campaignId.trim(), entry.id]);
  }

  trackByHistoryId(_index: number, item: HistoryEntry): string {
    return item.id;
  }

  trackByCampaignId(_index: number, item: any): string { return String(item.id); }

  goToProgression(): void {
    this.router.navigate(['/history', 'progression']);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
  
  loadCampaigns(): void {
    this.campaignsLoading = true;
    this.campaignsError = null;
    this.coreCampaigns.listCampaigns()
      .pipe(finalize(() => (this.campaignsLoading = false)))
      .subscribe({
        next: (items) => { this.campaigns = items || []; },
        error: () => { this.campaignsError = 'Falha ao carregar campanhas.'; }
      });
  }

  selectCampaign(id: string, fromRoute = false): void {
    const safeId = String(id ?? '').trim();
    if (!safeId) {
      this.error = 'Campanha sem identificador disponível.';
      return;
    }
    this.selectedCampaignId = safeId;
    this.campaignId = safeId;
    this.loadHistory(fromRoute);
  }

  continueCampaign(id: string): void {
    this.router.navigate(['/campaigns', id, 'play']);
  }

  promptDeleteCampaign(id: string): void {
    this.deleteCampaignId = id;
  }

  confirmDeleteCampaign(): void {
    if (!this.deleteCampaignId) return;
    const id = this.deleteCampaignId;
    this.deleteCampaignId = '';
    this.coreCampaigns.deleteCampaign(id).subscribe({
      next: () => {
        this.campaigns = this.campaigns.filter(c => String(c.id) !== String(id));
        if (this.selectedCampaignId === id) {
          this.historyEntries = [];
          this.selectedCampaignId = '';
        }
      },
      error: () => { /* mantém silencioso para não poluir UI */ }
    });
  }
}
