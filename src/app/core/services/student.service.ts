import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { PaginatedResult } from '../models/pagination.model';
import { Student, StudentPayload, StudentQueryParams } from '../models/student.model';

type StudentListResponse = {
    items?: Student[];
    data?: Student[];
    totalCount?: number;
    count?: number;
    total?: number;
    pageIndex?: number;
    pageSize?: number;
};

type StudentResponse = {
    data?: Student;
    item?: Student;
} & Student;

@Injectable({ providedIn: 'root' })
export class StudentService {
    private readonly baseUrl = `${environment.apiUrl}/Students`;

    constructor(private readonly http: HttpClient) { }

    getStudents(
        query: StudentQueryParams = {}
    ): Observable<PaginatedResult<Student>> {
        const params = this.buildParams(query);

        return this.http
            .get<StudentListResponse>(this.baseUrl, { params })
            .pipe(map((response) => mapPaginatedStudents(response, query)));
    }

    getStudent(id: number): Observable<Student> {
        return this.http
            .get<StudentResponse>(`${this.baseUrl}/${id}`)
            .pipe(map((res) => res.data ?? res.item ?? (res as Student)));
    }

    getStudentByUserId(userId: string): Observable<Student> {
        return this.http
            .get<StudentResponse>(`${this.baseUrl}/by-user/${userId}`)
            .pipe(map((res) => res.data ?? res.item ?? (res as Student)));
    }

    createStudent(payload: StudentPayload): Observable<Student> {
        return this.http
            .post<StudentResponse>(`${this.baseUrl}/add`, payload)
            .pipe(map((res) => res.data ?? res.item ?? (res as Student)));
    }

    updateStudent(id: number, payload: StudentPayload): Observable<Student> {
        console.log('StudentService.updateStudent called');
        console.log('  ID:', id, 'Type:', typeof id);
        console.log('  Payload:', payload);
        console.log('  URL:', `${this.baseUrl}/${id}`);

        return this.http
            .put<StudentResponse>(`${this.baseUrl}/${id}`, payload)
            .pipe(map((res) => {
                console.log('StudentService.updateStudent response:', res);
                return res.data ?? res.item ?? (res as Student);
            }));
    }

    deleteStudent(id: number): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}/${id}`);
    }

    private buildParams(query: StudentQueryParams): HttpParams {
        let params = new HttpParams();

        if (query.pageIndex !== undefined) {
            params = params.set('PageIndex', query.pageIndex.toString());
        }

        if (query.pageSize !== undefined) {
            params = params.set('PageSize', query.pageSize.toString());
        }

        if (query.sortingOption !== undefined) {
            params = params.set('SortingOption', query.sortingOption.toString());
        }

        if (query.searchTerm) {
            params = params.set('SearchTerm', query.searchTerm);
        }

        if (query.classId !== undefined && query.classId !== null) {
            params = params.set('ClassId', query.classId.toString());
        }

        return params;
    }

    setDeviceToken( payload: {deviceToken: string} ) {
        return this.http.post(`${this.baseUrl}/token`, payload);
    }
}

const mapPaginatedStudents = (
    response: StudentListResponse,
    query: StudentQueryParams
): PaginatedResult<Student> => {
    const items = response.items ?? response.data ?? [];
    const total = response.totalCount ?? response.count ?? response.total ?? items.length;

    return {
        items,
        total,
        page: query.pageIndex ?? response.pageIndex ?? 1,
        pageSize: query.pageSize ?? response.pageSize ?? items.length
    };
};
