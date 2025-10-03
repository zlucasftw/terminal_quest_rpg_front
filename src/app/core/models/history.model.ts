export interface HistoryEntry {
  id: string;
  campaign_id: string;
  player_action: string;
  llm_response: any;
  timestamp: Date;
}