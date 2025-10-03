import { Injectable } from '@angular/core';
import { BehaviorSubject, Subject } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environment';

export interface WebSocketMessage {
  type: string;
  data?: any;
  message?: string;
}

export interface CampaignState {
  campaign_id: string;
  narrative: string;
  available_actions: string[];
  character_state: any;
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class CampaignWebSocketService {
  private socket: WebSocket | null = null;
  private lastUrl: string | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectInterval = 1000;

  // Observables for different message types
  private campaignStateSubject = new BehaviorSubject<CampaignState | null>(null);
  private narrativeUpdateSubject = new Subject<any>();
  private processingSubject = new BehaviorSubject<boolean>(false);
  private errorSubject = new Subject<string>();
  private connectionStatusSubject = new BehaviorSubject<boolean>(false);

  public campaignState$ = this.campaignStateSubject.asObservable();
  public narrativeUpdate$ = this.narrativeUpdateSubject.asObservable();
  public processing$ = this.processingSubject.asObservable();
  public error$ = this.errorSubject.asObservable();
  public connectionStatus$ = this.connectionStatusSubject.asObservable();

  constructor(private authService: AuthService) {}

  connect(campaignId: string): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      return; // Already connected
    }

    const token = this.authService.getToken();
    if (!token) {
      this.errorSubject.next('Token de autenticação não encontrado');
      return;
    }

    const baseHttp = environment.apiUrl; // ex: http://localhost:8000/api
    const wsBase = baseHttp.replace(/^http(s?):\/\//, 'ws$1://');
    const url = `${wsBase}/campaign/${campaignId}?token=${token}`; // ws://localhost:8000/api/campaign/{id}
    this.lastUrl = url;
    this.tryConnectSequentially([url], 0);
  }

  private tryConnectSequentially(urls: string[], index: number): void {
    if (index >= urls.length) {
      this.errorSubject.next('Falha ao conectar WebSocket em todas as URLs conhecidas');
      return;
    }
    try {
      this.socket = new WebSocket(urls[index]);
      this.lastUrl = urls[index];
      this.setupEventListeners();
      // Se fechar prematuramente, tentar próxima URL
      const onClose = (event: CloseEvent) => {
        if (event.code !== 1000 && index + 1 < urls.length) {
          this.tryConnectSequentially(urls, index + 1);
        }
        this.socket?.removeEventListener('close', onClose as any);
      };
      this.socket.addEventListener('close', onClose as any);
    } catch (err) {
      this.tryConnectSequentially(urls, index + 1);
    }
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    this.socket.onopen = () => {
      console.log('WebSocket connected');
      this.connectionStatusSubject.next(true);
      this.reconnectAttempts = 0;
    };

    this.socket.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        this.handleMessage(message);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    this.socket.onclose = (event) => {
      console.log('WebSocket disconnected:', event.code, event.reason);
      this.connectionStatusSubject.next(false);
      
      if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
        this.attemptReconnect();
      }
    };

    this.socket.onerror = (error) => {
      console.error('WebSocket error:', error);
      this.errorSubject.next('Erro de conexão WebSocket');
    };
  }

  private handleMessage(message: WebSocketMessage): void {
    const payload: any = (message && (message as any).data) ? (message as any).data : message;
    switch (message.type) {
      case 'campaign_state':
        this.campaignStateSubject.next(payload);
        break;
      
      case 'narrative_update':
        this.narrativeUpdateSubject.next(payload);
        this.processingSubject.next(false);
        break;
      
      case 'processing':
        // Accept { type, processing } or { type, data: { processing } }
        const proc = (payload && payload.processing) !== undefined ? !!payload.processing : (message as any).processing;
        this.processingSubject.next(proc !== undefined ? !!proc : true);
        break;
      
      case 'error':
        this.errorSubject.next(payload?.message || (message as any).message || 'Erro desconhecido');
        this.processingSubject.next(false);
        break;
      
      case 'pong':
        // Handle ping/pong for connection health
        break;
      
      case 'connection_status':
        // { type: 'connection_status', connected: boolean }
        if (payload?.connected !== undefined) {
          this.connectionStatusSubject.next(!!payload.connected);
        }
        break;

      default:
        console.warn('Unknown message type:', message.type);
    }
  }

  private attemptReconnect(): void {
    this.reconnectAttempts++;
    const delay = this.reconnectInterval * Math.pow(2, this.reconnectAttempts - 1);
    
    setTimeout(() => {
      console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      try {
        if (this.lastUrl) {
          this.socket = new WebSocket(this.lastUrl);
          this.setupEventListeners();
        }
      } catch {}
    }, delay);
  }

  sendAction(action: string, actionType: 'suggested' | 'custom' = 'custom', extras?: { characterName?: string; characterId?: string }): void {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      this.errorSubject.next('WebSocket não está conectado');
      return;
    }

    // Backend expects action at root-level keys: accepts "action"|"acao"|"player_action"
    // and type as "action_type"|"actionType"|"tipoAcao" (see API_GUIDE.md)
    const message: Record<string, any> = {
      acao: action,
      tipoAcao: actionType
    };
    if (extras?.characterName) {
      message['character_name'] = extras.characterName;
      message['nome_personagem'] = extras.characterName; // compat
    }
    if (extras?.characterId) {
      message['character_id'] = extras.characterId;
      message['id_personagem'] = extras.characterId; // compat
    }

    try {
      this.socket.send(JSON.stringify(message));
    } catch (error) {
      this.errorSubject.next('Erro ao enviar ação');
      console.error('Error sending action:', error);
    }
  }

  ping(): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type: 'ping' }));
    }
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.close(1000, 'Client disconnect');
      this.socket = null;
    }
    
    this.connectionStatusSubject.next(false);
    this.campaignStateSubject.next(null);
    this.processingSubject.next(false);
  }

  isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }
}
