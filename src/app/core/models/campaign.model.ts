export interface Campaign {
  id: string;
  user_id: string;
  character_id: string;
  title: string;
  status: CampaignStatus;
  current_state: CampaignState;
  interactions: CampaignInteraction[];
  created_at: Date;
  updated_at: Date;
}

export type CampaignStatus = 'active' | 'completed' | 'paused';

export interface CampaignState {
  narrative: string;
  location: string;
  available_actions: string[];
  character_snapshot: any;
}

export interface CampaignInteraction {
  timestamp: Date;
  player_action: string;
  llm_response: LLMResponse;
  character_state_before: any;
  character_state_after: any;
}

export interface LLMResponse {
  narrativa: string;
  acoesDisponiveis: string[];
  evento?: GameEvent;
  estadoJogador?: any;
  proximaEtapa?: string;
}

export interface GameEvent {
  tipo: 'combate' | 'exploration' | 'social' | 'rest' | string;
  inimigo?: string;
  danoRecebido?: number;
  danoCausado?: number;
  expGanha?: number;
  detalhes?: any;
}

export interface StartCampaignRequest {
  character_id: string;
  title?: string;
}

export interface CampaignActionRequest {
  action: string;
  action_type: 'suggested' | 'custom';
}