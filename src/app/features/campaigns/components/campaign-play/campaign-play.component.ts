import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { CampaignGameplayComponent } from '../campaign-gameplay/campaign-gameplay.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorDisplayComponent } from '../../../../shared/components/error-display/error-display.component';

@Component({
  selector: 'app-campaign-play',
  standalone: true,
  imports: [
    CommonModule,
    CampaignGameplayComponent,
    LoadingComponent,
    ErrorDisplayComponent
  ],
  template: `
    <div class="campaign-play-wrapper">
      <!-- Loading state -->
      <div *ngIf="isLoading" class="loading-container">
        <app-loading [message]="'Carregando campanha...'"></app-loading>
      </div>

      <!-- Error state -->
      <div *ngIf="errorMessage && !isLoading" class="error-container">
        <app-error-display 
          [error]="errorMessage"
          (dismissed)="goBack()">
        </app-error-display>
      </div>

      <!-- Campaign gameplay -->
      <app-campaign-gameplay 
        *ngIf="campaignId && !isLoading && !errorMessage"
        [campaignId]="campaignId">
      </app-campaign-gameplay>
    </div>
  `,
  styles: [`
    .campaign-play-wrapper {
      min-height: 100vh;
      background: #1a1a1a;
    }

    .loading-container,
    .error-container {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 20px;
    }
  `]
})
export class CampaignPlayComponent implements OnInit {
  campaignId: string | null = null;
  isLoading = true;
  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      
      if (!id) {
        this.errorMessage = 'ID da campanha não informado';
        this.isLoading = false;
        return;
      }

      this.campaignId = id;
      this.isLoading = false;
    });
  }

  goBack(): void {
    this.router.navigate(['/dashboard']);
  }
}
