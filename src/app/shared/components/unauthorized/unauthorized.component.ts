import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';

import { AuthService } from '../../../core/services/auth.service';

@Component({
    selector: 'app-unauthorized',
    standalone: true,
    imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule, MatCardModule],
    template: `
    <div class="unauthorized-container">
      <mat-card class="unauthorized-card">
        <mat-card-content>
          <div class="content">
            <mat-icon class="error-icon">block</mat-icon>
            <h1>Access Denied</h1>
            <p>You don't have permission to access this page.</p>
            <p class="role-info" *ngIf="userRole">
              Your current role: <strong>{{ userRole }}</strong>
            </p>
            <div class="actions">
              <button mat-flat-button color="primary" (click)="goBack()">
                Go Back
              </button>
              <button mat-stroked-button [routerLink]="['/auth/login']" (click)="logout()">
                Sign Out
              </button>
            </div>
          </div>
        </mat-card-content>
      </mat-card>
    </div>
  `,
    styles: [`
    .unauthorized-container {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 1.5rem;
      background-color: #f5f7fb;
    }

    .unauthorized-card {
      max-width: 480px;
      width: 100%;
    }

    .content {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: 2rem 1rem;
    }

    .error-icon {
      font-size: 4rem;
      width: 4rem;
      height: 4rem;
      color: #f44336;
      margin-bottom: 1rem;
    }

    h1 {
      margin: 0 0 0.5rem;
      font-size: 1.75rem;
      font-weight: 600;
    }

    p {
      margin: 0 0 0.75rem;
      color: rgba(0, 0, 0, 0.6);
    }

    .role-info {
      margin-top: 1rem;
      padding: 0.5rem 1rem;
      background-color: #f5f5f5;
      border-radius: 0.5rem;
      font-size: 0.9rem;
    }

    .actions {
      display: flex;
      gap: 1rem;
      margin-top: 1.5rem;
    }
  `]
})
export class UnauthorizedComponent {
    userRole: string | null = null;

    constructor(
        private readonly router: Router,
        private readonly authService: AuthService
    ) {
        this.userRole = this.authService.getUserRole();
    }

    goBack(): void {
        // Redirect to appropriate dashboard based on user role
        const role = this.authService.getUserRole();
        switch (role) {
            case 'Admin':
            case 'Teacher':
                this.router.navigate(['/students']);
                break;
            case 'Student':
                this.router.navigate(['/dashboard']);
                break;
            default:
                this.router.navigate(['/auth/login']);
        }
    }

    logout(): void {
        this.authService.logout();
    }
}
