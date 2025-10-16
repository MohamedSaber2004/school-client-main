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
import { MatTableModule } from '@angular/material/table';

import { ClassService } from '../../../core/services/class.service';
import { AuthService } from '../../../core/services/auth.service';
import { SchoolClass } from '../../../core/models/school-class.model';
import { AddClassDialogComponent } from '../../components/add-class-dialog/add-class-dialog.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
    selector: 'app-class-detail',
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
        MatTableModule
    ],
    templateUrl: './class-detail.component.html',
    styleUrls: ['./class-detail.component.scss']
})
export class ClassDetailComponent implements OnInit {
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly classService = inject(ClassService);
    private readonly authService = inject(AuthService);
    private readonly snackBar = inject(MatSnackBar);
    private readonly dialog = inject(MatDialog);

    readonly schoolClass = signal<SchoolClass | null>(null);
    readonly isLoading = signal(false);
    readonly hasError = signal(false);

    ngOnInit(): void {
        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
            this.loadClass(id);
        } else {
            this.hasError.set(true);
            this.snackBar.open('Invalid class ID', 'Close', { duration: 3000 });
        }
    }

    private loadClass(id: string): void {
        this.isLoading.set(true);
        this.hasError.set(false);

        this.classService.getClass(id).subscribe({
            next: (schoolClass) => {
                this.schoolClass.set(schoolClass);
                this.isLoading.set(false);
            },
            error: (error) => {
                console.error('Failed to load class:', error);
                this.hasError.set(true);
                this.isLoading.set(false);
                this.snackBar.open('Failed to load class details', 'Close', { duration: 3000 });
            }
        });
    }

    onEdit(): void {
        const schoolClass = this.schoolClass();
        if (!schoolClass) return;

        const dialogRef = this.dialog.open(AddClassDialogComponent, {
            width: '500px',
            data: schoolClass
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result) {
                this.snackBar.open('Class updated successfully', 'Close', { duration: 3000 });
                this.loadClass(schoolClass.id);
            }
        });
    }

    onDelete(): void {
        const schoolClass = this.schoolClass();
        if (!schoolClass) return;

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
                        this.router.navigate(['/classes']);
                    },
                    error: (error) => {
                        console.error('Failed to delete class:', error);
                        this.snackBar.open('Failed to delete class', 'Close', { duration: 3000 });
                    }
                });
            }
        });
    }

    onBack(): void {
        this.router.navigate(['/classes']);
    }

    onRefresh(): void {
        const schoolClass = this.schoolClass();
        if (schoolClass) {
            this.loadClass(schoolClass.id);
        }
    }

    get isAdmin(): boolean {
        return this.authService.isAdmin();
    }

    get isAdminOrTeacher(): boolean {
        return this.authService.isAdmin() || this.authService.isTeacher();
    }
}
