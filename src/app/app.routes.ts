import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/landing/landing.component').then(m => m.LandingComponent)
  },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then(m => m.authRoutes)
  },
  {
    path: 'dashboard',
    canActivate: [AuthGuard],
    loadChildren: () => import('./features/dashboard/dashboard.routes').then(m => m.dashboardRoutes)
  },
  {
    path: 'characters',
    canActivate: [AuthGuard],
    loadChildren: () => import('./features/characters/characters.routes').then(m => m.charactersRoutes)
  },
  {
    path: 'campaigns',
    canActivate: [AuthGuard],
    loadChildren: () => import('./features/campaigns/campaigns.routes').then(m => m.campaignsRoutes)
  },
  {
    path: 'history',
    canActivate: [AuthGuard],
    loadChildren: () => import('./features/history/history.routes').then(m => m.historyRoutes)
  },
  {
    path: '**',
    redirectTo: '/dashboard'
  }
];