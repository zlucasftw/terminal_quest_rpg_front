import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { HistoryEntry } from '../models/history.model';

@Injectable({
  providedIn: 'root'
})
export class HistoryService {
  constructor(private apiService: ApiService) {}

  // 1) Visualizar campanhas anteriores (lista resumida)
  listCompletedCampaigns(): Observable<any[]> {
    return this.apiService.get<any[]>(`/campaign?status=completed`);
  }

  getCampaignHistory(campaignId: string): Observable<HistoryEntry[]> {
    return this.apiService.get<HistoryEntry[]>(`/history/${campaignId}`);
  }

  // 3) Excluir campanhas encerradas (ou por id)
  deleteCampaign(campaignId: string): Observable<{ message: string }> {
    return this.apiService.delete<{ message: string }>(`/campaign/${campaignId}`);
  }

  clearCampaignHistory(campaignId: string): Observable<void> {
    return this.apiService.delete<void>(`/history/${campaignId}`);
  }
}
