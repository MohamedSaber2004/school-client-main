export interface Course {
    id: string;
    name: string;
    description?: string;
}

export interface CoursePayload {
    id?: string;  // Include ID for update operations
    name: string;
    description?: string;
}

export interface CourseQueryParams {
    searchTerm?: string;
    sortingOption?: number;
    pageIndex?: number;
    pageSize?: number;
}

export interface CourseFilters {
    search?: string;
    sortingOption?: number | string;
}
