import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminService } from '../../core/services/admin.service';
import { ClassService } from '../../core/services/class.service';
import { OnInit } from '@angular/core';
import { finalize } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';

@Component({
    selector: 'app-add-user',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        MatCardModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatButtonModule
    ],
    template: `
<mat-card class="add-user-card">
    <h2>Add New User</h2>
    <form [formGroup]="form" (ngSubmit)="onSubmit()" *ngIf="!createdResponse">
    <mat-form-field appearance="fill" class="full-width">
        <mat-label>Name</mat-label>
        <input matInput formControlName="name" />
    </mat-form-field>

    <mat-form-field appearance="fill" class="full-width">
        <mat-label>Email</mat-label>
        <input matInput formControlName="email" />
    </mat-form-field>

    <mat-form-field appearance="fill" class="full-width">
        <mat-label>Username (optional)</mat-label>
        <input matInput formControlName="userName" placeholder="username" />
    </mat-form-field>

    <mat-form-field appearance="fill" class="full-width">
        <mat-label>Password (optional)</mat-label>
        <input matInput formControlName="password" placeholder="Leave blank to auto-generate" type="password" />
    </mat-form-field>

    <mat-form-field appearance="fill" class="full-width">
        <mat-label>Phone Number</mat-label>
        <input matInput formControlName="phoneNumber" placeholder="+201234567890" />
    </mat-form-field>

    <mat-form-field appearance="fill" class="full-width">
        <mat-label>Class (optional)</mat-label>
        <mat-select formControlName="classId">
        <mat-option [value]="null">None</mat-option>
        <mat-option *ngFor="let c of classes" [value]="c.id ?? c.classId ?? c['id']">
            {{ c.name ?? c.title ?? c.className ?? ('Class ' + (c.id ?? c.classId ?? '')) }}
        </mat-option>
        </mat-select>
    </mat-form-field>

    <div *ngIf="message" class="form-message">{{ message }}</div>

    <div class="actions">
        <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || isSaving">{{ isSaving ? 'Creating...' : 'Create' }}</button>
        <button mat-button type="button" (click)="onCancel()">Cancel</button>
    </div>
    </form>

    <div *ngIf="createdResponse" class="created-box">
    <h3>Student Created</h3>
    <p><strong>Name:</strong> {{ createdResponse.name }}</p>
    <p><strong>Email:</strong> {{ createdResponse.email }}</p>
    <p *ngIf="createdResponse.userName"><strong>Username:</strong> {{ createdResponse.userName }}</p>
    <p *ngIf="createdResponse.temporaryPassword"><strong>Temporary Password:</strong>
        <code>{{ createdResponse.temporaryPassword }}</code>
        <button mat-stroked-button color="primary" (click)="copyToClipboard(createdResponse.temporaryPassword)">Copy</button>
    </p>

    <div class="actions">
        <button mat-flat-button color="primary" (click)="onDone()">Done</button>
    </div>
    </div>
</mat-card>
`,
    styles: [
        `.add-user-card { max-width: 600px; margin: 24px auto; }
    .full-width { width: 100%; }
    .actions { display:flex; gap:8px; justify-content:flex-end; margin-top:12px; }`
    ]
})
export class AddUserComponent {
    private fb = inject(FormBuilder);
    private router = inject(Router);
    private adminService = inject(AdminService);

    form = this.fb.group({
        name: ['', [Validators.required]],
        email: ['', [Validators.required, Validators.email]],
        role: ['Student', [Validators.required]],
        userName: [''],
        password: ['', [Validators.minLength(6)]],
        phoneNumber: [''],
        classId: [null]
    });

    isSaving = false;
    message: string | null = null;
    createdResponse: any = null;
    classes: any[] = [];

    private classService = inject(ClassService);

    ngOnInit(): void {
        this.classService.getClasses({ page: 1, pageSize: 200 }).subscribe({
            next: (res) => this.classes = res.items ?? [],
            error: (err) => console.warn('Failed to load classes', err)
        });
    }

    onSubmit() {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        const payload = this.form.getRawValue();
        this.message = null;

        if (payload.role === 'Student') {
            const email = String(payload.email ?? '');
            const providedPassword = String(payload.password ?? '').trim();
            const passwordToUse = providedPassword.length >= 6
                ? providedPassword
                : Math.random().toString(36).slice(-8);

            const bodyAny: any = {
                name: String(payload.name ?? ''),
                email,
                userName: (String(payload.userName ?? '').trim()) || (email.includes('@') ? email.split('@')[0] : email),
                phoneNumber: String(payload.phoneNumber ?? '')
            };


            if (payload.classId != null) {
                bodyAny.classId = payload.classId;
            }


            bodyAny.password = passwordToUse;
            bodyAny.Password = passwordToUse;

            const body = bodyAny as import('../../core/services/admin.service').CreateStudentAccountPayload;
            console.log('Create student payload', body);

            this.isSaving = true;
            this.adminService.createStudentAccount(body)
                .pipe(finalize(() => this.isSaving = false))
                .subscribe({
                    next: (res) => {
                        console.log('Create student response', res);
                        this.message = 'Student created successfully.';

                        const display = { ...res } as any;
                        if (providedPassword.length >= 6) {
                            display.temporaryPassword = providedPassword;
                        } else {
                            display.temporaryPassword = res?.temporaryPassword ?? passwordToUse;
                        }
                        this.createdResponse = display;
                    },
                    error: (err) => {
                        console.warn('Failed to create student', err);

                        console.log('create-student-account error body', err?.error);

                        const validationErrors = err?.error?.validationErrors;
                        let detail = '';
                        if (Array.isArray(validationErrors) && validationErrors.length) {
                            try {
                                detail = validationErrors.map((v: any) => {
                                    // common shapes: { field, message } or { property, errors }
                                    if (v.field || v.property) {
                                        const field = v.field ?? v.property;
                                        return `${field}: ${v.message ?? JSON.stringify(v)}`;
                                    }
                                    return v.message ?? JSON.stringify(v);
                                }).join('; ');
                            } catch (e) {
                                detail = JSON.stringify(validationErrors);
                            }
                        } else if (err?.error?.message) {
                            detail = err.error.message;
                        } else {
                            detail = err?.message ?? 'Unknown error';
                        }

                        this.message = 'Failed to create student: ' + detail;
                    }
                });
            return;
        }

        this.message = 'Creating users for roles other than Student is not implemented yet.';
    }

    onCancel() {
        this.router.navigate(['/students']);
    }

    copyToClipboard(text: string) {
        if (!text) {
            return;
        }
        navigator.clipboard?.writeText(text).then(() => {
            this.message = 'Temporary password copied to clipboard.';
        }, (err) => {
            console.warn('Clipboard copy failed', err);
            this.message = 'Failed to copy to clipboard.';
        });
    }

    onDone() {
        this.router.navigate(['/students']);
    }
}
