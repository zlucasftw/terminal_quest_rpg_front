import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, finalize, takeUntil } from 'rxjs';

import { HistoryService } from '../../../../core/services/history.service';
import { HistoryEntry } from '../../../../core/models/history.model';

interface ProgressStats {
  totalInteractions: number;
  distinctActions: number;
  responsesWithNarrative: number;
  firstAction?: Date;
  lastAction?: Date;
}

@Component({
  selector: 'app-character-progression',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="terminal-container">
      <div class="terminal-header">
        <div class="header-content">
          <div>
            <h1 class="terminal-title">PROGRESSO DA CAMPANHA</h1>
            <div class="terminal-subtitle">Resuma as interações registradas em uma campanha específica.</div>
          </div>
          <div class="header-actions">
            <button class="terminal-button secondary" (click)="goBack()">← Voltar</button>
          </div>
        </div>
      </div>

      <div class="terminal-section">
        <label class="terminal-label" for="campaignId">ID da campanha</label>
        <div class="input-row">
          <input
            id="campaignId"
            class="terminal-input flex-1"
            type="text"
            placeholder="Ex.: 42a1f5ea-..."
            [(ngModel)]="campaignId" />
          <button
            class="terminal-button primary"
            (click)="loadHistory()"
            [disabled]="loading || !campaignId.trim()">
            {{ loading ? 'CARREGANDO...' : 'ANALISAR' }}
          </button>
          <button
            class="terminal-button secondary"
            (click)="reset()"
            [disabled]="loading || !entries.length">
            LIMPAR
          </button>
        </div>
      </div>

      <div *ngIf="error" class="terminal-error">
        <div class="error-text">{{ error }}</div>
      </div>

      <div *ngIf="loading && !error" class="terminal-loading">
        <div class="loading-text">Processando registros...</div>
      </div>

      <div *ngIf="!loading && !error && stats" class="terminal-section">
        <h2 class="section-title">Resumo rápido</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <span class="stat-value">{{ stats.totalInteractions }}</span>
            <span class="stat-label">interações</span>
          </div>
          <div class="stat-card">
            <span class="stat-value">{{ stats.distinctActions }}</span>
            <span class="stat-label">ações únicas</span>
          </div>
          <div class="stat-card">
            <span class="stat-value">{{ stats.responsesWithNarrative }}</span>
            <span class="stat-label">respostas narrativas</span>
          </div>
          <div class="stat-card" *ngIf="stats.firstAction">
            <span class="stat-value">{{ stats.firstAction | date:'short' }}</span>
            <span class="stat-label">primeira ação</span>
          </div>
          <div class="stat-card" *ngIf="stats.lastAction">
            <span class="stat-value">{{ stats.lastAction | date:'short' }}</span>
            <span class="stat-label">última ação</span>
          </div>
        </div>
      </div>

      <div *ngIf="!loading && !error && !stats" class="terminal-section">
        <div class="empty-state">
          <div class="empty-text">Nenhum dado carregado.</div>
          <div class="empty-subtitle">Informe um ID de campanha válido para visualizar o progresso.</div>
        </div>
      </div>

      <div *ngIf="entries.length" class="terminal-section">
        <h2 class="section-title">Linha do tempo</h2>
        <div class="timeline">
          <div
            *ngFor="let entry of entries; trackBy: trackByEntryId"
            class="timeline-item">
            <div class="timeline-meta">
              <span class="timestamp">{{ entry.timestamp | date:'fullDate' }} às {{ entry.timestamp | date:'shortTime' }}</span>
              <button class="terminal-button link" (click)="toggleDetails(entry.id)">
                {{ expandedEntryId === entry.id ? 'OCULTAR JSON' : 'VER JSON' }}
              </button>
            </div>

            <div class="timeline-action">
              <span class="prompt">AÇÃO DO JOGADOR</span>
              <p>{{ entry.player_action }}</p>
            </div>

            <div *ngIf="extractNarrative(entry) as narrative" class="timeline-response">
              <span class="prompt">RESPOSTA</span>
              <p>{{ narrative }}</p>
            </div>

            <pre *ngIf="expandedEntryId === entry.id" class="timeline-json">{{ entry.llm_response | json }}</pre>
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./character-progression.component.scss']
})
export class CharacterProgressionComponent implements OnDestroy {
  private destroy$ = new Subject<void>();

  loading = false;
  error: string | null = null;

  campaignId = '';
  entries: HistoryEntry[] = [];
  stats: ProgressStats | null = null;
  expandedEntryId: string | null = null;

  constructor(
    private historyService: HistoryService,
    private router: Router
  ) {}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadHistory(): void {
    if (!this.campaignId.trim()) {
      this.error = 'Informe o ID da campanha para analisar o progresso.';
      return;
    }

    this.loading = true;
    this.error = null;
    this.expandedEntryId = null;

    this.historyService.getCampaignHistory(this.campaignId.trim())
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.loading = false)
      )
      .subscribe({
        next: (entries) => {
          this.entries = [...entries].sort((a, b) =>
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
          );
          this.updateStats();
        },
        error: () => {
          this.entries = [];
          this.stats = null;
          this.error = 'Não foi possível carregar o progresso desta campanha.';
        }
      });
  }

  reset(): void {
    this.entries = [];
    this.stats = null;
    this.error = null;
    this.expandedEntryId = null;
  }

  toggleDetails(entryId: string): void {
    this.expandedEntryId = this.expandedEntryId === entryId ? null : entryId;
  }

  extractNarrative(entry: HistoryEntry): string | null {
    const response = entry.llm_response;
    if (!response) {
      return null;
    }

    if (typeof response === 'string') {
      return response;
    }

    if (typeof response === 'object') {
      if (typeof response.narrativa === 'string') {
        return response.narrativa;
      }

      if (typeof response.response === 'string') {
        return response.response;
      }
    }

    return null;
  }

  trackByEntryId(_index: number, entry: HistoryEntry): string {
    return entry.id;
  }

  goBack(): void {
    this.router.navigate(['/history']);
  }

  private updateStats(): void {
    if (!this.entries.length) {
      this.stats = null;
      return;
    }

    const firstAction = new Date(this.entries[0].timestamp);
    const lastAction = new Date(this.entries[this.entries.length - 1].timestamp);

    const distinctActions = new Set(
      this.entries
        .map(entry => entry.player_action?.trim())
        .filter((action): action is string => !!action)
    ).size;

    const responsesWithNarrative = this.entries.reduce((count, entry) => {
      return this.extractNarrative(entry) ? count + 1 : count;
    }, 0);

    this.stats = {
      totalInteractions: this.entries.length,
      distinctActions,
      responsesWithNarrative,
      firstAction,
      lastAction
    };
  }
}