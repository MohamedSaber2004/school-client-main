import { ApplicationConfig, importProvidersFrom, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { JwtHelperService, JWT_OPTIONS } from '@auth0/angular-jwt';
import { MatSnackBarModule } from '@angular/material/snack-bar';

import { routes } from './app.routes';
import { jwtInterceptor } from './core/interceptors/jwt.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { AUTH_TOKEN_STORAGE_KEY } from './core/services/auth.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideClientHydration(withEventReplay()),
    provideAnimations(),
    importProvidersFrom(MatSnackBarModule),
    provideHttpClient(
      withFetch(),
      withInterceptors([jwtInterceptor, errorInterceptor])
    ),
    {
      provide: JWT_OPTIONS,
      useFactory: () => ({
        tokenGetter: () => {
          if (typeof globalThis === 'undefined') {
            return null;
          }

          try {
            const storage = (globalThis as typeof globalThis & { localStorage?: Storage }).localStorage;
            return storage?.getItem(AUTH_TOKEN_STORAGE_KEY) ?? null;
          } catch {
            return null;
          }
        }
      })
    },
    JwtHelperService
  ]
};
