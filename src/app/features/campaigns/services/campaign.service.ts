import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, Subject } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Character } from '../../../core/models/character.model';

export interface CampaignState {
  campaign_id: string;
  narrative: string;
  available_actions: string[];
  character_state: Character;
  status: 'active' | 'completed' | 'paused';
  location?: string;
  interactions?: any[];
  system_status?: any;
}

export interface StartCampaignRequest {
  character_id: string;
  campaign_title?: string;
}

export interface ActionRequest {
  action: string;
  action_type: 'suggested' | 'custom';
}

export interface ActionResponse {
  narrative: string;
  available_actions: string[];
  character_state: Character;
  events?: any[];
  campaign_state: CampaignState;
}

@Injectable({
  providedIn: 'root'
})
export class CampaignService {
  private readonly apiUrl = `${environment.apiUrl}/campaign`;
  
  private campaignStateSubject = new BehaviorSubject<CampaignState | null>(null);
  private loadingSubject = new BehaviorSubject<boolean>(false);
  private errorSubject = new Subject<string>();
  
  public campaignState$ = this.campaignStateSubject.asObservable();
  public loading$ = this.loadingSubject.asObservable();
  public error$ = this.errorSubject.asObservable();

  constructor(private http: HttpClient) {}

  /**
   * Start a new campaign with the specified character
   */
  startCampaign(request: StartCampaignRequest): Observable<CampaignState> {
    this.loadingSubject.next(true);

    // Normaliza o payload para o backend: { character_id, title? }
    const body: any = {
      character_id: request.character_id,
    };
    if ((request as any).campaign_title) {
      body.title = (request as any).campaign_title;
    }

    return new Observable(observer => {
      // Importante: barra final para compatibilidade com backends que exigem '/campaign/'
      this.http.post<any>(`${this.apiUrl}/`, body, { headers: this.getHeaders(), observe: 'response' }).subscribe({
        next: (response) => {
          const resp = response?.body || {};
          let rawId: any =
            resp.campaign_id ??
            resp.id ??
            resp._id ??
            resp?.campaign?.id ??
            resp?.data?.campaign_id ??
            resp?.data?.id ??
            resp.campaignId ??
            resp.campaignID ??
            resp.id_campanha ??
            resp.campanha_id ??
            (typeof resp.campaign === 'string' ? resp.campaign : null) ??
            resp.uuid ?? resp.guid;

          if (!rawId) {
            const loc = response.headers?.get('Location') || response.headers?.get('location');
            if (loc) {
              const m = loc.match(/\/campaign\/?([^\/?#]+)$/);
              if (m && m[1]) rawId = m[1];
            }
          }

          if (!rawId) {
            // Log detalhado para depurar formato da API
            // (apenas console; a UI mostra mensagem amigável)
            // eslint-disable-next-line no-console
            console.warn('Create campaign: unable to infer campaign_id from response', {
              status: response.status,
              headers: {
                location: response.headers?.get('Location') || response.headers?.get('location') || null
              },
              bodyKeys: resp ? Object.keys(resp) : []
            });
          }

          const normalized: CampaignState = {
            campaign_id: rawId != null ? String(rawId) : '',
            narrative: resp.narrative ?? resp.current_narrative ?? '',
            available_actions: resp.available_actions ?? [],
            character_state: resp.character_state ?? (resp.current_state?.character_state || {}),
            status: (resp.status as any) || 'active',
            location: resp.location,
          } as CampaignState;

          this.campaignStateSubject.next(normalized);
          this.loadingSubject.next(false);
          observer.next(normalized);
          observer.complete();
        },
        error: (err) => {
          this.handleError('Falha ao iniciar campanha', err);
          this.loadingSubject.next(false);
          observer.error(err);
        }
      });
    });
  }

  /**
   * Submit an action to the current campaign
   */
    submitAction(campaignId: string, actionRequest: ActionRequest): Observable<ActionResponse> {
    this.loadingSubject.next(true);
    const body: any = {
      acao: (actionRequest as any).acao || actionRequest.action,
      tipo_acao: (actionRequest as any).tipo_acao || actionRequest.action_type || null,
    };
    // Enviar nome do personagem quando disponível para contexto do backend
    try {
      const current = this.campaignStateSubject.value as any;
      const ch = current?.character_state || {};
      if (ch?.name) {
        body.character_name = ch.name;
        body.nome_personagem = ch.name; // compat
      }
      if (ch?.id) {
        body.character_id = ch.id;
        body.id_personagem = ch.id;
      }
    } catch {}
    return new Observable(observer => {
      this.http.post<any>(`${this.apiUrl}/${campaignId}/action`, body, { headers: this.getHeaders() })
        .subscribe({
          next: (resp) => {
            const normalized: ActionResponse = {
              narrative: resp.narrativa ?? resp.narrative,
              available_actions: resp.acoes_disponiveis ?? resp.available_actions ?? [],
              character_state: resp.character_state ?? resp.estado_campanha?.character_state,
              events: resp.events,
              campaign_state: resp.estado_campanha ?? resp.campaign_state,
            } as ActionResponse;
            if (normalized.campaign_state) {
              this.campaignStateSubject.next(normalized.campaign_state);
            }
            this.loadingSubject.next(false);
            observer.next(normalized);
            observer.complete();
          },
          error: (err) => {
            this.handleError('Falha ao enviar ação', err);
            this.loadingSubject.next(false);
            observer.error(err);
          }
        });
    });
  }/**
   * Get current campaign state
   */
    getCampaignState(campaignId: string): Observable<CampaignState> {
    return new Observable(observer => {
      this.http.get<any>(`${this.apiUrl}/${campaignId}`, { headers: this.getHeaders() })
        .subscribe({
          next: (resp) => {
            const rawStatus = resp.status;
            const interactions: any[] = (
              resp.interactions ??
              resp.history ??
              resp.historico ??
              resp.logs ??
              resp.campaign_state?.interactions ??
              resp.campaign_state?.history ??
              resp.estado_campanha?.interacoes ??
              resp.estado_campanha?.historico ??
              []
            );
            const state: CampaignState = {
              campaign_id: String(resp.id || campaignId),
              narrative: resp.current_narrative ?? resp.narrative ?? '',
              available_actions: resp.available_actions ?? resp.acoes_disponiveis ?? [],
              character_state: resp.current_state?.character_state ?? resp.character_state ?? (resp.current_state || {}),
              status: (typeof rawStatus === 'string' ? (rawStatus as any) : 'active'),
              location: resp.location,
              interactions,
              system_status: typeof rawStatus === 'object' ? rawStatus : undefined,
            };
            this.campaignStateSubject.next(state);
            observer.next(state);
            observer.complete();
          },
          error: (err) => {
            this.handleError('Falha ao obter estado da campanha', err);
            observer.error(err);
          }
        });
    });
  }/**
   * Save campaign progress
   */
  saveCampaign(campaignId: string): Observable<{ message: string }> {
    return new Observable(observer => {
      this.http.post<{ message: string }>(`${this.apiUrl}/${campaignId}/save`, {}, {
        headers: this.getHeaders()
      }).subscribe({
        next: (response) => {
          observer.next(response);
          observer.complete();
        },
        error: (error) => {
          this.handleError('Failed to save campaign', error);
          observer.error(error);
        }
      });
    });
  }

  /**
   * End/quit campaign
   */
  endCampaign(campaignId: string): Observable<{ message: string }> {
    return new Observable(observer => {
      this.http.delete<{ message: string }>(`${this.apiUrl}/${campaignId}`, {
        headers: this.getHeaders()
      }).subscribe({
        next: (response) => {
          this.campaignStateSubject.next(null);
          observer.next(response);
          observer.complete();
        },
        error: (error) => {
          this.handleError('Failed to end campaign', error);
          observer.error(error);
        }
      });
    });
  }

  /**
   * Get campaign history for current user
   */
  getCampaignHistory(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}?status=completed`, {
      headers: this.getHeaders()
    });
  }

  /**
   * Continue an existing campaign
   */
  continueCampaign(campaignId: string): Observable<CampaignState> {
    return new Observable(observer => {
      this.http.post<CampaignState>(`${this.apiUrl}/${campaignId}/continue`, {}, {
        headers: this.getHeaders()
      }).subscribe({
        next: (campaignState) => {
          this.campaignStateSubject.next(campaignState);
          observer.next(campaignState);
          observer.complete();
        },
        error: (error) => {
          this.handleError('Failed to continue campaign', error);
          observer.error(error);
        }
      });
    });
  }

  /**
   * Clear current campaign state
   */
  clearCampaignState(): void {
    this.campaignStateSubject.next(null);
  }

  /**
   * Get current campaign state value
   */
  getCurrentCampaignState(): CampaignState | null {
    return this.campaignStateSubject.value;
  }

  /**
   * Check if campaign is active
   */
  isActive(): boolean {
    const state = this.campaignStateSubject.value;
    return state?.status === 'active';
  }

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('auth_token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    });
  }

  private handleError(message: string, error: any): void {
    console.error(message, error);
    
    let errorMessage = message;
    if (error.error?.message) {
      errorMessage = error.error.message;
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    this.errorSubject.next(errorMessage);
  }
}





