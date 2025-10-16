import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { PaginatedResult, PaginationQuery } from '../models/pagination.model';
import { SchoolClass, SchoolClassFilters, SchoolClassPayload } from '../models/school-class.model';

type ClassListResponse = {
    data?: SchoolClass[];
    items?: SchoolClass[];
    results?: SchoolClass[];
    total?: number;
    count?: number;
    totalCount?: number;  // Backend uses this
    itemsCount?: number;  // Backend uses this
    pageIndex?: number;   // Backend uses this
    pageSize?: number;    // Backend uses this
    meta?: {
        totalItems?: number;
        total?: number;
        itemCount?: number;
        currentPage?: number;
        perPage?: number;
    };
};

type ClassResponse = {
    data?: SchoolClass;
    item?: SchoolClass;
} & SchoolClass;

@Injectable({ providedIn: 'root' })
export class ClassService {
    private readonly baseUrl = `${environment.apiUrl}/Classes`;

    constructor(private readonly http: HttpClient) { }

    getClasses(
        query: PaginationQuery & SchoolClassFilters = {}
    ): Observable<PaginatedResult<SchoolClass>> {
        const params = this.buildParams(query);

        return this.http
            .get<ClassListResponse>(this.baseUrl, { params })
            .pipe(map((response) => mapPaginatedClasses(response, query)));
    }

    getClass(id: string): Observable<SchoolClass> {
        return this.http
            .get<ClassResponse>(`${this.baseUrl}/${id}`)
            .pipe(map((res) => res.data ?? res.item ?? (res as SchoolClass)));
    }

    createClass(payload: SchoolClassPayload): Observable<SchoolClass> {
        return this.http
            .post<ClassResponse>(`${this.baseUrl}/add`, payload)
            .pipe(map((res) => res.data ?? res.item ?? (res as SchoolClass)));
    }

    updateClass(id: string, payload: SchoolClassPayload): Observable<SchoolClass> {
        console.log('ClassService.updateClass called');
        console.log('  ID:', id, 'Type:', typeof id);
        console.log('  Payload:', payload);
        console.log('  URL:', `${this.baseUrl}/${id}`);

        return this.http
            .put<ClassResponse>(`${this.baseUrl}/${id}`, payload)
            .pipe(map((res) => {
                console.log('ClassService.updateClass response:', res);
                return res.data ?? res.item ?? (res as SchoolClass);
            }));
    }

    deleteClass(id: string): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}/${id}`);
    }

    private buildParams(query: PaginationQuery & SchoolClassFilters): HttpParams {
        let params = new HttpParams();

        console.log('ClassService.buildParams received:', query);

        if (query.page !== undefined) {
            params = params.set('PageIndex', query.page.toString());
        }

        if (query.pageSize !== undefined) {
            params = params.set('PageSize', query.pageSize.toString());
        }

        if (query.sortingOption !== undefined) {
            params = params.set('SortingOption', query.sortingOption.toString());
        }

        if (query.search) {
            params = params.set('SearchTerm', query.search);
            console.log('Adding SearchTerm parameter:', query.search);
        } else {
            console.log('NO search parameter - query.search is:', query.search);
        }

        console.log('Final HTTP params:', params.toString());
        return params;
    }
}

const mapPaginatedClasses = (
    response: ClassListResponse,
    query: PaginationQuery
): PaginatedResult<SchoolClass> => {
    const items = response.items ?? response.data ?? response.results ?? [];
    const meta = response.meta ?? {};
    const total =
        response.totalCount ??  // Backend uses totalCount - check this FIRST!
        response.total ??
        response.count ??
        meta.totalItems ??
        meta.total ??
        meta.itemCount ??
        items.length;

    return {
        items,
        total,
        page: response.pageIndex ?? query.page ?? meta.currentPage ?? 1,
        pageSize: response.pageSize ?? query.pageSize ?? meta.perPage ?? items.length
    };
};
