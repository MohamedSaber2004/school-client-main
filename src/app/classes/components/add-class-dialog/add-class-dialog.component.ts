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

import { ClassService } from '../../../core/services/class.service';
import { SchoolClass } from '../../../core/models/school-class.model';

@Component({
  selector: 'app-add-class-dialog',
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
    <h2 mat-dialog-title>{{ isEditMode ? 'Edit Class' : 'Add New Class' }}</h2>
    
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Class Name</mat-label>
          <input matInput formControlName="name" placeholder="Enter class name" />
          <mat-error *ngIf="form.get('name')?.hasError('required')">Class name is required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Teacher Name</mat-label>
          <input matInput formControlName="teacherName" placeholder="Enter teacher name (optional)" />
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="onCancel()" [disabled]="isSubmitting">Cancel</button>
      <button mat-flat-button color="primary" type="button" (click)="onSubmit()" [disabled]="isSubmitting || form.invalid">
        <mat-spinner *ngIf="isSubmitting" diameter="20"></mat-spinner>
        <span *ngIf="!isSubmitting">{{ isEditMode ? 'Update' : 'Add Class' }}</span>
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
export class AddClassDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<AddClassDialogComponent>);
  private readonly classService = inject(ClassService);
  private readonly snackBar = inject(MatSnackBar);

  isSubmitting = false;
  isEditMode = false;
  classId?: string;

  form = this.fb.group({
    name: ['', Validators.required],
    teacherName: ['']
  });

  constructor(@Optional() @Inject(MAT_DIALOG_DATA) public data?: SchoolClass) {
    if (data) {
      this.isEditMode = true;
      this.classId = data.id;
      this.form.patchValue({
        name: data.name,
        teacherName: data.teacherName || ''
      });
    }
  }

  onSubmit(): void {
    if (this.form.invalid || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    const formValue = this.form.getRawValue();
    const className = formValue.name!.trim().toLowerCase();

    // Check for duplicate class name - fetch ALL classes (no pagination limit)
    this.classService.getClasses({ page: 1, pageSize: 999999 }).subscribe({
      next: (result) => {
        // Check if class name already exists (case-insensitive) across ALL classes
        // Exclude current class when editing
        const duplicate = result.items.find(
          c => c.name.toLowerCase() === className &&
            (!this.isEditMode || c.id !== this.classId)
        );

        if (duplicate) {
          this.snackBar.open(
            `A class named "${formValue.name}" already exists!`,
            'Close',
            { duration: 5000 }
          );
          this.isSubmitting = false;
          return;
        }

        // No duplicate found, create or update class
        if (this.isEditMode) {
          this.updateClass(formValue.name!, formValue.teacherName || undefined);
        } else {
          this.createClass(formValue.name!, formValue.teacherName || undefined);
        }
      },
      error: (error) => {
        console.error('Failed to check for duplicates:', error);
        this.snackBar.open('Error checking for duplicates', 'Close', { duration: 3000 });
        this.isSubmitting = false;
      }
    });
  }

  private createClass(name: string, teacherName?: string): void {
    this.classService.createClass({ name, teacherName }).subscribe({
      next: (classData) => {
        this.dialogRef.close(classData);
      },
      error: (error) => {
        console.error('Failed to create class:', error);
        this.snackBar.open('Failed to create class', 'Close', { duration: 3000 });
        this.isSubmitting = false;
      }
    });
  }

  private updateClass(name: string, teacherName?: string): void {
    if (!this.classId) return;

    console.log('🔄 Updating class...');
    console.log('  Class ID:', this.classId, 'Type:', typeof this.classId);
    const payload = { id: this.classId, name, teacherName };
    console.log('  Payload:', payload);

    this.classService.updateClass(this.classId, payload).subscribe({
      next: (classData) => {
        console.log('✅ Class updated successfully:', classData);
        this.dialogRef.close(classData);
      },
      error: (error) => {
        console.error('❌ Failed to update class:', error);
        console.error('  Status:', error.status);
        console.error('  Status Text:', error.statusText);
        console.error('  Error:', error.error);
        console.error('  Message:', error.message);

        let errorMessage = 'Failed to update class';
        if (error.status === 400) {
          errorMessage = 'Invalid data. Please check your input.';
        } else if (error.status === 404) {
          errorMessage = 'Class not found';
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
