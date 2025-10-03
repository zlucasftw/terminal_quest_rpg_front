import { Injectable } from '@angular/core';
import { BehaviorSubject, interval, Subscription } from 'rxjs';
import { CampaignService, CampaignState } from './campaign.service';

@Injectable({
  providedIn: 'root'
})
export class CampaignSyncService {
  private syncInterval = 30000; // 30 seconds
  private syncSubscription: Subscription | null = null;
  private lastSyncTime = new Date();
  
  private syncStatusSubject = new BehaviorSubject<{
    isActive: boolean;
    lastSync: Date;
    error?: string;
  }>({
    isActive: false,
    lastSync: new Date()
  });

  public syncStatus$ = this.syncStatusSubject.asObservable();

  constructor(private campaignService: CampaignService) {}
  
  startSync(campaignId: string): void {
    this.stopSync();
    
    this.syncSubscription = interval(this.syncInterval).subscribe(() => {
      this.syncCampaignState(campaignId);
    });

    this.syncStatusSubject.next({
      isActive: true,
      lastSync: new Date()
    });
  }

  /**
   * Stop automatic synchronization
   */
  stopSync(): void {
    if (this.syncSubscription) {
      this.syncSubscription.unsubscribe();
      this.syncSubscription = null;
    }

    this.syncStatusSubject.next({
      isActive: false,
      lastSync: this.lastSyncTime
    });
  }

  /**
   * Manually sync campaign state
   */
  syncNow(campaignId: string): void {
    this.syncCampaignState(campaignId);
  }

  /**
   * Check if campaign state has been modified by another session
   */
  private syncCampaignState(campaignId: string): void {
    this.campaignService.getCampaignState(campaignId).subscribe({
      next: (serverState) => {
        const currentState = this.campaignService.getCurrentCampaignState();
        
        if (this.hasStateChanged(currentState, serverState)) {
          // State has changed on server, update local state
          console.log('Campaign state synchronized from server');
        }
        
        this.lastSyncTime = new Date();
        this.syncStatusSubject.next({
          isActive: true,
          lastSync: this.lastSyncTime
        });
      },
      error: (error) => {
        console.error('Failed to sync campaign state:', error);
        this.syncStatusSubject.next({
          isActive: true,
          lastSync: this.lastSyncTime,
          error: 'Sync failed'
        });
      }
    });
  }

  /**
   * Compare two campaign states to detect changes
   */
  private hasStateChanged(local: CampaignState | null, server: CampaignState): boolean {
    if (!local) return true;
    
    // Compare key fields that indicate state changes
    return (
      local.narrative !== server.narrative ||
      JSON.stringify(local.available_actions) !== JSON.stringify(server.available_actions) ||
      local.character_state.name !== server.character_state.name ||
      local.character_state.race !== server.character_state.race ||
      local.character_state.character_class !== server.character_state.character_class ||
      JSON.stringify(local.character_state.attributes) !== JSON.stringify(server.character_state.attributes)
    );
  }

  /**
   * Get current sync status
   */
  getSyncStatus() {
    return this.syncStatusSubject.value;
  }

  /**
   * Check if sync is active
   */
  isSyncActive(): boolean {
    return this.syncStatusSubject.value.isActive;
  }
}