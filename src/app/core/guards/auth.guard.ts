import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router, UrlTree, UrlSegment } from '@angular/router';

import { AuthService } from '../services/auth.service';

const evaluateAuth = (returnUrl: string): boolean | UrlTree => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (authService.isAuthenticated()) {
        return true;
    }

    const extras = returnUrl
        ? { queryParams: { returnUrl } }
        : undefined;

    return router.createUrlTree(['/auth/login'], extras);
};

export const authGuard: CanActivateFn = (_route, state) =>
    evaluateAuth(state.url);

export const authMatchGuard: CanMatchFn = (_route, segments: UrlSegment[]) => {
    const returnUrl = '/' + segments.map((segment) => segment.path).join('/');
    return evaluateAuth(returnUrl);
};
