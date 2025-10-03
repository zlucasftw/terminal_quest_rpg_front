import { Component, OnInit, OnDestroy, Input, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { Character } from '../../../../core/models/character.model';
import { CharacterStatsComponent } from '../../../../shared/components/character-stats/character-stats.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorDisplayComponent } from '../../../../shared/components/error-display/error-display.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { CampaignService, ActionRequest } from '../../services/campaign.service';
import { CampaignSyncService } from '../../services/campaign-sync.service';
import { CampaignWebSocketService } from '../../services/campaign-websocket.service';

export interface CampaignState {
  campaign_id: string;
  narrative: string;
  available_actions: string[];
  character_state: Character;
  status: 'active' | 'completed' | 'paused';
  location?: string;
}

export interface NarrativeEntry {
  id: string;
  timestamp: Date;
  type: 'narrative' | 'action' | 'system';
  content: string;
  isTyping?: boolean;
  typedContent?: string;
}

@Component({
  selector: 'app-campaign-gameplay',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CharacterStatsComponent,
    LoadingComponent,
    ErrorDisplayComponent,
    ConfirmDialogComponent
  ],
  template: `
    <div class="campaign-gameplay-container bg-terminal-bg min-h-screen font-mono text-terminal-text">
      
      <div class="terminal-header border-b border-terminal-border p-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-4">
            <span class="text-terminal-accent font-bold">CAMPAIGN TERMINAL v1.0</span>
            <div class="flex items-center space-x-4">
              <div class="flex items-center space-x-2">
                <div class="w-2 h-2 rounded-full" 
                     [class]="isConnected ? 'bg-terminal-success' : 'bg-terminal-error'"></div>
                <span class="text-sm">{{ isConnected ? 'CONECTADO' : 'DESCONECTADO' }}</span>
              </div>
              <div class="flex items-center space-x-2 text-xs text-terminal-muted">
                <div class="w-1 h-1 rounded-full bg-terminal-warning" 
                     [class.animate-pulse]="isSyncActive"></div>
                <span>SYNC</span>
              </div>
            </div>
          </div>
          <div *ngIf="campaignState?.location" class="text-terminal-accent">
            LOCAL: {{ (campaignState?.location || '').toUpperCase() }}
          </div>
        </div>
      </div>

      <div class="flex h-[calc(100vh-80px)]">
        <!-- Main Content Area -->
        <div class="flex-1 flex flex-col">
          <!-- Narrative Display -->
          <div class="flex-1 p-4 overflow-hidden">
            <div class="terminal-window h-full border border-terminal-border">
              <div class="terminal-title-bar bg-terminal-border p-2 text-sm">
                <span class="text-terminal-accent">REGISTRO_NARRATIVO.TXT</span>
              </div>
              <div #narrativeContainer 
                   class="narrative-content p-4 h-[calc(100%-40px)] overflow-y-auto overflow-x-hidden scrollbar-terminal">
                <div *ngFor="let entry of narrativeHistory; trackBy: trackByEntryId" 
                     class="narrative-entry mb-4"
                     [class]="'entry-' + entry.type">
                  
                  <!-- Timestamp -->
                  <div class="text-xs text-terminal-muted mb-1">
                    [{{ entry.timestamp | date:'HH:mm:ss' }}]
                  </div>
                  
                  <!-- Content with typewriter effect -->
                  <div class="entry-content" 
                       [class.typing]="entry.isTyping"
                       [innerHTML]="entry.typedContent || entry.content">
                  </div>
                </div>
                
                <!-- Typing indicator -->
                <div *ngIf="isProcessing" class="typing-indicator flex items-center space-x-2 mt-4">
                  <div class="typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                  <span class="text-terminal-muted">IA pensando...</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Action Panel -->
          <div class="action-panel p-4 border-t border-terminal-border">
            <!-- Suggested Actions -->
            <div *ngIf="campaignState?.available_actions?.length" class="mb-4">
              <div class="text-terminal-accent mb-2 text-sm">AÇÕES_SUGERIDAS:</div>
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                <button *ngFor="let action of (campaignState?.available_actions || []); let i = index"
                        class="action-button suggested"
                        [disabled]="isProcessing"
                        (click)="selectSuggestedAction(action)"
                        [attr.data-hotkey]="i + 1">
                  <span class="hotkey">[{{ i + 1 }}]</span>
                  {{ action }}
                </button>
              </div>
            </div>

            <!-- Command Input -->
            <div class="command-input-section">
              <div class="text-terminal-accent mb-2 text-sm">ENTRADA_DE_COMANDO:</div>
              <div class="terminal-input-container border border-terminal-border">
                <div class="input-prompt p-2 bg-terminal-border text-terminal-accent">
                  {{ characterName }}&#64;CAMPAIGN:~$
                </div>
                <input #commandInput
                       type="text"
                       [(ngModel)]="currentCommand"
                       (keydown)="handleKeyDown($event)"
                       [disabled]="isProcessing"
                       class="command-input flex-1 bg-transparent p-2 text-terminal-text focus:outline-none"
                       placeholder="Digite sua ação aqui..."
                       autocomplete="off">
              </div>
              
              <!-- Command History -->
              <div *ngIf="commandHistory.length > 0" class="command-history mt-2 text-xs">
                <div class="text-terminal-muted">HISTÓRICO (↑/↓ para navegar):</div>
                <div class="max-h-20 overflow-y-auto">
                  <div *ngFor="let cmd of commandHistory.slice(-5)" 
                       class="text-terminal-text opacity-60">
                    > {{ cmd }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="action-buttons mt-4 flex space-x-2">
              <button class="terminal-button primary"
                      [disabled]="isProcessing || !currentCommand.trim() || !isConnected"
                      (click)="executeCommand()">
                <span *ngIf="!isProcessing">EXECUTAR</span>
                <span *ngIf="isProcessing" class="flex items-center space-x-2">
                  <div class="loading-spinner"></div>
                  <span>PROCESSANDO...</span>
                </span>
              </button>
              <button class="terminal-button secondary"
                      [disabled]="isProcessing"
                      (click)="clearCommand()">
                CLEAR
              </button>
              <button class="terminal-button secondary"
                      (click)="showHelp = !showHelp">
                AJUDA
              </button>
              <button class="terminal-button secondary"
                      [disabled]="isProcessing || !isConnected"
                      (click)="saveCampaign()">
                SALVAR
              </button>
            </div>

            <!-- Painel de Ajuda -->
            <div *ngIf="showHelp" class="help-panel mt-4 p-3 border border-terminal-border bg-terminal-bg">
              <div class="text-terminal-accent mb-2">COMANDOS DISPONÍVEIS:</div>
              <div class="text-sm space-y-1">
                <div><span class="text-terminal-warning">/help</span> - Mostrar esta ajuda</div>
                <div><span class="text-terminal-warning">/status</span> - Mostrar status do personagem</div>
                <div><span class="text-terminal-warning">/inventory</span> - Mostrar inventário</div>
                <div><span class="text-terminal-warning">/save</span> - Salvar progresso da campanha</div>
                <div><span class="text-terminal-warning">/quit</span> - Sair da campanha</div>
                <div class="text-terminal-muted mt-2">Use as teclas 1-9 para ações rápidas</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Character Sidebar -->
        <div class="character-sidebar w-80 border-l border-terminal-border p-4 bg-terminal-bg">
          <div class="sticky top-0">
            <!-- Character Stats -->
            <app-character-stats 
              *ngIf="campaignState?.character_state"
              [character]="campaignState?.character_state || null">
            </app-character-stats>

            <!-- Quick Stats -->
            <div class="quick-stats mt-4 p-3 border border-terminal-border">
              <div class="text-terminal-accent mb-2 text-sm">QUICK_STATUS:</div>
              <div class="space-y-1 text-xs">
                <div class="flex justify-between">
                  <span>ACTIONS:</span>
                  <span class="text-terminal-warning">{{ actionCount }}</span>
                </div>
                <div class="flex justify-between">
                  <span>SESSION:</span>
                  <span class="text-terminal-warning">{{ getSessionDuration() }}</span>
                </div>
                <div class="flex justify-between">
                  <span>STATUS:</span>
                  <span class="text-terminal-success">{{ campaignState?.status?.toUpperCase() || 'UNKNOWN' }}</span>
                </div>
              </div>
              <div class="mt-3 flex gap-2">
                <button class="terminal-button secondary text-xs" (click)="stopWebSocket()" [disabled]="!isConnected">[ PARAR WS ]</button>
                <button class="terminal-button secondary text-xs" (click)="reconnectWebSocket()" [disabled]="isConnected">[ RECONECTAR WS ]</button>
              </div>
            </div>

            <!-- System Messages -->
            <div *ngIf="systemMessages.length > 0" 
                 class="system-messages mt-4 p-3 border border-terminal-border">
              <div class="text-terminal-accent mb-2 text-sm">SYSTEM_LOG:</div>
              <div class="space-y-1 text-xs max-h-32 overflow-y-auto overflow-x-hidden whitespace-pre-wrap break-all font-mono pr-3 scrollbar-terminal w-full max-w-full">
                <div *ngFor="let msg of systemMessages.slice(-10)" 
                     class="text-terminal-muted leading-snug whitespace-normal break-all">
                  [{{ msg.timestamp | date:'HH:mm' }}] {{ msg.message }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Error Display -->
      <app-error-display 
        [error]="errorMessage"
        (dismissed)="clearError()">
      </app-error-display>

      <!-- Loading Overlay -->
      <div *ngIf="isLoading" 
           class="loading-overlay fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
        <app-loading [message]="'Inicializando campanha...'"></app-loading>
      </div>

      <!-- Quit Confirmation Modal -->
      <app-confirm-dialog
        [visible]="showQuitConfirm"
        [title]="'CONFIRMAR SAÍDA'"
        [message]="'Tem certeza de que deseja sair da campanha? Certifique-se de salvar seu progresso antes.'"
        [confirmLabel]="'SAIR'"
        [cancelLabel]="'CANCELAR'"
        (confirmed)="performQuit()"
        (canceled)="showQuitConfirm = false">
      </app-confirm-dialog>
    </div>
  `,
  styles: [`
    .campaign-gameplay-container {
      font-family: 'VT323', 'Share Tech Mono', 'Courier New', monospace;
    }

    .terminal-window {
      background: rgba(26, 26, 26, 0.95);
    }

    .terminal-title-bar {
      font-size: 12px;
      font-weight: bold;
    }

    .narrative-content {
      line-height: 1.6;
    }

    .narrative-entry {
      border-left: 2px solid transparent;
      padding-left: 8px;
    }

    .entry-narrative {
      border-left-color: #ff8c00;
    }

    .entry-action {
      border-left-color: #00d4aa;
    }

    .entry-system {
      border-left-color: #ffa726;
    }

    .entry-content {
      white-space: pre-wrap;
      word-break: break-word;
      overflow-wrap: anywhere;
    }

    .entry-content.typing::after {
      content: '|';
      margin-left: 2px;
      color: #ff8c00;
      animation: blink 1s step-end infinite;
    }

    .typing-indicator {
      opacity: 0.7;
    }

    .typing-dots span {
      display: inline-block;
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: #ff8c00;
      margin: 0 1px;
      animation: typing 1.4s infinite ease-in-out;
    }

    .typing-dots span:nth-child(1) { animation-delay: -0.32s; }
    .typing-dots span:nth-child(2) { animation-delay: -0.16s; }

    @keyframes typing {
      0%, 80%, 100% { transform: scale(0); opacity: 0.5; }
      40% { transform: scale(1); opacity: 1; }
    }

    .system-messages {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      max-height: clamp(8rem, 18vh, 12rem);
      width: 100%;
      overflow: hidden;
    }

    .system-messages > div:last-child {
      flex: 1 1 auto;
      max-height: inherit;
      overflow-y: auto;
      overflow-x: hidden;
      padding-right: 0.35rem;
      scrollbar-gutter: stable both-edges;
    }

    .system-messages > div:last-child::-webkit-scrollbar {
      width: 10px;
    }

    @media (min-width: 1280px) {
      .system-messages {
        max-height: clamp(10rem, 20vh, 16rem);
      }
    }

    @media (min-width: 1920px) {
      .system-messages {
        max-height: clamp(12rem, 22vh, 18rem);
      }
    }

    @media (max-width: 768px) {
      .system-messages {
        max-height: clamp(9rem, 28vh, 14rem);
      }
    }

    .action-button {
      @apply p-3 border border-terminal-border bg-terminal-bg text-terminal-text;
      @apply hover:bg-terminal-border hover:text-terminal-accent transition-all duration-200;
      @apply disabled:opacity-50 disabled:cursor-not-allowed;
      position: relative;
    }

    .action-button.suggested {
      @apply border-terminal-accent text-terminal-accent;
    }

    .action-button .hotkey {
      @apply text-terminal-warning font-bold mr-2;
    }

    .terminal-input-container {
      @apply flex items-stretch;
    }

    .input-prompt {
      @apply flex-shrink-0 font-bold;
    }

    .command-input {
      @apply font-mono;
    }

    .command-input:focus {
      @apply ring-2 ring-terminal-accent ring-opacity-50;
    }

    .terminal-button {
      @apply px-4 py-2 border font-bold text-sm transition-all duration-200;
      @apply disabled:opacity-50 disabled:cursor-not-allowed;
    }

    .terminal-button.primary {
      @apply border-terminal-accent bg-terminal-accent text-terminal-bg;
      @apply hover:bg-transparent hover:text-terminal-accent;
    }

    .terminal-button.secondary {
      @apply border-terminal-border bg-transparent text-terminal-text;
      @apply hover:border-terminal-accent hover:text-terminal-accent;
    }

    .scrollbar-terminal::-webkit-scrollbar {
      width: 8px;
    }

    .scrollbar-terminal::-webkit-scrollbar-track {
      background: #1a1a1a;
    }

    .scrollbar-terminal::-webkit-scrollbar-thumb {
      background: #404040;
      border-radius: 4px;
    }

    .scrollbar-terminal::-webkit-scrollbar-thumb:hover {
      background: #ff8c00;
    }

    .character-sidebar {
      background: rgba(26, 26, 26, 0.98);
    }

    .help-panel {
      background: rgba(26, 26, 26, 0.95);
    }

    .loading-overlay {
      backdrop-filter: blur(2px);
    }

    .loading-spinner {
      width: 12px;
      height: 12px;
      border: 2px solid transparent;
      border-top: 2px solid #ff8c00;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    /* Connection status improvements */
    .terminal-header {
      background: rgba(26, 26, 26, 0.98);
    }

    .terminal-button:disabled {
      @apply opacity-30 cursor-not-allowed;
    }

    /* Improved action button states */
    .action-button:disabled {
      @apply opacity-30 cursor-not-allowed border-terminal-muted text-terminal-muted;
    }

    .action-button:not(:disabled):hover {
      @apply transform scale-105;
    }

    /* Better scrolling for narrative */
    .narrative-content {
      scroll-behavior: smooth;
    }

    /* Enhanced system messages */
    .system-messages {
      max-height: 150px;
    }

    /* Responsive improvements */
    @media (max-width: 768px) {
      .character-sidebar {
        display: none;
      }
      
      .inventory-grid {
        grid-template-columns: repeat(auto-fill, minmax(50px, 1fr));
      }
      
      .action-buttons {
        flex-wrap: wrap;
      }
      
      .terminal-button {
        flex: 1;
        min-width: 80px;
      }
    }
  `]
})
export class CampaignGameplayComponent implements OnInit, OnDestroy, AfterViewChecked {
  @Input() campaignId!: string;
  @ViewChild('narrativeContainer') narrativeContainer!: ElementRef;
  @ViewChild('commandInput') commandInput!: ElementRef;

