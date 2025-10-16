import { inject } from '@angular/core';
import { CanMatchFn, Router, UrlTree } from '@angular/router';

import { AuthService, UserRole } from '../services/auth.service';

/**
 * Get the default dashboard route based on user role
 */
function getDefaultRouteForRole(role: UserRole | null): string {
    switch (role) {
        case 'Admin':
        case 'Teacher':
            return '/students';
        case 'Student':
            return '/dashboard';
        default:
            return '/auth/login';
    }
}

export function roleMatchGuard(allowedRoles: UserRole[]): CanMatchFn {
    return (): boolean | UrlTree => {
        const authService = inject(AuthService);
        const router = inject(Router);

        if (!authService.isAuthenticated()) {
            return router.createUrlTree(['/auth/login']);
        }

        const userRole = authService.getUserRole();
        if (!userRole || !allowedRoles.includes(userRole)) {
            // Redirect to role-appropriate dashboard instead of unauthorized
            const defaultRoute = getDefaultRouteForRole(userRole);
            return router.createUrlTree([defaultRoute]);
        }

        return true;
    };
}

export const adminOnlyGuard: CanMatchFn = roleMatchGuard(['Admin']);
export const adminOrTeacherGuard: CanMatchFn = roleMatchGuard(['Admin', 'Teacher']);
export const studentOnlyGuard: CanMatchFn = roleMatchGuard(['Student']);
export const allRolesGuard: CanMatchFn = roleMatchGuard(['Admin', 'Teacher', 'Student']);
