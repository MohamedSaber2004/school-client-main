import { Component, inject, Inject, Optional } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { CourseService } from '../../../core/services/course.service';
import { Course } from '../../../core/models/course.model';

@Component({
  selector: 'app-add-course-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  template: `
    <h2 mat-dialog-title>{{ isEditMode ? 'Edit Course' : 'Add New Course' }}</h2>
    
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Course Name</mat-label>
          <input matInput formControlName="name" placeholder="Enter course name" />
          <mat-error *ngIf="form.get('name')?.hasError('required')">Course name is required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Description</mat-label>
          <textarea matInput formControlName="description" placeholder="Enter course description" rows="4"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="onCancel()" [disabled]="isSubmitting">Cancel</button>
      <button mat-flat-button color="primary" type="button" (click)="onSubmit()" [disabled]="isSubmitting || form.invalid">
        <mat-spinner *ngIf="isSubmitting" diameter="20"></mat-spinner>
        <span *ngIf="!isSubmitting">{{ isEditMode ? 'Update' : 'Add Course' }}</span>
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

    textarea {
      resize: vertical;
    }

    mat-spinner {
      display: inline-block;
      margin-right: 8px;
    }
  `]
})
export class AddCourseDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<AddCourseDialogComponent>);
  private readonly courseService = inject(CourseService);
  private readonly snackBar = inject(MatSnackBar);

  isSubmitting = false;
  isEditMode = false;
  courseId?: string;

  form = this.fb.group({
    name: ['', Validators.required],
    description: ['']
  });

  constructor(@Optional() @Inject(MAT_DIALOG_DATA) public data?: Course) {
    if (data) {
      this.isEditMode = true;
      this.courseId = data.id;
      this.form.patchValue({
        name: data.name,
        description: data.description || ''
      });
    }
  }

  onSubmit(): void {
    if (this.form.invalid || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    const formValue = this.form.getRawValue();
    const courseName = formValue.name!.trim().toLowerCase();

    // Check for duplicate course name - fetch ALL courses (no pagination limit)
    this.courseService.getCourses({ page: 1, pageSize: 999999 }).subscribe({
      next: (result) => {
        // Check if course name already exists (case-insensitive) across ALL courses
        // Exclude current course when editing
        const duplicate = result.items.find(
          c => c.name.toLowerCase() === courseName &&
            (!this.isEditMode || c.id !== this.courseId)
        );

        if (duplicate) {
          this.snackBar.open(
            `A course named "${formValue.name}" already exists!`,
            'Close',
            { duration: 5000 }
          );
          this.isSubmitting = false;
          return;
        }

        // No duplicate found, create or update course
        if (this.isEditMode) {
          this.updateCourse(formValue.name!, formValue.description || undefined);
        } else {
          this.createCourse(formValue.name!, formValue.description || undefined);
        }
      },
      error: (error) => {
        console.error('Failed to check for duplicates:', error);
        this.snackBar.open('Error checking for duplicates', 'Close', { duration: 3000 });
        this.isSubmitting = false;
      }
    });
  }

  private createCourse(name: string, description?: string): void {
    this.courseService.createCourse({ name, description }).subscribe({
      next: (course) => {
        this.dialogRef.close(course);
      },
      error: (error) => {
        console.error('Failed to create course:', error);
        this.snackBar.open('Failed to create course', 'Close', { duration: 3000 });
        this.isSubmitting = false;
      }
    });
  }

  private updateCourse(name: string, description?: string): void {
    if (!this.courseId) return;

    console.log('🔄 Updating course...');
    console.log('  Course ID:', this.courseId, 'Type:', typeof this.courseId);
    const payload = { id: this.courseId, name, description };
    console.log('  Payload:', payload);

    this.courseService.updateCourse(this.courseId, payload).subscribe({
      next: (course) => {
        console.log('✅ Course updated successfully:', course);
        this.dialogRef.close(course);
      },
      error: (error) => {
        console.error('❌ Failed to update course:', error);
        console.error('  Status:', error.status);
        console.error('  Status Text:', error.statusText);
        console.error('  Error:', error.error);
        console.error('  Message:', error.message);

        let errorMessage = 'Failed to update course';
        if (error.status === 400) {
          errorMessage = 'Invalid data. Please check your input.';
        } else if (error.status === 404) {
          errorMessage = 'Course not found';
        } else if (error.status === 0) {
          errorMessage = 'Cannot connect to server';
        }

        this.snackBar.open(errorMessage, 'Close', { duration: 5000 });
        this.isSubmitting = false;
      }
    });
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}
