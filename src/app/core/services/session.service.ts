import { Injectable } from '@angular/core';
import { BehaviorSubject, interval, Subscription } from 'rxjs';
import { AuthService } from './auth.service';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class SessionService {
  private readonly SESSION_WARNING_TIME = 5 * 60 * 1000; // 5 minutes before expiry
  private readonly SESSION_CHECK_INTERVAL = 30 * 1000; // Check every 30 seconds
  private readonly DEFAULT_SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes when token has no exp
  
  private sessionWarningSubject = new BehaviorSubject<boolean>(false);
  private sessionCheckSubscription?: Subscription;
  private lastActivity = Date.now();

  public sessionWarning$ = this.sessionWarningSubject.asObservable();

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    this.initializeSessionMonitoring();
  }

  private initializeSessionMonitoring(): void {
    this.sessionCheckSubscription = interval(this.SESSION_CHECK_INTERVAL).subscribe(() => {
      this.checkSessionStatus();
    });
  }

  private checkSessionStatus(): void {
    if (!this.authService.isAuthenticated()) {
      this.handleSessionExpiry();
      return;
    }

    const timeUntilExpiry = this.getTimeUntilExpiry();
    
    if (timeUntilExpiry <= 0) {
      this.handleSessionExpiry();
    } else if (timeUntilExpiry <= this.SESSION_WARNING_TIME) {
      this.sessionWarningSubject.next(true);
    }
  }

  private handleSessionExpiry(): void {
    this.stopSessionMonitoring();
    this.authService.logout();
    const currentUrl = this.router.url || '/';
    // Avoid redirecting away from public pages like landing or auth
    if (currentUrl === '/' || currentUrl.startsWith('/auth')) {
      return;
    }
    this.router.navigate(['/auth/login'], {
      queryParams: { message: 'Sua sessao expirou. Faca login novamente.' }
    });
  }

  public extendSession(): void {
    // Token refresh removed - redirect to login
    this.authService.logout();
    this.router.navigate(['/auth/login']);
  }

  public startSessionMonitoring(): void {
    if (!this.sessionCheckSubscription) {
      this.initializeSessionMonitoring();
    }
  }

  public stopSessionMonitoring(): void {
    if (this.sessionCheckSubscription) {
      this.sessionCheckSubscription.unsubscribe();
      this.sessionCheckSubscription = undefined;
    }
    this.sessionWarningSubject.next(false);
  }

  public getTimeUntilExpiry(): number {
    const token = this.authService.getToken();
    if (!token) return 0;

    try {
      const parts = token.split('.');
      if (parts.length < 2) {
        // Opaque token: infer expiry using stored issued_at and default TTL
        const issuedAt = Number(localStorage.getItem('token_issued_at')) || 0;
        if (issuedAt > 0) {
          return (issuedAt + this.DEFAULT_SESSION_TTL_MS) - Date.now();
        }
        return Number.MAX_SAFE_INTEGER;
      }
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, '=');
      const payload = JSON.parse(atob(padded));
      if (!payload?.exp) {
        // JWT without exp: use issued_at + default TTL if available
        const issuedAt = Number(localStorage.getItem('token_issued_at')) || 0;
        if (issuedAt > 0) {
          return (issuedAt + this.DEFAULT_SESSION_TTL_MS) - Date.now();
        }
        return Number.MAX_SAFE_INTEGER;
      }
      const expiryTime = Number(payload.exp) * 1000;
      return expiryTime - Date.now();
    } catch {
      return Number.MAX_SAFE_INTEGER;
    }
  }
}
