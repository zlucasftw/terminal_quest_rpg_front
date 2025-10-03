import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const AuthGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const isAuth = authService.isAuthenticated();
  const token = authService.getToken();
  
  console.log('AuthGuard check:', {
    isAuthenticated: isAuth,
    token: token,
    url: state.url
  });

  if (isAuth) {
    console.log('AuthGuard: Acesso permitido');
    return true;
  }

  console.log('AuthGuard: Acesso negado, redirecionado para o login');
  // Redirect to login page with return url
  router.navigate(['/auth/login'], { queryParams: { returnUrl: state.url } });
  return false;
};