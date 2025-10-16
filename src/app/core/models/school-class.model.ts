export interface SchoolClass {
    id: string;
    name: string;
    teacherName?: string;
}

export interface SchoolClassPayload {
    id?: string;  // Include ID for update operations
    name: string;
    teacherName?: string;
}

export interface SchoolClassQueryParams {
    searchTerm?: string;
    sortingOption?: number;
    pageIndex?: number;
    pageSize?: number;
}

export interface SchoolClassFilters {
    search?: string;
    sortingOption?: number | string;
}
