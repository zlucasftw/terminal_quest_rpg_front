import { Routes } from '@angular/router';

export const campaignsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/campaign-list/campaign-list.component').then(m => m.CampaignListComponent)
  },
  {
    path: 'start',
    loadComponent: () => import('./components/campaign-start/campaign-start.component').then(m => m.CampaignStartComponent)
  },
  {
    path: ':id/play',
    loadComponent: () => import('./components/campaign-play/campaign-play.component').then(m => m.CampaignPlayComponent)
  },
  {
    path: ':id',
    loadComponent: () => import('./components/campaign-play/campaign-play.component').then(m => m.CampaignPlayComponent)
  }
];
