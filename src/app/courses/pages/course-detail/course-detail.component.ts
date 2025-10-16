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
import { MatExpansionModule } from '@angular/material/expansion';
import { MatChipsModule } from '@angular/material/chips';

import { CourseService } from '../../../core/services/course.service';
import { AuthService } from '../../../core/services/auth.service';
import { Course } from '../../../core/models/course.model';
import { AddCourseDialogComponent } from '../../components/add-course-dialog/add-course-dialog.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
    selector: 'app-course-detail',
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
        MatExpansionModule,
        MatChipsModule
    ],
    templateUrl: './course-detail.component.html',
    styleUrls: ['./course-detail.component.scss']
})
export class CourseDetailComponent implements OnInit {
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly courseService = inject(CourseService);
    private readonly authService = inject(AuthService);
    private readonly snackBar = inject(MatSnackBar);
    private readonly dialog = inject(MatDialog);

    readonly course = signal<Course | null>(null);
    readonly isLoading = signal(false);
    readonly hasError = signal(false);

    ngOnInit(): void {
        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
            this.loadCourse(id);
        } else {
            this.hasError.set(true);
            this.snackBar.open('Invalid course ID', 'Close', { duration: 3000 });
        }
    }

    private loadCourse(id: string): void {
        this.isLoading.set(true);
        this.hasError.set(false);

        this.courseService.getCourse(id).subscribe({
            next: (course) => {
                this.course.set(course);
                this.isLoading.set(false);
            },
            error: (error) => {
                console.error('Failed to load course:', error);
                this.hasError.set(true);
                this.isLoading.set(false);
                this.snackBar.open('Failed to load course details', 'Close', { duration: 3000 });
            }
        });
    }

    onEdit(): void {
        const course = this.course();
        if (!course) return;

        const dialogRef = this.dialog.open(AddCourseDialogComponent, {
            width: '500px',
            data: course
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result) {
                this.snackBar.open('Course updated successfully', 'Close', { duration: 3000 });
                this.loadCourse(course.id);
            }
        });
    }

    onDelete(): void {
        const course = this.course();
        if (!course) return;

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
                        this.router.navigate(['/courses']);
                    },
                    error: (error) => {
                        console.error('Failed to delete course:', error);
                        this.snackBar.open('Failed to delete course', 'Close', { duration: 3000 });
                    }
                });
            }
        });
    }

    onBack(): void {
        this.router.navigate(['/courses']);
    }

    onRefresh(): void {
        const course = this.course();
        if (course) {
            this.loadCourse(course.id);
        }
    }

    get isAdmin(): boolean {
        return this.authService.isAdmin();
    }

    get isAdminOrTeacher(): boolean {
        return this.authService.isAdmin() || this.authService.isTeacher();
    }
}