  // Component state
  campaignState: CampaignState | null = null;
  narrativeHistory: NarrativeEntry[] = [];
  currentCommand = '';
  commandHistory: string[] = [];
  commandHistoryIndex = -1;
  
  // UI state
  isConnected = false;
  private initialKickoffSent = false;
  isProcessing = false;
  isLoading = true;
  showHelp = false;
  errorMessage = '';
  showQuitConfirm = false;
  
  // Stats
  actionCount = 0;
  sessionStartTime = new Date();
  systemMessages: { timestamp: Date; message: string }[] = [];
  
  private subscriptions: Subscription[] = [];
  private shouldScrollToBottom = false;

  // Sync status
  isSyncActive = false;

  constructor(
    private campaignService: CampaignService,
    private syncService: CampaignSyncService,
    private wsService: CampaignWebSocketService
  ) {}

  ngOnInit(): void {
    this.initializeCampaign();
    this.setupKeyboardShortcuts();
    this.addSystemMessage('Terminal da campanha inicializado');
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.syncService.stopSync();
    this.wsService.disconnect();
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  private initializeCampaign(): void {
    if (!this.campaignId) {
      this.errorMessage = 'ID da campanha não informado';
      this.isLoading = false;
      return;
    }

    this.subscriptions.push(
      this.wsService.connectionStatus$.subscribe(connected => {
        this.isConnected = connected;
        if (connected) {
          this.trySendInitialKickoff();
        }
      }),
      this.wsService.processing$.subscribe(isProc => {
        this.isProcessing = !!isProc;
      }),
      this.wsService.campaignState$.subscribe(state => {
        if (state) {
          this.campaignState = state as any;
          this.hydrateNarrativeFromState(state as any);
        }
      }),
      this.wsService.narrativeUpdate$.subscribe(update => {
        const text = (update?.narrative || (update as any)?.narrativa || (update as any)?.output || '').toString();
        if (text) {
          this.addNarrativeEntry({
            id: this.generateId(),
            timestamp: new Date(),
            type: 'narrative',
            content: text,
            isTyping: true
          });
        }
        const nextActions = (update?.available_actions || (update as any)?.acoes_disponiveis) as string[] | undefined;
        if (nextActions && this.campaignState) {
          this.campaignState.available_actions = nextActions;
        }
        if ((update as any)?.character_state && this.campaignState) {
          (this.campaignState as any).character_state = (update as any).character_state;
        }
      })
    );

    // Subscribe to campaign service observables
    this.subscriptions.push(
      this.campaignService.campaignState$.subscribe(state => {
        if (state) {
          this.campaignState = state;
          this.isConnected = true;
          
          // Add initial narrative if this is the first load
          if (state.narrative && this.narrativeHistory.length === 0) {
            this.addNarrativeEntry({
              id: this.generateId(),
              timestamp: new Date(),
              type: 'narrative',
              content: state.narrative,
              isTyping: true
            });
          }
        }
      }),

      this.campaignService.loading$.subscribe(loading => {
        this.isProcessing = loading;
      }),

      this.campaignService.error$.subscribe(error => {
        if (error) {
          this.errorMessage = error;
          this.addSystemMessage(`Erro: ${error}`);
        }
      }),

      this.syncService.syncStatus$.subscribe(status => {
        this.isSyncActive = status.isActive;
        if (status.error) {
          this.addSystemMessage(`Erro de sincronização: ${status.error}`);
        }
      })
    );

    // Load campaign state primeiro; conectar WS após carregar estado para evitar perder hidratação
    this.campaignService.getCampaignState(this.campaignId).subscribe({
      next: (state) => {
        this.isLoading = false;
        setTimeout(() => this.commandInput?.nativeElement?.focus(), 0);

        // Reconstruir narrativa de interações salvas primeiro
        this.hydrateNarrativeFromState(state as any);

        // Conecta WebSocket e inicia sync após hidratar
        try {
          this.wsService.connect(this.campaignId!);
        } catch {}

        this.addSystemMessage('Conectando ao WebSocket da campanha...');
        // Start automatic synchronization (HTTP) em paralelo
        this.syncService.startSync(this.campaignId!);
        this.addSystemMessage('Sincronização automática ativada');
      },
      error: (error) => {
        this.isLoading = false;
        this.isConnected = false;
        this.errorMessage = 'Falhação conectar à campanha';
        this.addSystemMessage('Falhação conectar ao servidor da campanha');
      }
    });
  }

  stopWebSocket(): void {
    try {
      this.wsService.disconnect();
      this.isConnected = false;
      this.addSystemMessage('WebSocket desconectado pelo usuário');
    } catch {}
  }

  reconnectWebSocket(): void {
    try {
      this.wsService.disconnect();
    } catch {}
    try {
      if (this.campaignId) {
        this.wsService.connect(this.campaignId);
        this.addSystemMessage('Tentando reconectar WebSocket...');
      }
    } catch {}
  }

  private setupKeyboardShortcuts(): void {
    document.addEventListener('keydown', (event) => {
      // Number keys for quick actions
      if (event.key >= '1' && event.key <= '9') {
        const actionIndex = parseInt(event.key) - 1;
        if (this.campaignState?.available_actions?.[actionIndex] && !this.isProcessing) {
          event.preventDefault();
          this.selectSuggestedAction(this.campaignState.available_actions[actionIndex]);
        }
      }
      
      // Focus command input with any letter key
      if (event.key.match(/^[a-zA-Z]$/) && !event.ctrlKey && !event.altKey) {
        if (document.activeElement !== this.commandInput?.nativeElement) {
          this.commandInput?.nativeElement?.focus();
        }
      }
    });
  }

  handleKeyDown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'Enter':
        if (!event.shiftKey) {
          event.preventDefault();
          this.executeCommand();
        }
        break;
        
      case 'ArrowUp':
        event.preventDefault();
        this.navigateCommandHistory(-1);
        break;
        
      case 'ArrowDown':
        event.preventDefault();
        this.navigateCommandHistory(1);
        break;
        
      case 'Tab':
        event.preventDefault();
        this.autoCompleteCommand();
        break;
    }
  }

  private navigateCommandHistory(direction: number): void {
    if (this.commandHistory.length === 0) return;
    
    this.commandHistoryIndex += direction;
    
    if (this.commandHistoryIndex < 0) {
      this.commandHistoryIndex = -1;
      this.currentCommand = '';
    } else if (this.commandHistoryIndex >= this.commandHistory.length) {
      this.commandHistoryIndex = this.commandHistory.length - 1;
    }
    
    if (this.commandHistoryIndex >= 0) {
      this.currentCommand = this.commandHistory[this.commandHistoryIndex];
    }
  }

  private autoCompleteCommand(): void {
    // Simple auto-completion for common commands
    const commands = ['/help', '/status', '/inventory', '/save', '/quit'];
    const matches = commands.filter(cmd => cmd.startsWith(this.currentCommand.toLowerCase()));
    
    if (matches.length === 1) {
      this.currentCommand = matches[0];
    }
  }

  selectSuggestedAction(action: string): void {
    this.currentCommand = action;
    this.executeCommand();
  }

  executeCommand(): void {
    if (!this.currentCommand.trim() || this.isProcessing) return;
    
    const command = this.currentCommand.trim();
    this.addToCommandHistory(command);
    
    // Add user action to narrative
    this.addNarrativeEntry({
      id: this.generateId(),
      timestamp: new Date(),
      type: 'action',
      content: `<span class="text-terminal-success">> ${command}</span>`
    });
    
    this.currentCommand = '';
    this.commandHistoryIndex = -1;
    this.actionCount++;
    
    // Handle special commands
    if (this.handleSpecialCommand(command)) {
      return;
    }
    
    // Send action to backend
    this.sendActionToBackend(command);
  }

  private handleSpecialCommand(command: string): boolean {
    const cmd = command.toLowerCase();
    
    switch (cmd) {
      case '/help':
        this.showHelp = true;
    this.addSystemMessage('Painel de ajuda exibido');
        return true;
        
      case '/status':
        this.showCharacterStatus();
        return true;
        
      case '/inventory':
        this.showInventory();
        return true;
        
      case '/save':
        this.saveCampaign();
        return true;
        
      case '/quit':
        this.quitCampaign();
        return true;
        
      default:
        return false;
    }
  }

  private sendActionToBackend(action: string): void {
    if (!this.campaignId) {
      this.errorMessage = 'ID da campanha indisponível';
      return;
    }

    this.isProcessing = true;
    this.addSystemMessage(`Processando ação: ${action}`);

    const actionRequest: ActionRequest = {
      action: action,
      action_type: this.campaignState?.available_actions?.includes(action) ? 'suggested' : 'custom'
    };

    // Preferir WebSocket se conectado; fallback para HTTP
    try {
      if (this.wsService.isConnected()) {
        this.wsService.sendAction(actionRequest.action, actionRequest.action_type, {
          characterName: this.campaignState?.character_state?.name || this.characterName,
          characterId: (this.campaignState as any)?.character_state?.id || undefined
        });
        return;
      }
    } catch {}

    this.campaignService.submitAction(this.campaignId, actionRequest).subscribe({
      next: (response) => {
        // Add AI response to narrative
        this.addNarrativeEntry({
          id: this.generateId(),
          timestamp: new Date(),
          type: 'narrative',
          content: response.narrative,
          isTyping: true
        });

        // Process any events
        if (response.events && response.events.length > 0) {
          this.processGameEvents(response.events);
        }

        this.addSystemMessage('Ação processada com sucesso');
      },
      error: (error) => {
        this.addSystemMessage(`Falha na ação: ${error.message || 'Erro desconhecido'}`);
        // Fallback to mock response for development
        this.simulateActionProcessing(action);
      }
    });
  }

  private hydrateNarrativeFromState(state: any): void {
    if (!state) return;
    if (this.narrativeHistory.length > 0) return;

    const interactions: any[] = Array.isArray(state.interactions) ? state.interactions : [];
    if (interactions.length > 0) {
      // Ordena por timestamp se disponível
      const sorted = [...interactions].sort((a, b) => new Date(a.timestamp || a.created_at || 0).getTime() - new Date(b.timestamp || b.created_at || 0).getTime());
      for (const it of sorted) {
        const action = it.player_action || it.acao || it.input || '';
        const narrative = it.narrative || it.narrativa || it.output || '';
        const ts = new Date(it.timestamp || it.created_at || Date.now());
        if (action) {
          this.addNarrativeEntry({
            id: this.generateId(),
            timestamp: ts,
            type: 'action',
            content: `<span class="text-terminal-success">&gt; ${action}</span>`
          });
        }
        if (narrative) {
          this.addNarrativeEntry({
            id: this.generateId(),
            timestamp: ts,
            type: 'narrative',
            content: narrative,
            isTyping: false
          });
        }
      }
      // Atualiza estado atual com base na última interação
      const last = sorted[sorted.length - 1] || {};
      const nextActions = last.acoes_disponiveis || last.available_actions;
      if (nextActions && this.campaignState) {
        this.campaignState.available_actions = nextActions;
      }
      const lastState = last.estado_campanha || last.estadoCampanha || last.campaign_state;
      if (lastState && this.campaignState) {
        (this.campaignState as any).character_state = lastState.character_state || lastState;
        if (lastState.location && !this.campaignState.location) {
          this.campaignState.location = lastState.location;
        }
      }
      this.shouldScrollToBottom = true;
    } else if (state.narrative) {
      // Fallback: narrativa atual se não houver histórico
      this.addNarrativeEntry({
        id: this.generateId(),
        timestamp: new Date(),
        type: 'narrative',
        content: state.narrative,
        isTyping: true
      });
    }
  }

  private simulateActionProcessing(action: string): void {
    this.isProcessing = true;
    
    // Simulate AI response delay
    setTimeout(() => {
      const response = this.generateMockResponse(action);
      this.addNarrativeEntry({
        id: this.generateId(),
        timestamp: new Date(),
        type: 'narrative',
        content: response.narrative,
        isTyping: true
      });
      
      // Update available actions
      if (this.campaignState) {
        this.campaignState.available_actions = response.actions;
      }
      
      this.isProcessing = false;
      this.addSystemMessage('Ação processada (resposta simulada)');
    }, 2000 + Math.random() * 1000);
  }

  private processGameEvents(events: any[]): void {
    events.forEach(event => {
      switch (event.type) {
        case 'combat':
          this.addSystemMessage(`Evento de combate: ${event.description}`);
          break;
        case 'level_up':
          this.addSystemMessage(`🎉 Subiu de nível! Agora você é nível ${event.new_level}`);
          break;
        case 'item_gained':
          this.addSystemMessage(`📦 Item obtido: ${event.item_name}`);
          break;
        case 'item_lost':
          this.addSystemMessage(`💔 Item perdido: ${event.item_name}`);
          break;
        case 'health_change':
          const healthChange = event.amount > 0 ? `+${event.amount}` : event.amount;
          this.addSystemMessage(`❤️ Vida ${healthChange}`);
          break;
        case 'experience_gained':
          this.addSystemMessage(`⭐ Ganhou ${event.amount} de experiência`);
          break;
        default:
          this.addSystemMessage(`Evento: ${event.description || 'Evento desconhecido'}`);
      }
    });
  }

  private generateMockResponse(action: string) {
    // Mock responses for demonstration
    const responses = [
      {
        narrative: `Você ${action.toLowerCase()}. O corredor antigo se estende à sua frente, tenuemente iluminado por tochas tremeluzentes. Símbolos estranhos brilham fracamente nas paredes de pedra, pulsando com uma energia de outro mundo.`,
        actions: ['Examinar os símbolos', 'Seguir em frente', 'Acender uma tocha', 'Ouvir com atenção']
      },
      {
        narrative: `Ao ${action.toLowerCase()}, você ouve ao longe o som de água pingando ecoando pela escuridão. Uma brisa fria traz o cheiro de musgo e de algo mais... algo metálico.`,
        actions: ['Seguir o som', 'Investigar o cheiro', 'Chamar em voz alta', 'Prosseguir com cautela']
      }
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  }

  private showCharacterStatus(): void {
    if (this.campaignState?.character_state) {
      const char = this.campaignState.character_state;
      const status = `
        <div class="character-status-display">
          <div class="text-terminal-accent font-bold">STATUS DO PERSONAGEM:</div>
          <div>Nome: ${char.name}</div>
          <div>Raça: ${char.race}</div>
          <div>Classe: ${char.character_class}</div>
          <div>Mutação: ${char.attributes.mutacao ?? (char.attributes as any)["mutação"]}</div>
          <div>Sabedoria: ${char.attributes.sabedoria}</div>
          <div>Resistência: ${char.attributes.resistencia ?? (char.attributes as any)["resistência"]}</div>
          <div>Fúria: ${char.attributes.furia ?? (char.attributes as any)["fúria"]}</div>
          <div>Agilidade: ${char.attributes.agilidade}</div>
        </div>
      `;
      
      this.addNarrativeEntry({
        id: this.generateId(),
        timestamp: new Date(),
        type: 'system',
        content: status
      });
    }
  }

  private showInventory(): void {
    let inventoryDisplay = '<div class="text-terminal-accent font-bold">INVENTÁRIO:</div>';
    
    // Temporary: Inventory system not yet implemented
    inventoryDisplay += '<div class="text-terminal-muted">Vazio - Sistema de inventário em breve</div>';
    
    this.addNarrativeEntry({
      id: this.generateId(),
      timestamp: new Date(),
      type: 'system',
      content: inventoryDisplay
    });
  }

  saveCampaign(): void {
    if (!this.campaignId) {
      this.errorMessage = 'ID da campanha indisponível';
      return;
    }

    this.addSystemMessage('Salvando progresso da campanha...');
    
    this.campaignService.saveCampaign(this.campaignId).subscribe({
      next: (response) => {
        this.addSystemMessage('Campanha salva com sucesso');
      },
      error: (error) => {
        this.addSystemMessage(`Falhação salvar: ${error.message || 'Erro desconhecido'}`);
      }
    });
  }

  private quitCampaign(): void {
    this.showQuitConfirm = true;
  }

  private trySendInitialKickoff(): void {
    if (this.initialKickoffSent) return;
    // Envia apenas se ainda não houver narrativa registrada
    const hasNarrative = this.narrativeHistory && this.narrativeHistory.length > 0;
    if (hasNarrative) return;

    // Determina a melhor via: WS se conectado; caso contrário HTTP
    const actionText = 'iniciar';
    this.initialKickoffSent = true;
    this.isProcessing = true;
    this.addSystemMessage('Inicializando campanha...');

    try {
      if (this.wsService.isConnected()) {
        this.wsService.sendAction(actionText, 'custom', {
          characterName: this.campaignState?.character_state?.name || this.characterName,
          characterId: (this.campaignState as any)?.character_state?.id || undefined
        });
        return;
      }
    } catch {}

    // Fallback HTTP
    if (this.campaignId) {
      const actionRequest: ActionRequest = {
        action: actionText,
        action_type: 'custom'
      };
      this.campaignService.submitAction(this.campaignId, actionRequest).subscribe({
        next: (response) => {
          this.addNarrativeEntry({
            id: this.generateId(),
            timestamp: new Date(),
            type: 'narrative',
            content: (response as any).narrative || '',
            isTyping: true
          });
          if ((response as any).available_actions && this.campaignState) {
            this.campaignState.available_actions = (response as any).available_actions;
          }
          this.isProcessing = false;
        },
        error: () => {
          // Se falhar, apenas limpa o estado de processamento; usuário pode tentar
          this.isProcessing = false;
        }
      });
    }
  }

  performQuit(): void {
    this.showQuitConfirm = false;
    this.addSystemMessage('Saindo da campanha...');
    if (this.campaignId) {
      this.campaignService.saveCampaign(this.campaignId).subscribe({
        next: () => { this.navigateToDashboard(); },
        error: () => { this.navigateToDashboard(); }
      });
    } else {
      this.navigateToDashboard();
    }
  }

  private navigateToDashboard(): void {
    // Clear campaign state
    this.campaignService.clearCampaignState();
    
    // Navigate to dashboard
    window.location.href = '/dashboard';
  }

  clearCommand(): void {
    if (this.currentCommand && this.currentCommand.trim().length > 0) {
      this.currentCommand = '';
      this.commandHistoryIndex = -1;
      setTimeout(() => this.commandInput?.nativeElement?.focus(), 0);
      return;
    }
    // Se já está vazio, limpar o chat (histórico visual)
    this.narrativeHistory = [];
    this.systemMessages = [];
    this.shouldScrollToBottom = true;
    setTimeout(() => this.commandInput?.nativeElement?.focus(), 0);
  }

  clearError(): void {
    this.errorMessage = '';
  }

  private addNarrativeEntry(entry: NarrativeEntry): void {
    // For safety, ensure content is a string
    entry.content = (entry.content || '').toString();
    this.narrativeHistory.push(entry);
    this.shouldScrollToBottom = true;

    if (entry.isTyping) {
      // Progressive rendering without affecting layout width
      this.startTypewriter(entry);
    }
  }

  private addToCommandHistory(command: string): void {
    this.commandHistory.push(command);
    if (this.commandHistory.length > 50) {
      this.commandHistory.shift();
    }
  }

  private addSystemMessage(message: string): void {
    this.systemMessages.push({
      timestamp: new Date(),
      message
    });
    
    if (this.systemMessages.length > 20) {
      this.systemMessages.shift();
    }
  }

  private scrollToBottom(): void {
    if (this.narrativeContainer) {
      const element = this.narrativeContainer.nativeElement;
      element.scrollTop = element.scrollHeight;
    }
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  trackByEntryId(index: number, entry: NarrativeEntry): string {
    return entry.id;
  }

  private startTypewriter(entry: NarrativeEntry): void {
    // Use escaped text during typing to avoid breaking tags, then restore original when done
    const original = entry.content;
    const raw = original
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    entry.typedContent = '';

    const total = raw.length;
    let idx = 0;
    const step = Math.max(1, Math.floor(total / 200)); // ~200 steps for long texts
    const interval = 12; // ms per step

    const tick = () => {
      if (!entry.isTyping) { entry.typedContent = raw; return; }
      idx = Math.min(total, idx + step);
      entry.typedContent = raw.slice(0, idx);
      if (idx < total) {
        setTimeout(tick, interval);
      } else {
        entry.isTyping = false;
        entry.typedContent = undefined; // show original (may contain formatting)
        entry.content = original;
      }
    };

    setTimeout(tick, interval);
  }

  get characterName(): string {
    return this.campaignState?.character_state?.name || 'JOGADOR';
  }

  getSessionDuration(): string {
    const duration = Date.now() - this.sessionStartTime.getTime();
    const minutes = Math.floor(duration / 60000);
    const seconds = Math.floor((duration % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}













