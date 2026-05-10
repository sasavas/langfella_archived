import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../../shared/services/auth.service';
import { environment } from '../../../environments/environment';

const ANONYMOUS_ENDPOINTS = [
  '/Users/login',
  '/Users/register',
  '/Users/verify',
  '/Users/resetPassword',
  '/Users/verifyPasswordReset',
];

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(AuthService);

  const isAnonymousEndpoint = ANONYMOUS_ENDPOINTS.some((endpoint) =>
    request.url.includes(endpoint)
  );

  if (
    !request.url.startsWith(environment.apiBaseUrl) ||
    request.headers.has('Authorization') ||
    isAnonymousEndpoint
  ) {
    return next(request);
  }

  const token = authService.token;
  if (!token) {
    return next(request);
  }

  const authenticatedRequest = request.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });

  return next(authenticatedRequest);
};

