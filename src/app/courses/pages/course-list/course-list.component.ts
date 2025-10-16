import { Component, signal, DestroyRef, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { debounceTime, distinctUntilChanged, Subscription } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { CourseService } from '../../../core/services/course.service';
import { AuthService } from '../../../core/services/auth.service';
import { Course, CourseQueryParams } from '../../../core/models/course.model';
import { AddCourseDialogComponent } from '../../components/add-course-dialog/add-course-dialog.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-course-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSnackBarModule,
    MatDialogModule,
    MatTableModule,
    MatChipsModule,
    MatTooltipModule,
    MatMenuModule
  ],
  templateUrl: './course-list.component.html',
  styleUrl: './course-list.component.scss'
})
export class CourseListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly courseService = inject(CourseService);
  private readonly authService = inject(AuthService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  private coursesSubscription?: Subscription;

  readonly displayedColumns = ['title', 'description', 'actions'];
  readonly pageSizeOptions = [5, 10, 25, 50];

  readonly courses = signal<Course[]>([]);
  readonly totalItems = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);
  readonly isLoading = signal(false);
  readonly hasError = signal(false);

  readonly filtersForm = this.fb.nonNullable.group({
    searchTerm: '',
    sortingOption: ''
  });

  constructor() {
    this.loadCourses();

    this.filtersForm.valueChanges
      .pipe(
        debounceTime(400),
        distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.pageIndex.set(0);
        this.loadCourses();
      });

    this.destroyRef.onDestroy(() => {
      this.coursesSubscription?.unsubscribe();
    });
  }

  get isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  get isAdminOrTeacher(): boolean {
    return this.authService.isAdmin() || this.authService.isTeacher();
  }

  ngOnInit(): void {
    // Initial load is handled in constructor
  }

  trackCourseBy(_index: number, item: Course): string {
    return item.id;
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadCourses();
  }

  onRefresh(): void {
    this.loadCourses();
  }

  onClearFilters(): void {
    this.filtersForm.reset(
      { searchTerm: '', sortingOption: '' },
      { emitEvent: true }
    );
  }

  onCreateCourse(): void {
    const dialogRef = this.dialog.open(AddCourseDialogComponent, {
      width: '500px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.snackBar.open('Course added successfully', 'Close', { duration: 3000 });
        this.loadCourses();
      }
    });
  }

  onEditCourse(course: Course): void {
    const dialogRef = this.dialog.open(AddCourseDialogComponent, {
      width: '500px',
      data: course
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.snackBar.open('Course updated successfully', 'Close', { duration: 3000 });
        this.loadCourses();
      }
    });
  }

  onViewCourse(course: Course): void {
    this.router.navigate(['/courses', course.id]);
  }

  onDeleteCourse(course: Course): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Delete Course',
        message: `Are you sure you want to delete "${course.name}"?`
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.courseService.deleteCourse(course.id).subscribe({
          next: () => {
            this.snackBar.open('Course deleted successfully', 'Close', { duration: 3000 });
            this.loadCourses();
          },
          error: (error) => {
            console.error('Failed to delete course:', error);
            this.snackBar.open('Failed to delete course', 'Close', { duration: 3000 });
          }
        });
      }
    });
  }

  private loadCourses(): void {
    const filters = this.filtersForm.getRawValue();
    const searchTerm = (filters.searchTerm ?? '').trim() || undefined;
    const sortingOption = this.parseNumberOrUndefined(filters.sortingOption ?? '');

    console.group('=== LOADING COURSES ===');
    console.log('📊 Page Index:', this.pageIndex());
    console.log('📊 Page Size:', this.pageSize());
    console.log('🔍 Search Term:', searchTerm);
    console.log('🔢 Sorting Option:', sortingOption);

    this.coursesSubscription?.unsubscribe();
    this.isLoading.set(true);
    this.hasError.set(false);

    const queryParams = {
      page: this.pageIndex() + 1,
      pageSize: this.pageSize(),
      search: searchTerm,
      sortingOption: sortingOption
    };

    console.log('📤 Query Params being sent:', queryParams);

    this.coursesSubscription = this.courseService
      .getCourses(queryParams)
      .subscribe({
        next: (result) => {
          console.log('✅ SUCCESS - Courses loaded:', result);
          console.log('✅ Items count:', result.items?.length || 0);
          console.log('✅ Total:', result.total);
          console.log('✅ Page:', result.page);
          console.log('✅ PageSize:', result.pageSize);
          console.groupEnd();

          this.courses.set(result.items);
          this.totalItems.set(result.total);
          this.pageIndex.set((result.page ?? 1) - 1);
          this.pageSize.set(result.pageSize ?? this.pageSize());
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('❌ ERROR - Failed to load courses');
          console.error('❌ Error object:', error);
          console.error('❌ Status:', error.status);
          console.groupEnd();

          this.hasError.set(true);
          this.isLoading.set(false);
          this.snackBar.open('Failed to load courses', 'Close', { duration: 3000 });
        }
      });
  }

  private parseNumberOrUndefined(value: string | number | null | undefined): number | undefined {
    if (value === null || value === undefined || value === '') {
      return undefined;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
}
