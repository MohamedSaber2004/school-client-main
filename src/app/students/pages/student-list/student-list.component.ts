import { Component, OnInit, signal, inject, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { StudentService } from '../../../core/services/student.service';
import { ClassService } from '../../../core/services/class.service';
import { AuthService } from '../../../core/services/auth.service';
import { Student } from '../../../core/models/student.model';
import { SchoolClass } from '../../../core/models/school-class.model';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { AddStudentDialogComponent } from '../../components/add-student-dialog/add-student-dialog.component';

@Component({
  selector: 'app-student-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatDialogModule,
    MatTooltipModule,
    MatMenuModule
  ],
  templateUrl: './student-list.component.html',
  styleUrls: ['./student-list.component.scss']
})
export class StudentListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly studentService = inject(StudentService);
  private readonly classService = inject(ClassService);
  private readonly authService = inject(AuthService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly students = signal<Student[]>([]);
  readonly classes = signal<SchoolClass[]>([]);
  readonly isLoading = signal(false);
  readonly hasError = signal(false);
  readonly totalItems = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);
  readonly pageSizeOptions = [5, 10, 25, 50];

  readonly displayedColumns = ['name', 'email', 'className', 'actions'];

  readonly filtersForm = this.fb.nonNullable.group({
    searchTerm: [''],
    classId: [''],
    sortingOption: ['']
  });

  ngOnInit(): void {
    this.loadClasses();
    this.loadStudents();
    this.setupFilters();
  }

  private setupFilters(): void {
    this.filtersForm.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.pageIndex.set(0);
        this.loadStudents();
      });
  }

  private loadClasses(): void {
    this.classService.getClasses({}).subscribe({
      next: (result) => {
        this.classes.set(result.items);
      },
      error: (error) => {
        console.error('Failed to load classes:', error);
      }
    });
  }

  public loadStudents(): void {
    console.group('=== LOADING STUDENTS ===');
    console.log('📊 Page Index:', this.pageIndex());
    console.log('📊 Page Size:', this.pageSize());

    this.isLoading.set(true);
    this.hasError.set(false);

    const userRole = this.authService.getUserRole();
    console.log('👤 User Role:', userRole);

    // If user is a Student, load only their own data
    if (userRole === 'Student') {
      console.log('🎓 Student user detected - Getting user profile first');
      console.log('🌐 Step 1: Get current user - https://localhost:7208/api/Auth/currentuser');

      // Step 1: Get current user to retrieve studentId
      this.authService.getCurrentUser().subscribe({
        next: (userProfile) => {
          console.log('✅ User profile loaded:', userProfile);

          // Extract studentId from user profile
          const studentId = userProfile.studentId || userProfile.StudentId || userProfile.id;

          console.log('🔍 Student ID from profile:', studentId);

          if (!studentId) {
            console.error('❌ Student ID not found in user profile');
            console.groupEnd();
            this.hasError.set(true);
            this.isLoading.set(false);
            this.snackBar.open('Student ID not found in profile', 'Close', { duration: 5000 });
            return;
          }

          // Step 2: Load student data using the studentId
          console.log('🌐 Step 2: Get student data - https://localhost:7208/api/Students/' + studentId);

          this.studentService.getStudent(Number(studentId)).subscribe({
            next: (student) => {
              console.log('✅ SUCCESS - Student data loaded:', student);
              console.groupEnd();

              // Display only the current student
              this.students.set([student]);
              this.totalItems.set(1);
              this.isLoading.set(false);
            },
            error: (error) => {
              console.error('❌ ERROR - Failed to load student data');
              console.error('❌ Error:', error);
              console.error('❌ Status:', error.status);
              console.groupEnd();

              this.hasError.set(true);
              this.isLoading.set(false);

              let message = 'Failed to load student data';
              if (error.status === 0) {
                message = '⚠️ Cannot connect to server. Is backend running?';
              } else if (error.status === 401) {
                message = '🔒 Unauthorized - Please login again';
              } else if (error.status === 404) {
                message = '❌ Student record not found';
              }

              this.snackBar.open(message, 'Close', { duration: 5000 });
            }
          });
        },
        error: (error) => {
          console.error('❌ ERROR - Failed to load user profile');
          console.error('❌ Error:', error);
          console.error('❌ Status:', error.status);
          console.groupEnd();

          this.hasError.set(true);
          this.isLoading.set(false);

          let message = 'Failed to load user profile';
          if (error.status === 0) {
            message = '⚠️ Cannot connect to server. Is backend running?';
          } else if (error.status === 401) {
            message = '🔒 Unauthorized - Please login again';
          } else if (error.status === 404) {
            message = '❌ User profile not found';
          }

          this.snackBar.open(message, 'Close', { duration: 5000 });
        }
      });

      return;
    }

    // Admin/Teacher - Load all students with filters
    console.log('👨‍💼 Admin/Teacher user - Loading all students');
    const filters = this.filtersForm.getRawValue();
    console.log('🔍 Filters:', filters);

    const classId = filters.classId ? parseInt(filters.classId, 10) : undefined;
    const sortingOption = filters.sortingOption ? parseInt(filters.sortingOption, 10) : undefined;

    const queryParams = {
      searchTerm: filters.searchTerm || undefined,
      classId: classId,
      sortingOption: sortingOption,
      pageIndex: this.pageIndex() + 1,
      pageSize: this.pageSize()
    };

    console.log('📤 Query Params:', queryParams);
    console.log('🌐 API URL: https://localhost:7208/api/Students');

    this.studentService.getStudents(queryParams).subscribe({
      next: (result) => {
        console.log('✅ SUCCESS - Students loaded:', result);
        console.log('✅ Items:', result.items);
        console.log('✅ Items length:', result.items?.length || 0);
        console.log('✅ Total:', result.total);
        console.groupEnd();

        this.students.set(result.items);
        this.totalItems.set(result.total);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('❌ ERROR - Failed to load students');
        console.error('❌ Error object:', error);
        console.error('❌ Status:', error.status);
        console.error('❌ Status Text:', error.statusText);
        console.error('❌ URL:', error.url);
        console.error('❌ Message:', error.message);
        console.groupEnd();

        this.hasError.set(true);
        this.isLoading.set(false);

        let message = 'Failed to load students';
        if (error.status === 0) {
          message = '⚠️ Cannot connect to server. Is backend running at https://localhost:7208?';
        } else if (error.status === 401) {
          message = '🔒 Unauthorized - Please login again';
        } else if (error.status === 403) {
          message = '🚫 Access denied - You do not have permission to view students';
        } else if (error.status === 404) {
          message = '❌ Endpoint not found - Check backend StudentsController';
        }

        this.snackBar.open(message, 'Close', { duration: 5000 });
      }
    });
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadStudents();
  }

  onRefresh(): void {
    this.loadStudents();
  }

  onClearFilters(): void {
    this.filtersForm.reset({
      searchTerm: '',
      classId: '',
      sortingOption: ''
    });
    this.pageIndex.set(0);
  }

  onCreateStudent(): void {
    const dialogRef = this.dialog.open(AddStudentDialogComponent, {
      width: '500px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.snackBar.open('Student added successfully', 'Close', { duration: 3000 });
        this.loadStudents();
      }
    });
  }

  onEditStudent(student: Student): void {
    const dialogRef = this.dialog.open(AddStudentDialogComponent, {
      width: '500px',
      data: student
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.snackBar.open('Student updated successfully', 'Close', { duration: 3000 });
        this.loadStudents();
      }
    });
  }

  onViewStudent(student: Student): void {
    this.router.navigate(['/students', student.id]);
  }

  onDeleteStudent(student: Student): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Delete Student',
        message: `Are you sure you want to delete "${student.name}"?`
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.studentService.deleteStudent(student.id).subscribe({
          next: () => {
            this.snackBar.open('Student deleted successfully', 'Close', { duration: 3000 });
            this.loadStudents();
          },
          error: (error) => {
            console.error('Failed to delete student:', error);
            this.snackBar.open('Failed to delete student', 'Close', { duration: 3000 });
          }
        });
      }
    });
  }

  isAdmin(): boolean {
    return this.authService.getUserRole() === 'Admin';
  }

  isStudent(): boolean {
    return this.authService.getUserRole() === 'Student';
  }

  isAdminOrTeacher(): boolean {
    const role = this.authService.getUserRole();
    return role === 'Admin' || role === 'Teacher';
  }

  trackClassBy(index: number, item: SchoolClass): string | number {
    return item.id;
  }

  trackStudentBy(index: number, item: Student): number {
    return item.id;
  }
}
