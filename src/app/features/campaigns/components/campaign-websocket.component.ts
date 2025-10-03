import { Component, OnInit, OnDestroy, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { CampaignWebSocketService, CampaignState } from '../services/campaign-websocket.service';

@Component({
  selector: 'app-campaign-websocket',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="campaign-container">
      <!-- Connection Status -->
      <div class="connection-status" [class.connected]="isConnected" [class.disconnected]="!isConnected">
        <span *ngIf="isConnected" class="status-indicator connected">●</span>
        <span *ngIf="!isConnected" class="status-indicator disconnected">●</span>
        {{ isConnected ? 'Conectado' : 'Desconectado' }}
      </div>

      <!-- Campaign Content -->
      <div class="campaign-content" *ngIf="campaignState">
        <!-- Narrative Display -->
        <div class="narrative-section">
          <h3>História</h3>
          <div class="narrative-text" [innerHTML]="campaignState.narrative"></div>
        </div>

        <!-- Character Status -->
        <div class="character-status terminal-window">
          <h4 class="text-terminal-accent">STATUS DO PERSONAGEM</h4>
          <div class="character-info text-terminal-text">
            <p><span class="text-terminal-accent">NOME:</span> {{ campaignState.character_state?.name || 'N/A' }}</p>
            <p *ngIf="campaignState.character_state?.level"><span class="text-terminal-accent">NÍVEL:</span> {{ campaignState.character_state.level }}</p>
            <p *ngIf="campaignState.character_state?.health"><span class="text-terminal-accent">VIDA:</span> {{ campaignState.character_state.health }}/{{ campaignState.character_state.max_health || 100 }}</p>
            <p *ngIf="campaignState.character_state?.experience"><span class="text-terminal-accent">EXP:</span> {{ campaignState.character_state.experience }}</p>
            <p *ngIf="campaignState.character_state?.vidaAtual"><span class="text-terminal-accent">VIDA:</span> {{ campaignState.character_state.vidaAtual }}/100</p>
            <p *ngIf="campaignState.character_state?.nivel"><span class="text-terminal-accent">NÍVEL:</span> {{ campaignState.character_state.nivel }}</p>
          </div>
        </div>

        <!-- Event Display (Novo para LLM) -->
        <div class="event-section terminal-window" *ngIf="lastEvent">
          <h4 class="text-terminal-accent">EVENTO: {{ lastEvent.tipo?.toUpperCase() }}</h4>
          <div class="event-details text-terminal-text text-sm">
            <div *ngIf="lastEvent.inimigo" class="text-red-400">
              <span class="text-terminal-accent">Inimigo:</span> {{ lastEvent.inimigo }}
            </div>
            <div *ngIf="lastEvent.danoRecebido" class="text-red-400">
              <span class="text-terminal-accent">Dano recebido:</span> {{ lastEvent.danoRecebido }}
            </div>
            <div *ngIf="lastEvent.danoCausado" class="text-green-400">
              <span class="text-terminal-accent">Dano causado:</span> {{ lastEvent.danoCausado }}
            </div>
            <div *ngIf="lastEvent.expGanha" class="text-blue-400">
              <span class="text-terminal-accent">EXP ganho:</span> {{ lastEvent.expGanha }}
            </div>
          </div>
        </div>

        <!-- Inventory Display (Novo) -->
        <div class="inventory-section terminal-window" *ngIf="campaignState.character_state?.inventarioAtualizado?.length">
          <h4 class="text-terminal-accent">INVENTÁRIO</h4>
          <div class="inventory-items text-terminal-text">
            <span *ngFor="let item of campaignState.character_state.inventarioAtualizado; let last = last">
              {{ item }}<span *ngIf="!last">, </span>
            </span>
          </div>
        </div>

        <!-- Action Input -->
        <div class="action-section">
          <h4>Suas Ações</h4>
          
          <!-- Suggested Actions -->
          <div class="suggested-actions" *ngIf="campaignState.available_actions?.length">
            <p>Ações sugeridas:</p>
            <button 
              *ngFor="let action of campaignState.available_actions" 
              class="action-button suggested"
              [disabled]="isProcessing"
              (click)="sendSuggestedAction(action)">
              {{ action }}
            </button>
          </div>

          <!-- Custom Action Input -->
          <div class="custom-action">
            <textarea 
              [(ngModel)]="customAction" 
              placeholder="Digite sua ação personalizada..."
              [disabled]="isProcessing"
              class="action-input">
            </textarea>
            <button 
              (click)="sendCustomAction()" 
              [disabled]="isProcessing || !customAction.trim()"
              class="action-button custom">
              {{ isProcessing ? 'Processando...' : 'Enviar Ação' }}
            </button>
          </div>
        </div>

        <!-- Processing Indicator -->
        <div class="processing-indicator" *ngIf="isProcessing">
          <div class="spinner"></div>
          <p>Processando sua ação...</p>
        </div>
      </div>

      <!-- Error Display -->
      <div class="error-message" *ngIf="errorMessage">
        <p>{{ errorMessage }}</p>
        <button (click)="clearError()">Fechar</button>
      </div>
    </div>
  `,
  styles: [`
    .campaign-container {
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
    }

    .connection-status {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 4px;
      margin-bottom: 20px;
      font-size: 14px;
    }

    .connection-status.connected {
      background-color: #d4edda;
      color: #155724;
      border: 1px solid #c3e6cb;
    }

    .connection-status.disconnected {
      background-color: #f8d7da;
      color: #721c24;
      border: 1px solid #f5c6cb;
    }

    .status-indicator {
      font-size: 12px;
    }

    .status-indicator.connected {
      color: #28a745;
    }

    .status-indicator.disconnected {
      color: #dc3545;
    }

    .narrative-section {
      background: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
    }

    .narrative-text {
      font-size: 16px;
      line-height: 1.6;
      color: #333;
    }

    .character-status {
      background: #e9ecef;
      padding: 15px;
      border-radius: 8px;
      margin-bottom: 20px;
    }

    .character-info p {
      margin: 5px 0;
    }

    .action-section {
      background: #fff;
      border: 1px solid #dee2e6;
      padding: 20px;
      border-radius: 8px;
    }

    .suggested-actions {
      margin-bottom: 20px;
    }

    .action-button {
      display: inline-block;
      margin: 5px;
      padding: 10px 15px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      transition: background-color 0.2s;
    }

    .action-button.suggested {
      background-color: #007bff;
      color: white;
    }

    .action-button.suggested:hover:not(:disabled) {
      background-color: #0056b3;
    }

    .action-button.custom {
      background-color: #28a745;
      color: white;
      width: 100%;
      margin-top: 10px;
    }

    .action-button.custom:hover:not(:disabled) {
      background-color: #1e7e34;
    }

    .action-button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .action-input {
      width: 100%;
      min-height: 80px;
      padding: 10px;
      border: 1px solid #ced4da;
      border-radius: 4px;
      resize: vertical;
      font-family: inherit;
    }

    .processing-indicator {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 15px;
      background: #fff3cd;
      border: 1px solid #ffeaa7;
      border-radius: 4px;
      margin-top: 20px;
    }

    .spinner {
      width: 20px;
      height: 20px;
      border: 2px solid #f3f3f3;
      border-top: 2px solid #007bff;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .error-message {
      background: #f8d7da;
      color: #721c24;
      padding: 15px;
      border: 1px solid #f5c6cb;
      border-radius: 4px;
      margin-top: 20px;
    }

    .error-message button {
      background: #dc3545;
      color: white;
      border: none;
      padding: 5px 10px;
      border-radius: 3px;
      cursor: pointer;
      margin-top: 10px;
    }
  `]
})
export class CampaignWebSocketComponent implements OnInit, OnDestroy {
  @Input() campaignId!: string;

  campaignState: CampaignState | null = null;
  isConnected = false;
  isProcessing = false;
  errorMessage = '';
  customAction = '';
  lastEvent: any = null; // Para armazenar o último evento do LLM

  private subscriptions: Subscription[] = [];

  constructor(private wsService: CampaignWebSocketService) {}

  ngOnInit(): void {
    if (!this.campaignId) {
      this.errorMessage = 'ID da campanha não fornecido';
      return;
    }

    // Subscribe to WebSocket observables
    this.subscriptions.push(
      this.wsService.campaignState$.subscribe(state => {
        this.campaignState = state;
      }),

      this.wsService.narrativeUpdate$.subscribe(update => {
        if (this.campaignState) {
          this.campaignState.narrative = update.narrative;
          this.campaignState.available_actions = update.available_actions;
          this.campaignState.character_state = update.character_state;
          
          // Processar resposta do LLM se disponível
          if (update.llm_response) {
            this.processLLMResponse(update.llm_response);
          }
        }
      }),

      this.wsService.connectionStatus$.subscribe(status => {
        this.isConnected = status;
      }),

      this.wsService.processing$.subscribe(processing => {
        this.isProcessing = processing;
      }),

      this.wsService.error$.subscribe(error => {
        this.errorMessage = error;
      })
    );

    // Connect to WebSocket
    this.wsService.connect(this.campaignId);

    // Setup ping interval for connection health
    setInterval(() => {
      if (this.isConnected) {
        this.wsService.ping();
      }
    }, 30000); // Ping every 30 seconds
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.wsService.disconnect();
  }

  sendSuggestedAction(action: string): void {
    this.wsService.sendAction(action, 'suggested');
  }

  sendCustomAction(): void {
    if (this.customAction.trim()) {
      this.wsService.sendAction(this.customAction.trim(), 'custom');
      this.customAction = '';
    }
  }

  clearError(): void {
    this.errorMessage = '';
  }

  private processLLMResponse(llmResponse: any): void {
    // Atualizar narrativa
    if (llmResponse.narrativa) {
      this.campaignState!.narrative = llmResponse.narrativa;
    }

    // Atualizar ações disponíveis
    if (llmResponse.acoesDisponiveis) {
      this.campaignState!.available_actions = llmResponse.acoesDisponiveis;
    }

    // Processar evento
    if (llmResponse.evento) {
      this.lastEvent = llmResponse.evento;
    }

    // Atualizar estado do jogador
    if (llmResponse.estadoJogador) {
      if (!this.campaignState!.character_state) {
        this.campaignState!.character_state = {};
      }
      Object.assign(this.campaignState!.character_state, llmResponse.estadoJogador);
    }
  }
}