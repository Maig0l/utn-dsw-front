import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

// Avisos breves al usuario (éxito o error), siempre con el mismo formato:
// barra arriba al centro, con el botón Close
@Injectable({
  providedIn: 'root',
})
export class ErrorNotifierService {
  constructor(private snackBar: MatSnackBar) {}

  // Error de un pedido al back: el back responde {message}; si no vino, se usa un texto genérico
  show(errorResponse: { error?: { message?: string } }): void {
    this.error(
      errorResponse.error?.message ?? 'Something went wrong, try again',
    );
  }

  error(message: string): void {
    this.open(message, 5000);
  }

  success(message: string): void {
    this.open(message, 3000);
  }

  private open(message: string, duration: number): void {
    this.snackBar.open(message, 'Close', {
      duration,
      horizontalPosition: 'center',
      verticalPosition: 'top',
    });
  }
}
