import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface CreateStudentAccountPayload {
    name: string;
    email: string;
    userName: string;
    phoneNumber?: string;
    classId?: number | null;
    password?: string;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
    private readonly base = `${environment.apiUrl}/Admin`;

    constructor(private readonly http: HttpClient) { }

    createStudentAccount(payload: CreateStudentAccountPayload): Observable<any> {
        return this.http.post(`${this.base}/create-student-account`, payload);
    }
}
