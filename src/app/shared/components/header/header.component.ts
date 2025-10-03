import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';
import { Observable } from 'rxjs';
import { CampaignService, CampaignState } from '../../../features/campaigns/services/campaign.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <header class="border-b border-terminal-border p-4 code-block">
      <div class="flex justify-between items-center">
        <h1 class="text-2xl font-bold text-terminal-accent retro-glow font-pixel cursor-pointer" (click)="navigateHome()">
          TERMINAL QUEST RPG
        </h1>
        <ng-container *ngIf="isLanding(); else regularHeader">
          <ng-container *ngIf="currentUser$ | async as user; else guestNav">
            <div class="flex items-center space-x-4">
              <a routerLink="/dashboard" class="btn-terminal text-sm">[IR PARA DASHBOARD]</a>
              <button (click)="logout()" class="btn-terminal text-sm">[LOGOUT]</button>
            </div>
          </ng-container>
          <ng-template #guestNav>
            <div class="flex items-center space-x-4">
              <a routerLink="/auth/login" class="btn-terminal">[LOGIN]</a>
              <a routerLink="/auth/register" class="btn-terminal">[CADASTRO]</a>
            </div>
          </ng-template>
        </ng-container>

        <ng-template #regularHeader>
          <ng-container *ngIf="currentUser$ | async as user; else guestNavigation">
            <nav class="flex items-center space-x-6">
              <a routerLink="/dashboard" routerLinkActive="text-terminal-accent" class="hover:text-terminal-accent">[DASHBOARD]</a>
              <a routerLink="/characters" routerLinkActive="text-terminal-accent" class="hover:text-terminal-accent">[PERSONAGENS]</a>
              <a routerLink="/campaigns" routerLinkActive="text-terminal-accent" class="hover:text-terminal-accent">[CAMPANHAS]</a>
              <a *ngIf="(campaignState$ | async)?.campaign_id as cid" [routerLink]="['/campaigns', cid, 'play']" class="hover:text-terminal-accent">[CONTINUAR]</a>
              <a routerLink="/history" routerLinkActive="text-terminal-accent" class="hover:text-terminal-accent">[HISTORICO]</a>
              <a routerLink="/auth/profile" routerLinkActive="text-terminal-accent" class="hover:text-terminal-accent">[PERFIL]</a>
              <button (click)="logout()" class="btn-terminal text-sm">[LOGOUT]</button>
            </nav>
          </ng-container>
          <ng-template #guestNavigation>
            <div class="flex space-x-4">
              <a routerLink="/auth/login" class="btn-terminal">[LOGIN]</a>
              <a routerLink="/auth/register" class="btn-terminal">[CADASTRO]</a>
            </div>
          </ng-template>
        </ng-template>
      </div>
    </header>
  `,
  styles: [`
    :host header {
      width: 100%;
    }

    :host header > div {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1rem;
      text-align: center;
    }

    :host header h1 {
      margin-bottom: 0.75rem;
      font-size: clamp(1.5rem, 6vw, 3rem);
    }

    :host header nav,
    :host header .flex.items-center.space-x-4,
    :host header .flex.space-x-4 {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      column-gap: 0.75rem;
      row-gap: 0.75rem;
    }

    :host header nav > :not([hidden]) ~ :not([hidden]),
    :host header .flex.items-center.space-x-4 > :not([hidden]) ~ :not([hidden]),
    :host header .flex.space-x-4 > :not([hidden]) ~ :not([hidden]) {
      margin-left: 0;
    }

    @media (min-width: 640px) {
      :host header > div {
        flex-direction: row;
        justify-content: space-between;
        align-items: center;
        text-align: left;
        gap: 1.5rem;
      }

      :host header h1 {
        margin-bottom: 0;
      }

      :host header nav,
      :host header .flex.items-center.space-x-4,
      :host header .flex.space-x-4 {
        justify-content: flex-end;
      }
    }

    @media (min-width: 1024px) {
      :host header nav,
      :host header .flex.items-center.space-x-4,
      :host header .flex.space-x-4 {
        column-gap: 1.5rem;
        row-gap: 1rem;
      }

      :host header h1 {
        font-size: clamp(2rem, 3vw, 3.25rem);
      }
    }

    @media (min-width: 1440px) {
      :host header {
        padding: 2rem 4rem;
      }

      :host header nav,
      :host header .flex.items-center.space-x-4,
      :host header .flex.space-x-4 {
        column-gap: 2.5rem;
        row-gap: 1.5rem;
      }

      :host header .btn-terminal,
      :host header nav a,
      :host header nav button {
        font-size: 1.125rem;
      }
    }
`]
})
export class HeaderComponent implements OnInit {
  currentUser$: Observable<User | null>;
  campaignState$: Observable<CampaignState | null>;

  constructor(
    private authService: AuthService,
    private router: Router,
    private campaignService: CampaignService
  ) {
    this.currentUser$ = this.authService.currentUser$;
    this.campaignState$ = this.campaignService.campaignState$;
  }

  ngOnInit(): void {}

  isLanding(): boolean {
    return this.router.url === '/' || this.router.url === '';
  }

  logout(): void {
    this.authService.logout();
  }

  navigateHome(): void {
    this.router.navigate(['/']);
  }
}

