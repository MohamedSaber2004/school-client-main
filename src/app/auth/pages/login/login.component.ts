import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  MatCardModule
} from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { AuthService } from '../../../core/services/auth.service';
import { StudentService } from '../../../core/services/student.service';

// Import Firebase Messaging functions
import { getMessaging, getToken } from 'firebase/messaging';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly studentService = inject(StudentService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly deviceTokenMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  async onSubmit(): Promise<void> {
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.deviceTokenMessage.set(null);

    let currentToken: string | null = null;


    try {
      const messaging = getMessaging();
      let permission = Notification.permission;

      if (permission !== 'granted') {
        try {
          permission = await Notification.requestPermission();
        } catch (permErr) {
          console.warn('Notification.requestPermission failed', permErr);
          permission = Notification.permission;
        }
      }

      if (permission === 'granted') {
        const swUrl = '/firebase-messaging-sw.js';
        let swRegistration: ServiceWorkerRegistration | undefined;

        if ('serviceWorker' in navigator) {
          try {
            const preflight = await fetch(swUrl, { method: 'GET', redirect: 'manual' });
            if (preflight.status >= 300 && preflight.status < 400) {
              const location = preflight.headers.get('location');
              const msg = `Service worker script request was redirected to ${location ?? 'another URL'}. Browsers disallow registering a service worker from a redirected script. Please serve ${swUrl} directly with a 200 JS response.`;
              console.warn(msg);
              this.deviceTokenMessage.set(msg);
            } else if (preflight.status === 200) {

              try {
                swRegistration = await navigator.serviceWorker.register(swUrl);
                console.log('Service worker register() returned:', swRegistration);
                try {
                  const readyReg = await navigator.serviceWorker.ready;
                  console.log('navigator.serviceWorker.ready resolved:', readyReg);
                } catch (readyErr) {
                  console.warn('navigator.serviceWorker.ready did not resolve as expected', readyErr);
                }
              } catch (swErr) {
                console.warn('Service worker registration failed', swErr);
                this.deviceTokenMessage.set('Service worker registration failed: ' + (swErr && (swErr as any).message ? (swErr as any).message : String(swErr)));
              }
            } else {
              const ct = preflight.headers.get('content-type');
              const msg = `Unexpected response fetching ${swUrl}: ${preflight.status} ${preflight.statusText} (content-type: ${ct ?? 'unknown'}). Service worker registration may fail.`;
              console.warn(msg);
              this.deviceTokenMessage.set(msg);
            }
          } catch (fetchErr) {
            console.warn('Preflight fetch for service worker failed', fetchErr);
            this.deviceTokenMessage.set('Could not fetch service worker script: ' + (fetchErr && (fetchErr as any).message ? (fetchErr as any).message : String(fetchErr)));
          }
        }

        try {
          currentToken = await getToken(messaging, { vapidKey: environment.vapidKey, serviceWorkerRegistration: swRegistration });
          console.log('FCM device token:', currentToken);
          if (!currentToken) {
            console.warn('FCM getToken returned null/empty. Token will not be sent to server.');
            if (!('serviceWorker' in navigator)) {
              this.deviceTokenMessage.set('No ServiceWorker support in this browser; cannot obtain FCM token.');
            } else if (!navigator.serviceWorker.controller && !navigator.serviceWorker.ready) {
              this.deviceTokenMessage.set('No active Service Worker detected. Ensure /firebase-messaging-sw.js is served at the app root and that it is not redirected.');
            } else {
              this.deviceTokenMessage.set('FCM getToken returned no token. Ensure the VAPID key and Firebase config are correct.');
            }
          }
        } catch (err: any) {
          console.warn('Error while retrieving FCM token', err);
          if (err && err.name === 'AbortError') {
            this.deviceTokenMessage.set('Failed to subscribe to PushManager: no active Service Worker. Confirm the service worker is registered at /firebase-messaging-sw.js and is not behind a redirect.');
          } else {
            this.deviceTokenMessage.set('Error while retrieving FCM token: ' + (err && err.message ? err.message : String(err)));
          }
        }
      } else {
        console.warn('Notification permission not granted; skipping FCM token retrieval.');
        this.deviceTokenMessage.set('Notification permission not granted; push token not requested.');
      }
    } catch (err) {
      console.warn('An error occurred while attempting to retrieve the FCM token.', err);
    }


    this.authService.login(this.form.getRawValue()).subscribe(
      () => {

        if (currentToken) {
          interface DeviceTokenPayload {
            deviceToken: string;
          }

          interface DeviceTokenResponse {
            success: boolean;
            message?: string;
          }

          this.studentService.setDeviceToken({ deviceToken: currentToken } as DeviceTokenPayload).subscribe(
            (response: any) => {
              const res = response as DeviceTokenResponse;
              if (res?.success) {
                this.deviceTokenMessage.set('Device token registered successfully. You will receive notifications.');
                console.log('Device token registered');
              } else {
                this.deviceTokenMessage.set('Device token registration failed: ' + (res?.message ?? response));
                console.warn('Device token registration failed', res?.message ?? response);
              }
            },
            (err: unknown) => {
              this.deviceTokenMessage.set('Failed to register device token: ' + (err && (err as any).message ? (err as any).message : 'Unknown error'));
              console.warn('Failed to register device token', err);
            }
          );
        }

        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

        if (returnUrl) {
          this.router.navigateByUrl(returnUrl);
        } else {
          const userRole = this.authService.getUserRole();

          if (userRole === 'Student') {
            this.router.navigate(['/classes']);
          } else {
            this.router.navigate(['/students']);
          }
        }
      },
      (error) => {
        this.isSubmitting.set(false);
        const backendMessage = error?.error?.message || error?.message;
        this.errorMessage.set(backendMessage ?? 'Unable to sign in. Please try again.');
      }
    );
  }
}
