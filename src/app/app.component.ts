import { CommonModule } from '@angular/common';
import { DestroyRef, Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { MatDividerModule } from '@angular/material/divider';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';

import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatListModule,
    MatDividerModule
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly appTitle = 'SchoolApp';

  readonly navItems = [
    { label: 'Students', icon: 'groups', route: '/students', roles: ['Admin', 'Teacher'] },
    { label: 'Classes', icon: 'class', route: '/classes', roles: ['Admin', 'Teacher', 'Student'] },
    { label: 'Courses', icon: 'menu_book', route: '/courses', roles: ['Admin', 'Teacher', 'Student'] },
    // Admin-only navigation
    { label: 'Add User', icon: 'person_add', route: '/admin/add-user', roles: ['Admin'] }
  ];

  readonly isAuthenticated = signal(this.authService.isAuthenticated());
  readonly showShell = signal(!this.router.url.startsWith('/auth'));
  readonly userRole = signal<string | null>(null);

  constructor() {
    this.authService.authState$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((state) => {
        this.isAuthenticated.set(state);
        const role = state ? this.authService.getUserRole() : null;
        this.userRole.set(role);
      });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        this.showShell.set(!event.urlAfterRedirects.startsWith('/auth') && !event.urlAfterRedirects.startsWith('/unauthorized'));
      });
  }

  canAccessRoute(roles: string[]): boolean {
    const currentRole = this.userRole();
    if (!currentRole) {
      return false;
    }
    return roles.includes(currentRole);
  }

  getVisibleNavItems() {
    return this.navItems.filter(item => this.canAccessRoute(item.roles));
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/auth/login']);
  }
}
