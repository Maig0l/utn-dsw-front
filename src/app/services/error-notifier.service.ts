import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

// Muestra en pantalla el error de un pedido al back
@Injectable({
  providedIn: 'root',
})
export class ErrorNotifierService {
  constructor(private snackBar: MatSnackBar) {}

  // El back responde {message}: si no vino, se usa un texto genérico
  show(errorResponse: { error?: { message?: string } }): void {
    const message =
      errorResponse.error?.message ?? 'Something went wrong, try again';
    this.snackBar.open(message, 'Close', {
      duration: 5000,
      verticalPosition: 'top',
    });
  }
}
