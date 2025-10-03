import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Campaign, StartCampaignRequest, CampaignActionRequest } from '../models/campaign.model';

@Injectable({
  providedIn: 'root'
})
export class CampaignService {
  private readonly endpoint = '/campaign';
  private readonly apiEndpoint = '/campaign';

  constructor(private apiService: ApiService) {}

  startCampaign(campaignData: StartCampaignRequest): Observable<Campaign> {
    return this.apiService.post<Campaign>(this.apiEndpoint, campaignData);
  }

  getCampaignState(campaignId: string): Observable<Campaign> {
    return this.apiService.get<Campaign>(`${this.apiEndpoint}/${campaignId}`);
  }

  submitAction(campaignId: string, actionData: CampaignActionRequest): Observable<Campaign> {
    return this.apiService.post<Campaign>(`${this.apiEndpoint}/${campaignId}/action`, actionData);
  }

  saveCampaign(campaignId: string): Observable<void> {
    return this.apiService.post<void>(`${this.endpoint}/${campaignId}/save`, {});
  }

  deleteCampaign(campaignId: string): Observable<void> {
    return this.apiService.delete<void>(`${this.apiEndpoint}/${campaignId}`);
  }

  listCampaigns(): Observable<Campaign[]> {
    return this.apiService.get<Campaign[]>(this.apiEndpoint);
  }
}
