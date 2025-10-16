import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { JwtHelperService } from '@auth0/angular-jwt';
import { BehaviorSubject, Observable, tap, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

import { environment } from '../../../environments/environment';

export interface AuthCredentials {
    email: string;
    password: string;
}

export interface RegisterPayload extends AuthCredentials {
    fullName: string;
}

export interface AuthResponse {
    token: string;
}

export type UserRole = 'Admin' | 'Teacher' | 'Student';

export interface DecodedToken {
    id?: string | number;
    email?: string;
    role?: string | string[];
    exp?: number;
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'?: string | number;
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'?: string;
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'?: string;
    'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'?: string | string[];
    [key: string]: unknown;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
    private readonly tokenStorageKey = AUTH_TOKEN_STORAGE_KEY;
    private readonly baseUrl = `${environment.apiUrl}/Auth`;

    private readonly authStateSubject = new BehaviorSubject<boolean>(
        this.hasValidStoredToken()
    );

    readonly authState$ = this.authStateSubject.asObservable();

    constructor(
        private readonly http: HttpClient,
        private readonly jwtHelper: JwtHelperService,
        @Inject(PLATFORM_ID) private readonly platformId: object
    ) { }

    login(credentials: AuthCredentials): Observable<AuthResponse> {
        return this.http
            .post<AuthResponse>(`${this.baseUrl}/login`, credentials)
            .pipe(tap((response) => this.persistToken(response.token)));
    }

    register(payload: RegisterPayload): Observable<AuthResponse> {
        return this.http
            .post<AuthResponse>(`${this.baseUrl}/register`, payload)
            .pipe(tap((response) => this.persistToken(response.token)));
    }

    logout(): void {
        if (!this.isBrowser()) {
            return;
        }

        localStorage.removeItem(this.tokenStorageKey);
        this.authStateSubject.next(false);
    }

    getToken(): string | null {
        if (!this.isBrowser()) {
            return null;
        }

        return localStorage.getItem(this.tokenStorageKey);
    }

    isAuthenticated(): boolean {
        if (!this.isBrowser()) {
            return false;
        }

        const token = this.getToken();
        if (!token) {
            return false;
        }

        try {
            return !this.jwtHelper.isTokenExpired(token);
        } catch {
            this.logout();
            return false;
        }
    }

    getUserRole(): UserRole | null {
        if (!this.isBrowser()) {
            return null;
        }

        const token = this.getToken();
        if (!token) {
            return null;
        }

        try {
            const decoded = this.jwtHelper.decodeToken<DecodedToken>(token);
            if (!decoded) {
                return null;
            }


            const role = decoded.role ?? decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];

            if (Array.isArray(role)) {
                return role[0] as UserRole;
            }

            return role as UserRole;
        } catch {
            return null;
        }
    }

    hasRole(requiredRole: UserRole | UserRole[]): boolean {
        const userRole = this.getUserRole();
        if (!userRole) {
            return false;
        }

        if (Array.isArray(requiredRole)) {
            return requiredRole.includes(userRole);
        }

        return userRole === requiredRole;
    }

    isAdmin(): boolean {
        return this.hasRole('Admin');
    }

    isTeacher(): boolean {
        return this.hasRole('Teacher');
    }

    isStudent(): boolean {
        return this.hasRole('Student');
    }

    getDecodedToken(): DecodedToken | null {
        if (!this.isBrowser()) {
            return null;
        }

        const token = this.getToken();
        if (!token) {
            return null;
        }

        try {
            return this.jwtHelper.decodeToken<DecodedToken>(token);
        } catch {
            return null;
        }
    }

    getUserId(): string | null {
        const decoded = this.getDecodedToken();
        if (!decoded) {
            return null;
        }


        const nameIdentifier = decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'];
        if (nameIdentifier !== undefined && nameIdentifier !== null) {
            return String(nameIdentifier);
        }


        if (decoded.id !== undefined && decoded.id !== null) {
            return String(decoded.id);
        }


        const sub = decoded['sub'];
        if (sub !== undefined && sub !== null) {
            return String(sub);
        }

        return null;
    }

    getCurrentUser(): Observable<any> {
        return this.http.get(`${this.baseUrl}/currentuser`);
    }
    getUserIdByStudentId(studentId: number): Observable<string | null> { 
        return this.http.get(`${this.baseUrl}/GetUserId/${studentId}`, { responseType: 'text' }).pipe(
            map(text => {
                if (!text) return null;
                const trimmed = text.trim();

                try {
                    const parsed = JSON.parse(trimmed);
                    if (parsed && parsed.userId) return String(parsed.userId);
                } catch {

                }

                return trimmed.length ? trimmed : null;
            }),
            catchError(err => {
                console.error('Error fetching userId for studentId', studentId, err);
                return of(null);
            })
        );
    }

    private persistToken(token: string): void {
        if (!this.isBrowser()) {
            return;
        }

        localStorage.setItem(this.tokenStorageKey, token);
        this.authStateSubject.next(true);
    }

    private hasValidStoredToken(): boolean {
        if (!this.isBrowser()) {
            return false;
        }

        const token = this.getToken();
        if (!token) {
            return false;
        }

        try {
            return !this.jwtHelper.isTokenExpired(token);
        } catch {
            localStorage.removeItem(this.tokenStorageKey);
            return false;
        }
    }

    private isBrowser(): boolean {
        return isPlatformBrowser(this.platformId);
    }
}

export const AUTH_TOKEN_STORAGE_KEY = 'school_app_token';
