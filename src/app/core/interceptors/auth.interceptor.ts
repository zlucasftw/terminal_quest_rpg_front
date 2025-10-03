import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Only skip adding Authorization for login/signup endpoints
  const skipAuth = req.url.includes('/auth/login') || req.url.includes('/auth/signup');
  const authToken = authService.getToken();

  let authReq = req;
  if (authToken && !skipAuth) {
    authReq = req.clone({
      headers: req.headers.set('Authorization', `Bearer ${authToken}`)
    });
  }

  return next(authReq).pipe(
    catchError(error => {
      if (error.status === 401 && !skipAuth) {
        authService.logout();
        router.navigate(['/auth/login']);
      }
      return throwError(() => error);
    })
  );
};
