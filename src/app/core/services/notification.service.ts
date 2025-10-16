import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { of, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly baseUrl = `${environment.apiUrl}/Notifications`;
  constructor(private _httpClient: HttpClient) { }

  getNotifications() {
    return this._httpClient.get(`${this.baseUrl}/my-notifications`);
  }

  markNotificationAsRead(notificationId: string) {
    return this._httpClient.put(`${this.baseUrl}/${notificationId}/mark-read`, {});
  }
}
