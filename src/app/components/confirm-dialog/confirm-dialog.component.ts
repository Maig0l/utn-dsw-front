import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
} from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Observable } from 'rxjs';

export interface ConfirmDialogData {
  title: string;
  message: string;
  // Texto del botón rojo (por defecto "Delete")
  confirmText?: string;
}

// Diálogo para confirmar una acción que no se puede deshacer.
// Mismo formato que los diálogos de borrado de los ABMC: título, texto, Cancel y botón rojo
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <h1 mat-dialog-title>{{ data.title }}</h1>
    <div mat-dialog-content>
      <p>{{ data.message }}</p>
    </div>
    <div mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="false">Cancel</button>
      <button mat-raised-button color="warn" [mat-dialog-close]="true">
        <mat-icon>delete</mat-icon>
        {{ data.confirmText ?? 'Delete' }}
      </button>
    </div>
  `,
  styles: [
    `
      h1 {
        text-align: center;
      }
    `,
  ],
})
export class ConfirmDialogComponent {
  constructor(@Inject(MAT_DIALOG_DATA) public data: ConfirmDialogData) {}

  // Abre el diálogo y avisa si el usuario confirmó
  static open(
    dialog: MatDialog,
    data: ConfirmDialogData,
  ): Observable<boolean | undefined> {
    return dialog
      .open(ConfirmDialogComponent, {
        data,
        panelClass: 'confirm-dialog-panel',
      })
      .afterClosed();
  }
}
