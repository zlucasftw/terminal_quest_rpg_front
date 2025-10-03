import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

function toFriendlyMessage(error: HttpErrorResponse): string {
  // Prefer server-provided message when meaningful
  const serverMsg = (error?.error && (error.error.message || error.error.error || error.error.detail)) as string | undefined;

  switch (error.status) {
    case 0:
      return 'Não foi possível conectar ao servidor. Verifique sua conexão.';
    case 400:
      return serverMsg || 'Requisição inválida. Verifique os dados informados.';
    case 401:
      return 'Sessão expirada ou não autenticado. Faça login para continuar.';
    case 403:
      return 'Acesso negado. Você não tem permissão para esta ação.';
    case 404:
      return 'Recurso não encontrado.';
    case 409:
      return serverMsg || 'Conflito de dados. Atualize a página e tente novamente.';
    case 422:
      return serverMsg || 'Dados inválidos. Corrija os campos e tente novamente.';
    case 429:
      return 'Muitas requisições. Aguarde alguns instantes e tente novamente.';
    default:
      if (error.status >= 500) {
        return 'Erro interno no servidor. Tente novamente mais tarde.';
      }
      return serverMsg || error.statusText || 'Erro na comunicação com o servidor.';
  }
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const url = req.url || '';
  const skipFriendly = url.includes('/auth/signup');
  return next(req).pipe(
    catchError((err: unknown) => {
      if (skipFriendly) {
        // Permite que o fluxo de cadastro trate 409 de forma customizada (fallback para login)
        return throwError(() => err as any);
      }
      if (err instanceof HttpErrorResponse) {
        const friendly = toFriendlyMessage(err);
        return throwError(() => new Error(friendly));
      }
      return throwError(() => err as any);
    })
  );
};
