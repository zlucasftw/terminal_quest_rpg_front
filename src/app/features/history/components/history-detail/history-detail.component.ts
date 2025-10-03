import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, finalize, switchMap, takeUntil } from 'rxjs';

import { HistoryService } from '../../../../core/services/history.service';
import { HistoryEntry } from '../../../../core/models/history.model';

@Component({
  selector: 'app-history-detail',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="terminal-container">
      <div class="terminal-header">
        <div class="header-content">
          <h1 class="terminal-title">DETALHES DO HISTÓRICO</h1>
          <div class="header-actions">
            <button class="terminal-button secondary" (click)="goBack()">← Voltar</button>
          </div>
        </div>
      </div>

      <div *ngIf="loading" class="terminal-loading">
        <div class="loading-text">Carregando dados da campanha...</div>
      </div>

      <div *ngIf="error" class="terminal-error">
        <div class="error-text">{{ error }}</div>
        <button class="terminal-button" (click)="reload()">Tentar novamente</button>
      </div>

      <div *ngIf="!loading && !error && entry" class="terminal-section history-detail">
        <div class="detail-header">
          <span class="detail-label">Campanha:</span>
          <span class="detail-value">{{ campaignId }}</span>
        </div>

        <div class="detail-row">
          <span class="detail-label">Registro:</span>
          <span class="detail-value">{{ entry.id }}</span>
        </div>

        <div class="detail-row">
          <span class="detail-label">Data/Hora:</span>
          <span class="detail-value">{{ entry.timestamp | date:'fullDate' }} às {{ entry.timestamp | date:'shortTime' }}</span>
        </div>

        <div class="detail-block">
          <span class="prompt">AÇÃO DO JOGADOR</span>
          <p>{{ entry.player_action }}</p>
        </div>

        <div class="detail-block" *ngIf="entry.llm_response">
          <span class="prompt">RESPOSTA DO SISTEMA</span>
          <pre class="llm-payload">{{ entry.llm_response | json }}</pre>
        </div>
      </div>

      <div *ngIf="!loading && !error && !entry" class="terminal-section">
        <div class="empty-state">
          <div class="empty-text">Registro não encontrado.</div>
          <div class="empty-subtitle">Verifique se o identificador está correto.</div>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./history-detail.component.scss']
})
export class HistoryDetailComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  campaignId = '';
  entryId = '';
  entry: HistoryEntry | null = null;

  loading = false;
  error: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private historyService: HistoryService
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.campaignId = params.get('campaignId') ?? '';
        this.entryId = params.get('entryId') ?? '';
        this.fetchEntry();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  reload(): void {
    this.fetchEntry();
  }

  goBack(): void {
    if (this.campaignId) {
      this.router.navigate(['/history', this.campaignId]);
    } else {
      this.router.navigate(['/history']);
    }
  }

  private fetchEntry(): void {
    if (!this.campaignId || !this.entryId) {
      this.entry = null;
      return;
    }

    this.loading = true;
    this.error = null;

    this.historyService.getCampaignHistory(this.campaignId)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.loading = false)
      )
      .subscribe({
        next: (entries) => {
          this.entry = entries.find(item => item.id === this.entryId) ?? null;
        },
        error: () => {
          this.error = 'Não foi possível carregar os detalhes deste registro.';
        }
      });
  }
}