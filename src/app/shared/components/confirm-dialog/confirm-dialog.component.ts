import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export interface ConfirmDialogData {
    title?: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
}

@Component({
    selector: 'app-confirm-dialog',
    standalone: true,
    imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
    templateUrl: './confirm-dialog.component.html',
    styleUrls: ['./confirm-dialog.component.scss']
})
export class ConfirmDialogComponent {
    constructor(
        @Inject(MAT_DIALOG_DATA) public readonly data: ConfirmDialogData,
        private readonly dialogRef: MatDialogRef<ConfirmDialogComponent>
    ) { }

    get title(): string {
        return this.data.title ?? 'Please confirm';
    }

    get confirmLabel(): string {
        return this.data.confirmLabel ?? 'Confirm';
    }

    get cancelLabel(): string {
        return this.data.cancelLabel ?? 'Cancel';
    }

    onCancel(): void {
        this.dialogRef.close(false);
    }

    onConfirm(): void {
        this.dialogRef.close(true);
    }
}
