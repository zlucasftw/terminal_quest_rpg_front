import { Routes } from '@angular/router';

import { HistoryListComponent } from './components/history-list/history-list.component';
import { HistoryDetailComponent } from './components/history-detail/history-detail.component';
import { CharacterProgressionComponent } from './components/character-progression/character-progression.component';

export const historyRoutes: Routes = [
  {
    path: '',
    component: HistoryListComponent
  },
  {
    path: 'progression',
    component: CharacterProgressionComponent
  },
  {
    path: ':campaignId/:entryId',
    component: HistoryDetailComponent
  },
  {
    path: ':campaignId',
    component: HistoryListComponent
  },
  {
    path: '**',
    redirectTo: ''
  }
];