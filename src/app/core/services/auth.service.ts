import { Injectable } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, tap, map, catchError } from 'rxjs';
import { User, LoginRequest, RegisterRequest, AuthResponse } from '../models/user.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly API_URL = `${environment.apiUrl}`;
  private readonly TOKEN_KEY = 'auth_token';
  private readonly USER_KEY = 'current_user';

  private currentUserSubject = new BehaviorSubject<User | null>(this.getCurrentUser());
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {}

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API_URL}/auth/login`, credentials, { observe: 'response' })
      .pipe(
        tap(res => this.handleAuthResponse(res)),
        map(res => (res.body as AuthResponse))
      );
  }

  register(userData: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API_URL}/auth/signup`, userData, { observe: 'response' })
      .pipe(
        tap(res => this.handleAuthResponse(res)),
        map(res => (res.body as AuthResponse)),
        catchError((err: any) => {
          // Se o backend retornar 409 (conflito) mas o usuário já foi criado,
          // tentamos autenticar com as mesmas credenciais para concluir o fluxo.
          const status = err?.status || err?.code || 0;
          const email: any = (userData as any)?.email || (userData as any)?.username;
          const password: any = (userData as any)?.password;
          if (status === 409 && email && password) {
            return this.login({ email, password });
          }
          throw err;
        })
      );
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    localStorage.removeItem('token_issued_at');
    this.currentUserSubject.next(null);
  }

  getCurrentUser(): User | null {
    try {
      const userJson = localStorage.getItem(this.USER_KEY);
      if (!userJson || userJson === 'undefined' || userJson === 'null') {
        return null;
      }
      return JSON.parse(userJson);
    } catch (error) {
      console.warn('Erro no parsing do LocalStorage:', error);
      localStorage.removeItem(this.USER_KEY);
      localStorage.removeItem(this.TOKEN_KEY);
      return null;
    }
  }

  getUserProfile(): Observable<User> {
    return this.http.get<User>(`${this.API_URL}/auth/me`);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;

    // Try to parse JWT exp if present (base64url-safe)
    try {
      const parts = token.split('.');
      if (parts.length < 2) return true; // Non-JWT/opaque tokens: treat as valid
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, '=');
      const payload = JSON.parse(atob(padded));
      if (!payload?.exp) return true; // No exp claim: consider valid
      const currentTime = Math.floor(Date.now() / 1000);
      return Number(payload.exp) > currentTime;
    } catch {
      // If decoding fails, fall back to presence of token
      return true;
    }
  }

  private handleAuthResponse(res: HttpResponse<AuthResponse>): void {
    const body: any = res.body || {};
    // Try multiple token locations
    const bearerHeader = res.headers?.get('Authorization') || res.headers?.get('authorization') || '';
    const headerToken = bearerHeader.startsWith('Bearer ') ? bearerHeader.substring(7) : undefined;
    const token = body.access_token || body.token || body.accessToken || body['access-token'] || body?.data?.access_token || headerToken;
    const user = body.user || body?.data?.user || null;

    if (token) {
      localStorage.setItem(this.TOKEN_KEY, token);
      localStorage.setItem('token_issued_at', String(Date.now()));
    }
    if (user) {
      localStorage.setItem(this.USER_KEY, JSON.stringify(user));
      this.currentUserSubject.next(user as User);
    } else if (token && !user) {
      // If token is present but user is missing, try to fetch profile
      this.getUserProfile().subscribe({
        next: (u) => {
          localStorage.setItem(this.USER_KEY, JSON.stringify(u));
          this.currentUserSubject.next(u);
        },
        error: () => {
          // keep token anyway
        }
      });
    }
  }
}
