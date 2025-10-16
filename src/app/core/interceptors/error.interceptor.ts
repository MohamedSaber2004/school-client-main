import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
    const snackBar = inject(MatSnackBar);
    const router = inject(Router);
    const authService = inject(AuthService);

    return next(req).pipe(
        catchError((error: HttpErrorResponse) => {
            const message = resolveErrorMessage(error);

            snackBar.open(message, 'Dismiss', {
                duration: 6000,
                horizontalPosition: 'end',
                verticalPosition: 'top'
            });

            if (error.status === 401) {
                authService.logout();
                router.navigate(['/auth/login']);
            }

            return throwError(() => error);
        })
    );
};

const resolveErrorMessage = (error: HttpErrorResponse): string => {
    if (error.error?.message) {
        return error.error.message;
    }

    if (typeof error.error === 'string') {
        return error.error;
    }

    switch (error.status) {
        case 0:
            return 'Network error: please check your internet connection.';
        case 400:
            return 'Request validation failed. Please review your input.';
        case 401:
            return 'Your session expired. Please sign in again.';
        case 403:
            return "You're not allowed to perform this action.";
        case 404:
            return 'The requested resource was not found.';
        case 500:
            return 'Server error. Please try again later.';
        default:
            return 'Something went wrong. Please try again.';
    }
};
