export interface Student {
    id: number;
    userId?: string;
    name: string;
    email: string;
    classId?: number | null;
    className?: string | null;
}

export interface StudentQueryParams {
    searchTerm?: string;
    classId?: number;
    sortingOption?: number;
    pageIndex?: number;
    pageSize?: number;
}

export interface StudentFilters {
    search?: string;
    classId?: string;
    sortingOption?: number | string;
}

export interface StudentPayload {
    id?: number;  // Include ID for update operations
    name: string;
    email: string;
    classId?: number | null;
}
