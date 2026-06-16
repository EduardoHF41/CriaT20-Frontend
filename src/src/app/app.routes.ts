import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/login/login').then((m) => m.LoginComponent),
  },
  {
    path: 'cadastro',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/register/register').then((m) => m.RegisterComponent),
  },
  {
    path: 'personagens',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/characters/character-list/character-list').then(
        (m) => m.CharacterListComponent
      ),
  },
  {
    path: 'personagens/novo',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/characters/character-form/character-form').then(
        (m) => m.CharacterFormComponent
      ),
  },
  {
    path: 'personagens/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/characters/character-detail/character-detail').then(
        (m) => m.CharacterDetailComponent
      ),
  },
  // Campanhas oculto temporariamente - reimplementar em versao futura
  // {
  //   path: 'campanhas',
  //   canActivate: [authGuard],
  //   loadComponent: () =>
  //     import('./pages/campaigns/campaigns').then((m) => m.CampaignsComponent),
  // },
  { path: '', redirectTo: '/personagens', pathMatch: 'full' },
  { path: '**', redirectTo: '/personagens' },
];
