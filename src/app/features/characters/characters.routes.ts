import { Routes } from '@angular/router';

export const charactersRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./character-list/character-list.component').then(m => m.CharacterListComponent)
  },
  {
    path: 'create',
    loadComponent: () => import('./character-create/character-create.component').then(m => m.CharacterCreateComponent)
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./character-edit/character-edit.component').then(m => m.CharacterEditComponent)
  }
];