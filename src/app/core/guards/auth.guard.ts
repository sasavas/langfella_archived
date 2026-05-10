import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router, UrlTree } from '@angular/router';
import { map, take } from 'rxjs/operators';
import { AuthService } from '../../shared/services/auth.service';

const resolveAuthOrRedirect = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  authService.autoLogin();

  return authService.user.pipe(
    take(1),
    map((user): boolean | UrlTree => user ? true : router.createUrlTree(['/lobby/login']))
  );
};

export const authGuard: CanActivateFn = () => resolveAuthOrRedirect();

export const authChildGuard: CanActivateChildFn = () => resolveAuthOrRedirect();

