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
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { debounceTime, distinctUntilChanged, Subscription } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ClassService } from '../../../core/services/class.service';
import { AuthService } from '../../../core/services/auth.service';
import { SchoolClass, SchoolClassQueryParams } from '../../../core/models/school-class.model';
import { AddClassDialogComponent } from '../../components/add-class-dialog/add-class-dialog.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-class-list',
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
    MatTooltipModule,
    MatMenuModule
  ],
  templateUrl: './class-list.component.html',
  styleUrl: './class-list.component.scss'
})
export class ClassListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly classService = inject(ClassService);
  private readonly authService = inject(AuthService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  private classesSubscription?: Subscription;

  readonly displayedColumns = ['name', 'teacher', 'actions'];
  readonly pageSizeOptions = [5, 10, 25, 50];

  readonly classes = signal<SchoolClass[]>([]);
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
    this.loadClasses();

    this.filtersForm.valueChanges
      .pipe(
        debounceTime(400),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((values) => {
        console.log('Class filters changed:', values);
        this.pageIndex.set(0);
        this.loadClasses();
      });

    this.destroyRef.onDestroy(() => {
      this.classesSubscription?.unsubscribe();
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

  trackClassBy(_index: number, item: SchoolClass): string {
    return item.id;
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadClasses();
  }

  onRefresh(): void {
    this.loadClasses();
  }

  onClearFilters(): void {
    this.filtersForm.reset(
      { searchTerm: '', sortingOption: '' },
      { emitEvent: true }
    );
  }

  onCreateClass(): void {
    const dialogRef = this.dialog.open(AddClassDialogComponent, {
      width: '500px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.snackBar.open('Class added successfully', 'Close', { duration: 3000 });
        this.loadClasses();
      }
    });
  }

  onEditClass(schoolClass: SchoolClass): void {
    const dialogRef = this.dialog.open(AddClassDialogComponent, {
      width: '500px',
      data: schoolClass
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.snackBar.open('Class updated successfully', 'Close', { duration: 3000 });
        this.loadClasses();
      }
    });
  }

  onViewClass(schoolClass: SchoolClass): void {
    this.router.navigate(['/classes', schoolClass.id]);
  }

  onDeleteClass(schoolClass: SchoolClass): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Delete Class',
        message: `Are you sure you want to delete "${schoolClass.name}"?`
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.classService.deleteClass(schoolClass.id).subscribe({
          next: () => {
            this.snackBar.open('Class deleted successfully', 'Close', { duration: 3000 });
            this.loadClasses();
          },
          error: (error) => {
            console.error('Failed to delete class:', error);
            this.snackBar.open('Failed to delete class', 'Close', { duration: 3000 });
          }
        });
      }
    });
  }

  private loadClasses(): void {
    const filters = this.filtersForm.getRawValue();
    const searchTerm = filters.searchTerm?.trim();
    const sortingOption = this.parseNumberOrUndefined(filters.sortingOption ?? '');

    console.log('loadClasses called with form values:', filters);
    console.log('Processed values:', { searchTerm, sortingOption, page: this.pageIndex() + 1, pageSize: this.pageSize() });

    this.classesSubscription?.unsubscribe();
    this.isLoading.set(true);
    this.hasError.set(false);

    const queryParams = {
      page: this.pageIndex() + 1,
      pageSize: this.pageSize(),
      search: searchTerm || undefined,
      sortingOption: sortingOption
    };

    console.log('Sending to API:', queryParams);

    this.classesSubscription = this.classService
      .getClasses(queryParams)
      .subscribe({
        next: (result) => {
          console.log('Classes loaded:', result);
          this.classes.set(result.items);
          this.totalItems.set(result.total);
          this.pageIndex.set((result.page ?? 1) - 1);
          this.pageSize.set(result.pageSize ?? this.pageSize());
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Failed to load classes', error);
          this.hasError.set(true);
          this.isLoading.set(false);
          this.snackBar.open('Failed to load classes', 'Close', { duration: 3000 });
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
