import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { PaginatedResult, PaginationQuery } from '../models/pagination.model';
import { Course, CourseFilters, CoursePayload } from '../models/course.model';

type CourseListResponse = {
    data?: Course[];
    items?: Course[];
    results?: Course[];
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

type CourseResponse = {
    data?: Course;
    item?: Course;
} & Course;

@Injectable({ providedIn: 'root' })
export class CourseService {
    private readonly baseUrl = `${environment.apiUrl}/Courses`;

    constructor(private readonly http: HttpClient) { }

    getCourses(
        query: PaginationQuery & CourseFilters = {}
    ): Observable<PaginatedResult<Course>> {
        const params = this.buildParams(query);

        return this.http
            .get<CourseListResponse>(this.baseUrl, { params })
            .pipe(map((response) => mapPaginatedCourses(response, query)));
    }

    getCourse(id: string): Observable<Course> {
        return this.http
            .get<CourseResponse>(`${this.baseUrl}/${id}`)
            .pipe(map((res) => res.data ?? res.item ?? (res as Course)));
    }

    createCourse(payload: CoursePayload): Observable<Course> {
        return this.http
            .post<CourseResponse>(`${this.baseUrl}/add`, payload)
            .pipe(map((res) => res.data ?? res.item ?? (res as Course)));
    }

    updateCourse(id: string, payload: CoursePayload): Observable<Course> {
        console.log('CourseService.updateCourse called');
        console.log('  ID:', id, 'Type:', typeof id);
        console.log('  Payload:', payload);
        console.log('  URL:', `${this.baseUrl}/${id}`);

        return this.http
            .put<CourseResponse>(`${this.baseUrl}/${id}`, payload)
            .pipe(map((res) => {
                console.log('CourseService.updateCourse response:', res);
                return res.data ?? res.item ?? (res as Course);
            }));
    }

    deleteCourse(id: string): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}/${id}`);
    }

    private buildParams(query: PaginationQuery & CourseFilters): HttpParams {
        let params = new HttpParams();

        console.log('CourseService.buildParams received:', query);

        if (query.page !== undefined) {
            params = params.set('PageIndex', query.page.toString());
            console.log('Setting PageIndex:', query.page);
        }

        if (query.pageSize !== undefined) {
            params = params.set('PageSize', query.pageSize.toString());
            console.log('Setting PageSize:', query.pageSize);
        }

        if (query.sortingOption !== undefined) {
            params = params.set('SortingOption', query.sortingOption.toString());
            console.log('Setting SortingOption:', query.sortingOption);
        }

        if (query.search) {
            params = params.set('SearchTerm', query.search);
            console.log('Setting SearchTerm:', query.search);
        }

        console.log('Final HTTP params:', params.toString());
        return params;
    }
}

const mapPaginatedCourses = (
    response: CourseListResponse,
    query: PaginationQuery
): PaginatedResult<Course> => {
    console.log('mapPaginatedCourses - Raw response:', response);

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

    console.log('mapPaginatedCourses - Extracted values:');
    console.log('  Items:', items.length);
    console.log('  Total:', total);
    console.log('  response.totalCount:', response.totalCount);
    console.log('  response.total:', response.total);
    console.log('  response.count:', response.count);
    console.log('  items.length:', items.length);

    const result = {
        items,
        total,
        page: response.pageIndex ?? query.page ?? meta.currentPage ?? 1,
        pageSize: response.pageSize ?? query.pageSize ?? meta.perPage ?? items.length
    };

    console.log('mapPaginatedCourses - Final result:', result);
    return result;
};
