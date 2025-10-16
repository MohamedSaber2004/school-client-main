import { Component, inject, Inject, Optional } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { StudentService } from '../../../core/services/student.service';
import { ClassService } from '../../../core/services/class.service';
import { SchoolClass } from '../../../core/models/school-class.model';
import { Student } from '../../../core/models/student.model';

@Component({
  selector: 'app-add-student-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  template: `
    <h2 mat-dialog-title>{{ isEditMode ? 'Edit Student' : 'Add New Student' }}</h2>
    
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Name</mat-label>
          <input matInput formControlName="name" placeholder="Enter student name" />
          <mat-error *ngIf="form.get('name')?.hasError('required')">Name is required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Email</mat-label>
          <input matInput type="email" formControlName="email" placeholder="Enter email address" />
          <mat-error *ngIf="form.get('email')?.hasError('required')">Email is required</mat-error>
          <mat-error *ngIf="form.get('email')?.hasError('email')">Invalid email format</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Class</mat-label>
          <mat-select formControlName="classId" placeholder="Select class">
            <mat-option [value]="null">None</mat-option>
            <mat-option *ngFor="let schoolClass of classes" [value]="schoolClass.id">
              {{ schoolClass.name }}
            </mat-option>
          </mat-select>
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="onCancel()" [disabled]="isSubmitting">Cancel</button>
      <button mat-flat-button color="primary" type="button" (click)="onSubmit()" [disabled]="isSubmitting || form.invalid">
        <mat-spinner *ngIf="isSubmitting" diameter="20"></mat-spinner>
        <span *ngIf="!isSubmitting">{{ isEditMode ? 'Update' : 'Add Student' }}</span>
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-form {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      min-width: 400px;
      padding: 1rem 0;
    }

    mat-form-field {
      width: 100%;
    }

    mat-spinner {
      display: inline-block;
      margin-right: 8px;
    }
  `]
})
export class AddStudentDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<AddStudentDialogComponent>);
  private readonly studentService = inject(StudentService);
  private readonly classService = inject(ClassService);
  private readonly snackBar = inject(MatSnackBar);

  isSubmitting = false;
  classes: SchoolClass[] = [];
  isEditMode = false;
  studentId?: number;

  form = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    classId: [null as number | null]
  });

  constructor(@Optional() @Inject(MAT_DIALOG_DATA) public data?: Student) {
    if (data) {
      this.isEditMode = true;
      this.studentId = Number(data.id);
      this.form.patchValue({
        name: data.name,
        email: data.email,
        classId: data.classId || null
      });
    }
    this.loadClasses();
  }

  private loadClasses(): void {
    this.classService.getClasses({}).subscribe({
      next: (result) => {
        this.classes = result.items;
      },
      error: (error) => {
        console.error('Failed to load classes:', error);
      }
    });
  }

  onSubmit(): void {
    if (this.form.invalid || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    const formValue = this.form.getRawValue();
    const studentEmail = formValue.email!.trim().toLowerCase();

    // Check for duplicate email - fetch ALL students (no pagination limit)
    this.studentService.getStudents({ pageIndex: 1, pageSize: 999999 }).subscribe({
      next: (result) => {
        // Check if email already exists (case-insensitive) across ALL students
        // Exclude current student when editing
        const duplicate = result.items.find(
          s => s.email.toLowerCase() === studentEmail &&
            (!this.isEditMode || Number(s.id) !== this.studentId)
        );

        if (duplicate) {
          this.snackBar.open(
            `A student with email "${formValue.email}" already exists!`,
            'Close',
            { duration: 5000 }
          );
          this.isSubmitting = false;
          return;
        }

        // No duplicate found, create or update student
        if (this.isEditMode) {
          this.updateStudent(formValue.name!, formValue.email!, formValue.classId);
        } else {
          this.createStudent(formValue.name!, formValue.email!, formValue.classId);
        }
      },
      error: (error) => {
        console.error('Failed to check for duplicates:', error);
        this.snackBar.open('Error checking for duplicates', 'Close', { duration: 3000 });
        this.isSubmitting = false;
      }
    });
  }

  private createStudent(name: string, email: string, classId: number | null): void {
    this.studentService.createStudent({ name, email, classId }).subscribe({
      next: (student) => {
        this.dialogRef.close(student);
      },
      error: (error) => {
        console.error('Failed to create student:', error);
        this.snackBar.open('Failed to create student', 'Close', { duration: 3000 });
        this.isSubmitting = false;
      }
    });
  }

  private updateStudent(name: string, email: string, classId: number | null): void {
    if (!this.studentId) return;

    console.log('🔄 Updating student...');
    console.log('  Student ID:', this.studentId, 'Type:', typeof this.studentId);
    const payload = { id: this.studentId, name, email, classId };
    console.log('  Payload:', payload);

    this.studentService.updateStudent(this.studentId, payload).subscribe({
      next: (student) => {
        console.log('✅ Student updated successfully:', student);
        this.dialogRef.close(student);
      },
      error: (error) => {
        console.error('❌ Failed to update student:', error);
        console.error('  Status:', error.status);
        console.error('  Status Text:', error.statusText);
        console.error('  Error:', error.error);
        console.error('  Message:', error.message);

        let errorMessage = 'Failed to update student';
        if (error.status === 400) {
          errorMessage = 'Invalid data. Please check your input.';
        } else if (error.status === 404) {
          errorMessage = 'Student not found';
        } else if (error.status === 0) {
          errorMessage = 'Cannot connect to server';
        }

        this.snackBar.open(errorMessage, 'Close', { duration: 5000 });
        this.isSubmitting = false;
      }
    });
  } onCancel(): void {
    this.dialogRef.close();
  }
}
