import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { MatTabsModule } from '@angular/material/tabs';

import { StudentService } from '../../../core/services/student.service';
import { AuthService } from '../../../core/services/auth.service';
import { Student } from '../../../core/models/student.model';
import { AddStudentDialogComponent } from '../../components/add-student-dialog/add-student-dialog.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
    selector: 'app-student-detail',
    standalone: true,
    imports: [
        CommonModule,
        RouterModule,
        MatCardModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatSnackBarModule,
        MatDividerModule,
        MatChipsModule,
        MatTabsModule
    ],
    templateUrl: './student-detail.component.html',
    styleUrls: ['./student-detail.component.scss']
})
export class StudentDetailComponent implements OnInit {
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly studentService = inject(StudentService);
    private readonly authService = inject(AuthService);
    private readonly snackBar = inject(MatSnackBar);
    private readonly dialog = inject(MatDialog);

    readonly student = signal<Student | null>(null);
    readonly isLoading = signal(false);
    readonly hasError = signal(false);

    ngOnInit(): void {
        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
            this.loadStudent(Number(id));
        } else {
            this.hasError.set(true);
            this.snackBar.open('Invalid student ID', 'Close', { duration: 3000 });
        }
    }

    private loadStudent(id: number): void {
        this.isLoading.set(true);
        this.hasError.set(false);

        this.studentService.getStudent(id).subscribe({
            next: (student) => {
                this.student.set(student);
                this.isLoading.set(false);
            },
            error: (error) => {
                console.error('Failed to load student:', error);
                this.hasError.set(true);
                this.isLoading.set(false);
                this.snackBar.open('Failed to load student details', 'Close', { duration: 3000 });
            }
        });
    }

    onEdit(): void {
        const student = this.student();
        if (!student) return;

        const dialogRef = this.dialog.open(AddStudentDialogComponent, {
            width: '500px',
            data: student
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result) {
                this.snackBar.open('Student updated successfully', 'Close', { duration: 3000 });
                this.loadStudent(student.id);
            }
        });
    }

    onDelete(): void {
        const student = this.student();
        if (!student) return;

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
                        this.router.navigate(['/students']);
                    },
                    error: (error) => {
                        console.error('Failed to delete student:', error);
                        this.snackBar.open('Failed to delete student', 'Close', { duration: 3000 });
                    }
                });
            }
        });
    }

    onBack(): void {
        this.router.navigate(['/students']);
    }

    onRefresh(): void {
        const student = this.student();
        if (student) {
            this.loadStudent(student.id);
        }
    }

    isAdmin(): boolean {
        return this.authService.getUserRole() === 'Admin';
    }

    isAdminOrTeacher(): boolean {
        const role = this.authService.getUserRole();
        return role === 'Admin' || role === 'Teacher';
    }

    onSendMessage(): void {
        const student = this.student();
        if (!student) return;
        this.router.navigate(['/chat'], { queryParams: { studentId: student.id } });
    }
}
